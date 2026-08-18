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
  <b>Transform resumes into high-impact, ATS-optimized career assets with AI-driven scoring, bullet rewrites, multi-role semantic matching, and version comparison.</b>
</p>

[Key Features](#-key-features) •
[Architecture](#-system-architecture) •
[Tech Stack](#-tech-stack) •
[Quick Start](#-quick-start) •
[API Reference](#-api-endpoints) •
[Deployment](#-deployment) •
[License](#-license)

---

</div>

## 📌 Overview

**AI Resume Analyzer** is an end-to-end full-stack platform designed to eliminate the guesswork from job applications. Leveraging **Google Gemini AI**, the application conducts comprehensive structural ATS audits, semantic skill matching against one or multiple target job descriptions, bullet-point quantification audits, and side-by-side resume version comparisons with downloadable PDF audit reports.

---

## ✨ Key Features

### 1. 🛡️ ATS Compatibility & Structural Audit
- **Layout & Parse Inspection:** Flags multi-column tables, text embedded inside images, missing standard section headers (e.g., *Experience*, *Education*, *Skills*), and formatting inconsistencies.
- **Multimodal Visual Inspection:** Ingests raw text and PDF base64 payloads to evaluate layout integrity.

### 2. 🎯 Multi-Job Semantic Skill Matching
- **Beyond Keyword Matching:** Employs semantic understanding to compare candidate experience against required qualifications.
- **Multi-Role Target:** Simultaneously evaluate your resume against up to **3 target job descriptions** to identify role-specific fit.
- **Granular Scoring Breakdown:** Computes Hard Skills, Soft Skills, and Experience Match percentages alongside matched and missing skill chips.

### 3. ⚡ Impact & Metric Quantification Rewriter
- **Action-Oriented Bullet Suggestions:** Detects passive or unquantified resume bullet points.
- **Actionable AI Rewrites:** Generates strong before/after rewrites with quantified impact metrics and rationale for each suggestion.

### 4. 🔄 Side-by-Side Resume Comparison (Diff Mode)
- **Version Comparison:** Compare two resume versions (e.g., *Draft 1* vs. *Revised Draft*) side-by-side.
- **Diff Intelligence:** Calculates score delta (`+/-`), highlights specific improvements, flags regressions, and provides an executive summary of changes.

### 5. 📊 Interactive Analytics & PDF Export
- **Visual Dashboards:** Animated score gauges, radar charts for skills/experience distributions, and structured feedback cards.
- **Exportable Reports:** Download comprehensive PDF analysis reports directly in the browser via `jsPDF`.

### 6. 🕒 History & Data Management
- **Persistent Storage:** Saves past audits with MongoDB (Mongoose), allowing instant retrieval of previous scores, feedback, and job matching history.
- **Selective & Bulk Deletion:** Delete individual unwanted analysis records or clear the entire history with a single click and confirmation safeguard.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    User([User / Candidate]) -->|Upload PDF / DOCX| Client[React + Vite Frontend]
    User -->|Paste Job Description| Client

    Client -->|1. Extract Text & Base64| Server[Express API Server]
    Server -->|PDF-Parse / Mammoth| Server

    Client -->|2. Request Analysis / Comparison| Server
    Server -->|Multimodal Prompt & Schema| Gemini[Google Gemini AI]
    Gemini -->|Structured JSON Output| Server

    Server -->|Zod Validation| Server
    Server -->|Persist Analysis Doc| MongoDB[(MongoDB Database)]
    Server -->|Validated Results| Client

    Client -->|Render Scorecards & Bullet Rewrites| User
    Client -->|Export PDF Audit Report| PDF[Downloadable PDF]
```

---

## 🛠️ Tech Stack

### Frontend
- **Framework:** [React 18](https://reactjs.org/) + [Vite](https://vitejs.dev/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/)
- **Charts & Visualizations:** [Recharts](https://recharts.org/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **PDF Generation:** [jsPDF](https://github.com/parallax/jsPDF)

### Backend
- **Runtime:** [Node.js](https://nodejs.org/) (ES Modules)
- **Framework:** [Express 4](https://expressjs.com/)
- **AI Integration:** [@google/generative-ai](https://www.npmjs.com/package/@google/generative-ai) (Google Gemini Flash)
- **Document Parsing:** [pdf-parse](https://www.npmjs.com/package/pdf-parse), [mammoth](https://www.npmjs.com/package/mammoth), [multer](https://www.npmjs.com/package/multer)
- **Database & ODM:** [MongoDB](https://www.mongodb.com/) + [Mongoose](https://mongoosejs.com/)
- **Validation:** [Zod](https://zod.dev/)

---

## 📁 Project Structure

```text
ai-resume-analyzer/
├── api/
│   └── index.js                 # Serverless entry point (for Vercel)
├── client/                      # React frontend application
│   ├── public/                  # Static assets
│   ├── src/
│   │   ├── components/
│   │   │   ├── BulletRewrites.jsx   # Bullet point improvement cards
│   │   │   ├── CompareResumes.jsx   # Side-by-side version comparison
│   │   │   ├── FeedbackList.jsx     # ATS warnings and strengths list
│   │   │   ├── FileUpload.jsx       # Drag-and-drop resume uploader
│   │   │   ├── History.jsx          # Past analysis history drawer
│   │   │   ├── MultiJobMatch.jsx    # Multi-role matching tabs & chips
│   │   │   ├── ResultSkeleton.jsx   # Loading state skeleton
│   │   │   ├── ScoreCard.jsx        # Overall & category score badges
│   │   │   └── SkillChips.jsx       # Matched vs missing skill tags
│   │   ├── utils/
│   │   │   └── generatePdfReport.js # Client-side PDF export utility
│   │   ├── api.js                   # Client API request helpers
│   │   ├── App.jsx                  # Main application container
│   │   ├── index.css                # Global Tailwind CSS styles
│   │   └── main.jsx                 # React root entry
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/                      # Node.js Express API backend
│   ├── models/
│   │   └── Analysis.js          # Mongoose schema & model definition
│   ├── routes/
│   │   └── analysis.js          # API route handlers (/analyze, /compare, /history)
│   ├── schemas/
│   │   └── analysisSchema.js    # Zod validation schemas for AI responses
│   ├── utils/
│   │   └── extractText.js       # Text and buffer extraction helpers
│   ├── db.js                    # Database connection manager with retry logic
│   ├── index.js                 # Express server bootstrap
│   ├── package.json
│   └── .env.example
├── vercel.json                  # Monorepo build and API rewrite config
├── package.json                 # Monorepo root scripts
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.0.0 or higher)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)
- [MongoDB](https://www.mongodb.com/atlas/database) instance (local or MongoDB Atlas URI)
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
Fill in the required credentials:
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
# Install dependencies
cd server && npm install && cd ../client && npm install && cd ..

# In Terminal 1: Start Backend Server
npm run server

# In Terminal 2: Start Frontend Development Server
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

## 📡 API Endpoints

| Method | Endpoint | Description | Request Body / Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | API status and database health | None |
| `GET` | `/health` | Healthcheck endpoint | None |
| `POST` | `/api/extract-text` | Extract text and base64 from PDF/DOCX | `multipart/form-data` (`resume` file) |
| `POST` | `/api/analyze` | Run full ATS & semantic match audit | `{ resumeFileName, resumeText, jobDescription, jobDescriptions, fileBase64, mimeType }` |
| `POST` | `/api/compare` | Compare two resumes side-by-side | `{ resume1: { resumeFileName, resumeText, ... }, resume2: { ... }, jobDescription }` |
| `GET` | `/api/history` | List recent analysis records | Returns top 20 recent summary records |
| `GET` | `/api/history/:id` | Fetch full analysis record by ID | URL parameter `:id` |
| `DELETE` | `/api/history/:id` | Delete a specific analysis record | URL parameter `:id` |
| `DELETE` | `/api/history` | Clear all analysis history records | None |


---

## 🚢 Deployment

### Deploying to Vercel
The repository includes a ready-to-use [`vercel.json`](file:///d:/Projects/Ai%20resume%20analyzer/vercel.json) and serverless bridge [`api/index.js`](file:///d:/Projects/Ai%20resume%20analyzer/api/index.js).

1. Import your GitHub repository to [Vercel](https://vercel.com).
2. Set the **Framework Preset** to `Vite`.
3. Add the following Environment Variables in the Vercel Dashboard:
   - `GEMINI_API_KEY`: Your Google Gemini API Key.
   - `MONGODB_URI`: Your MongoDB Atlas URI.
4. Deploy! Vercel will automatically build the client bundle and route `/api/*` requests to the serverless function.

### Deploying Backend to Render / Railway / VPS
1. Set Build Command: `cd server && npm install`
2. Set Start Command: `cd server && npm start`
3. Configure environment variables (`GEMINI_API_KEY`, `MONGODB_URI`, `PORT`).
4. Update `client`'s `VITE_API_URL` to point to your live backend URL.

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
