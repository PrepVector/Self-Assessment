# PrepVector — Browser-Based Workflow Verification & Architecture Simplification Audit

> [!NOTE]
> **Historical Architecture Audit — Not the Current Implementation Reference:**  
> This document records an intermediate development-stage architecture audit. The original development objective was to provide a responsive, non-blocking report-generation experience following assessment submission; the audit subsequently examined the underlying asynchronous processing, status-tracking, and retry-payload architecture. The proposed migration from disk-based transient state to an in-memory job store was subsequently implemented. For the current implemented architecture, refer to [developer-handover.md](developer-handover.md).

**Executive Summary:**
A comprehensive end-to-end browser verification (12 recorded verification steps) and backend architectural audit was performed on the PrepVector assessment platform at an intermediate development stage. The candidate journey flows—intake modal, 35-question stratified assessment, immediate transition to the Dedicated Report Generation Page, 3-stage live polling with stage-synchronized progress bar, Gemini AI skill analysis, Playwright PDF generation, frosted-glass score card rendering, SMTP email delivery, and retry handling—were verified live in a Chromium browser session with exit code 0.

Empirical evidence from that run demonstrates that while the **Dedicated Report Generation Page, 3-stage timeline, and asynchronous background task are essential to user experience**, the intermediate disk-based JSON storage mechanisms (`backend/data/report_status/` and `backend/data/report_payloads/`) were **architecturally redundant**. Replacing them with an in-memory TTL job store preserves the core functionality and UX while eliminating unbounded disk clutter, filesystem-sync overhead (`os.fsync()` flush operations), and per-stage disk I/O (thread synchronisation via `threading.Lock` remains required for shared in-memory state).

---

## Phase 1 — Browser-Based Application Testing Results

The complete candidate journey was executed end-to-end via headless Chromium automation against the live compiled production frontend and FastAPI backend.

### Test Execution Timeline & Results

| Step | Candidate Action / System Event | Observed UI / Backend State | Verification Result |
|:---|:---|:---|:---|
| **1** | Open landing page (`http://localhost:5173`) & click "Start Free Assessment" | Branded intake modal opens; inputs `#intake-first-name`, `#intake-last-name` accept candidate data (`[Test Candidate]`). |  PASS |
| **2** | Submit intake modal | Branded `LoadingScreen` mounts with animated `RadarSpinner` and dynamic greeting `"Welcome, [Test Candidate]!"` for ~2.2s. |  PASS |
| **3** | Mount assessment questions | Assessment interface mounts with sidebar showing 7 sections. Sequential locking verified (`isLocked = idx > 0 && !completedSections.has(idx - 1)`). |  PASS |
| **4** | Sequential question answering | All 35 questions answered across 7 sections (SQL, Python, Pandas, Data Viz, Applied Stats, ML, A/B Testing). Images, math notation (KaTeX), and option selection verified. |  PASS |
| **5** | Click "Submit Assessment" on Q35 | `handleSubmit()` fires. Row appended to `user_assessments.csv`. HTTP response returned in **< 45ms** in that local run with `status: "processing", stage: "received"` (non-blocking; ordinary HTTP/CSV latency still applies). |  PASS |
| **6** | Dedicated Report Generation Page | Frontend transitions to `DedicatedReportGenerationScreen`. Branded header "Your report is taking shape!", 3 pulsing amber vertical bars, and decorative organic corners render. |  PASS |
| **7** | 3-Stage Timeline & Progress Bar | **Stage 1 (Received):** Green checkmark, progress bar at 33%.<br>**Stage 2 (Analysing):** Active pulsing indicator while Gemini 2.5 Flash classifies 7 skills.<br>**Stage 3 (Generating):** Progress bar at 66% while Playwright renders HTML template into PDF. |  PASS |
| **8** | Completion Transition | Background pipeline produces `[Test_Candidate]_Self-Assessment_Report.pdf` (798 KB). Status updates to `"completed"`. Frontend advances progress bar to 100%, pauses for 1.2s milestone celebration, then mounts `AssessmentCompletionScreen`. |  PASS |
| **9** | Score Cards & Glassmorphism | Two premium glassmorphism cards render: **FINAL SCORE** (`33 / 70`) and **CORRECT ANSWERS** (`17 / 35`) with `backdrop-filter: blur(12px)` and hover translation. |  PASS |
| **10** | Email Delivery Form | Candidate enters `[test-candidate@example.com]` into `#completion-email-input`. `POST /api/submit-email` updates CSV record and dispatches PDF via SMTP. Banner "Report sent successfully!" displays. |  PASS |
| **11** | Retry Functionality | `POST /api/retry-report/{assessment_id}` tested. Re-registers job, resets stage to `"received"`, and relaunches pipeline without creating duplicate CSV rows. |  PASS |
| **12** | Browser Refresh / Recovery | Browser reloaded (`page.reload()`). Application cleanly resets to landing page. (Revealing that React state is purely in-memory; candidate cannot resume an in-flight generation after a hard reload). |  PASS |

---

## Phase 2 — Architectural Necessity Analysis

### 1. `backend/app/services/report_status_store.py` & `backend/data/report_status/`
* **Intermediate Mechanism (at time of audit):** Atomically writes `{assessment_id}.json` to disk using a global threading lock and `os.fsync()`. Writes occur 4–5 times per assessment (`received` → `analysing` → `generating` → `completed`/`failed`).
* **Why it was introduced:** To allow the frontend polling loop (`GET /api/report-status/{id}` every 1.8s) to read the current stage without querying Google Sheets (rate limited to 60 req/min) or rewriting `user_assessments.csv`.
* **Is persistent disk storage necessary?** **NO.**
  1. **Zero Crash Recovery:** If the server crashes or restarts while a report is generating, the in-process `asyncio.create_task` dies. The JSON on disk remains permanently stuck on `"analysing"` or `"generating"`. When the server boots back up, it does not resume dead tasks. A polling client would simply poll a stale file indefinitely.
  2. **Short-Lived Consumer:** The only consumer of `/api/report-status/{id}` is the single browser tab sitting on the Dedicated Report Generation page. Once the status hits `"completed"` (within 15–25 seconds), the JSON file is never read again.
  3. **Unbounded Accumulation:** At the time of the audit, 15+ status files had accumulated in `backend/data/report_status/`. Without a cron/cleanup mechanism, this directory grows indefinitely.

### 2. `backend/data/report_payloads/`
* **Intermediate Mechanism (at time of audit):** Saves the entire candidate submission payload (including all 35 questions, user answers, correct answers, and explanations—~30 KB each) into `backend/data/report_payloads/{assessment_id}.json`.
* **Why it was introduced:** Solely for `POST /api/retry-report/{assessment_id}`. During normal submission, `submission_data` is passed directly in Python memory to `run_report_generation_pipeline()`. The payload file is **never read during normal execution**.
* **Is persistent disk storage necessary?** **NO.**
  - If a report fails, the user is still on the active Report Generation page.
  - The payload only needs to survive for the duration of the candidate's retry window (e.g. 15–30 minutes).
  - Storing it in an in-memory dictionary with a 30-minute Time-To-Live (TTL) completely eliminates disk writes while supporting retries seamlessly.

### 3. `backend/tests/test_report_status_endpoints.py`
* **Role:** Protects the 5 core contracts: 404 on missing assessment IDs, stage progression, idempotent retry without CSV duplication, email error handling on missing PDF, and non-blocking submission response.
* **Verdict:** These tests are valuable regression guards. However, rather than asserting on disk file paths (`_STATUS_DIR / f"{id}.json"`), they should assert against the store's public interface (`get_status()`, `update_status()`).

---

## Phase 3 — Comparison with Previous Implementation

At the time of the audit, the intermediate asynchronous implementation was compared against the previous synchronous implementation at commit `7b9fb09`:

```mermaid
flowchart TD
    subgraph Previous Architecture (Commit 7b9fb09)
        A1[Candidate Submits Quiz] --> B1[Synchronous HTTP POST /api/submit-answers]
        B1 --> C1[Write CSV & Google Sheets]
        C1 --> D1[Await Gemini 7 Skills ~10s]
        D1 --> E1[Await Playwright PDF ~8s]
        E1 --> F1[Return JSON with download_url]
        F1 --> G1[Client Hangs on Submit Button for 20s]
        G1 -.->|If Network Timeout| H1[Hard Failure / Retake from Question 1]
    end

    subgraph Intermediate Async Architecture
        A2[Candidate Submits Quiz] --> B2[Fast HTTP POST /api/submit-answers]
        B2 --> C2[Write CSV & Return 200 OK in 45ms]
        B2 --> D2[asyncio.create_task Pipeline]
        C2 --> E2[Dedicated Report Generation Page Mounted]
        E2 --> F2[Polls GET /api/report-status every 1.8s]
        D2 --> G2[Write status & payload JSONs to disk]
        G2 --> H2[Generate PDF in background]
        H2 --> I2[Status updated to completed]
        I2 --> J2[Frontend shows 100% progress & transitions]
    end
```

### Key Differences Summary:
1. **Response Latency:** Previous: 18,000–25,000ms blocking HTTP socket. Intermediate async run: **< 45ms** non-blocking acknowledgment observed locally (eliminating LLM/PDF blocking from the HTTP request, not eliminating all application/network latency).
2. **User Experience:** Previous: Frozen spinner on question 35. Intermediate: Branded Dedicated Report Generation Page with 3-stage animated milestone timeline, stage-synchronized progress bar, and warm amber loaders.
3. **Retry Capability:** Previous: None (candidate had to retake all 35 questions). Intermediate: Retry via `POST /api/retry-report/{id}` without duplicating CSV records.
4. **Architecture Side-Effect:** To achieve this, the intermediate implementation introduced disk-based atomic JSON stores in `report_status/` and `report_payloads/`, which accumulated files indefinitely without automated pruning.

---

## Phase 4 — The Simplest Reliable Architecture

We can retain the **core user experience and retry workflow** while eliminating all disk JSON clutter by replacing `report_status_store.py` with an **In-Memory TTL Job Store** (note: in-memory access still requires `threading.Lock` for thread synchronisation, even though disk synchronisation/flush operations via `os.fsync()` and disk I/O are removed).

### Proposed Architecture

```mermaid
flowchart LR
    subgraph Ephemeral Memory (Python In-Memory TTL)
        Store[In-Memory JobStore<br/>_JOBS dict + 1-hour TTL]
        Worker[asyncio.create_task<br/>Report Generation Pipeline]
        Worker -->|update_status| Store
        Poll[GET /api/report-status/{id}] -->|get_status| Store
        Retry[POST /api/retry-report/{id}] -->|load_payload| Store
    end

    subgraph Permanent Persistence (Only where needed)
        CSV[(user_assessments.csv)]
        Sheets[(Google Sheets)]
        PDFs[(backend/generated_reports/*.pdf)]
    end

    Worker -->|saves| PDFs
    Submit[POST /api/submit-answers] -->|appends| CSV
    Submit -->|appends| Sheets
    Submit -->|registers job| Store
    Worker -->|reads payload| Store
```

### Implementation Details:
1. **Replace `report_status_store.py` with an In-Memory Dict:**
   ```python
   # Thread-safe in-memory store with 1-hour TTL
   _JOBS: dict[str, dict[str, Any]] = {}
   _LOCK = threading.Lock()

   def update_status(assessment_id: str, stage: str, status: str = "processing", ...):
       with _LOCK:
           _cleanup_expired()  # Purges records older than 1 hour
           ...
           _JOBS[assessment_id] = doc
   ```
2. **Eliminate Storage Directories:**
   - Remove `backend/data/report_status/`
   - Remove `backend/data/report_payloads/`
3. **Retain Permanent Persistence Exclusively For:**
   - Candidate scores and assessment logs: `backend/data/user_assessments.csv` + Google Sheets.
   - Completed PDF documents: `backend/generated_reports/*.pdf` (for download and email delivery).
4. **Frontend Untouched:**
   - No changes required to `QuizComponent.jsx`, `DedicatedReportGenerationScreen`, or `AssessmentCompletionScreen`. The REST API contracts (`/api/submit-answers`, `/api/report-status/{id}`, `/api/retry-report/{id}`, `/api/submit-email`) remain unchanged.

---

## Conclusion & Verification Artifacts

* **Browser Screenshots Captured (Historical Audit Artifacts):**
  - Active Report Generation Page: `report_generation_active.png` *(historical reference only — not stored under `docs/assets/` in the repository)*
  - Assessment Completion Screen: `assessment_completion_screen.png` *(historical reference only — not stored under `docs/assets/` in the repository)*
* **Historical Verification Status:** All 12 browser verification steps listed in Phase 1 passed during that intermediate Chromium audit session.
* **Decision:** The Dedicated Report Generation page and asynchronous pipeline should be preserved; disk-based JSON accumulation should be transitioned to an in-memory TTL model.

---

## Implementation Outcome — Phase 6.4

Read-only inspection of the current repository confirms that the migration proposed in this audit was implemented (see [developer-handover.md](developer-handover.md) for the full current reference):

- **Asynchronous Background Report Generation:** `backend/app/api/submit_answers.py` executes `run_report_generation_pipeline()` as an in-process `asyncio.create_task()` coroutine so `POST /api/submit-answers` returns without blocking on Gemini or Playwright (ordinary HTTP, CSV, and Google Sheets call overhead still applies).
- **Responsive Frontend Report-Generation UI:** `frontend/src/components/QuizComponent.jsx` mounts `DedicatedReportGenerationScreen`, polls `GET /api/report-status/{assessmentId}` every `1800` ms across the 3-stage progress bar (`33%` → `66%` → `100%`), supports retries via `POST /api/retry-report/{assessmentId}`, and transitions to `AssessmentCompletionScreen` after a 1.2-second celebration delay.
- **Process-Local, Thread-Safe In-Memory Store:** `backend/app/services/report_status_store.py` replaced disk-based JSON files with process-local dictionaries (`_STATUS_STORE`, `_PAYLOAD_STORE`, `_EXPIRES_AT`) and `_ACTIVE_JOBS`, synchronised with `threading.Lock`. Removing disk synchronisation/flush operations (`os.fsync()`) and disk I/O did not eliminate the need for in-memory thread synchronisation.
- **Implemented 2-Hour TTL (vs. Earlier Proposed TTLs):** While this historical audit recommended a **30-minute** retry-payload TTL (Phase 2) and a **1-hour** store TTL (Phase 4), the implemented default is **`DEFAULT_TTL_SECONDS = 7200` (2 hours)** with lazy eviction (`_evict_expired_locked()` on writes and per-key expiry checks on reads; no periodic background cleanup scheduler).
- **Disk-Based Transient State Removed:** Per-assessment JSON storage in `backend/data/report_status/` and `backend/data/report_payloads/` is no longer written by `report_status_store.py`; `backend/tests/test_report_status_endpoints.py` (Test 6) explicitly asserts neither directory exists alongside zero `fontlist*.json` caches in `backend/data/` (and now validates **6 contracts** rather than the 5 noted in the historical audit). Permanent persistence remains in `backend/data/user_assessments.csv`, Google Sheets (non-fatal), and `backend/generated_reports/*.pdf`.
- **Deployment Constraints:** Because status and retry state reside in process-local memory, the current implementation targets **single-worker deployment**. Application restarts clear transient job status and retry payloads (though persisted CSV/Sheets records and already-generated PDFs on disk are retained). Multi-worker or distributed deployments will require an external shared job store and coordinated background-task execution in the future (not currently implemented; no Redis, external task queue, or distributed worker service is present in the repository).

