<div align="center">

# CareerLens · Resume Analyzer

**Privacy-first resume analysis, version comparison, job-description keyword matching, and career studio tools — powered entirely by deterministic server-side rules and templates.**

[![CI Verify](https://github.com/Srujanhariwal18/AI-Resume-Analyzer/actions/workflows/ci.yml/badge.svg)](https://github.com/Srujanhariwal18/AI-Resume-Analyzer/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%209-47A248?logo=mongodb&logoColor=white)

[Live App](https://ai-resume-analyzer-delta-six.vercel.app) · [Features](#-features) · [Quick Start](#-local-setup) · [API Reference](#-api-reference) · [Deployment](#-deployment-checklist)

</div>

---

## Overview

**CareerLens** extracts text from PDF and DOCX resumes inside an isolated worker process, evaluates resume structure with a transparent scoring rubric, measures keyword coverage across up to three job descriptions, compares two resume versions line by line, and exports downloadable PDF reports.

Everything runs on the application server using built-in rules and templates (`text-rules-v1`). **No external AI provider, API key, or outbound model call is required.**

---

## ✨ Features

### Core Workspace Tools
| Tool | Route | Capabilities |
| :--- | :--- | :--- |
| **Resume Analyzer** | `#analyzer` | Upload PDF/DOCX or paste plain text, inspect detected contact fields and sections, score structure, match keywords across up to 3 job descriptions, review bullet rewrite suggestions, and export a PDF report. |
| **Resume Builder** | `#builder` | Edit Profile, Experience, Projects, Education, and Skills live; import parsed text from the Analyzer or generate structured drafts from notes; switch between **Classic**, **Modern**, and **Minimal** layouts; preview suggestions before applying; undo the last edit; print via the browser's **Save as PDF**. |
| **Cover Letter** | `#letter` | Generate an editable, role-targeted cover letter draft from your current resume sections and export via print/PDF. |
| **Mock Interview** | `#interview` | Practice 3 template-generated interview questions for your target role and receive structured feedback checking answer length and numeric details. |
| **Skill Roadmap** | `#roadmap` | Generate a 4-week target-role learning plan with interactive progress tracking. |
| **Compare Resumes** | `#compare` | Compare two uploaded PDF/DOCX versions side by side (with up to 1 optional target job) and view trimmed line additions and removals (up to 30 each). |

> **Note:** Editing your resume draft or changing the target role clears dependent studio outputs to avoid stale results. Studio drafts are stored in browser memory during navigation — export or print to PDF before refreshing.

### Security & Reliability Highlights
- **Sandboxed document parsing**: Each PDF/DOCX extraction runs in a forked Node worker (`server/utils/parser.js`) with a 192 MB V8 heap cap, 12-second timeout, and a concurrency limit of 4 active parses.
- **Upload & archive safety**: Enforces magic-byte validation, 5 MiB per-file limit, 20-page PDF cap, and DOCX zip-bomb protection (20 MiB uncompressed cap, max 500 entries, encrypted archives rejected).
- **Privacy by default**: Guest mode is enabled out of the box; login UI, account routes, and history storage are disabled unless `ACCOUNTS_ENABLED=true`.
- **Hardened HTTP & rate limiting**: Uses `helmet`, strict `CLIENT_URL` CORS allowlisting, request IDs (`X-Request-Id`), `Cache-Control: no-store`, Zod schema validation, per-process rate limits, and MongoDB-backed daily usage quotas.

---

## 🏗️ Architecture

```mermaid
flowchart LR
  User["Browser Client (React 18 + Vite)"] -->|"/api/*"| API["Express 5 Server"]
  API --> Worker["Isolated Parser Worker (PDF / DOCX)"]
  API --> Engine["Rules & Template Engine (text-rules-v1)"]
  API --> DB[("MongoDB (Quotas, Optional Accounts & TTL Reports)")]
```

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 7, Tailwind CSS 3, Lucide React, Recharts, jsPDF |
| **Backend** | Node.js 24, Express 5, Mongoose 9, Zod 4, Multer 2, Helmet, CORS, `express-rate-limit` |
| **Document Parsing** | `pdf-parse`, `mammoth`, `yauzl` (isolated child process) |
| **Testing & CI** | Node built-in test runner (`node --test`), Supertest, `mongodb-memory-server`, Vitest, React Testing Library, GitHub Actions |

---

## 📂 Project Structure

```text
.
├── .github/workflows/ci.yml   # CI: tests, production build, npm audit
├── api/index.js               # Legacy serverless entry point (avoid for file parsing)
├── client/
│   ├── src/
│   │   ├── App.jsx            # Workspace shell, navigation, analyzer flow
│   │   ├── api.js             # API client helpers
│   │   ├── components/        # Studio, CompareResumes, ScoreCard, History, Account, etc.
│   │   └── utils/             # jsPDF report generator
│   ├── vercel.json            # Split-hosting rewrites (/api -> Render backend)
│   └── vite.config.js         # Local dev server (port 5173) & /api proxy
├── server/
│   ├── index.js               # Express app, middleware, health & static serving
│   ├── routes/analysis.js     # Extract, analyze, compare, studio & history routes
│   ├── schemas/               # Zod request validation schemas
│   ├── models/Analysis.js     # Mongoose report schema with 30-day TTL index
│   ├── utils/
│   │   ├── extractText.js     # Forked worker coordinator & limits
│   │   └── parser.js          # PDF/DOCX extraction worker
│   ├── scoring.js             # Deterministic scoring & version diff logic
│   ├── coach.js               # Report assembly & coaching rules
│   ├── studio.js              # Career Studio request validation & dispatch
│   ├── templates.js           # Built-in draft, letter & roadmap templates
│   ├── practice.js            # Interview question & answer feedback templates
│   ├── security.js            # Auth (scrypt), sessions, quotas & rate limiting
│   ├── db.js                  # MongoDB connection with single transient retry
│   ├── check-db.js            # Connectivity check script
│   ├── load-check.js          # Synthetic concurrency & latency check
│   └── migrate.js             # Transactional legacy unowned-record quarantine
├── package.json               # Root scripts (dev, server, build)
└── vercel.json                # Root Vercel deployment configuration
```

---

## 🚀 Local Setup

### Prerequisites
- **Node.js 24** and `npm`
- **MongoDB** (local instance or Atlas URI)

### 1. Install dependencies
```sh
npm ci --prefix client
npm ci --prefix server
```

### 2. Configure environment variables
Copy `server/.env.example` to `server/.env`:
```sh
cp server/.env.example server/.env
```

#### Server environment (`server/.env`)
| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `MONGODB_URI` | Yes | — | MongoDB connection string (used for quotas, health checks, and optional accounts/history). |
| `PORT` | No | `5000` | Port for the Express server. |
| `CLIENT_URL` | No | `http://localhost:5173` | Comma-separated exact allowed CORS origins. |
| `TRUST_PROXY_HOPS` | No | `0` (`1` on Render) | Number of trusted reverse proxies for accurate client IP rate limiting. |
| `ACCOUNTS_ENABLED` | No | `false` | Set to `true` only when enabling `/api/auth` routes and saved report history. |
| `NODE_ENV` | No | — | Set to `production` to serve `client/dist` and emit structured JSON request logs. |

#### Client environment (optional)
Only set `VITE_API_URL` (see `client/.env.example`) when hosting the frontend separately from the API. During local development, Vite proxies `/api` to `http://localhost:5000`.

### 3. Run the app
Start the API and client in separate terminals:
```sh
npm run server
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) to launch the guest workspace.

---

## 📊 Scoring Rubric

The deterministic rubric (`text-rules-v1`) scores extracted resume text out of **100 points**:

| Criterion | Base Weight | With First-Role Job Description |
| :--- | :---: | :---: |
| Contact details (email & phone) | 15 | 12 |
| Core sections (Education, Skills, Experience/Projects) | 30 | 24 |
| Measurable outcomes (up to 3 quantified lines) | 20 | 16 |
| Bullets or action verbs (up to 5 lines) | 20 | 16 |
| Line length (≤ 160 characters) | 15 | 12 |
| First-role keyword coverage | — | 20 |

- Each component is rounded independently.
- **Keyword coverage** is the percentage of distinct filtered job-description terms found as exact tokens in the resume. It cannot infer implicit experience, synonyms, or proficiency levels.
- **Limitations**: English headings and rule-based checks can miss non-standard formatting, and image-only/scanned PDFs require pasted text. Visual layout is not evaluated, and scores have no demonstrated correlation with hiring outcomes. Always review generated suggestions before use.

---

## 🔌 API Reference

### Public & Guest Endpoints
| Method & Path | Rate Limit | Cost | Description |
| :--- | :---: | :---: | :--- |
| `GET /` | — | — | Returns `{ service: "CareerLens" }`. |
| `GET /health`, `GET /api/health` | — | — | Pings MongoDB; returns `{ status: "ready", mode: "rules" }` or `503`. |
| `POST /api/extract-text` | 15/min | 0 | Multipart `resume` (PDF/DOCX). Independent of MongoDB. |
| `POST /api/analyze` | 10/min | 1 | Multipart `resume` or `resumeText`, `jobs` (JSON array string, 0–3 items), optional `save` (`"true"`/`"false"`). |
| `POST /api/compare` | 6/min | 2 | Two multipart `resume` files and 0–1 job in `jobs`. Comparisons are never stored. |
| `POST /api/studio` | 10/min | 1 | JSON `{ action, draft, role, notes?, question?, answer? }`. Actions: `build`, `improve`, `letter`, `questions`, `review`, `roadmap`. Excluded from history. |

### Optional Account & History Endpoints
Enabled only when `ACCOUNTS_ENABLED=true`. Pass `Authorization: Bearer <token>` on protected routes.
- `POST /api/auth/register` / `POST /api/auth/login` — JSON `{ name, password }` (`name`: 3–40 chars `[a-z0-9_-]`, `password`: 12–128 chars). Passwords hashed with `scrypt`; sessions expire after 8 hours.
- `POST /api/auth/logout` — Revokes the current server session.
- `GET /api/history` — Cursor-paginated list of owned reports (`?before=<id>`, 20 per page).
- `GET /api/history/:id` — Retrieve a single owned report.
- `DELETE /api/history/:id` — Delete a single owned report.
- `DELETE /api/history` — Clear all reports belonging to the current user.

### Input Limits & Quotas
- **File size**: 5 MiB per file; PDFs up to 20 pages; DOCX up to 20 MiB uncompressed / 500 entries.
- **Text length**: Resume up to 60,000 characters; each job description up to 12,000 characters.
- **Daily quotas** (reset at UTC midnight): **20 units** per account, **60 units** per IP, **500 units** globally (`analyze` = 1, `studio` = 1, `compare` = 2).
- **Global `/api` throttle**: 90 requests/min per process.

---

## 🔒 Data Handling & Legacy Migration

- **Guest mode**: Guests cannot save reports. Uploaded documents are parsed in memory and discarded after responding.
- **Optional saved reports**: Include filename, derived keywords, coaching excerpts, and a SHA-256 fingerprint for per-account reuse — full source documents and raw resume fields are excluded. Reports carry a **30-day MongoDB TTL index** (`expiresAt`) and disappear from queries immediately upon expiration.
- **Authentication**: Browser bearer tokens stay in memory only (lost on refresh) and have no password recovery flow.
- **Legacy records**: Historical records without an `owner` remain inaccessible and do not auto-expire. Do **not** assign old records by filename. Use `server/migrate.js` to audit and quarantine them transactionally (requires a replica set or sharded cluster):
  ```sh
  cd server

  # Dry run: count unowned records
  node migrate.js

  # After backing up, disabling old API access, and verifying the target DB:
  node migrate.js --apply
  ```
  This moves unowned records into `legacy_resume_quarantine` while preserving original IDs and leaving owned records untouched.

---

## ✅ Verification & Operational Checks

```sh
# Run unit & integration test suites
npm --prefix server test
npm --prefix client test

# Build the production frontend
npm run build

# Verify MongoDB connectivity using server/.env
npm --prefix server run check:db

# Run synthetic concurrency & latency benchmark (starts a temporary DB)
node server/load-check.js
```

Server integration tests use an isolated `mongodb-memory-server` instance and assert zero unexpected outbound network calls. To reuse a preinstalled MongoDB binary instead of downloading one, set `MONGOMS_SYSTEM_BINARY` and `MONGOMS_VERSION`.

GitHub Actions (`.github/workflows/ci.yml`) automatically runs both test suites, the production build, and `npm audit --audit-level=high` for `server/` and `client/` on every push and pull request.

---

## 🚢 Deployment Checklist

1. **Host on a long-running Node runtime** with child processes enabled (required for `server/utils/parser.js`). Build with `npm run build` and start with `NODE_ENV=production npm run server` to serve `client/dist` from Express on the same origin. For split hosting, deploy `client/` separately with `VITE_API_URL` pointing to the Node host. Avoid the legacy root serverless setup for file processing.
2. **Configure networking & DB security**: Enforce TLS, use a least-privilege database user with index creation permissions (verify unique and TTL indexes), set exact `CLIENT_URL` origins, and set `TRUST_PROXY_HOPS` strictly to your verified proxy count.
3. **Set ingress & runtime limits**: Allow 12 MiB multipart payloads and ≥ 100s upstream timeouts, apply host memory/concurrency limits, and monitor `X-Request-Id`, latency, `429`, and `5xx` counts without logging request bodies, authorization headers, or report contents.
4. **Stage before release**: Verify `/health`, PDF/DOCX extraction, scan rejection, three-role analysis, version comparison, and (if enabled) registration, logout, account isolation, and history deletion using synthetic inputs. Roll back only to a release that enforces owner-scoped access.

---

## License

No `LICENSE` file is currently included in this repository. All rights reserved unless a license is added.

---

<div align="center">
  Built by <a href="https://github.com/Srujanhariwal18">Srujan Hariwal</a>
</div>
