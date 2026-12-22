"""
submit_answers.py
=================
Receives completed quiz submissions, initiates asynchronous background
report generation with fine-grained progress tracking, and persists results to
CSV (backend/data/user_assessments.csv) and Google Sheets.

MongoDB has been fully removed. All persistence is done via standard library
CSV and lightweight in-memory job status storage with TTL.

Scoring model — "Clean 70" (2-2-1 ratio, weighted points):
  Easy     → 1 pt  | Moderate → 2 pts  | Advanced → 4 pts
  Per section max  : 2×1 + 2×2 + 1×4 = 10 pts
  Quiz total max   : 7 sections × 10 pts = 70 pts
  Pass threshold   : success_rate_pct >= 60  (i.e., ≥ 42 weighted points)

Stages reported via GET /api/report-status/{assessment_id}:
  • received    — Assessment responses logged and acknowledged.
  • analysing   — Performance evaluation & skill classification underway.
  • generating  — Playwright PDF rendering in progress (or legacy fallback).
  • completed   — Report generated and ready for download / email.
  • failed      — Generation failed after all fallback attempts.
"""

from __future__ import annotations

import asyncio
import csv
import pathlib
import re
import uuid
from datetime import datetime, timezone
from typing import Any, List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.agents.report_writer import (
    generate_evaluation_report,
    generate_pdf_report,
    build_report_data,
    generate_new_playwright_pdf_async,
)
from app.services.email_service import send_report_email
from app.services.google_sheets import append_assessment_row, update_email_by_assessment_id
from app.services.report_status_store import (
    get_status,
    update_status,
    save_payload,
    load_payload,
    is_job_active,
    register_job,
    deregister_job,
)

router = APIRouter()

# ─── Path resolution ──────────────────────────────────────────────────────────
_SUBMIT_DIR  = pathlib.Path(__file__).resolve().parent          # backend/app/api/
_BACKEND_DIR = _SUBMIT_DIR.parent.parent                        # backend/
_CSV_PATH    = _BACKEND_DIR / "data" / "user_assessments.csv"
_REPORTS_DIR = _BACKEND_DIR / "generated_reports"

_CSV_HEADERS = [
    "assessment_id",
    "timestamp",
    "name",
    "email",
    "sql_score",
    "python_score",
    "pandas_score",
    "data_visualization_score",
    "applied_statistics_score",
    "machine_learning_score",
    "ab_testing_score",
    "total_score",
    "total_possible",
    "success_rate_pct",
    "qualification_status",
]

# Section name → CSV column mapping (lower-cased, spaces→underscores)
_SECTION_COL = {
    "SQL":                  "sql_score",
    "Python":               "python_score",
    "Pandas":               "pandas_score",
    "Data Visualization":   "data_visualization_score",
    "Applied Statistics":   "applied_statistics_score",
    "Machine Learning":     "machine_learning_score",
    "A/B Testing":          "ab_testing_score",
}

# Clean-70 scoring: 7 sections × (2×1 + 2×2 + 1×4) = 7 × 10 = 70 weighted points
TOTAL_POSSIBLE = 70     # max achievable weighted score
PASS_THRESHOLD = 60.0   # success_rate_pct >= 60 → "Qualified" (>= 42 pts out of 70)


# ─── Pydantic models ──────────────────────────────────────────────────────────

class WrongAnswer(BaseModel):
    question_text:  str
    user_answer:    str
    correct_answer: str
    explanation:    Optional[str] = None
    section_name:   Optional[str] = None


class QuizSubmission(BaseModel):
    name:            Optional[str] = "Anonymous"
    email:           Optional[str] = ""
    score:           int
    total_questions: int
    wrong_answers:   List[WrongAnswer]
    # Section-level breakdown: { "SQL": 4, "Python": 3, ... }
    section_scores:  Optional[dict[str, int]] = None


class EmailPayload(BaseModel):
    email:         str
    assessment_id: str


# ─── CSV helpers ──────────────────────────────────────────────────────────────

def _ensure_csv() -> None:
    """Creates the CSV file with a header row if it doesn't exist yet."""
    _CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    if not _CSV_PATH.exists():
        with open(_CSV_PATH, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=_CSV_HEADERS)
            writer.writeheader()
        print(f"[submit_answers] Created CSV log at {_CSV_PATH}")


def _append_to_csv(row: dict) -> None:
    """Appends a single result row to user_assessments.csv."""
    _ensure_csv()
    with open(_CSV_PATH, "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=_CSV_HEADERS, extrasaction="ignore")
        writer.writerow(row)
    print(f"[submit_answers] Assessment logged to {_CSV_PATH.name}")


def _build_csv_row(submission: QuizSubmission, assessment_id: str) -> dict:
    """Converts a QuizSubmission into a flat CSV row dict."""
    success_rate  = (submission.score / TOTAL_POSSIBLE * 100) if TOTAL_POSSIBLE > 0 else 0.0
    qualification = "Qualified" if success_rate >= PASS_THRESHOLD else "Needs Improvement"

    section_correct: dict[str, int] = {}

    if submission.section_scores:
        section_correct = {k: v for k, v in submission.section_scores.items()}
    else:
        wrong_by_section: dict[str, int] = {}
        for wa in submission.wrong_answers:
            sn = wa.section_name or "Unknown"
            wrong_by_section[sn] = wrong_by_section.get(sn, 0) + 1

        for section in _SECTION_COL:
            wrong_count = wrong_by_section.get(section, 0)
            section_correct[section] = max(0, 5 - wrong_count)

    row = {
        "assessment_id":        assessment_id,
        "timestamp":            datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "name":                 submission.name or "Anonymous",
        "email":                submission.email or "",
        "total_score":          submission.score,
        "total_possible":       TOTAL_POSSIBLE,
        "success_rate_pct":     f"{success_rate:.1f}",
        "qualification_status": qualification,
    }

    # Populate per-section columns
    for section_name, col_name in _SECTION_COL.items():
        row[col_name] = section_correct.get(section_name, "")

    return row


# ─── Background Report Generation Pipeline ────────────────────────────────────

async def run_report_generation_pipeline(assessment_id: str, submission_dict: dict[str, Any]) -> None:
    """
    Asynchronous worker running the multi-stage report generation workflow:
      1. Stage 'analysing'  -> build_report_data (calculations + 7-skill Gemini insights)
      2. Stage 'generating' -> render Playwright PDF (or fallback to legacy pipeline)
      3. Stage 'completed'  -> verified PDF ready for download / email
    """
    if not register_job(assessment_id):
        print(f"[submit_answers] ⚠️ Job {assessment_id} is already running. Skipping duplicate invocation.")
        return

    try:
        candidate_name  = submission_dict.get("name") or "Candidate"
        weighted_score  = submission_dict.get("score", 0)
        total_questions = submission_dict.get("total_questions", 35)
        wrong_answers   = submission_dict.get("wrong_answers", [])
        section_scores  = submission_dict.get("section_scores") or {}

        total_wrong   = len(wrong_answers)
        total_correct = max(0, total_questions - total_wrong)

        # ── Stage 2: Analysing ────────────────────────────────────────────────
        update_status(
            assessment_id=assessment_id,
            stage="analysing",
            status="processing",
            message="Analysing your performance across key domains...",
        )
        print(f"[submit_answers] [{assessment_id}] Stage: analysing")

        wrong_answers_by_section_p1: dict[str, list[dict]] = {}
        for wa in wrong_answers:
            sn = wa.get("section_name") if isinstance(wa, dict) else getattr(wa, "section_name", None)
            sn = sn or "Unknown"
            wa_data = wa if isinstance(wa, dict) else (wa.model_dump() if hasattr(wa, "model_dump") else dict(wa))
            wrong_answers_by_section_p1.setdefault(sn, []).append(wa_data)

        questions_per_section_p1: dict[str, int] = {s: 5 for s in _SECTION_COL}

        report_data = await asyncio.to_thread(
            build_report_data,
            candidate_name           = candidate_name,
            assessment_id            = assessment_id,
            weighted_score           = weighted_score,
            total_correct            = total_correct,
            total_questions          = total_questions,
            section_scores           = section_scores,
            wrong_answers_by_section = wrong_answers_by_section_p1,
            questions_per_section    = questions_per_section_p1,
        )

        _insight_count = len(report_data.get("skillInsights", {}))
        print(
            f"[submit_answers] [{assessment_id}] Phase 1 reportData built -- "
            f"{len(report_data.get('skills', []))} skills classified, "
            f"{_insight_count}/7 AI insights generated."
        )

        # ── Stage 3: Generating ───────────────────────────────────────────────
        update_status(
            assessment_id=assessment_id,
            stage="generating",
            status="processing",
            message="Generating actionable insights and personalised recommendations.",
        )
        print(f"[submit_answers] [{assessment_id}] Stage: generating")

        download_url: Optional[str] = None
        pdf_filename: Optional[str] = None

        # Primary Pipeline: HTML Template -> Playwright PDF
        try:
            pdf_path_str = await generate_new_playwright_pdf_async(
                report_data    = report_data,
                candidate_name = candidate_name,
            )
            if pdf_path_str:
                pdf_p = pathlib.Path(pdf_path_str)
                if pdf_p.exists() and pdf_p.stat().st_size > 1000:
                    pdf_filename = pdf_p.name
                    download_url = f"/api/download-report/{pdf_filename}"
                    print(f"[submit_answers] [{assessment_id}] Primary PrepVector PDF ready: {pdf_filename}")
        except Exception as exc:
            print(f"[submit_answers] [{assessment_id}] ** Primary PDF generation failed: {exc}")

        # Fallback Pipeline: Legacy Markdown -> Weasyprint/Playwright PDF
        if not download_url:
            print(f"[submit_answers] [{assessment_id}] Attempting legacy fallback pipeline...")
            update_status(
                assessment_id=assessment_id,
                stage="generating",
                status="processing",
                message="Generating personalised report using fallback pipeline...",
            )
            try:
                raw_wrong = [
                    (wa if isinstance(wa, dict) else wa.model_dump())
                    for wa in wrong_answers
                ]
                report_markdown = await asyncio.to_thread(
                    generate_evaluation_report,
                    weighted_score  = weighted_score,
                    total_correct   = total_correct,
                    total_questions = total_questions,
                    wrong_answers   = raw_wrong,
                )
                if report_markdown and report_markdown != "Report generation delayed.":
                    legacy_pdf_path = await generate_pdf_report(
                        markdown_text            = report_markdown,
                        candidate_name           = candidate_name,
                        weighted_score           = weighted_score,
                        total_correct            = total_correct,
                        total_questions          = total_questions,
                        section_scores           = section_scores,
                        wrong_answers_by_section = wrong_answers_by_section_p1,
                        questions_per_section    = questions_per_section_p1,
                    )
                    if legacy_pdf_path:
                        legacy_p = pathlib.Path(legacy_pdf_path)
                        if legacy_p.exists() and legacy_p.stat().st_size > 1000:
                            pdf_filename = legacy_p.name
                            download_url = f"/api/download-report/{pdf_filename}"
                            print(f"[submit_answers] [{assessment_id}] Legacy PDF ready: {pdf_filename}")
            except Exception as legacy_exc:
                print(f"[submit_answers] [{assessment_id}] ** Legacy fallback failed: {legacy_exc}")

        # ── Stage 4: Completed or Failed ──────────────────────────────────────
        if download_url and pdf_filename:
            update_status(
                assessment_id=assessment_id,
                stage="completed",
                status="completed",
                message="Your personalised career report is ready!",
                download_url=download_url,
                filename=pdf_filename,
            )
            print(f"[submit_answers] [{assessment_id}] ✅ Report generation completed successfully.")
        else:
            update_status(
                assessment_id=assessment_id,
                stage="failed",
                status="failed",
                message="Unable to generate your assessment report. Please try again or download later.",
                error="Both primary and legacy PDF pipelines failed to produce a valid report file.",
            )
            print(f"[submit_answers] [{assessment_id}] ❌ Report generation failed.")

    except Exception as fatal_exc:
        print(f"[submit_answers] [{assessment_id}] ❌ Fatal pipeline exception: {fatal_exc}")
        update_status(
            assessment_id=assessment_id,
            stage="failed",
            status="failed",
            message="An unexpected error occurred while generating your report.",
            error=str(fatal_exc),
        )
    finally:
        deregister_job(assessment_id)


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/submit-answers")
async def submit_answers_endpoint(submission: QuizSubmission):
    """
    Receives completed quiz submission:
      1. Generates unique assessment_id.
      2. Instantly appends structured row to user_assessments.csv and Google Sheets.
      3. Saves payload for reliable retries.
      4. Initializes status to 'received'.
      5. Dispatches background generation worker.
      6. Returns immediately with assessment_id and initial received status.
    """
    # 1. Unique, timestamped assessment ID
    assessment_id = datetime.now().strftime("%Y%m%d_%H%M%S_") + uuid.uuid4().hex[:6]

    # 2. Persist to CSV instantly
    try:
        row = _build_csv_row(submission, assessment_id)
        _append_to_csv(row)
        try:
            await asyncio.to_thread(append_assessment_row, row, _CSV_HEADERS)
        except Exception as exc:
            print(f"[submit_answers] ** Google Sheets logging failed (non-fatal): {exc}")
    except Exception as exc:
        print(f"[submit_answers] ** CSV logging failed: {exc}")

    # 3. Save payload for potential retries
    submission_data = submission.model_dump()
    save_payload(assessment_id, submission_data)

    # 4. Initialize status to 'received'
    update_status(
        assessment_id=assessment_id,
        stage="received",
        status="processing",
        message="Your responses have been securely processed.",
    )

    # 5. Launch non-blocking background task
    asyncio.create_task(run_report_generation_pipeline(assessment_id, submission_data))

    # 6. Immediate response
    return {
        "assessment_id": assessment_id,
        "status":        "processing",
        "stage":         "received",
        "message":       "Assessment responses received and securely processed.",
    }


@router.get("/report-status/{assessment_id}")
async def get_report_status_endpoint(assessment_id: str):
    """
    Returns the real-time processing status of a report-generation job.
    """
    status = get_status(assessment_id)
    if not status:
        raise HTTPException(
            status_code=404,
            detail=f"No report status found for assessment ID: {assessment_id}",
        )
    return status


@router.post("/retry-report/{assessment_id}")
async def retry_report_endpoint(assessment_id: str):
    """
    Retries report generation for an existing assessment without creating
    duplicate CSV records or duplicate emails.
    """
    if is_job_active(assessment_id):
        return {
            "assessment_id": assessment_id,
            "status":        "processing",
            "stage":         "generating",
            "message":       "Report generation is already active for this assessment.",
        }

    payload = load_payload(assessment_id)
    if not payload:
        raise HTTPException(
            status_code=404,
            detail=f"No saved assessment payload found for assessment ID: {assessment_id}",
        )

    # Reset status to 'received'
    update_status(
        assessment_id=assessment_id,
        stage="received",
        status="processing",
        message="Retrying assessment report generation...",
        error=None,
    )

    asyncio.create_task(run_report_generation_pipeline(assessment_id, payload))

    return {
        "assessment_id": assessment_id,
        "status":        "processing",
        "stage":         "received",
        "message":       "Report generation restarted.",
    }


def _resolve_report_filename(candidate_name: str) -> str:
    """Computes standard deterministic PDF filename for a candidate."""
    safe_name = re.sub(r"[^\w\s-]", "", candidate_name or "Candidate").strip()
    safe_name = re.sub(r"\s+", "_", safe_name)
    return f"{safe_name}_Self-Assessment_Report.pdf"


@router.post("/submit-email")
async def submit_email_endpoint(payload: EmailPayload):
    """
    Updates the candidate's email in the CSV / Google Sheets record,
    then dispatches the generated PDF report as an email attachment.
    """
    candidate_name = "Candidate"
    _ensure_csv()
    rows = []
    updated = False

    # 1. Update CSV with the email and retrieve candidate name
    with open(_CSV_PATH, "r", newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            if row.get("assessment_id") == payload.assessment_id:
                row["email"] = payload.email.strip()
                candidate_name = row.get("name", "Candidate")
                updated = True
            rows.append(row)

    if updated:
        with open(_CSV_PATH, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=_CSV_HEADERS, extrasaction="ignore")
            writer.writeheader()
            writer.writerows(rows)
        print(f"[submit_email] Email updated in CSV for assessment_id={payload.assessment_id}")

        # Update Google Sheets asynchronously
        try:
            await asyncio.to_thread(update_email_by_assessment_id, payload.assessment_id, payload.email.strip())
        except Exception as exc:
            print(f"[submit_email] ** Google Sheets update failed (non-fatal): {exc}")
    else:
        print(f"[submit_email] ⚠️ assessment_id={payload.assessment_id} not found in CSV")

    # 2. Determine PDF file path (decoupled from status store: resolves via in-memory status or deterministic convention)
    status = get_status(payload.assessment_id)
    pdf_filename = status.get("filename") if status else None

    if not pdf_filename:
        if not updated:
            raise HTTPException(
                status_code=404,
                detail=f"Assessment record for ID '{payload.assessment_id}' not found.",
            )
        pdf_filename = _resolve_report_filename(candidate_name)

    pdf_path = _REPORTS_DIR / pdf_filename

    # If file from status does not exist or status expired, check standard naming fallback
    if not pdf_path.exists():
        fallback_filename = _resolve_report_filename(candidate_name)
        fallback_path = _REPORTS_DIR / fallback_filename
        if fallback_path.exists():
            pdf_path = fallback_path
            pdf_filename = fallback_filename
        else:
            print(f"[submit_email] ⚠️ Could not find PDF to email at {pdf_path}")
            raise HTTPException(
                status_code=404,
                detail=f"Report PDF '{pdf_filename}' not found. It may still be generating.",
            )

    # 3. Send email attachment
    try:
        await send_report_email(
            to_email=payload.email.strip(),
            candidate_name=candidate_name,
            pdf_path=str(pdf_path),
        )
        print(f"[submit_email] Report emailed successfully to {payload.email.strip()}")
        return {"status": "ok", "message": f"Report emailed successfully to {payload.email.strip()}."}
    except Exception as exc:
        print(f"[submit_email] ⚠️ Email delivery failed: {exc}")
        raise HTTPException(
            status_code=500,
            detail=f"Email delivery failed: {exc}",
        )
