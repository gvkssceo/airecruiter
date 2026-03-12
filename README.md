# AI Recruiter – ATS Resume Analyzer

A production-ready full-stack app that analyzes a candidate's resume against a job description and returns an **ATS score** plus detailed feedback (matching/missing skills, strengths, weaknesses, suggestions, missing keywords).

## Tech Stack

- **Backend:** Python, FastAPI, OpenAI GPT API, pdfplumber (PDF), python-docx (DOCX), Pydantic, Uvicorn
- **Frontend:** React (Vite), TailwindCSS, Axios

## Project Structure

```
ai Recrutier/
├── backend/
│   ├── main.py              # FastAPI app, CORS, routes
│   ├── routers/
│   │   └── analyze.py       # POST /api/analyze-resume
│   ├── services/
│   │   ├── resume_parser.py # PDF/DOCX text extraction
│   │   └── ats_analyzer.py  # Orchestrates parse + GPT
│   ├── models/
│   │   └── response_models.py # Pydantic response schema
│   ├── utils/
│   │   └── gpt_client.py    # OpenAI client + ATS prompt
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/     # ResumeUpload, JobDescription, etc.
│   │   ├── pages/Home.jsx
│   │   ├── services/api.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Setup and Run

### 1. Backend

Use **Python 3.10, 3.11, or 3.12** (3.14 may lack pre-built wheels for some deps).

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
# source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit .env and set: OPENAI_API_KEY=your_api_key_here

uvicorn main:app --reload
```

API runs at **http://127.0.0.1:8000**. Docs: http://127.0.0.1:8000/docs.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at **http://localhost:5173**. It talks to the backend via Vite proxy (`/api` → `http://127.0.0.1:8000`).

### 3. Environment Variables

- **Backend:** In `backend/.env` set `OPENAI_API_KEY=your_openai_api_key`.

## API

- **POST /api/analyze-resume**  
  - **Content-Type:** `multipart/form-data`  
  - **Fields:**  
    - `resume_file`: PDF or DOCX  
    - `job_description`: string  
  - **Response:** JSON with `ats_score`, `matching_skills`, `missing_skills`, `strengths`, `weaknesses`, `suggestions`, `missing_keywords`.

## Features

- Resume upload (PDF/DOCX) with client-side validation
- Job description text area
- AI analysis via GPT with a fixed ATS-style prompt
- Results: ATS score (0–100), matching/missing skills, strengths/weaknesses, suggestions, missing keywords
- Modern UI: card layout, circular score, skill sections, responsive

## License

MIT.
