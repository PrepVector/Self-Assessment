# 🧠 PrepVector Cognitive Assessment

> **AI-Driven Data Science Career Assessment Platform**
>
> An end-to-end technical assessment platform designed to evaluate Data Science proficiency through structured assessments, AI-powered skill-gap analysis, and automated performance reporting.

---

## 📖 Overview

**PrepVector Cognitive Assessment** evaluates candidates across the full Data Science lifecycle and produces a personalized executive career report. A **React 19 + Vite** frontend pairs with a **FastAPI** backend in two distinct phases:

- **Runtime Assessment (LLM-Free Sampling):** Samples a balanced **35-question assessment** from a validated **147-question master pool**, scores submissions via the **Clean-70** weighted framework, and logs results to **CSV** and **Google Sheets**.
- **Post-Submission Analysis (Asynchronous):** The backend acknowledges the submission immediately and processes the report in the background. While the candidate watches a dedicated generation page, **Google Gemini** evaluates skill gaps, **Playwright + Chromium** render the PDF report, and the report is delivered via **Hostinger SMTP**.

---

## ✨ Key Features

- 🎯 **Dynamic Stratified Sampling** — 35-question assessments sampled from the 147-question bank with zero LLM calls at request time.
- 🧮 **Clean-70 Weighted Scoring** — Difficulty-weighted points (1 / 2 / 4) with a 10-point ceiling per domain and 70 overall.
- 🧠 **AI-Powered Candidate Evaluation** — Asynchronous Gemini-powered skill-gap analysis and personalised learning recommendations. Groq serves as an offline question-bank generation fallback only.
- 📊 **Dedicated Report Generation Page** — Background job tracked through a three-stage animated progress timeline with retry recovery.
- 📄 **Playwright PDF Generation** — Executive multi-page reports rendered from HTML/CSS templates via headless Chromium.
- 📧 **Automated SMTP Delivery** — Asynchronous report dispatch via Hostinger SMTP (`aiosmtplib` on port 465) with attached PDF.
- 🗄️ **Dual-Layer Persistence** — Append-only local CSV (`user_assessments.csv`) synchronized with Google Sheets.
- 🎨 **Matplotlib Asset Generation** — Offline programmatic scripts producing domain chart assets for visual questions.

---

## 🎨 UI/UX Showcase

| Candidate Landing Page | Assessment Interface |
|:---:|:---:|
| [![Landing Page](docs/assets/landing-page.png)](docs/assets/landing-page.png) | [![Assessment Interface](docs/assets/assessment-page.png)](docs/assets/assessment-page.png) |
| *Branded entry point with candidate intake, domain overview, and instructions.* | *35-question stratified assessment with formatted code snippets, KaTeX math, and visual plots.* |
| **Report Generation Page** | **Assessment Completion Page** |
| [![Report Generation](docs/assets/report-generation.png)](docs/assets/report-generation.png) | [![Completion Page](docs/assets/completion-page.png)](docs/assets/completion-page.png) |
| *Three-stage animated milestone timeline with live backend status polling.* | *Score summary with frosted-glass cards and personalised report delivery via email.* |

---

## 🛠 Tech Stack

| Category | Technologies |
|:---|:---|
| **Frontend** | React 19, Vite, Tailwind CSS, KaTeX, React Markdown |
| **Backend** | Python 3.12, FastAPI, Uvicorn |
| **AI Engine** | Google Gemini 3.5 / 2.5 Flash (Runtime Evaluation & Offline Bank Generation), Groq Llama 3.3 (Offline Question-Bank Fallback Only) |
| **PDF Generation** | Playwright, Chromium (Headless HTML-to-PDF) |
| **Email Dispatch** | Hostinger SMTP (`aiosmtplib` over SSL/TLS) |
| **Data Persistence** | Local CSV (`user_assessments.csv`), Google Sheets API (`gspread`), In-Memory Store (2h TTL) |
| **Asset Generation** | Matplotlib, NumPy (Offline publication-ready chart generation) |

---

## 🏗 System Architecture

End-to-end architecture across candidate interface, request handling, assessment engine, persistence layers, and asynchronous report delivery:

![System Architecture](docs/assets/system-architecture.png)

---

## 📊 Dedicated Report Generation Workflow

The diagram below illustrates the asynchronous post-submission workflow, progress tracking, PDF generation, delivery, and failure recovery. The backend provides immediate acknowledgement while the frontend polls for status. The UI displays exactly **three visible progress stages** — `received` → `analysing` → `generating` — with success and failure handled as post-pipeline outcomes.

![Report Generation Workflow](docs/assets/report-generation-workflow.png)

---

## 🧠 Assessment & Scoring Methodology

The platform evaluates **7 Data Science domains**: **SQL**, **Python**, **Pandas**, **Data Visualization**, **Applied Statistics**, **Machine Learning**, and **A/B Testing**. The bank holds **147 questions** (21 per domain); each assessment samples **35** (5 per domain), served in ascending difficulty order to build candidate confidence.

| Difficulty | Questions per Domain | Points per Question |
|:---|:---:|:---:|
| **Easy** | 2 | 1 |
| **Moderate** | 2 | 2 |
| **Advanced** | 1 | 4 |

Each domain contributes at most **10 points**, for a maximum score of **70**. The **qualification threshold is 60% (42 / 70)**, recorded as `Qualified` or `Needs Improvement` in the CSV and Google Sheets.

---

## ⚙️ Core Developer Pipelines

- 🛠 **`build_question_bank.py`** *(offline)* — Generates the validated 147-question master bank (8 Easy, 8 Moderate, 5 Advanced per domain) using structured Pydantic validation, with Gemini and a Groq fallback. Supports section locking (`LOCKED_SECTIONS`).
- 🎨 **`generate_images.py`** *(offline)* — Generates reusable statistical chart assets with Matplotlib and NumPy into `frontend/public/images/`; questions reference them through metadata.
- ⚡ **`generate_quiz.py`** *(runtime)* — The active `/api/generate-quiz` endpoint. Loads the pre-generated bank, applies **2–2–1 stratified sampling**, injects Clean-70 point values, and makes **zero runtime LLM calls**.

---

## 📂 Project Structure

```text
Self-Assessment/
├── backend/
│   ├── app/
│   │   ├── agents/          # Gemini evaluation & PDF report writer
│   │   ├── api/             # Routes: generate_quiz, submit_answers, download_report (retained backend download endpoint)
│   │   ├── services/        # Email (SMTP), Google Sheets, in-memory report status store
│   │   └── main.py          # FastAPI entry point & CORS configuration
│   ├── data/                # question_bank.json and user_assessments.csv
│   ├── scripts/             # Question bank builder, image generator, smoke tests
│   ├── tests/               # Endpoint & report-status tests
│   ├── generated_reports/   # Runtime PDF output (gitignored)
│   └── requirements.txt
├── frontend/
│   ├── public/images/       # Pre-generated question chart images
│   ├── src/                 # React components, App.jsx, styles
│   └── package.json
├── report_reference/        # ACTIVE: HTML templates used for PDF generation
├── ui_ux_reference/         # Offline design reference (not used at runtime)
└── docs/assets/             # UI screenshots and architecture diagrams
```

> **Important — Runtime Templates:** `report_reference/` sits at the repository root, alongside `backend/` and `frontend/`, and is **not part of either application directory**. It holds the HTML templates and supporting files used by the Playwright PDF pipeline; `skill_assessment_report_template.html` is required at runtime. Preserve its root-level location and include it in every deployment.
>
> **UI/UX Reference:** `ui_ux_reference/` is also at the repository root but serves exclusively as an offline design reference. It is not a runtime dependency and does not need to be included in production deployments.

---

## 🚀 Local Development Setup

> Run the backend and frontend **concurrently in separate terminals**. Requires **Python 3.12.x**, **Node.js 22 LTS (v22.16.0 with npm v11.4.1 used in the development environment)**, and **Git**.

### Phase 1: Backend Setup (FastAPI) — Terminal 1

```bash
# 1. Clone the repository and open the backend directory
git clone https://github.com/PrepVector/Self-Assessment.git
cd Self-Assessment/backend

# 2. Create and activate a virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
source venv/bin/activate       # macOS / Linux

# 3. Install dependencies and the Playwright browser
pip install -r requirements.txt
playwright install chromium

# 4. Create backend/.env first (see Environment Configuration), then start the server
uvicorn app.main:app --reload
```

The backend runs on **http://127.0.0.1:8000** (interactive Swagger docs at **http://127.0.0.1:8000/docs**).

### Phase 2: Frontend Setup (React/Vite) — Terminal 2

Open a **new terminal** and start from the **repository root** (`Self-Assessment/`):

```bash
cd frontend
npm ci
npm run dev
```

Vite serves the frontend on **http://localhost:5173**.

---

## 🔐 Environment Configuration

Create a `.env` file in `backend/` (**never commit this file to version control**):

```env
# Required: Gemini report analysis & Hostinger SMTP email delivery (implicit TLS, port 465)
GEMINI_API_KEY="your_google_gemini_api_key"
GEMINI_MODEL="gemini-3.5-flash"
SMTP_HOST="smtp.hostinger.com"
SMTP_PORT=465
SMTP_USERNAME="your_smtp_username"
SMTP_PASSWORD="your_smtp_password"
SMTP_FROM="your_from_address"

# Optional integrations
GROQ_API_KEY="your_groq_api_key"          # Offline question-bank builder fallback
SPREADSHEET_ID="your_google_sheet_id"     # Google Sheets synchronization
```

> [!TIP]
> **Google Sheets & CSV Persistence:** Sheets sync requires **both** `SPREADSHEET_ID` in `.env` **and** a Google Service Account key saved as `backend/credentials.json`. This file must **never be committed to Git**. If either is missing or sync fails, submissions still persist to `backend/data/user_assessments.csv`, the primary local record.

---

## 🧪 Testing & Verification

Run these sequentially, starting from the **repository root** (`Self-Assessment/`):

```bash
# 1. Backend report-status tests
cd backend
python tests/test_report_status_endpoints.py

# 2. Backend sampler smoke test (still inside backend/)
python scripts/_smoke_test_sampler.py

# 3. Frontend production build
cd ../frontend
npm run build
```

---

## 🌍 Production Deployment Notes

When deploying to production, configure the following:

- **API URL & CORS** — Point the frontend `API_BASE` (`QuizComponent.jsx`) to the production backend and add the frontend origin to CORS in `main.py`.
- **Secrets & Credentials** — Provision environment variables and `credentials.json` securely; never bake them into images or commit them.
- **Playwright/Chromium** — On Linux containers, run `playwright install --with-deps chromium` to install system libraries.
- **Runtime Templates & Reports** — Keep `report_reference/` accessible to the backend and ensure `backend/generated_reports/` is writable.
- **SMTP** — Allow outbound connections to Hostinger SMTP on port `465` (SSL/TLS).

> [!WARNING]
> **In-Memory Report Status Store:** Job status and retry payloads are held in a **process-local, thread-safe in-memory store with a 2-hour TTL**, and background report generation runs within the same application process. This architecture targets a **single-worker deployment**: multiple worker processes do not share in-memory state, ordinary session affinity alone does not guarantee shared state across workers, and process restarts invalidate in-memory job status and retry payloads. Multi-worker or multi-instance deployments require a shared job store and background-task coordination (such as a future Redis-backed implementation).

---

<div align="center">
  <b>Designed & Developed by Ritam Sur</b><br/>
  <sub><i>AI & Software Engineering Intern · PrepVector</i></sub>
</div>
