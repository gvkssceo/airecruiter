# AI Recruiter - ATS Resume Analyzer - FastAPI application

import logging
import sys
from pathlib import Path

from dotenv import load_dotenv

# Load .env from backend folder, then from project root (so root .env works when running from backend/)
_backend_dir = Path(__file__).resolve().parent
load_dotenv(_backend_dir / ".env")
load_dotenv(_backend_dir.parent / ".env")

# Ensure exceptions are visible in the console
logging.basicConfig(
    level=logging.INFO,
    format="%(levelname)s %(name)s %(message)s",
    stream=sys.stdout,
)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers.analyze import router as analyze_router

app = FastAPI(
    title="AI Recruiter – ATS Resume Analyzer",
    description="Analyze a candidate's resume against a job description and get ATS score and feedback.",
    version="1.0.0",
)

# CORS for React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze_router)


@app.get("/")
def root():
    return {"message": "AI Recruiter ATS API", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok"}
