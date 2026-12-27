# 🧠 PrepVector Cognitive Assessment — Developer Handover & Technical Reference Manual

> **Document Type:** Technical Reference & Developer Handover Document  
> **Document Status:** Phase 6.4 Architecture — Final Developer Handover  
> **Author:** Ritam Sur, PrepVector Intern  
> **Intended Audience:** Manisha Ma'am, Engineering Team, Technical Stakeholders  
> **Platform Version:** Phase 6.4 Architecture — Final Developer Handover  
> **Primary Technology Stack:** React 19, Vite, Tailwind CSS, Python 3.12, FastAPI, Playwright (Chromium), Google Gemini API, Hostinger SMTP

---

## Executive Summary

The **PrepVector Cognitive Assessment** platform is an end-to-end technical evaluation platform designed to assess Data Science candidates across seven core technical domains. The platform delivers a structured evaluation lifecycle:
1. **Candidate Intake:** Client-side candidate registration via controlled modal components.
2. **Runtime Assessment (LLM-Free Sampling Engine):** Dynamic, stratified sampling of a 35-question quiz from a pre-validated 147-question master pool—executing without runtime LLM calls (ordinary HTTP, browser, and rendering overhead still applies).
3. **Scoring & Persistence:** Synchronous grading via the **Clean-70** weighted difficulty model, accompanied by local CSV logging and non-fatal Google Sheets synchronization.
4. **Asynchronous Post-Submission Pipeline:** Low-latency, non-blocking API acknowledgment (observed under 50 ms in local testing; not a production SLA) followed by in-process background Gemini AI skill-gap analysis and Playwright-powered headless Chromium PDF generation (with a legacy HTML/Matplotlib fallback pipeline).
5. **Real-Time Polling & Milestone UI:** A dedicated generation screen tracking progress across a synchronized 3-stage visual timeline (`received` / `analysing` at 33% → `generating` at 66% → `completed` at 100%) backed by a process-local in-memory TTL status store.
6. **Automated Delivery:** Dispatch of the multi-page assessment PDF directly to the candidate's inbox via asynchronous SMTP with implicit TLS encryption.

---

## 1. System Overview & Architectural Principles

### 1.1 Architectural Philosophy & Design Principles

The PrepVector platform was engineered to resolve critical trade-offs inherent in AI-integrated web applications: **evaluative depth versus candidate latency**. Traditional architectures that invoke LLMs dynamically during test generation or block HTTP connections during PDF compilation produce unacceptable latency (15–30 seconds), leading to browser timeouts, UI freezing, and elevated candidate abandonment.

PrepVector resolves these challenges through five core architectural principles:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           CORE ARCHITECTURAL PILLARS                        │
├──────────────────────┬──────────────────────┬───────────────────────────────┤
│ 1. Offline AI Prep   │ 2. Low-Latency Ack   │ 3. Non-Blocking Async Pipeline│
│ Pre-generate &       │ Fast grading, CSV    │ Heavy LLM qualitative review  │
│ validate question    │ logging & HTTP 200   │ and Playwright PDF rendering  │
│ banks offline via    │ return (< 50ms obs.  │ executed in in-process task   │
│ tiered LLM engines.  │ in local testing).   │ via asyncio.create_task().    │
├──────────────────────┴──────────────────────┴───────────────────────────────┤
│ 4. Transient In-Memory Status Tracking: Thread-safe TTL job store (2h)      │
│ 5. Resilient Fallbacks: Offline LLM fallbacks, legacy Playwright fallback,  │
│    and non-blocking Google Sheets synchronization.                          │
└─────────────────────────────────────────────────────────────────────────────┘
```

1. **Decoupled Question Generation:** Question banks are generated, structurally validated, and formatted offline. The candidate-facing application operates against a pre-compiled, static master bank (`question_bank.json`), eliminating runtime LLM generation latency and rate-limit risks during quiz delivery.
2. **Low-Latency Submission Acknowledgment (Local Observation):** When a candidate completes question 35 and clicks submit, the backend computes weighted scores, commits an append-only row to local CSV storage, and returns a low-latency HTTP response (observed under 50 ms in local testing; not a production SLA or guaranteed response time).
3. **Asynchronous Background Processing:** Heavy analytical workloads—specifically prompt construction, Google Gemini API evaluation, and headless browser PDF rendering (plus Matplotlib plotting in the legacy fallback)—run as detached in-process background coroutines managed by the FastAPI event loop (not a separate distributed worker service).
4. **Transient State Isolation:** Real-time job stages (`received`, `analysing`, `generating`, `completed`, `failed`) and submission payloads are maintained in thread-synchronized process-local memory with a lazy Time-To-Live (TTL) eviction policy (2 hours). Disk storage is reserved for permanent business data (assessment logs and compiled PDFs).
5. **Fault-Tolerant Degraded Execution:** Network or credential failures in external third-party services (e.g., Google Sheets API) are logged and isolated; they do not fail or interrupt the candidate's assessment submission.

---

### 1.2 System Architecture Diagram & Component Topology

The system comprises three primary layers: **Frontend Client (React/Vite)**, **FastAPI Application Gateway**, and **External Service Integrations**.

![PrepVector System Architecture](assets/system-architecture.png)

*Figure 1.1: PrepVector End-to-End System Architecture.*

#### Component Interaction Table

| Component | Layer | Primary Responsibility | Key Dependencies |
|:---|:---|:---|:---|
| **Intake & Landing UI** | Frontend (`App.jsx`, `AuthModal.jsx`) | Candidate onboarding, modal state management, start assessment dispatch. | React 19, Tailwind CSS |
| **Assessment Interface** | Frontend (`QuizComponent.jsx`) | 35-question quiz interface, section navigation, answer preservation, Markdown/KaTeX math and formatted code rendering. | `react-markdown`, `remark-math`, `remark-gfm`, `rehype-katex`, `katex`, inline SVGs |
| **Progress & Completion UI**| Frontend (`QuizComponent.jsx`) | Dedicated 3-stage progress screen, 1.8s polling loop, frosted-glass score card display, confetti celebration, email dispatch form. | React Hooks (`useState`, `useRef`, `useEffect`, `useCallback`), `react-confetti` |
| **Application Gateway** | Backend (`main.py`) | Application bootstrap, CORS middleware configuration, router registration (`generate_quiz`, `submit_answers`, `download_report`). | FastAPI, Starlette, `python-dotenv` |
| **Quiz Sampler API** | Backend (`generate_quiz.py`) | Stratified 2-2-1 quota random sampling from master bank; weighted point injection. No runtime LLM calls. | Python standard library `random`, `json` |
| **Submission Controller** | Backend (`submit_answers.py`) | Clean-70 scoring, CSV persistence, in-process background task spawning, status polling, retry endpoints. | `asyncio`, `csv`, `uuid`, `pydantic` |
| **Job Status Store** | Backend (`report_status_store.py`) | Thread-synchronized process-local in-memory status tracking, 2-hour lazy TTL eviction, submission payload retention for retry. | `threading.Lock`, `time` |
| **AI Evaluation Agent** | Backend (`report_writer.py`) | Gemini API integration (primary skill insights & legacy 4-section Markdown), JSON/logo/CSS template injection, Playwright PDF rendering. | `google-genai`, `playwright`, `pydantic` |
| **Report Defaults Config** | Backend (`report_defaults.py`) | Cohort benchmark constants (`DEFAULT_BENCHMARKS`), score color tiers (`get_score_color()`), legacy delta bands (`get_performance_status()`). | Decoupled Python module |
| **Chart Generator** | Backend (`chart_generator.py`) | Programmatic generation of dual-bar comparison chart (used by the **legacy fallback** HTML report; primary template renders its radar chart client-side in JS SVG). | `matplotlib` (Agg backend), `numpy` |
| **Persistence Sync** | Backend (`google_sheets.py`) | Append-only Google Sheets synchronization via service account authentication. | `gspread`, `credentials.json` |
| **Email Delivery Engine** | Backend (`email_service.py`) | Asynchronous PDF report delivery via Hostinger SMTP over implicit TLS (port 465). | `aiosmtplib`, `email.message` |

---

### 1.3 Key Architectural Evolutions (Historical Decisions vs Current Implementation)

Understanding the evolutionary milestones of the codebase ensures that incoming developers do not reintroduce deprecated paradigms or misinterpret historical artifacts:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          ARCHITECTURAL EVOLUTION                            │
├───────────────────────────────┬─────────────────────────────────────────────┤
│ HISTORICAL MILESTONE          │ CURRENT IMPLEMENTATION                      │
├───────────────────────────────┼─────────────────────────────────────────────┤
│ MongoDB Database (Phase 1–5)  │ Completely Removed (Phase 5.5). App relies  │
│ Stored user data and dynamic  │ on question_bank.json, user_assessments.csv │
│ question collections in Mongo.│ and Google Sheets sync. No DB server.       │
├───────────────────────────────┼─────────────────────────────────────────────┤
│ Runtime LLM Quiz Generation   │ Stratified Sampling from Static JSON.       │
│ Quiz was generated live via   │ 147 questions pre-validated offline; no     │
│ Gemini, causing 10–20s delay. │ runtime LLM calls (< 10ms local obs.).      │
├───────────────────────────────┼─────────────────────────────────────────────┤
│ Synchronous Submit Request    │ In-Process Background Task.                 │
│ POST /api/submit-answers held │ Low-latency HTTP 200 (< 50ms local obs.).   │
│ connection open for 25s+.     │ Gemini & Playwright run asynchronously.     │
├───────────────────────────────┼─────────────────────────────────────────────┤
│ Disk JSON Status Accumulation │ Thread-Synchronized In-Memory TTL Store.    │
│ Saved report_status/{id}.json │ Replaced with process-local dict + 2h TTL.  │
│ and payloads indefinitely.    │ No per-job disk files; lazy TTL eviction.   │
├───────────────────────────────┼─────────────────────────────────────────────┤
│ Legacy ReportLab / download.py│ Playwright Chromium PDF + SMTP Email.       │
│ Direct browser download via   │ Self-contained HTML/JS template rendered;   │
│ earlier PDF generator.        │ PDF attached and emailed to inbox.          │
├───────────────────────────────┼─────────────────────────────────────────────┤
│ Single Monolithic quiz_master │ Modular Specialized Micro-Routers.          │
│ All logic in quiz_master.py.  │ Decoupled into generate_quiz, submit_answers│
│                               │ and report_writer.                          │
└───────────────────────────────┴─────────────────────────────────────────────┘
```

1. **Phase 5.5 — Elimination of MongoDB:** Earlier iterations utilized MongoDB for candidate registration, quiz session tracking, and report storage. This introduced deployment friction, database connection timeouts, and unnecessary infrastructure overhead. In Phase 5.5, MongoDB was completely removed. The platform now operates without database server dependencies, utilizing `backend/data/question_bank.json` for questions, `backend/data/user_assessments.csv` for audit logging, and Google Sheets for administrative synchronization.
2. **Phase 6.0 — Transition to Stratified Sampling:** Generating questions on demand via LLMs resulted in unpredictable question quality, prompt injection vulnerabilities, and severe latency. The platform transitioned to an offline-generated, schema-validated master question bank with runtime stratified sampling (no runtime LLM calls).
3. **Phase 6.2 — Asynchronous Processing & Dedicated Report Generation:** The initial submission handler held the HTTP socket open while awaiting Gemini text generation (~10s) and PDF compilation (~8s). The system was overhauled to return a low-latency submission acknowledgment (observed under 50 ms in local testing; not a guaranteed SLA), route candidates to a branded generation screen, and execute the workflow via an in-process asynchronous background task.
4. **Phase 6.4 — Memory-First Job Store:** Early background tracking wrote status and payload JSON files to disk (`backend/data/report_status/` and `backend/data/report_payloads/`). This caused filesystem clutter, lock contention, and zombie files upon server restarts. These directories were eliminated and replaced by `report_status_store.py`, a process-local in-memory dictionary protected by `threading.Lock` with a 2-hour lazy-eviction TTL (detailed in [Section 4.4](#44-thread-safe-in-memory-status--payload-store-report_status_storepy)).
5. **Current Delivery Model:** The candidate-facing workflow dispatches the completed assessment PDF directly to the candidate's email address as a binary attachment via Hostinger SMTP. `download_report.py` is retained in the backend and registered in `main.py` exclusively as a secondary direct streaming endpoint (`GET /api/download-report/{filename}`) for diagnostic and fallback access; direct browser download buttons are intentionally omitted from the candidate user interface.

---

## 2. Assessment Curriculum & Question Bank Architecture

### 2.1 Curriculum Structure & Domain Distribution

The assessment curriculum evaluates seven fundamental Data Science competency domains. Each domain contains exactly **21 pre-generated questions**, structured into three discrete difficulty levels:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                 MASTER QUESTION BANK: 147 QUESTIONS TOTAL                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                               7 DOMAINS                                     │
│  [1] SQL                  [2] Python             [3] Pandas                 │
│  [4] Data Visualization   [5] Applied Statistics [6] Machine Learning       │
│  [7] A/B Testing                                                            │
├─────────────────────────────────────────────────────────────────────────────┤
│                        DIFFICULTY TIERS PER DOMAIN                          │
│     • Easy:     8 questions (Fundamental concepts, syntax, direct recall)   │
│     • Moderate: 8 questions (Multi-step logic, data transformations)       │
│     • Advanced: 5 questions (Complex edge cases, optimization, architecture)│
│     Total per domain: 8 + 8 + 5 = 21 questions                              │
│     Grand Total across 7 domains: 21 × 7 = 147 questions                    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

### 2.2 Question Bank Data Model (`question_bank.json`)

The master question pool resides at `backend/data/question_bank.json`. It is structured with a root `meta` block detailing generation provenance, followed by a nested `sections` dictionary organized by domain name and difficulty tier.

```json
{
  "meta": {
    "generated_at": "2026-06-22T21:22:48Z",
    "tier1_model": "gemini-3.5-flash",
    "tier2_model": "gemini-2.5-flash",
    "tier3_model": "gemini-2.5-flash-lite",
    "tier4_model": "llama-3.3-70b-versatile",
    "sections": [
      "SQL",
      "Python",
      "Pandas",
      "Data Visualization",
      "Applied Statistics",
      "Machine Learning",
      "A/B Testing"
    ],
    "difficulty_targets": {
      "Easy": 8,
      "Moderate": 8,
      "Advanced": 5
    },
    "total_q_expected": 147,
    "total_questions": 147
  },
  "sections": {
    "SQL": {
      "Easy": [
        {
          "id": "sql_easy_q1",
          "difficulty": "Easy",
          "text": "Consider a table named `users` with columns `user_id`, `username`, and `email`.\n\nWhich SQL query correctly retrieves all columns for all records in the table?",
          "options": [
            "SELECT user_id, username, email FROM users;",
            "SELECT * FROM users;",
            "GET ALL FROM users;",
            "EXTRACT * FROM users;"
          ],
          "correct_answer": "SELECT * FROM users;",
          "explanation": "The `SELECT *` statement is used to retrieve all columns from a table. While listing column names explicitly is also valid, `SELECT *` is the universal SQL syntax for selecting all fields.",
          "image_path": null
        }
      ],
      "Moderate": [ ... ],
      "Advanced": [ ... ]
    },
    "Data Visualization": {
      "Easy": [
        {
          "id": "data_visualization_easy_q3",
          "difficulty": "Easy",
          "text": "Examine the confusion matrix displayed below for a binary classification problem.\n\nHow many False Positives (FP) were predicted by the model?",
          "options": [
            "10",
            "5",
            "50",
            "35"
          ],
          "correct_answer": "10",
          "explanation": "In standard confusion matrix convention where rows represent actual classes (Actual 0, Actual 1) and columns represent predicted classes (Predicted 0, Predicted 1), False Positives represent instances where Actual is 0 but Predicted is 1. Cell (0, 1) indicates exactly 10 False Positives.",
          "image_path": "dataviz_easy_q3_confusion_matrix.png"
        }
      ]
    }
  }
}
```

#### Field Specifications

| Property | Type | Nullable | Description |
|:---|:---|:---:|:---|
| `id` | `string` | No | Deterministic unique identifier formatted as `{section_slug}_{difficulty_slug}_q{n}` (e.g., `machine_learning_moderate_q6`). |
| `difficulty` | `string` | No | Strict tier: `"Easy"`, `"Moderate"`, or `"Advanced"`. |
| `text` | `string` | No | Markdown-formatted question text. Supports KaTeX mathematical formulas (`$...$`, `$$...$$`) and fenced code blocks. |
| `options` | `list[str]` | No | Array of exactly four unique answer choices. |
| `correct_answer`| `string` | No | Exact character match with one of the entries in `options`. |
| `explanation` | `string` | No | Pedagogical explanation justifying the correct option and analyzing common distractors. |
| `image_path` | `string` | Yes | Filename of associated plot located in `frontend/public/images/`. `null` for text-only questions. |

---

### 2.3 Offline Question Bank Construction Pipeline (`build_question_bank.py`)

The question bank is generated and updated offline via `backend/scripts/build_question_bank.py`. Because generative AI APIs impose rate limits and token ceilings, the script is engineered for **incremental domain regeneration** without destroying existing pools.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                 QUESTION BANK GENERATION PIPELINE FLOW                      │
├─────────────────────────────────────────────────────────────────────────────┤
│ 1. Developer uncomments domain in SECTIONS list & removes from              │
│    LOCKED_SECTIONS safety set.                                              │
│ 2. Dynamic Prompt Assembly: Domain rules, difficulty rubrics & schemas.     │
│ 3. Multi-Tier AI Generation:                                                │
│    • Tier 1: Gemini 3.5 Flash (Up to 3 attempts)                            │
│    • Tier 2: Gemini 2.5 Flash (Fallback, up to 3 attempts)                  │
│    • Tier 3: Gemini 2.5 Flash-Lite (Fallback, up to 2 attempts)             │
│    • Tier 4: Groq Llama 3.3 70B (Ultimate external fallback)                │
│ 4. Validation Engine (validate_batch): Pydantic + 9 structural rules.       │
│ 5. Safe Merge: Updates targeted domain in question_bank.json.               │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### Multi-Tier LLM Fallback Sequence

```python
GEMINI_MODELS: list[tuple[str, str]] = [
    ("gemini-3.5-flash",      "Tier-1 Primary   · Gemini 3.5 Flash"),
    ("gemini-2.5-flash",      "Tier-2 Fallback  · Gemini 2.5 Flash"),
    ("gemini-2.5-flash-lite", "Tier-3 Fallback  · Gemini 2.5 Flash-Lite"),
]
GROQ_MODEL: str = "llama-3.3-70b-versatile"
```

1. **Tier 1 (Gemini 3.5 Flash):** Handles complex reasoning, SQL syntax, and Pandas data manipulations.
2. **Tier 2 (Gemini 2.5 Flash):** First fallback when primary tier encounters rate-limiting (HTTP 429) or quota exhaustion.
3. **Tier 3 (Gemini 2.5 Flash-Lite):** Ultra-fast lightweight model utilized if upstream Google infrastructure experiences elevated latency.
4. **Tier 4 (Groq Llama 3.3 70B Versatile):** Complete cross-vendor redundancy. Invoked via `groq.Groq` client if Google Cloud services are unavailable.

> [!NOTE]
> `GROQ_API_KEY` is utilized strictly within this offline CLI generator as an external redundancy tier during question bank compilation. It is not loaded, required, or accessed by the runtime FastAPI application or candidate-facing endpoints.

#### Incremental Safety Locking

To prevent catastrophic loss of human-audited question pools, `build_question_bank.py` enforces a `LOCKED_SECTIONS` barrier:

```python
LOCKED_SECTIONS: set[str] = {
    "SQL",
    "Python",
    "Pandas",
    "Data Visualization",
    "Applied Statistics",
    "Machine Learning",
    "A/B Testing",
}
```

To regenerate a specific section (e.g., `A/B Testing`), the developer must explicitly remove `"A/B Testing"` from `LOCKED_SECTIONS` and uncomment it in the `SECTIONS` list. When execution finishes, the script merges the newly validated questions into the existing JSON, preserving all other sections untouched.

---

### 2.4 Pydantic Schemas & The Custom Multi-Rule Validation Engine

LLMs frequently generate malformed JSON, prompt leakage, duplicate options, or unbalanced code tags. `build_question_bank.py` enforces a rigorous two-stage validation filter:

#### 1. Pydantic Structural Validation
```python
class Question(BaseModel):
    id: str = Field(..., description="Unique question ID")
    difficulty: str = Field(..., description="Easy, Moderate, or Advanced")
    text: str = Field(..., description="Question statement in markdown")
    options: list[str] = Field(..., min_length=4, max_length=4)
    correct_answer: str = Field(..., description="Exact match to one option")
    explanation: str = Field(..., description="Explanation of correct answer")
    image_path: Optional[str] = Field(None, description="Visual reference filename")

class QuestionBatch(BaseModel):
    section_name: str
    difficulty: str
    questions: list[Question]
```

#### 2. Custom Business-Logic Validation (`validate_batch()`)
Beyond schema types, `validate_batch()` applies nine deterministic integrity checks:
- **Target Count Enforcement:** Confirms that the batch contains exactly the required quota (8 for Easy/Moderate, 5 for Advanced).
- **ID Determinism:** Enforces regex pattern `^[a-z_]+_(easy|moderate|advanced)_q\d+$` and asserts unique IDs across the entire bank.
- **Option Uniqueness:** Verifies `len(set(q.options)) == 4`, discarding batches where choices duplicate.
- **Answer Integrity:** Asserts that `q.correct_answer in q.options`.
- **Anti-Prompt Leakage:** Rejects batches containing meta-dialogue, greeting phrases ("Here is your quiz", "Sure!"), or internal instructions.
- **Markdown Code Fence Integrity:** Verifies balanced triple-backtick fences (` ``` `), ensuring code blocks specify valid language tags (`python`, `sql`, `json`) and contain non-empty bodies.
- **LaTeX Math Isolation:** Prevents mathematical symbols from corrupting inside code fences; ensures formulas use proper KaTeX delimiters (`$...$`).
- **Visual Asset Verification:** Validates that if `image_path` is populated, the filename references an existing script generator mapping.

---

### 2.5 Deterministic Offline Image Generation (`generate_images.py`)

Visual questions (e.g., interpreting ROC curves, residual plots, scree plots, confusion matrices) must be factually accurate. Generative AI tools (e.g., DALL-E, Imagen) frequently invent nonsensical coordinates, misspelled axis labels, or mathematically impossible curves.

PrepVector uses deterministic offline rendering to produce consistent mathematical visualisations while eliminating runtime chart-generation overhead using **Matplotlib** and **NumPy** via `backend/scripts/generate_images.py`.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                 OFFLINE MATPLOTLIB IMAGE GENERATION                         │
├─────────────────────────────────────────────────────────────────────────────┤
│ 1. Script maps question ID (e.g. machine_learning_moderate_q8) to a         │
│    deterministic rendering function (generate_pca_scree_plot).              │
│ 2. Plot configured with PrepVector Brand Identity Tokens (Navy,             │
│    Brand Orange, Crisp White Canvas, Clean Gridlines).                      │
│ 3. Saved as high-resolution PNG (150 DPI) into frontend/public/images/.     │
│ 4. React frontend loads /images/{image_path} statically (no runtime         │
│    chart-generation overhead).                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### Design Token Palette

Plots are rendered using design tokens matching the PrepVector UI:

```python
COLOR_BG_CANVAS = '#F6F6F2'      # Figure background (warm off-white)
COLOR_BG_AXES   = '#FFFFFF'      # Plot surface (crisp white)
COLOR_HEADING   = '#253860'      # Headings (PrepVector deep navy)
COLOR_AXIS_TEXT = '#1E2433'      # Axis titles and labels
COLOR_TICK_TEXT = '#6B7280'      # Tick labels
COLOR_BORDER    = '#E2E2DA'      # Spines, dividers
COLOR_GRID      = '#ECECE5'      # Subtle gridlines
COLOR_ORANGE    = '#E0662A'      # Brand orange accent
COLOR_BLUE      = '#3B82F6'      # Primary data series
COLOR_GREEN     = '#10B981'      # Positive / target series
COLOR_RED       = '#EF4444'      # Diagnostic / error series
```

#### Generated Image Inventory

The script generates 17 production figures directly into `frontend/public/images/`:

| Output Filename | Chart Type | Domain | Target Question ID |
|:---|:---|:---|:---|
| `dataviz_easy_q3_confusion_matrix.png` | 2x2 Confusion Matrix | Data Visualization | `data_visualization_easy_q3` |
| `dataviz_easy_q5_boxplot.png` | Multi-group Boxplot | Data Visualization | `data_visualization_easy_q5` |
| `data_visualization_moderate_q1_residual_plot.png` | Residual Plot | Data Visualization | `data_visualization_moderate_q1` |
| `data_visualization_moderate_q4_calibration_curve.png` | Calibration Curve | Data Visualization | `data_visualization_moderate_q4` |
| `data_visualization_advanced_q1_calibration_curve.png` | Advanced Calibration | Data Visualization | `data_visualization_advanced_q1` |
| `data_visualization_advanced_q3_colormap_comparison.png` | Colormap Diagnostic | Data Visualization | `data_visualization_advanced_q3` |
| `heteroscedasticity_residual_plot.png` | Heteroscedastic Funnel | Applied Statistics | `applied_statistics_easy_q4` |
| `right_skewed_density_plot.png` | Skewed Density Distribution | Applied Statistics | `applied_statistics_easy_q8` |
| `heteroscedasticity_residuals.png` | Residual Variance | Applied Statistics | `applied_statistics_moderate_q1` |
| `qq_plot_heavy_tails.png` | Q-Q Plot with S-shape | Applied Statistics | `applied_statistics_moderate_q4` |
| `residual_heteroscedasticity.png` | Non-constant Variance | Applied Statistics | `applied_statistics_advanced_q1` |
| `confusion_matrix_example.png` | Multi-class Heatmap | Machine Learning | `machine_learning_easy_q5` |
| `roc_curve_comparison.png` | Multi-model ROC / AUC | Machine Learning | `machine_learning_easy_q7` |
| `learning_curves_high_bias.png` | High Bias Learning Curves | Machine Learning | `machine_learning_moderate_q6` |
| `pca_scree_plot.png` | Scree Plot with Elbow | Machine Learning | `machine_learning_moderate_q8` |
| `calibration_plot_example.png` | Reliability Diagram | Machine Learning | `machine_learning_advanced_q2` |
| `shap_summary_plot.png` | Beeswarm SHAP Plot | Machine Learning | `machine_learning_advanced_q3` |

---

## 3. Runtime Assessment Engine & Scoring Framework

### 3.1 "Clean-70" Stratified Sampling Engine (`generate_quiz.py`)

When the candidate launches the assessment, `POST /api/generate-quiz` is invoked. Instead of making an LLM call, `generate_quiz.py` executes an in-memory stratified random sample from `question_bank.json` (no runtime LLM calls; sub-10ms observed in local testing).

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       CLEAN-70 STRATIFIED SAMPLER                           │
├─────────────────────────────────────────────────────────────────────────────┤
│ From Master Bank (147 questions), sample exactly 35 questions:              │
│                                                                             │
│   FOR EACH OF THE 7 DOMAINS:                                                │
│     • Draw 2 Easy questions     (1 point each  = 2 pts)                     │
│     • Draw 2 Moderate questions (2 points each = 4 pts)                     │
│     • Draw 1 Advanced question  (4 points each = 4 pts)                     │
│     Section Total: 5 questions, 10 points max                               │
│                                                                             │
│   TOTAL QUIZ: 7 sections × 5 questions = 35 questions                       │
│   TOTAL SCORE: 7 sections × 10 points = 70 points maximum                   │
└─────────────────────────────────────────────────────────────────────────────┘
```

```python
_POINTS_MAP: dict[str, int] = {
    "Easy":     1,
    "Moderate": 2,
    "Advanced": 4,
}

_DIFFICULTY_QUOTA: dict[str, int] = {
    "Easy":     2,
    "Moderate": 2,
    "Advanced": 1,
}
```

The sampler injects the integer `points` field into each question object dynamically at request time, preserving the master question bank immutability.

---

### 3.2 Difficulty Distribution & Progressive Confidence Ordering

To prevent cognitive fatigue and build candidate confidence, questions within each section are served in **strict ascending difficulty order**:

```
Question 1: Easy     (1 pt)  ──┐
Question 2: Easy     (1 pt)  ──┼── Warm-up & core knowledge recall
Question 3: Moderate (2 pts) ──┐
Question 4: Moderate (2 pts) ──┼── Multi-step reasoning & practical syntax
Question 5: Advanced (4 pts) ──┴── High-complexity production scenarios
```

```python
easy_questions = sampled_by_difficulty.get("Easy", [])
moderate_questions = sampled_by_difficulty.get("Moderate", [])
advanced_questions = sampled_by_difficulty.get("Advanced", [])

ordered_questions = (
    easy_questions +
    moderate_questions +
    advanced_questions
)
```

Candidates are never confronted with an Advanced question at the start of a section.

---

### 3.3 Scoring Mechanics, Weighting Matrix & Qualification Bands

Scoring is evaluated across two dimensions: **Weighted Points (0–70)** and **Raw Accuracy (0–35)**.

#### Mathematical Formulation

$$\text{Section Score} = \sum_{i=1}^{5} (\text{is\_correct}_i \times \text{points}_i) \quad \text{where } \text{points} \in \{1, 2, 4\}$$

$$\text{Total Score} = \sum_{s=1}^{7} \text{Section Score}_s \quad (\text{Max } = 70)$$

$$\text{Success Rate (\%)} = \left(\frac{\text{Total Score}}{70}\right) \times 100$$

#### Performance Evaluation Bands

| Band Name | Success Rate (%) | Weighted Score | Business Status | Frontend Tier |
|:---|:---:|:---:|:---:|:---|
| **Exceptional / Senior** | $\ge 75.0\%$ | $53 - 70$ | Qualified | `Excellent Work!` (Green) |
| **Proficient / Mid-Level** | $60.0\% - 74.9\%$ | $42 - 52$ | Qualified | `Great Effort!` (Blue) |
| **Developing / Junior** | $50.0\% - 59.9\%$ | $35 - 41$ | Not Qualified | `Great Effort!` (Blue) |
| **Foundational** | $< 50.0\%$ | $0 - 34$ | Not Qualified | `Keep Practicing` (Amber) |

*The formal qualification threshold is set at **60.0%** (minimum 42 weighted points out of 70).*

---

### 3.4 Sampling Verification Script (`_smoke_test_sampler.py`)

`backend/scripts/_smoke_test_sampler.py` provides a quick single-run sanity check for the 2-2-1 stratified sampler and Clean-70 scoring model (run from `backend/`). It draws one quiz sample and verifies:
- 7/7 sections and 35/35 total questions selected.
- Exactly 5 questions per section with 2 Easy, 2 Moderate, and 1 Advanced.
- Slot index `[0]` is an `Easy` anchor question (note: this standalone script mirrors an earlier confidence-anchor variant that shuffles the remaining 4 questions, whereas `generate_quiz.py` currently serves strict ascending order: Easy, Easy, Moderate, Moderate, Advanced).
- Point values correspond to Easy=1, Moderate=2, and Advanced=4.
- Maximum possible achievable score equals 70.

---

## 4. Backend Services & API Specifications

### 4.1 Application Initialization & Middleware (`main.py`)

The backend entry point `backend/app/main.py` initializes the FastAPI application.

```python
app = FastAPI(title="Cognitive Career Assessment API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(generate_quiz.router, prefix="/api")
app.include_router(submit_answers.router, prefix="/api")
app.include_router(download_report.router, prefix="/api")
```

- **CORS Policy:** Explicitly allows the Vite development origin (`http://localhost:5173`) with credential forwarding (`allow_credentials=True`). Update `allow_origins` for any non-local deployment origin.
- **Zero Lifespan Database Dependencies:** No database pools or persistent sessions are initialized during startup.

---

### 4.2 REST API Specification & Route Reference Table

| HTTP Method | Route | Request Body | Response Body | Status Codes | Description |
|:---|:---|:---|:---|:---:|:---|
| `POST` | `/api/generate-quiz` | None | `AssessmentQuiz` JSON | `200`, `503` | Samples 35-question quiz from `question_bank.json` (no runtime LLM calls; sub-10ms observed in local testing). |
| `POST` | `/api/submit-answers` | `QuizSubmission` JSON | `SubmitResponse` JSON | `200`, `422` | Grades assessment, logs to CSV & Sheets, stores payload, returns low-latency response (`< 50ms` observed in local testing; not a guaranteed SLA). Spawns in-process background task. |
| `GET` | `/api/report-status/{id}` | None | `JobStatus` JSON | `200`, `404` | Returns real-time stage (`received`, `analysing`, `generating`, `completed`, `failed`). |
| `POST` | `/api/retry-report/{id}` | None | `RetryResponse` JSON | `200`, `404` | Re-queues generation pipeline using cached payload in `report_status_store`. |
| `POST` | `/api/submit-email` | `EmailPayload` JSON | `EmailResult` JSON | `200`, `404`, `500` | Updates candidate email in CSV/Sheets, dispatches PDF via Hostinger SMTP. |
| `GET` | `/api/download-report/{filename}`| None | Binary PDF Stream | `200`, `400`, `403`, `404` | Secondary backend streaming endpoint for compiled PDF files (validates filename format and path traversal). |
| `GET` | `/` | None | `{"message": "..."}` | `200` | Health-check endpoint returning `{"message": "Welcome to the Cognitive Career Assessment API. The backend is running."}`. |

---

### 4.3 Answer Submission & Post-Assessment Orchestration (`submit_answers.py`)

`submit_answers.py` orchestrates the post-assessment lifecycle:

```python
@router.post("/submit-answers")
async def submit_answers_endpoint(submission: QuizSubmission):
    # 1. Generate unique timestamped assessment ID
    assessment_id = datetime.now().strftime("%Y%m%d_%H%M%S_") + uuid.uuid4().hex[:6]

    # 2. Persist to CSV and attempt non-fatal Google Sheets append
    row = _build_csv_row(submission, assessment_id)
    _append_to_csv(row)
    try:
        await asyncio.to_thread(append_assessment_row, row, _CSV_HEADERS)
    except Exception as exc:
        print(f"[submit_answers] ** Google Sheets logging failed (non-fatal): {exc}")

    # 3. Cache submission payload for potential retries (2-hour TTL)
    submission_data = submission.model_dump()
    save_payload(assessment_id, submission_data)

    # 4. Initialize in-memory status to 'received'
    update_status(
        assessment_id=assessment_id,
        stage="received",
        status="processing",
        message="Your responses have been securely processed.",
    )

    # 5. Launch non-blocking in-process background task
    asyncio.create_task(run_report_generation_pipeline(assessment_id, submission_data))

    # 6. Low-latency response to client (< 50ms observed in local testing; not a guaranteed SLA)
    return {
        "assessment_id": assessment_id,
        "status": "processing",
        "stage": "received",
        "message": "Assessment responses received and securely processed.",
    }
```

#### In-Process Background Task Lifecycle (`run_report_generation_pipeline`)

> [!NOTE]
> `run_report_generation_pipeline()` runs as an in-process `asyncio.create_task()` coroutine within the FastAPI application process—not as an independently deployed background-worker service.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│            IN-PROCESS BACKGROUND TASK LIFECYCLE (submit_answers.py)         │
├─────────────────────────────────────────────────────────────────────────────┤
│ 1. register_job(assessment_id) -> Prevents duplicate concurrent execution.  │
│ 2. STAGE 1: 'received' -> Initialized upon submission acknowledgement.      │
│ 3. STAGE 2: 'analysing'                                                     │
│    • Extract section scores, weighted total, and wrong answers.             │
│    • Invoke build_report_data() -> deterministic classification +           │
│      generate_skill_insights() via Gemini API (no Groq fallback at runtime).│
│ 4. STAGE 3: 'generating' (Two-Tier Playwright PDF Generation Pipeline)      │
│    • Attempt 1 (Primary): Inject reportData JSON, logo & print CSS into     │
│      report_reference/skill_assessment_report_template.html & render via    │
│      headless Playwright Chromium in thread pool (asyncio.to_thread).       │
│    • Verify output file existence and non-trivial size (> 1000 bytes).      │
│    • Attempt 2 (Fallback): If Primary fails, invoke 4-section Markdown      │
│      evaluation (generate_evaluation_report) + legacy Playwright renderer   │
│      (generate_pdf_report, embedding Base64 chart via chart_generator.py).  │
│ 5. STAGE 4: 'completed' or 'failed'                                        │
│    • If PDF generated: update_status('completed', download_url=...).        │
│    • If both tiers fail: update_status('failed', error=...).                │
│ 6. FINALLY: deregister_job(assessment_id) -> Clears active job registry.    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

### 4.4 Thread-Safe In-Memory Status & Payload Store (`report_status_store.py`)

`report_status_store.py` manages transient job states in process-local memory, eliminating per-assessment disk writes while providing thread synchronization via `threading.Lock`:

```python
_LOCK = threading.Lock()
_STATUS_STORE: dict[str, dict[str, Any]] = {}
_PAYLOAD_STORE: dict[str, dict[str, Any]] = {}
_EXPIRES_AT: dict[str, float] = {}
_ACTIVE_JOBS: set[str] = set()
```

#### Core Functions

1. **`register_job(assessment_id: str) -> bool`:** Adds `assessment_id` to `_ACTIVE_JOBS`. Returns `False` if job is already running, preventing duplicate concurrent processing.
2. **`save_payload(assessment_id: str, payload: dict, ttl_seconds: int = 7200)`:** Calls `_evict_expired_locked()`, caches the full submission dictionary in memory, and sets an expiration timestamp (`now + 7200s`, minimum 60s).
3. **`load_payload(assessment_id: str) -> Optional[dict]`:** Checks whether the requested key has expired (evicting it if so) and returns a copy of the cached payload for retry execution.
4. **`update_status(assessment_id, stage, status, message, ...)`:** Thread-safely calls `_evict_expired_locked()`, records stage transitions, and refreshes the entry's TTL.
5. **`get_status(assessment_id: str) -> Optional[dict]`:** Checks expiry for the requested key (evicting it if expired) and returns a copy of the status document, or `None` if unknown/expired.
6. **`_evict_expired_locked(now: float)`:** Sweeps expired records (`exp <= now`) lazily during write operations (`save_payload()` and `update_status()`). There is **no** periodic background cleanup scheduler.

#### Operational Constraints & Deployment Implications

- **Process-Local Memory (Single-Worker Target):** Report status and retry payloads live exclusively in the Python process's memory. The current architecture targets single-worker deployment.
- **No Cross-Worker State Sharing:** Multiple Uvicorn/Gunicorn worker processes or horizontally scaled instances do not share `_STATUS_STORE`, `_PAYLOAD_STORE`, or `_ACTIVE_JOBS`. Session affinity alone does not resolve worker-level state isolation across restarts or uncoordinated in-process background tasks.
- **Impact of Application Restarts:** Restarting the server clears all transient job statuses and cached retry payloads (causing `GET /api/report-status/{id}` and `POST /api/retry-report/{id}` for pre-restart jobs to return `404`). Persisted assessment records (`backend/data/user_assessments.csv`, Google Sheets) and already-compiled PDFs on disk (`backend/generated_reports/`) are **not** lost on restart.
- **Scaling Beyond Single Worker:** Multi-worker or multi-instance deployments require an external shared job store and coordinated background-task execution (for example, Redis as a potential future enhancement—not currently implemented).

---

### 4.5 AI Evaluation & Playwright PDF Rendering Engine (`report_writer.py`)

`report_writer.py` handles qualitative candidate evaluation and PDF compilation. It uses `google-genai`, `playwright`, and `pydantic` (it does **not** use Jinja2).

#### 1. Primary Qualitative Evaluation (`generate_skill_insights`)
Called by `build_report_data()` during the primary pipeline. Uses Gemini structured JSON output validated by the Pydantic schema `SkillInsightsResponse`:
- **Inputs:** Post-classification data only (`key`, `name`, `delta`, `bucket`)—never raw scores or benchmarks.
- **Outputs:** One concise sentence (≤ 30 words) per assessed skill domain (7 total), with graceful partial/empty dict return on failure.
- **Model Fallback Chain:** `gemini-2.5-flash` → `gemini-2.5-flash-lite` → `gemini-2.0-flash` (**Gemini only**; Groq is not used at runtime).

#### 2. Legacy Fallback Qualitative Evaluation (`generate_evaluation_report`)
Invoked only if the primary HTML/JS template PDF pipeline fails:
- **Length Constraint:** Under 400 words total.
- **Structure Enforcement:** Exactly four mandatory Markdown sections:
  1. `## Executive Summary`
  2. `## Key Strengths`
  3. `## Top Blind Spots`
  4. `## Actionable Learning Resources`
- **Model Fallback Chain:** `gemini-3.5-flash` → `gemini-2.5-flash` → `gemini-2.5-flash-lite` (**Gemini only**; Groq is not used at runtime).

#### 3. Playwright Headless PDF Rendering (`generate_new_playwright_pdf_async`)
Rather than using a Jinja2 template engine or low-level canvas libraries, `report_writer.py` processes `report_reference/skill_assessment_report_template.html` via custom string/regex helpers and renders it using headless **Playwright Chromium**:
- `_inject_logo()`: Regex-replaces the template's hardcoded Base64 logo assignment (`document.getElementById("logo-img").src = "data:...";`) if `backend/assets/prepvector_logo.png` is present.
- `_inject_report_data()`: Uses a brace-counting parser to replace `const reportData = {...};` with JSON-serialized `report_data`.
- `_add_print_css()`: Injects `@page` and `@media print` overrides before `</head>`.
- Waits for client-side JavaScript to complete rendering (`#radar-mount svg`, `#roadmap-mount tr`, `#calendar-rows tr`).
- Wrapped in `asyncio.to_thread` to keep Chromium subprocess execution off the async event loop (required on Windows ProactorEventLoop):

```python
async def generate_new_playwright_pdf_async(*args, **kwargs) -> str:
    return await asyncio.to_thread(generate_new_playwright_pdf, *args, **kwargs)
```

#### 4. Two-Tier Resilient PDF Generation Pipeline

To improve report-generation resilience against transient browser or rendering failures (without guaranteeing success under every failure condition), `submit_answers.py` implements a two-tier generation pipeline:

1. **Tier 1 (Primary Pipeline — Self-Contained HTML/JS Template via Playwright Chromium):**
   - Processes `report_reference/skill_assessment_report_template.html` using JSON/logo/CSS injection and renders it with headless Playwright Chromium.
   - Outputs the compiled PDF into `backend/generated_reports/{Candidate}_Self-Assessment_Report.pdf`.
   - Verifies file existence and non-trivial byte size (`st_size > 1000` bytes).
2. **Tier 2 (Secondary Fallback — Legacy Inline HTML via Playwright Chromium):**
   - Triggered if the primary pipeline throws an exception or fails to produce a valid PDF (`st_size <= 1000`).
   - Calls `generate_evaluation_report()` (4-section Markdown) and `generate_pdf_report()`, which is a backwards-compatible wrapper around `generate_playwright_pdf_report_async()`. That renderer constructs inline HTML via `_build_html_report()` (embedding the Base64 Matplotlib chart from `chart_generator.py`) and compiles the PDF using **Playwright Chromium**.
   - If successful (`st_size > 1000`), marks job stage as `completed` with the fallback PDF path.
3. **Failure Isolation & Retry State:**
   - If both tiers fail, updates job status to `failed` with a diagnostic error message.
   - The submission payload remains cached in `report_status_store.py` (2-hour TTL), allowing retry via `POST /api/retry-report/{assessment_id}` without retaking the quiz.
4. **Separation of Generation and Delivery:**
   - Report generation and email delivery are separate operational concerns. Marking a job `completed` confirms that a valid PDF exists on disk; email delivery occurs separately when the candidate invokes `POST /api/submit-email`.

---

### 4.6 Reporting Configuration & Cohort Benchmarks (`report_defaults.py`)

Tunable benchmarks, bar chart color tiers, and legacy delta rules are defined in `backend/app/config/report_defaults.py`:

```python
DEFAULT_BENCHMARKS: dict[str, float] = {
    "SQL":                  6.8,
    "Python":               6.2,
    "Pandas":               5.8,
    "Data Visualization":   6.0,
    "Applied Statistics":   5.5,
    "Machine Learning":     5.2,
    "A/B Testing":          6.4,
}
```

#### Consumption Scope Across Renderers
- **`DEFAULT_BENCHMARKS`:** Consumed by both the primary `build_report_data()` function and the legacy fallback `_build_benchmark_table()`.
- **`COLOR_TIERS` / `get_score_color()`:** Consumed by `chart_generator.py` in Candidate-Only mode (legacy fallback only).
- **`get_performance_status()`:** Consumed **only** by the legacy fallback `_build_benchmark_table()`. The primary pipeline uses its own `_classify(delta)` (±1.0 threshold: `growth` / `developing` / `strength`) and `_trend_arrow(delta)` (±0.4 threshold) defined directly inside `report_writer.py`.

#### Legacy Performance Delta Thresholds (`get_performance_status`)

$$\Delta = \text{Candidate Score} - \text{Benchmark Score}$$

| Condition | Performance Label | Hex Color | Interpretation |
|:---|:---|:---:|:---|
| $\Delta > +2.0$ | `Excellent` | `#16A34A` | Significant mastery over industry cohort. |
| $\Delta \ge 0.0$ | `Above Avg` | `#2563EB` | Proficient; exceeds peer average. |
| $\Delta \ge -2.0$ | `On Track` | `#64748B` | Meets foundational industry standard. |
| $\Delta \ge -4.0$ | `Needs Work` | `#D97706` | Measurable deficit requiring structured study. |
| $\Delta < -4.0$ | `Critical Gap` | `#DC2626` | Severe skill deficit; priority learning area. |

---

### 4.7 Report Performance Chart Generator (`chart_generator.py`)

`chart_generator.py` plots candidate domain scores against cohort benchmarks using Matplotlib with the non-interactive `Agg` backend. It is invoked by the **legacy fallback** HTML report builder (`_build_html_report()` in `report_writer.py`); the primary template (`skill_assessment_report_template.html`) renders its radar chart client-side as SVG via JavaScript.
- **Comparison Mode:** Displays grouped dual bars (Blue for candidate, Gray for benchmark) with a delta summary table appended beneath.
- **Candidate-Only Mode:** Dynamically colors individual bars using `get_score_color()` from `report_defaults.py` when cohort benchmarks are unavailable.
- **Base64 Encoding:** Encodes the figure directly as a `data:image/png;base64,...` URI for embedding in inline HTML `<img>` tags.

---

### 4.8 Data Persistence Layer (`user_assessments.csv` & `google_sheets.py`)

The platform utilizes dual persistence:
1. **Local CSV Audit Log (`user_assessments.csv`):** Fast, append-only standard library CSV writer with field-level sanitization.
2. **Google Sheets Sync (`google_sheets.py`):** Service account authentication (`credentials.json`) using `gspread`.
   - `append_assessment_row()`: Appends new assessment submissions.
   - `update_email_by_assessment_id()`: Updates candidate email when provided on the completion screen.
   - **Isolation:** Failures in Google Sheets logging are caught and logged; they never fail candidate submissions.

---

### 4.9 Asynchronous Email Delivery Service (`email_service.py`)

`email_service.py` delivers assessment reports using Hostinger SMTP via `aiosmtplib`:
- **Protocol:** SMTP over implicit TLS (defaults to Port `465`; `use_tls=True` is hardcoded in `aiosmtplib.send()`).
- **Format:** Multipart MIME message containing plain text and HTML body (`"Your Data Science Skill Assessment Report"`).
- **Attachment:** PDF read directly from disk and attached with MIME type `application/pdf`.
- **Support Contact:** `operations@prepvector.com`
- **Call-to-Action:** Embedded booking link for a free mentor consultation call with **Siddarth R, a seasoned Senior Data Science Manager from Microsoft** (`https://calendly.com/siddarthr-mba/30min`).

> [!NOTE]
> **Stakeholder Title Discrepancy:** `backend/app/services/email_service.py` currently states *"Senior Data Science Manager from Microsoft"*, whereas `report_reference/skill_assessment_report_template.html` states *"Director - Data Science at Microsoft"*. Align these strings during a future code change if uniform wording is desired.

---

## 5. Frontend Architecture & User Experience

### 5.1 Technology Stack & Design System

The frontend is a single-page application built on **React 19**, bundled via **Vite**, and styled with **Tailwind CSS**.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          PREPVECTOR BRAND DESIGN TOKENS                     │
├─────────────────────────────────────────────────────────────────────────────┤
│  Primary Orange: #E0662A  │ Deep Navy:     #253860 │ Canvas BG:     #F6F6F2 │
│  Card Surface:   #FFFFFF  │ Border Grey:   #E2E2DA │ Subtext Muted: #6B7280 │
│  Grid Lines:     #ECECE5  │ Accent Amber:  #F59E0B │ Success Green: #10B981 │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

### 5.2 Application State & Routing Flow (`App.jsx`)

`App.jsx` serves as root controller managing three primary view states:

```
┌──────────────────┐
│   Landing Page   │ ◄── Initial State
└────────┬─────────┘
         │ Candidate clicks "Start Free Assessment"
         ▼
┌──────────────────┐
│    AuthModal     │ ◄── First & Last Name Intake
└────────┬─────────┘
         │ Form validated & submitted
         ▼
┌──────────────────┐
│  QuizComponent   │ ◄── 35-Question Assessment
└────────┬─────────┘
         │ Candidate submits assessment
         ▼
┌──────────────────┐
│ ReportGeneration │ ◄── Dedicated 3-Stage Progress Timeline (1.8s polling)
└────────┬─────────┘
         │ Polling receives status: 'completed'
         ▼
┌──────────────────┐
│ CompletionScreen │ ◄── Score Cards & SMTP Email Dispatch Form
└──────────────────┘
```

---

### 5.3 Candidate Intake Modal (`AuthModal.jsx`)

The intake modal gathers candidate information prior to assessment entry:
- Controlled input fields for First Name and Last Name with automatic whitespace trimming.
- Modal accessibility features: `Escape` key listener, backdrop click-to-close, and background body scroll locking (`overflow: hidden`).
- Validation feedback preventing blank submissions.
- Links to Terms of Service and Privacy Policy.

---

### 5.4 Assessment Interface & Navigation (`QuizComponent.jsx`)

The assessment interface provides a distraction-free technical testing environment:

![Assessment Interface](assets/assessment-page.png)

*Figure 5.1: Assessment Interface with sidebar navigation, question card, formatted code blocks, and Markdown/KaTeX math rendering.*

- **Sidebar Navigation:** Displays all seven domains. Sections unlock sequentially (`idx > 0 && !completedSections.has(idx - 1)`) and completed domains remain clickable for review.
- **Answer Retention (`useRef` Store):** Answers are stored in a mutable React `useRef` dictionary. Candidates can navigate across questions and sections without triggering unnecessary re-renders or losing selections.
- **Option Pill Selection:** Visual states for default, hover, and active selections (`role="radiogroup"` / `role="radio"`).
- **Skip Functionality:** Candidates can skip questions; skipped questions are scored as 0 points.

---

### 5.5 Dedicated Report Generation Page (3-Stage Progress Timeline)

Upon submission, the candidate transitions to `DedicatedReportGenerationScreen`.

![Dedicated Report Generation](assets/report-generation.png)

*Figure 5.2: Dedicated Report Generation Page with 3-stage animated milestone timeline.*

#### Synchronized 3-Stage Visual Timeline
The UI displays a synchronized 3-stage visual milestone timeline with exact stage-to-progress percentage mappings implemented in `QuizComponent.jsx`:

1. **`received` / `analysing` (33%):**
   - **Step 1 ("Assessment responses received"):** Always marked `completed` (green checkmark) on entry, because answers are logged and acknowledged before mounting this screen.
   - **Step 2 ("Evaluating your strengths and knowledge gaps"):** Shows `active` pulsing indicator while Gemini generates structured skill insights (`stage === 'analysing'`). Horizontal progress bar targets **33%**.
2. **`generating` (66%):**
   - **Step 2:** Transitions to `completed` (green checkmark).
   - **Step 3 ("Preparing your personalised career report"):** Shows `active` pulsing indicator while Playwright compiles the PDF (`stage === 'generating'`). Horizontal progress bar advances to **66%**.
3. **`completed` (100%):**
   - **Step 3:** Transitions to `completed` (green checkmark).
   - Horizontal progress bar animates to **100%**, holding for a 1.2-second celebration delay before transitioning to `AssessmentCompletionScreen`.
4. **`failed`:**
   - Polling stops, the progress bar retains its current percentage (`33%` or `66%`), and an error alert appears with a **"Retry Report Generation"** button calling `POST /api/retry-report/{assessment_id}`.

#### Polling Engine
- Polls `GET /api/report-status/{assessment_id}` every 1.8 seconds (stopping after > 5 consecutive 404s or > 6 consecutive network errors).

---

### 5.6 Assessment Completion & Performance Display

The completion screen presents summary analytics and report delivery options:

![Assessment Completion](assets/completion-page.png)

*Figure 5.3: Assessment Completion Screen with glassmorphism score cards and email delivery form.*

- **Frosted-Glass Cards (`backdrop-filter: blur(12px)`):**
  - **FINAL SCORE:** Weighted points achieved out of 70.
  - **CORRECT ANSWERS:** Raw questions answered correctly out of 35.
- **Performance Badge (`getTierLabel`):** Categorized dynamically (`>= 75%`: `Excellent Work!`, `>= 50%`: `Great Effort!`, `< 50%`: `Keep Practicing`).
- **Email Delivery Input:** Candidate enters an email address and triggers `POST /api/submit-email`, receiving on-screen delivery confirmation upon API success (no direct browser PDF download button is exposed in the candidate UI).

---

### 5.7 Markdown, Mathematical Typography & Formatted Code Rendering

Technical questions and answer options are rendered via `react-markdown` (`^10.1.0`) with remark/rehype plugins in `QuizComponent.jsx`:
- **Markdown & Tables:** `react-markdown` with `remark-gfm` (`^4.0.1`) renders paragraphs, lists, emphasis, and GFM tables for DataFrames.
- **Mathematical Typography:** `remark-math` (`^6.0.0`) and `rehype-katex` (`^7.0.1`) with `katex/dist/katex.min.css` render inline (`$formula$`) and display-mode (`$$formula$$`) LaTeX formulas.
- **Formatted Code Blocks:** Custom `markdownComponents` / `optionMarkdownComponents` render fenced code blocks as monospaced `<pre><code>` elements on a light warm background (`#FBFAF7`) with an orange left accent border (`#E0662A`), and inline code with a warm orange tint (`#FDF0E7`). Note that no syntax-highlighting library or copy-to-clipboard button is implemented; text selection is disabled via `select-none`.
- **Static Question Images:** Questions specifying `image_path` render `<img src="/images/{image_path}" />` from `frontend/public/images/`.

---

### 5.8 Landing Page & Design System Components

![PrepVector Landing Page](assets/landing-page.png)

*Figure 5.4: PrepVector Landing Page with navigation, hero section, and skills preview.*

The landing page features five modular marketing components:
- `Navbar.jsx`: Brand logo, navigation anchors, sticky CTA.
- `HeroSection.jsx`: Headline, value proposition, quick-start button.
- `SkillsSection.jsx`: Interactive preview of the 7 evaluated Data Science domains.
- `FeaturesSection.jsx`: Explanatory cards, FAQ accordion, and mentor booking banner.
- `Footer.jsx`: Copyright, legal links, stakeholder credentials.

---

## 6. End-to-End Operational Workflows

### 6.1 Workflow 1: Offline Question Bank & Asset Generation

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer
    participant Script as build_question_bank.py
    participant LLM as Gemini / Groq API
    participant Valid as Validation Engine
    participant QB as question_bank.json
    participant ImgScript as generate_images.py
    participant ImgDir as frontend/public/images/

    Dev->>Script: Run build_question_bank.py (Unlocks target section)
    Script->>LLM: Dispatch structured prompt with rubrics
    LLM-->>Script: Return QuestionBatch JSON
    Script->>Valid: validate_batch(questions)
    alt Validation Succeeded
        Valid-->>Script: Pass
        Script->>QB: Merge & save validated domain
    else Validation Failed
        Valid-->>Script: Fail (Rule violation)
        Script->>LLM: Retry tier / fallback model
    end

    Dev->>ImgScript: Run generate_images.py
    ImgScript->>ImgDir: Render 17 deterministic plots (PNG)
```

---

### 6.2 Workflow 2: Candidate Intake & Dynamic Quiz Sampling

```mermaid
sequenceDiagram
    autonumber
    actor User as Candidate
    participant UI as React UI (App / AuthModal)
    participant API as FastAPI (/api/generate-quiz)
    participant Bank as question_bank.json

    User->>UI: Click "Start Free Assessment"
    UI->>User: Display AuthModal (First & Last Name)
    User->>UI: Submit credentials
    UI->>API: POST /api/generate-quiz
    API->>Bank: Read in-memory question bank
    API->>API: Execute 2-2-1 stratified sampling across 7 sections
    API->>API: Sort questions: Easy -> Easy -> Mod -> Mod -> Adv
    API-->>UI: Return 35-question quiz JSON with points (no runtime LLM calls; sub-10ms local obs.)
    UI->>User: Render Question 1 (SQL Easy, 1 pt)
```

---

### 6.3 Workflow 3: Assessment Submission, Local Scoring & Non-Blocking Acknowledgement

```mermaid
sequenceDiagram
    autonumber
    actor User as Candidate
    participant UI as React UI (QuizComponent)
    participant API as FastAPI (/api/submit-answers)
    participant CSV as user_assessments.csv
    participant Sheets as Google Sheets API
    participant Store as report_status_store.py
    participant Worker as In-Process Background Task

    User->>UI: Click "Submit Assessment" (Q35)
    UI->>API: POST /api/submit-answers (35 answers + scores)
    API->>API: Calculate Clean-70 weighted scores
    API->>CSV: Append assessment record
    API--)Sheets: Async append row (non-blocking)
    API->>Store: save_payload(id, data) & update_status('received')
    API->>Worker: asyncio.create_task(run_report_generation_pipeline)
    API-->>UI: Return HTTP 200 {status: "processing", stage: "received"} (< 50ms local obs.)
    UI->>User: Mount DedicatedReportGenerationScreen immediately
```

---

### 6.4 Workflow 4: Asynchronous Report Pipeline & Live Polling

![Dedicated Report Generation Workflow](assets/report-generation-workflow.png)

*Figure 6.1: Asynchronous Report Generation Workflow, Polling, and Failure Recovery.*

```mermaid
sequenceDiagram
    autonumber
    participant UI as React UI (Dedicated Progress Screen)
    participant API as FastAPI (/api/report-status)
    participant Store as In-Memory Status Store
    participant Worker as In-Process Background Task
    participant Gemini as Google Gemini API
    participant Browser as Playwright Chromium
    participant Storage as generated_reports/

    loop Every 1.8 seconds
        UI->>API: GET /api/report-status/{id}
        API->>Store: get_status(id)
        Store-->>API: Return {status, stage, message}
        API-->>UI: Return JSON status
        UI->>UI: Synchronize progress bar (33% -> 66% -> 100%)
    end

    Worker->>Store: update_status('analysing')
    Worker->>Gemini: Generate structured skill insights (7 domains)
    Gemini-->>Worker: Return JSON skillInsights
    Worker->>Store: update_status('generating')
    Worker->>Browser: Render HTML template to PDF (asyncio.to_thread)
    Browser->>Storage: Save {Candidate}_Self-Assessment_Report.pdf
    Worker->>Store: update_status('completed', download_url=..., filename=...)
    UI->>UI: Detect 'completed' -> Advance to 100% -> Transition to Completion Screen
```

---

### 6.5 Workflow 5: PDF Compilation, Email Delivery & Retry Recovery

```mermaid
sequenceDiagram
    autonumber
    actor User as Candidate
    participant UI as Assessment Completion Screen
    participant API as FastAPI (/api/submit-email)
    participant CSV as user_assessments.csv
    participant SMTP as Hostinger SMTP (aiosmtplib)
    participant Store as In-Memory Status Store
    participant Worker as In-Process Background Task

    alt Normal Email Dispatch
        User->>UI: Enter email & click "Send Report"
        UI->>API: POST /api/submit-email {assessment_id, email}
        API->>CSV: Update record with email address
        API->>SMTP: Connect Port 465 (TLS) & send PDF attachment
        SMTP-->>API: 250 Message accepted for delivery
        API-->>UI: Return {status: "ok"}
        UI->>User: Display "Report sent successfully to your inbox!"
    else Failure & Retry Path
        UI->>UI: Pipeline failed (e.g. Gemini timeout)
        UI->>User: Display Error Alert with "Retry Generation" CTA
        User->>UI: Click "Retry Generation"
        UI->>API: POST /api/retry-report/{id}
        API->>Store: load_payload(id)
        API->>Store: update_status('received')
        API->>Worker: asyncio.create_task(run_report_generation_pipeline)
        API-->>UI: Return {status: "processing", stage: "received"}
        UI->>UI: Reset progress bar & resume 1.8s polling
    end
```

---

## 7. Configuration, Environment & Testing Suite

### 7.1 Environment Variables Reference Table

The backend configuration is managed via `backend/.env`. Variables are categorized below by their operational requirement:

#### Core Runtime Variables (FastAPI Server)

| Variable | Description | Required | Default / Example | Operational Context |
|:---|:---|:---:|:---|:---|
| `GEMINI_API_KEY` | Google Gemini API secret key. | **Yes** | `AIzaSy...` | Required for runtime qualitative evaluation in `report_writer.py` (passed explicitly via `os.getenv("GEMINI_API_KEY")`) and offline generation in `build_question_bank.py`. |
| `GEMINI_MODEL` | Gemini model identifier env var. | No | `gemini-3.5-flash` | Read at module import in `report_writer.py` (defaults to `"gemini-3.5-flash"`), though both `generate_skill_insights()` and `generate_evaluation_report()` currently iterate hardcoded `models_to_try` lists. |

#### Service-Specific Integration Variables

| Variable | Description | Required | Default / Example | Operational Context |
|:---|:---|:---:|:---|:---|
| `SPREADSHEET_ID` | Google Sheets spreadsheet ID. | Optional | `1BxiMVs0XRA5nFMdKvBII...` | Required for Google Sheets logging via `backend/credentials.json`. Failures are caught and logged; non-fatal to assessment submissions. |
| `SMTP_HOST` | Hostinger SMTP server hostname. | Optional | `smtp.hostinger.com` | Required for dispatching PDF reports via `POST /api/submit-email`. |
| `SMTP_PORT` | SMTP port (implicit TLS). | Optional | `465` | Defaults to `465`. `email_service.py` hardcodes `use_tls=True` (implicit TLS); STARTTLS on port 587 is not implemented. |
| `SMTP_USERNAME` | SMTP account authentication email. | Optional | `no-reply@prepvector.com` | Required if email delivery is enabled. |
| `SMTP_PASSWORD` | SMTP account password. | Optional | `********` | Required if email delivery is enabled. |
| `SMTP_FROM` | Display sender header string. | Optional | `PrepVector <no-reply@prepvector.com>` | Sender header displayed in candidate email clients. |

#### Offline-Only Script Configuration

| Variable | Description | Required | Default / Example | Operational Context |
|:---|:---|:---:|:---|:---|
| `GROQ_API_KEY` | Groq Cloud API secret key for Llama 3.3. | **Offline Only** | `gsk_...` | **Not used at runtime.** Required strictly by `backend/scripts/build_question_bank.py` as Tier-4 external fallback during offline question bank generation. |

---

### 7.2 Directory Topology & Runtime Template Requirements

```
<repository-root>/
├── backend/
│   ├── app/
│   │   ├── agents/
│   │   │   └── report_writer.py        # Gemini evaluation & Playwright PDF compiler
│   │   ├── api/
│   │   │   ├── generate_quiz.py        # 2-2-1 stratified quiz sampler
│   │   │   ├── submit_answers.py       # Submission handler & background worker
│   │   │   └── download_report.py      # Secondary download endpoint
│   │   ├── config/
│   │   │   └── report_defaults.py      # Cohort benchmarks & threshold bands
│   │   ├── services/
│   │   │   ├── email_service.py        # Async SMTP email dispatcher
│   │   │   ├── google_sheets.py        # Google Sheets synchronization
│   │   │   └── report_status_store.py  # Thread-safe in-memory TTL job store
│   │   ├── utils/
│   │   │   └── chart_generator.py      # Matplotlib section performance chart
│   │   └── main.py                     # FastAPI application bootstrap
│   ├── data/
│   │   ├── question_bank.json          # Master 147-question bank
│   │   └── user_assessments.csv        # Append-only assessment audit log
│   ├── generated_reports/              # Compiled candidate PDF storage
│   ├── scripts/
│   │   ├── build_question_bank.py      # Offline AI question generator
│   │   ├── generate_images.py          # Offline Matplotlib chart generator
│   │   └── _smoke_test_sampler.py      # Sampler verification script
│   └── tests/
│       └── test_report_status_endpoints.py # Integration test suite
├── docs/
│   ├── assets/                         # Architecture diagrams & UI screenshots
│   ├── developer-handover.md           # This technical reference document
│   ├── report_generation_architecture_audit.md # Architecture audit document
│   └── SelfAssessmentdoc_Prepvector.docx # Original KT preparation notes
├── frontend/
│   ├── public/
│   │   └── images/                     # Static question plot assets (17 PNGs)
│   ├── src/
│   │   ├── components/
│   │   │   ├── AuthModal.jsx           # Candidate intake modal
│   │   │   ├── FeaturesSection.jsx     # FAQ, mentor note, marketing cards
│   │   │   ├── Footer.jsx              # Application footer
│   │   │   ├── HeroSection.jsx         # Landing hero & start CTA
│   │   │   ├── Navbar.jsx              # Navigation header
│   │   │   ├── QuizComponent.jsx       # Quiz engine, progress screen, score cards
│   │   │   └── SkillsSection.jsx       # 7-domain skill overview
│   │   ├── App.jsx                     # Root React controller
│   │   └── main.jsx                    # Vite entry point
│   └── package.json
├── report_reference/                   # CRITICAL RUNTIME TEMPLATE ASSETS
│   ├── skill_assessment_report_template.html # Self-contained HTML/JS report template
│   └── resources_section.html          # Modular mentor resources component
└── ui_ux_reference/                    # Offline design specifications
```

> **IMPORTANT — RUNTIME TEMPLATES:**  
> The `report_reference/` directory is located at the repository root, alongside `backend/` and `frontend/`. It contains `skill_assessment_report_template.html`, which is loaded by `report_writer.py` at runtime to compile the final candidate assessment PDF. Preserve its root-level location in all deployments.

---

### 7.3 Local Development Setup & Execution Commands

#### 1. Backend Service Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Install Playwright browser binaries (Chromium)
playwright install chromium

# Launch development server
uvicorn app.main:app --reload --port 8000
```

#### 2. Frontend Application Setup

**Development Environment:** Node.js 22 LTS (`v22.16.0` with npm `v11.4.1` used in the development environment). The frontend production build completed successfully using these versions.

```bash
# In a separate terminal, navigate to frontend directory
cd frontend

# Install exact dependencies from package-lock.json
npm ci

# Launch Vite development server
npm run dev
```

---

### 7.4 Mocked Endpoint & Reliability Test Suite (`test_report_status_endpoints.py`)

`backend/tests/test_report_status_endpoints.py` provides mocked unit/integration coverage for report-status endpoints and the in-memory store. It patches `app.services.google_sheets`, `asyncio.create_task`, `asyncio.to_thread`, `_append_to_csv`, and `send_report_email`, stepping async endpoint coroutines synchronously via a helper (`run_sync`).

```bash
# Execute mocked endpoint test suite with UTF-8 encoding (from repository root)
python -X utf8 backend/tests/test_report_status_endpoints.py

# Or from within backend/ directory with activated virtual environment:
cd backend
python -X utf8 tests/test_report_status_endpoints.py
```

The test suite validates six contracts:

| Test ID | Contract Tested | Actual Assertion / Mocking Strategy |
|:---:|:---|:---|
| **Test 1** | Unknown Assessment Handling | Asserts `GET /api/report-status/missing_id_999999` raises HTTP 404. |
| **Test 2** | In-Memory Stage Progression | Updates and reads `received` → `analysing` → `generating` → `completed` (with `download_url`/`filename`) → `failed` (with `error`) directly in `report_status_store`. |
| **Test 3** | Retry & Deduplication | Asserts 404 without saved payload; asserts retry restarts and resets to `received` with **mocked** `asyncio.create_task`; asserts active-job deduplication message. |
| **Test 4** | Email Delivery Validation | Asserts 404 on unknown ID and missing PDF file; Test 4c runs **conditionally** if a `.pdf` already exists in `backend/generated_reports/` and asserts `send_report_email` was called (**mocked**). |
| **Test 5** | Non-Blocking Submission Contract | With `create_task`, `to_thread`, `_append_to_csv`, and `google_sheets` **mocked**, asserts `submit_answers_endpoint()` returns `processing`/`received` and populates the in-memory store (does not measure elapsed latency). |
| **Test 6** | Zero Disk Clutter | Asserts `backend/data/report_status` and `backend/data/report_payloads` do not exist and no `fontlist*.json` files appear in `backend/data/`. |

#### Verification Scope Distinction

| Verification Type | Covered by `test_report_status_endpoints.py`? | Notes |
|:---|:---:|:---|
| Mocked endpoint & status-store logic | **Yes** | Runs offline without API keys, Chromium, or SMTP. |
| Actual Playwright PDF rendering | No | Never invokes `run_report_generation_pipeline()` or `report_writer.py`. |
| Live Gemini API integration | No | Requires valid `GEMINI_API_KEY` and network access. |
| Live Hostinger SMTP delivery | No | `send_report_email` is mocked; live delivery requires valid SMTP credentials. |
| Manual end-to-end browser verification | No | Requires running backend + frontend and submitting a synthetic assessment. |

---

## 8. Developer Maintenance & Operations Guide

### 8.1 How to Incrementally Regenerate or Extend Question Domains

To regenerate or add questions to an assessment domain:
1. Open `backend/scripts/build_question_bank.py`.
2. Locate the `SECTIONS` list and uncomment the specific domain to regenerate (e.g., `Machine Learning`).
3. Locate `LOCKED_SECTIONS` and remove that domain from the locked set:
   ```python
   LOCKED_SECTIONS = {
       "SQL",
       "Python",
       "Pandas",
       "Data Visualization",
       "Applied Statistics",
       # "Machine Learning",  <-- REMOVE TO UNLOCK
       "A/B Testing",
   }
   ```
4. Execute the generator from the `backend/` directory:
   ```bash
   python scripts/build_question_bank.py
   ```
5. Inspect terminal logs: verify that all questions pass the 9 validation rules and are merged into `data/question_bank.json`.
6. Re-add the domain to `LOCKED_SECTIONS` to lock it against accidental future overwrites.

---

### 8.2 How to Add New Image-Based Questions

To introduce a new visual question:
1. Define the question in `backend/data/question_bank.json` with a designated `image_path` (e.g., `"image_path": "new_feature_importance.png"`).
2. Open `backend/scripts/generate_images.py`.
3. Author a deterministic Matplotlib rendering function conforming to PrepVector design tokens:
   ```python
   def generate_feature_importance_plot(fig, ax):
       # Programmatic Matplotlib code using COLOR_BLUE, COLOR_HEADING, etc.
       ...
   ```
4. Register the filename and function in `image_generators`:
   ```python
   image_generators = {
       ...
       "new_feature_importance.png": generate_feature_importance_plot,
   }
   ```
5. Execute the asset generator:
   ```bash
   python scripts/generate_images.py
   ```
6. Verify that the PNG is saved into `frontend/public/images/`. The React UI will automatically load and render the image alongside the question.

---

### 8.3 How to Adjust Cohort Benchmarks & Evaluation Thresholds

To modify the benchmark grading criteria:
1. Open `backend/app/config/report_defaults.py`.
2. Adjust the section cohort averages in `DEFAULT_BENCHMARKS`:
   ```python
   DEFAULT_BENCHMARKS = {
       "SQL":                  7.0,  # Adjusted benchmark out of 10
       "Python":               6.5,
       ...
   }
   ```
3. To alter legacy fallback delta rating bands or grading colors, update `get_performance_status()` or `COLOR_TIERS` in `report_defaults.py`. Note the actual consumption scope:
   - `DEFAULT_BENCHMARKS` is consumed by both `build_report_data()` (primary HTML/JS template) and `_build_benchmark_table()` (legacy fallback).
   - `get_performance_status()` is consumed **only** by the legacy fallback table; the primary pipeline classifies skills using `_classify()` (±1.0 delta) and `_trend_arrow()` (±0.4 delta) inside `backend/app/agents/report_writer.py`.
   - `chart_generator.py` (used by the legacy fallback) consumes `get_score_color()` from `report_defaults.py`.
4. After changing benchmarks or thresholds, regenerate a sample report and visually inspect affected tables and charts to confirm expected output.

---

### 8.4 How to Modify the PDF Report Template

The primary assessment PDF layout is defined in `report_reference/skill_assessment_report_template.html`.
- **CSS Paged Media:** Page dimensions, margins, and print breaks are governed by `@page` and `@media print` overrides injected by `_add_print_css()` in `report_writer.py`.
- **Data Injection (No Jinja2):** `report_writer.py` does **not** use Jinja2 placeholders. Instead, `_inject_report_data()` locates `const reportData = {...};` with a brace-counting parser and replaces it with serialized JSON, which the template's client-side JavaScript uses to populate all sections, tables, and the SVG radar chart.
- **Logo & Assets:** `_inject_logo()` embeds `backend/assets/prepvector_logo.png` (when present) as a Base64 data URI to improve reliable headless rendering without external asset server dependencies.
- **Regression Testing:** Run `python -X utf8 backend/tests/test_report_status_endpoints.py` for **endpoint and status-store regression testing only**. That script mocks background execution and email dispatch and does **not** compile a real PDF.
- **Generating & Inspecting a Real PDF:** Run both backend and frontend locally, complete a **controlled local end-to-end assessment submission** using synthetic candidate data (and an authorised test email address if verifying SMTP delivery), then open and visually inspect the generated PDF in `backend/generated_reports/`.

---

*Document Author: Ritam Sur, PrepVector Intern*  
 

