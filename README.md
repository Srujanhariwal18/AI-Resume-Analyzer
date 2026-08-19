# 📄 AI Resume Analyzer & Optimizer

<div align="center">

[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.19-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini%20AI-SDK-8E75B2?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

<p align="center">
  <b>Transform resumes into high-impact, ATS-optimized career assets with AI-driven scoring, bullet rewrites, multi-role semantic matching, side-by-side comparison, and instant PDF report export.</b>
</p>

[Key Features](#-key-features) •
[System Architecture](#-system-architecture) •
[Tech Stack](#-tech-stack) •
[Quick Start](#-quick-start) •
[API Reference](#-api-endpoints) •
[Configuration](#-environment-variables) •
[Deployment](#-deployment) •
[Troubleshooting](#-troubleshooting--faq) •
[License](#-license)

---

</div>

## 📌 Overview

**AI Resume Analyzer** is a production-grade full-stack platform engineered to bridge the gap between job candidates and modern Applicant Tracking Systems (ATS). Powered by **Google Gemini AI**, the application conducts in-depth structural ATS audits, semantic skill matching across single or multiple job descriptions, bullet-point quantification analysis with before/after rewrites, side-by-side version comparison, and client-side PDF export.

---

## ✨ Key Features

### 1. 🛡️ ATS Compatibility & Structural Audit
- **Layout & Structure Verification:** Flags multi-column tables, text embedded in graphic elements, missing standard section headers (*Work Experience*, *Education*, *Skills*), and formatting inconsistencies.
- **Multimodal Visual Inspection:** Leverages multimodal PDF parsing to analyze visual layout spacing, font hierarchy, and readability alongside extracted text.

### 2. 🎯 Multi-Job Semantic Skill Matching
- **Semantic Understanding:** Evaluates domain relevance and context rather than relying on exact keyword counting.
- **Multi-Role Target Comparison:** Analyze your resume against up to **3 target job descriptions** simultaneously to find the best role match.
- **Detailed Scoring Breakdown:** Computes Hard Skills, Soft Skills, and Experience Match percentages with interactive matched and missing skill tags.

### 3. ⚡ Impact & Metric Quantification Rewriter
- **Weak Bullet Detection:** Identifies passive statements and duties lacking measurable impact.
- **Actionable AI Rewrites:** Generates strong before/after rewrites powered by active verbs, quantified results (X-Y-Z formula), and clear improvement rationale.

### 4. 🔄 Side-by-Side Resume Comparison (Diff Mode)
- **Version Comparison:** Compare two resume versions (e.g., *Draft 1* vs. *Revised Draft*) simultaneously.
- **Diff Intelligence:** Calculates score delta (`+/-`), flags specific improvements, highlights regressions, and provides an executive summary of changes.

### 5. 📊 Interactive Analytics & PDF Export
- **Visual Dashboards:** Animated score gauges, radar charts for skills/experience distributions, and structured feedback cards.
- **Exportable Reports:** Generate and download high-resolution PDF audit reports directly in the browser via `jsPDF`.

### 6. 🕒 History & Data Management
- **Persistent Storage:** Automatically saves previous audits to MongoDB (Mongoose) for progress tracking and trend analysis over time.
- **Selective & Bulk Deletion:** Delete individual unwanted analysis records or clear the entire history with a single click and confirmation safeguard.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    User(["User / Candidate"]) -->|Upload PDF or DOCX| Client["React + Vite Frontend"]
    User -->|Paste Job Descriptions| Client

    Client -->|1. Extract Text & Base64| Server["Express API Server"]
    Server -->|PDF-Parse / Mammoth| Server

    Client -->|2. Request Analysis / Comparison| Server
    Server -->|Multimodal Prompt & Schema| Gemini["Google Gemini AI"]
    Gemini -->|Structured JSON Output| Server

    Server -->|Zod Validation| Server
    Server -->|Persist Analysis Doc| MongoDB[("MongoDB Database")]
    Server -->|Validated Results| Client

    Client -->|Render Dashboards & Bullet Rewrites| User
    Client -->|Generate PDF Audit Report| PDF["Downloadable PDF"]
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend Framework** | [React 18](https://reactjs.org/) + [Vite 5](https://vitejs.dev/) | High-performance reactive user interface |
| **Styling** | [Tailwind CSS 3](https://tailwindcss.com/) | CareerLens SaaS theme (light canvas dashboard with a dark sidebar layout) |
| **Data Visualization** | [Recharts](https://recharts.org/) | Progressive score progression graphs and analytics |
| **Icons** | [Lucide React](https://lucide.dev/) | Clean, modern UI iconography |
| **PDF Generation** | [jsPDF](https://github.com/parallax/jsPDF) | Client-side exportable audit reports |
| **Backend Server** | [Node.js](https://nodejs.org/) + [Express 4](https://expressjs.com/) | RESTful API server & file processing |
| **AI Engine** | [@google/generative-ai](https://www.npmjs.com/package/@google/generative-ai) | Google Gemini Flash multimodal intelligence |
| **File Parsing** | [pdf-parse](https://www.npmjs.com/package/pdf-parse), [mammoth](https://www.npmjs.com/package/mammoth), [multer](https://www.npmjs.com/package/multer) | PDF/DOCX text extraction & memory buffering |
| **Database & ODM** | [MongoDB](https://www.mongodb.com/) + [Mongoose](https://mongoosejs.com/) | Document persistence with connection retry logic |
| **Schema Validation** | [Zod](https://zod.dev/) | Strict runtime schema validation for AI JSON payloads |

---

## 📁 Project Structure

```text
ai-resume-analyzer/
├── api/
│   └── index.js                 # Serverless bridge for Vercel deployment
├── client/                      # React frontend application
│   ├── public/                  # Static assets and favicons
│   ├── src/
│   │   ├── components/
│   │   │   ├── BulletRewrites.jsx   # Bullet point improvement cards with rationale
│   │   │   ├── CompareResumes.jsx   # Side-by-side version comparison
│   │   │   ├── FeedbackList.jsx     # ATS warnings, formatting issues & strengths
│   │   │   ├── FileUpload.jsx       # Drag-and-drop resume uploader with preview
│   │   │   ├── History.jsx          # History drawer with score trends & deletion
│   │   │   ├── MultiJobMatch.jsx    # Multi-role matching tabs & skill breakdown
│   │   │   ├── ResultSkeleton.jsx   # Loading state skeleton loader
│   │   │   ├── ScoreCard.jsx        # Overall score & category badges
│   │   │   └── SkillChips.jsx       # Matched vs missing skill tags
│   │   ├── utils/
│   │   │   └── generatePdfReport.js # Client-side PDF export utility
│   │   ├── api.js                   # Client API request helpers & error handling
│   │   ├── App.jsx                  # Main application container
│   │   ├── index.css                # Tailwind CSS and glassmorphic styles
│   │   └── main.jsx                 # React root entry point
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/                      # Node.js Express API backend
│   ├── models/
│   │   └── Analysis.js          # Mongoose schema & model definition
│   ├── routes/
│   │   └── analysis.js          # API endpoints (/analyze, /compare, /history)
│   ├── schemas/
│   │   └── analysisSchema.js    # Zod validation schemas for AI responses
│   ├── utils/
│   │   └── extractText.js       # PDF and DOCX text extraction utilities
│   ├── db.js                    # Database connection manager with auto-reconnect
│   ├── index.js                 # Express server bootstrap & middleware
│   ├── package.json
│   └── .env.example
├── vercel.json                  # Monorepo build and API rewrite routing config
├── package.json                 # Monorepo root scripts
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.0.0 or higher)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)
- [MongoDB](https://www.mongodb.com/atlas/database) instance (local or MongoDB Atlas cluster URI)
- [Google Gemini API Key](https://aistudio.google.com/app/apikey)

---

### Step 1: Clone Repository
```bash
git clone https://github.com/Srujanhariwal18/AI-Resume-Analyzer.git
cd AI-Resume-Analyzer
```

---

### Step 2: Configure Environment Variables

#### 1. Backend Configuration (`server/.env`)
Create a `.env` file in the `server` directory:
```bash
cp server/.env.example server/.env
```
Populate the values:
```env
# Required: Google Gemini API Key
GEMINI_API_KEY=your_gemini_api_key_here

# Required: MongoDB Connection String
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/resume-analyzer?retryWrites=true&w=majority

# Optional: Server Port (default 5000)
PORT=5000

# Optional: Frontend Client URL for CORS
CLIENT_URL=http://localhost:5173
```

#### 2. Frontend Configuration (`client/.env.development`)
Create a `.env.development` file in the `client` directory:
```bash
cp client/.env.example client/.env.development
```
```env
VITE_API_URL=http://localhost:5000/api
```

---

### Step 3: Install Dependencies & Run Locally

#### Option A: Running with Monorepo Root Scripts (Recommended)
```bash
# Install dependencies across both client and server
cd server && npm install && cd ../client && npm install && cd ..

# Terminal 1: Start Backend Server
npm run server

# Terminal 2: Start Frontend Development Server
npm run dev
```

#### Option B: Running Independently

**Start Backend:**
```bash
cd server
npm install
npm run dev
```
*Backend runs on `http://localhost:5000`*

**Start Frontend:**
```bash
cd client
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173`*

---

## ⚙️ Environment Variables

### Backend (`server/.env`)
| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `GEMINI_API_KEY` | **Yes** | — | Google Gemini API Key from Google AI Studio |
| `MONGODB_URI` | **Yes** | — | MongoDB connection string (Atlas or local) |
| `PORT` | No | `5000` | Port for the Express server to listen on |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed CORS origin for frontend client |

### Frontend (`client/.env.development` / `.env.production`)
| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `VITE_API_URL` | No | `/api` | Base URL for API requests (e.g., `https://ai-resume-analyzer-y3m2.onrender.com/api` or `http://localhost:5000/api`) |

---

## 📡 API Endpoints

| Method | Endpoint | Description | Request Body / Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | API status and database health | None |
| `GET` | `/health` | Server healthcheck endpoint | None |
| `POST` | `/api/extract-text` | Extract text and base64 from PDF/DOCX | `multipart/form-data` with `resume` file |
| `POST` | `/api/analyze` | Run ATS audit and multi-job semantic match | `{ resumeFileName, resumeText, jobDescriptions, fileBase64, mimeType }` |
| `POST` | `/api/compare` | Side-by-side comparison of two resume versions | `{ resume1: { ... }, resume2: { ... }, jobDescription }` |
| `GET` | `/api/history` | List recent analysis summaries (top 20) | None |
| `GET` | `/api/history/:id` | Fetch full analysis record by ID | URL parameter `:id` |
| `DELETE` | `/api/history/:id` | Delete a specific analysis record | URL parameter `:id` |
| `DELETE` | `/api/history` | Clear all analysis history records | None |

---

## 🚢 Deployment

### Recommended: Vercel (Frontend) + Render (Backend)

#### 1. Backend on Render
- **Repository**: Connect your GitHub repository.
- **Root Directory**: `server`
- **Environment**: `Node`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Environment Variables**:
  - `GEMINI_API_KEY`: Your Google Gemini API key.
  - `MONGODB_URI`: Your MongoDB Atlas connection URI.
  - `PORT`: `5000` (or leave default assigned by Render).

#### 2. Frontend on Vercel
- **Repository**: Connect your GitHub repository.
- **Root Directory**: `client`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_API_URL`: `https://ai-resume-analyzer-y3m2.onrender.com/api` (points to your deployed Render API)

### Alternative: All-in-One Vercel (Frontend & Serverless API)
The repository includes a ready-to-use [`vercel.json`](file:///d:/Projects/Ai%20resume%20analyzer/vercel.json) and serverless bridge [`api/index.js`](file:///d:/Projects/Ai%20resume%20analyzer/api/index.js).

1. Import your repository root to [Vercel](https://vercel.com).
2. Set the **Framework Preset** to `Vite`.
3. Add Environment Variables in the Vercel Dashboard:
   - `GEMINI_API_KEY`: Your Google Gemini API Key.
   - `MONGODB_URI`: Your MongoDB Atlas URI.
4. Deploy! Vercel will build the client bundle and route `/api/*` requests to the Express serverless function.

---

## ❓ Troubleshooting & FAQ

<details>
<summary><b>1. "File is too large" error during resume upload</b></summary>
The maximum file size limit is configured to <b>5 MB</b> in <code>server/routes/analysis.js</code> to optimize parsing speed and memory usage. Compress your PDF or export a standard document version.
</details>

<details>
<summary><b>2. MongoDB Connection Issues / Timeout</b></summary>
Ensure that your MongoDB Atlas cluster has <b>Network Access</b> configured to allow connections from your IP address (or <code>0.0.0.0/0</code> for cloud deployments). Check that your credentials in <code>MONGODB_URI</code> are properly URL-encoded.
</details>

<details>
<summary><b>3. Render Free Tier Cold Starts</b></summary>
If hosting on Render's free tier, the backend server will sleep after 15 minutes of inactivity. The client includes automatic cold-start detection and will prompt you if the server takes ~50s to wake up on the first request.
</details>

<details>
<summary><b>4. Gemini API Key Quota / Invalid Key</b></summary>
Ensure you have generated a valid Gemini API key from <a href="https://aistudio.google.com/app/apikey">Google AI Studio</a> and added it to <code>server/.env</code> under <code>GEMINI_API_KEY</code>.
</details>

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork the project.
2. Create your feature branch: `git checkout -b feature/AmazingFeature`
3. Commit your changes: `git commit -m 'Add some AmazingFeature'`
4. Push to the branch: `git push origin feature/AmazingFeature`
5. Open a Pull Request.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

<div align="center">
  Made with ❤️ by <a href="https://github.com/Srujanhariwal18">Srujan Hariwal</a>
</div>
