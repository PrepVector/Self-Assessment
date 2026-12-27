"""
test_report_status_endpoints.py
===============================
Unit and integration test suite for asynchronous report generation endpoints
and in-memory job status tracking.

Covers:
  1. 404 on unknown assessment ID
  2. In-memory status tracking & stage progression (received -> analysing -> generating -> completed -> failed)
  3. Retry endpoint behaviour (validation, restart, job deduplication)
  4. Email delivery validation (unknown ID -> 404, missing PDF file -> 404)
  5. Submission endpoint response & in-memory initialization
  6. Verification that NO files or directories are created in backend/data/
"""

import os
import pathlib
import sys
import tempfile
from unittest.mock import patch, MagicMock

_backend_dir = pathlib.Path(__file__).resolve().parent.parent

# Use an isolated temp directory for Matplotlib cache to prevent cache generation in backend/data/
os.environ["MPLCONFIGDIR"] = tempfile.mkdtemp(prefix="mpl_test_")
sys.path.insert(0, str(_backend_dir))

with patch("app.services.google_sheets.append_assessment_row"), \
     patch("app.services.google_sheets.update_email_by_assessment_id"):
    from app.api.submit_answers import (
        get_report_status_endpoint,
        retry_report_endpoint,
        submit_email_endpoint,
        submit_answers_endpoint,
        EmailPayload,
        QuizSubmission,
    )
    from app.services.report_status_store import (
        get_status,
        update_status,
        save_payload,
        load_payload,
        is_job_active,
        register_job,
        deregister_job,
        clear_store,
    )
    from fastapi import HTTPException


def run_sync(coro):
    """Steps a coroutine to completion synchronously without creating an event loop."""
    try:
        coro.send(None)
    except StopIteration as e:
        return e.value


def run_all_tests():
    print("=== Testing In-Memory Report Status & Endpoint Behaviors ===", flush=True)
    clear_store()

    # ── Test 1: 404 on missing assessment ID ───────────────────────────────────
    try:
        run_sync(get_report_status_endpoint("missing_id_999999"))
        assert False, "Expected 404 HTTPException"
    except HTTPException as exc:
        assert exc.status_code == 404
        print("[PASS] Test 1: 404 on missing assessment ID verified.", flush=True)

    # ── Test 2: Status progression in memory ───────────────────────────────────
    test_id = "test_eval_20261108_001"

    # Stage: received
    s1 = update_status(test_id, stage="received", status="processing", message="Responses logged.")
    assert s1["stage"] == "received" and s1["status"] == "processing"
    res1 = run_sync(get_report_status_endpoint(test_id))
    assert res1["stage"] == "received"
    print("[PASS] Test 2a: Stage 'received' updated and retrieved.", flush=True)

    # Stage: analysing
    s2 = update_status(test_id, stage="analysing", status="processing", message="Evaluating domains.")
    assert s2["stage"] == "analysing"
    res2 = run_sync(get_report_status_endpoint(test_id))
    assert res2["stage"] == "analysing"
    print("[PASS] Test 2b: Stage 'analysing' verified.", flush=True)

    # Stage: generating
    s3 = update_status(test_id, stage="generating", status="processing", message="Rendering PDF.")
    assert s3["stage"] == "generating"
    res3 = run_sync(get_report_status_endpoint(test_id))
    assert res3["stage"] == "generating"
    print("[PASS] Test 2c: Stage 'generating' verified.", flush=True)

    # Stage: completed with download_url
    s4 = update_status(
        test_id,
        stage="completed",
        status="completed",
        message="Ready!",
        download_url="/api/download-report/Test_Self-Assessment_Report.pdf",
        filename="Test_Self-Assessment_Report.pdf"
    )
    assert s4["stage"] == "completed" and s4["status"] == "completed"
    res4 = run_sync(get_report_status_endpoint(test_id))
    assert res4["download_url"] == "/api/download-report/Test_Self-Assessment_Report.pdf"
    assert res4["filename"] == "Test_Self-Assessment_Report.pdf"
    print("[PASS] Test 2d: Stage 'completed' verified with download_url.", flush=True)

    # Stage: failed with error
    s5 = update_status(test_id, stage="failed", status="failed", message="Failed", error="Timeout")
    assert s5["stage"] == "failed" and s5["status"] == "failed"
    res5 = run_sync(get_report_status_endpoint(test_id))
    assert res5["error"] == "Timeout"
    print("[PASS] Test 2e: Stage 'failed' verified with error message.", flush=True)

    # ── Test 3: Retry functionality ───────────────────────────────────────────
    # 3a: 404 when no payload saved
    try:
        run_sync(retry_report_endpoint("id_without_payload"))
        assert False, "Expected 404 HTTPException"
    except HTTPException as exc:
        assert exc.status_code == 404
        print("[PASS] Test 3a: 404 on retry without saved payload verified.", flush=True)

    # 3b: Successful retry restart
    save_payload(test_id, {"name": "Test User", "score": 50, "total_questions": 35, "wrong_answers": []})

    with patch("app.api.submit_answers.asyncio.create_task") as mock_task:
        retry_res = run_sync(retry_report_endpoint(test_id))
        assert retry_res["status"] == "processing"
        assert retry_res["stage"] == "received"
        assert mock_task.called
        print("[PASS] Test 3b: Retry restarted job and reset stage to 'received'.", flush=True)

    # 3c: Deduplication while job is already active
    register_job(test_id)
    active_retry = run_sync(retry_report_endpoint(test_id))
    assert active_retry["message"] == "Report generation is already active for this assessment."
    deregister_job(test_id)
    print("[PASS] Test 3c: Active job deduplication verified.", flush=True)

    # ── Test 4: Email error handling on unknown ID or missing PDF ─────────────
    # Case 4a: Unknown assessment ID returns 404
    try:
        with patch("app.services.google_sheets.update_email_by_assessment_id"), \
             patch("app.api.submit_answers.send_report_email"):
            run_sync(submit_email_endpoint(EmailPayload(email="test@prepvector.com", assessment_id="non_existent_pdf_id")))
        assert False, "Expected 404 HTTPException on unknown assessment ID"
    except HTTPException as exc:
        assert exc.status_code == 404
        print(f"[PASS] Test 4a: Correct error 404 raised for unknown assessment ID.", flush=True)

    # Case 4b: Known ID in status but PDF file missing from disk returns 404
    update_status(test_id, stage="completed", status="completed", filename="non_existent_file.pdf")
    try:
        with patch("app.services.google_sheets.update_email_by_assessment_id"), \
             patch("app.api.submit_answers.send_report_email"):
            run_sync(submit_email_endpoint(EmailPayload(email="test@prepvector.com", assessment_id=test_id)))
        assert False, "Expected 404 HTTPException on missing PDF file"
    except HTTPException as exc:
        assert exc.status_code == 404
        print(f"[PASS] Test 4b: Correct error 404 raised when PDF does not exist on disk.", flush=True)

    # Case 4c: Successful email delivery when PDF exists
    existing_pdfs = list((_backend_dir / "generated_reports").glob("*.pdf"))
    if existing_pdfs:
        sample_pdf_name = existing_pdfs[0].name
        update_status(test_id, stage="completed", status="completed", filename=sample_pdf_name)
        with patch("app.services.google_sheets.update_email_by_assessment_id"), \
             patch("app.api.submit_answers.send_report_email") as mock_email:
            mock_email.return_value = True
            email_res = run_sync(submit_email_endpoint(EmailPayload(email="candidate@prepvector.com", assessment_id=test_id)))
            assert email_res["status"] == "ok"
            assert mock_email.called
            print("[PASS] Test 4c: Successful email delivery with attached PDF verified.", flush=True)

    # ── Test 5: submit_answers_endpoint returns immediate processing status ───
    sub = QuizSubmission(
        name="Candidate Integration Test",
        email="candidate@prepvector.com",
        score=55,
        total_questions=35,
        wrong_answers=[],
        section_scores={"SQL": 10, "Python": 10, "Pandas": 10, "Data Visualization": 8, "Applied Statistics": 7, "Machine Learning": 5, "A/B Testing": 5}
    )
    with patch("app.api.submit_answers.asyncio.create_task") as mock_task, \
         patch("app.api.submit_answers.asyncio.to_thread"), \
         patch("app.api.submit_answers._append_to_csv") as mock_csv, \
         patch("app.services.google_sheets.append_assessment_row"):
        sub_res = run_sync(submit_answers_endpoint(sub))
        assert sub_res["status"] == "processing"
        assert sub_res["stage"] == "received"
        sub_id = sub_res["assessment_id"]
        assert len(sub_id) > 10 and "_" in sub_id
        assert mock_task.called
        assert mock_csv.called

        # Verify in-memory store has the status record
        stored_status = get_status(sub_id)
        assert stored_status is not None
        assert stored_status["stage"] == "received"

        # Verify in-memory store has the payload record
        stored_payload = load_payload(sub_id)
        assert stored_payload is not None
        assert stored_payload["name"] == "Candidate Integration Test"
        assert stored_payload["score"] == 55
        print("[PASS] Test 5: submit_answers_endpoint returns immediate status & initializes in-memory store.", flush=True)

    # ── Test 6: Verify NO JSON files or Matplotlib cache in backend/data/ ─────
    data_dir = _backend_dir / "data"
    assert not (data_dir / "report_status").exists(), "backend/data/report_status should not exist!"
    assert not (data_dir / "report_payloads").exists(), "backend/data/report_payloads should not exist!"
    fontlist_files = list(data_dir.glob("fontlist*.json"))
    assert len(fontlist_files) == 0, f"Found unexpected Matplotlib cache in data dir: {fontlist_files}"
    print("[PASS] Test 6: Verified zero per-assessment JSON files or fontlist cache in backend/data/.", flush=True)

    clear_store()
    print("=== All Report Status & Endpoint Tests Succeeded! ===", flush=True)


if __name__ == "__main__":
    run_all_tests()
