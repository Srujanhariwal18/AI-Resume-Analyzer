<<<<<<< HEAD
# AI-Resume-Analyzer
=======
# AI Resume Analyzer

An AI-powered resume analyzer that checks ATS compatibility, does semantic skill matching against a job description, audits bullet points for missing metrics, and suggests rewrites — built with React, Node.js/Express, MongoDB, and the Gemini API.

## Features
- PDF/DOCX resume upload and text extraction
- ATS structural audit (multi-column layouts, missing headers, text-in-images)
- Semantic skill matching (not just exact keywords) against a job description
- Bullet point quantification audit with before/after rewrite suggestions
- Overall score, hard skills, soft skills, and experience-level scoring
- Analysis history stored in MongoDB

## Tech Stack
- Frontend: React, Vite, Tailwind CSS
- Backend: Node.js, Express
- Database: MongoDB (Mongoose)
- AI: Google Gemini API
- Validation: Zod

## Setup

### Backend
```bash
cd server
npm install
cp .env.example .env   # add your GEMINI_API_KEY and MONGODB_URI
node index.js
```

### Frontend
```bash
cd client
npm install
npm run dev
```

## Environment Variables (server/.env)
```env
GEMINI_API_KEY=your_key_here
MONGODB_URI=your_mongodb_connection_string
PORT=5000
```

## Project Structure
```
ai-resume-analyzer/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── BulletRewrites.jsx
│   │   │   ├── FeedbackList.jsx
│   │   │   ├── FileUpload.jsx
│   │   │   ├── History.jsx
│   │   │   ├── ScoreCard.jsx
│   │   │   └── SkillChips.jsx
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/
│   ├── models/
│   │   └── Analysis.js
│   ├── routes/
│   │   └── analysis.js
│   ├── schemas/
│   │   └── analysisSchema.js
│   ├── utils/
│   │   └── extractText.js
│   ├── db.js
│   ├── index.js
│   └── package.json
├── .gitignore
└── README.md
```

## License
MIT
>>>>>>> 585840e (Initial commit: AI resume analyzer with ATS audit, semantic matching, and Gemini integration)
