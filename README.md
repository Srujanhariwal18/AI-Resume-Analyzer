# CareerLens

[Open the workspace](https://ai-resume-analyzer-delta-six.vercel.app) and choose **Try a sample** for a complete review. The guest workspace runs in the browser. No account, model key or container is required.

## CareerLens AI

Open **Ask AI** on any page. Select a task and optionally attach text from the builder, analyzer, job description or career goal. Review the question, reference material and up to three previous exchanges before sending. Remove identifying details manually if needed. Only reviewed requests go to the API. The model sees the task instruction and language as well. AI suggestions can be wrong. Check each draft before applying it.

Set `OPENROUTER_API_KEY` on the Render service and redeploy. Existing deployments can also use the case-sensitive name `OpenRouter`. Never put it in a Vite variable. Settings → Check AI configuration verifies the active credential with OpenRouter’s key endpoint. It reports the variable name and warns about duplicates without exposing account details. Settings shows the server check time and clears the result after 30 seconds. A rejected chat credential invalidates a previous success. While a key is rejected, chat rechecks authentication at most once per 30 seconds before forwarding any more prompts. This does not test model availability. Only one backend key is needed. For local development use server/.env. Never put the key in Vercel, the browser or GitHub. The server uses OpenRouter’s free router first, with free Particle, Gemma, Intellect, GLM, Nemotron and Liquid alternatives. Input and output price caps are zero and data collection is denied. The review screen lets visitors disable one automatic retry after a temporary failure. Each attempt counts toward the 40 daily deployment attempts. Each IP may send three requests per minute and receive 20 successful cloud replies per day. The server prefers a recently successful free route for five minutes. It allows up to 72 seconds for first text on a single attempt, or 44 seconds on the free router when a second route is available. Named routes with retry enabled get 16 seconds. A distinct second attempt gets 28 seconds if the first failed before generating text. The review screen lets you opt out. Chat shows the route-switch countdown and a cooldown after rate limits. The current dialog holds up to 12 matching replies in memory for 10 minutes, keyed by task, language, question, reference and reviewed history. Use Regenerate to bypass reuse. Closing or changing chats clears the lookup cache. Normal local chat history is separate. When offline, chat can reuse a Qwen worker already loaded in this dialog without automatically downloading a model. It respects provider delays and never retries after showing generated text. The chat indicator uses recent requests on this server, not a paid probe. The six latest cloud exchanges are reviewable before sending. References can be reused from memory while the dialog remains open. If cloud chat fails, a compatible browser with an already available local LanguageModel can respond for English or Auto. Automatic fallback never initiates a model download. Alternatively, select on-device AI during review to load Qwen2.5 0.5B via WebLLM. This requires WebGPU and downloads roughly 300 MB of public model assets from Hugging Face and GitHub. The browser can cache them. Short prompts work best. Otherwise task-specific guidance uses your notes and saved goal. Local responses are excluded from cloud history.

Chats use the existing autosave preference. The latest five chats with up to twelve exchanges each are included in device storage and readable JSON exports. They are omitted from encrypted cloud backups. Confirmed edits to other workspace fields follow regular backup behavior. Unsent drafts and attachments clear on closing. Voice features require compatible installed on-device speech support.

## Using the workspace

- **Resume analyzer** reads PDF, DOCX, TXT, PNG and JPEG up to 5 MiB. PDF.js extracts text from up to 20 pages. Tesseract reads English, Hindi or Kannada on image-only pages and images. Check the text before scoring. Multi-column, mixed scan/text, handwriting and complex layouts may need manual corrections. The input limit is 60,000 characters.
- **Job matching** compares up to three descriptions, normalizes common aliases like JS and JavaScript, and shows matched and missing terms. Only the first usable target affects the readiness score. A small multinomial naive Bayes classifier fitted in the browser ranks roles from 35 curated profiles. These are suggestions, not hiring probabilities.
- **Resume builder** starts from notes, an import, analyzer text or a blank form. Choose among 12 templates. Reorder by dragging or using arrow buttons. Save up to ten snapshots, compare or restore them, polish wording and review the live score. Print / PDF uses the browser print dialog. Choose A4, disable browser headers and footers and check page breaks. Compact mode reduces space but cannot guarantee one page. DOCX export uses editable text with simple headings. QR codes appear in the print layout.
- **Compare resumes** shows score and keyword changes plus the first 30 added and removed lines. **Cover letter** has three editable templates. **Portfolio** exports a standalone HTML file from the draft. Check the file for personal information before publishing.
- **Job tracker** provides five stages, notes, dates, links and in-app follow-up reminders. **Interview prep** includes a timed question bank, STAR language cues, a practice history and short coding and aptitude quizzes. **Skill roadmap** offers 30, 60 or 90 days of milestones with study resources and progress tracking. STAR cues do not assess technical accuracy.
- **Offline use** starts after a successful first load of the production build on HTTPS or localhost. Settings reports when app assets are ready. Use Settings to prepare each OCR language and English spelling pack while online. Prepare them again after an app update. The service worker caches only the listed static resources. Close older tabs to activate a new release. External study links and cloud transfers need connectivity.

## Career tools and privacy

- **Overview** charts recent scores, practice history and the current offer rate. Use Quick start to change button colors or step through the tools. Press Ctrl+K or Cmd+K to search tools.
- **Career lab** at `#hub` includes career paths, project ideas, certification dates, coding milestones and spaced revision. Paste profile text for a local review. The optional GitHub lookup sends a username to the public GitHub API and reads up to 100 recent public repositories. It can be rate limited. LinkedIn review uses pasted text.
- **Evidence review** shows detected fields, reading order, missing skills, related concepts and project evidence. Related concepts use a curated vocabulary. They earn no exact-match points. Verify text order and redactions when exporting. Grammar, scoring and section detection assume English.
- **Voice practice** supports local recording and playback, typed transcripts, possible filler counts and estimated pace. On-device English dictation and reading aloud require compatible browser voices or installed language support. Audio stays in memory until the question changes or the tool closes.
- **My resumes** saves ten named copies separately from snapshots. Autosave checks revisions across tabs. Export unsaved edits before reloading a stale tab. Settings offers optional device encryption. Save the downloaded device code separately before enabling it. The code is required after reload and cannot be recovered. Local JSON exports remain readable. Cloud backup uses a separate code and has a smaller size limit. Offline transfer attempts wait up to one minute with Settings open.

## Readiness rubric

| Check | Points |
| --- | ---: |
| Job keyword coverage | 25 |
| Recognized skill overlap | 20 |
| Action lines and measurable outcomes | 15 |
| Standard section headings | 15 |
| Language and clarity | 10 |
| Education or credentials | 5 |
| Email and phone | 5 |
| Text formatting | 5 |

Repeated lines and unsupported claims reduce the score. Student mode uses lower evidence thresholds. Listed skills receive partial credit until demonstrated in actions. Weights for unavailable job checks are redistributed proportionally. The UI gives a breakdown, line-specific English grammar, punctuation and consistency hints and separate dictionary suggestions. Names and domain terms may be flagged. Visual layout, qualifications and real employer decisions cannot be inferred from this rubric. The browser implementation lives in client/src/intelligence.js. The older HTTP analysis and studio endpoints retain their original deterministic rubric for compatibility.

## Storage and optional sync

Autosave uses IndexedDB in the current browser profile by default. Settings lets you disable autosave, clear data or export and import readable JSON. Use one editing tab at a time. Local files and exports can contain personal information. Only review names, scores and dates are retained for recent reviews. Imported builder fields, target descriptions and saved practice answers are stored as workspace content. Source files and the analyzer text buffer are temporary.

For manual cross-device sync, open Settings, choose **New code**, copy the code somewhere private, then **Upload encrypted**. On the second device paste it and choose **Restore backup**. Re-enter the same code to upload changes. A revision check blocks stale writes. Export current edits before restoring another version. Restoring replaces the workspace. Only the last synced revision is remembered. There is no account recovery or automatic merge.

The client uses Web Crypto AES-GCM with a random 256-bit key and fresh 96-bit IV per upload. The recovery code never goes to the server. Treat it as a bearer secret. POST /api/sync uses a derived access token and a ciphertext of up to 400,000 base64 characters. MongoDB stores a digest of that token, ciphertext, version and expiry. Records become inaccessible after 30 days without an upload and a TTL index removes them asynchronously. Use **Delete cloud copy** to remove a backup early. Clearing browser data is separate. Keep TLS enabled and never log request bodies, tokens or recovery codes.

## Development

Use Node 24 and npm. The client works independently except for cloud transfers.

The browser runs the workspace. Optional legacy endpoints use built-in rules and templates. **No external AI provider, API key, or outbound model call is required.**

---

## ✨ Features

### Core Workspace Tools
| Tool | Route | Capabilities |
| :--- | :--- | :--- |
| **Resume Analyzer** | `#analyze` | Upload PDF/DOCX or paste plain text, inspect detected contact fields and sections, score structure, match keywords across up to 3 job descriptions, review bullet rewrite suggestions, and export a PDF report. |
| **Resume Builder** | `#build` | Edit Profile, Experience, Projects, Education, and Skills live; import parsed text from the Analyzer or generate structured drafts from notes; switch between 12 layouts; preview suggestions before applying; undo the last edit; print via the browser's **Save as PDF**. |
| **Cover Letter** | `#letter` | Generate an editable, role-targeted cover letter draft from your current resume sections and export via print/PDF. |
| **Mock Interview** | `#interview` | Practice role-specific and behavioral questions with structured feedback. |
| **Skill Roadmap** | `#roadmap` | Generate a 30, 60 or 90 day target-role learning plan with interactive progress tracking. |
| **Compare Resumes** | `#compare` | Compare two uploaded PDF/DOCX versions side by side (with up to 1 optional target job) and view trimmed line additions and removals (up to 30 each). |

Review generated drafts after changing targets. Export a copy before clearing browser storage.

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
npm run dev
```

For encrypted sync, copy server/.env.example to server/.env if needed and set MONGODB_URI, PORT and CLIENT_URL. Run `npm run server` in another terminal. The development proxy uses port 5000. Set TRUST_PROXY_HOPS only for a verified proxy chain. Auth routes and account history are restricted to isolated legacy tests. No public account workflow is exposed.

## Verification and deployment

```sh
npm --prefix server test
npm --prefix client test
npm run build
cd client
npx playwright install chromium
npm run test:e2e
```

Use CHANNEL=chrome to test with installed Chrome, or SITE to test a deployed build. The web suite uses synthetic data, offline mode, an intercepted backup transport and axe-core. The server suite runs against an isolated MongoDB instance. Set MONGOMS_SYSTEM_BINARY and MONGOMS_VERSION to reuse a local binary. Run npm audit in both packages before deploying.

Build the client with Vite. Serve client/dist over HTTPS and route /api to the Express service, or set VITE_API_URL at build time. The client Vercel configuration proxies to the Render service. The backend requires MongoDB with permission to create indexes. GET /api/health checks the database. Monitor deployment health, capacity, storage use, timeouts and 429 responses. Hosting and database allowances depend on your plan.

## Legacy HTTP scoring

| Criterion | Base Weight | With First-Role Job Description |
| :--- | :---: | :---: |
| Contact details (email & phone) | 15 | 12 |
| Core sections (Education, Skills, Experience/Projects) | 30 | 24 |
| Measurable outcomes (up to 3 quantified lines) | 20 | 16 |
| Bullets or action verbs (up to 5 lines) | 20 | 16 |
| Line length (≤ 160 characters) | 15 | 12 |
| First-role keyword coverage | — | 20 |


## License

MIT · Srujan Hariwal
