# Resume analysis API router – async, single and batch

import asyncio
import logging
import os
import traceback
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from openai import RateLimitError

# Ensure .env is loaded when this module is used
_load_env_dir = Path(__file__).resolve().parent.parent
load_dotenv(_load_env_dir / ".env")
load_dotenv(_load_env_dir.parent / ".env")

logger = logging.getLogger(__name__)

from models.response_models import ATSAnalysisResponse, BatchAnalysisResponse, BatchResultItem
from services.ats_analyzer import analyze_resume_async

router = APIRouter(prefix="/api", tags=["analyze"])

MAX_UPLOAD_BYTES = 10 * 1024 * 1024


def _get_api_key() -> str:
    """Read OpenAI API key from env; raise HTTPException if missing."""
    api_key = (
        os.environ.get("OPENAI_API_KEY")
        or os.environ.get("\ufeffOPENAI_API_KEY")
    )
    api_key = (api_key or "").strip()
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="OPENAI_API_KEY is not set. Add it to your .env file.",
        )
    return api_key


def _rate_limit_error_detail(e: RateLimitError) -> tuple[int, str]:
    """Map RateLimitError to (status_code, detail message)."""
    err_body = getattr(e, "body", None) or {}
    err_inner = err_body.get("error") if isinstance(err_body, dict) else {}
    code = err_inner.get("code", "") if isinstance(err_inner, dict) else ""
    if code == "insufficient_quota":
        return (
            402,
            "OpenAI quota exceeded. Add a payment method or wait for quota reset. "
            "See https://platform.openai.com/account/billing",
        )
    return (
        429,
        "OpenAI rate limit or quota exceeded. Check billing at https://platform.openai.com/account/billing",
    )


@router.post(
    "/analyze-resume",
    response_model=ATSAnalysisResponse,
    summary="Analyze resume against job description",
    description="Upload a resume (PDF/DOCX) and job description; returns ATS score and feedback. One OpenAI request per analysis with retries.",
)
async def analyze_resume_endpoint(
    resume_file: UploadFile = File(..., description="Resume file (PDF or DOCX)"),
    job_description: str = Form(..., description="Job description text"),
) -> ATSAnalysisResponse:
    """
    Single resume analysis: one OpenAI /chat/completions request. Returns proper JSON errors on failure.
    """
    if not job_description or not job_description.strip():
        raise HTTPException(status_code=400, detail="Job description is required.")

    content = await resume_file.read()
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Maximum size: {MAX_UPLOAD_BYTES // (1024*1024)} MB.",
        )
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    api_key = _get_api_key()

    try:
        result = await analyze_resume_async(
            content,
            resume_file.filename or "resume.pdf",
            job_description.strip(),
            api_key,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RateLimitError as e:
        status_code, detail = _rate_limit_error_detail(e)
        raise HTTPException(status_code=status_code, detail=detail)
    except Exception as e:
        tb = traceback.format_exc()
        logger.error("Resume analysis failed: %s\n%s", e, tb)
        # Return a safe message to frontend; do not expose stack traces
        raise HTTPException(
            status_code=500,
            detail="Analysis failed. Please try again or check your API key and quota.",
        )


@router.post(
    "/analyze-resume-batch",
    response_model=BatchAnalysisResponse,
    summary="Analyze multiple resumes",
    description="Upload multiple resumes (PDF/DOCX) and job description; returns ATS results for each.",
)
async def analyze_resume_batch_endpoint(
    job_description: str = Form(..., description="Job description text"),
    resume_files: list[UploadFile] = File(..., description="Resume files (PDF or DOCX)"),
) -> BatchAnalysisResponse:
    """
    Multiple resume analysis: one OpenAI request per file, run in parallel.
    """
    if not job_description or not job_description.strip():
        raise HTTPException(status_code=400, detail="Job description is required.")
    if not resume_files:
        raise HTTPException(status_code=400, detail="At least one resume file is required.")

    api_key = _get_api_key()
    results: list[BatchResultItem] = []

    async def analyze_one(uf: UploadFile) -> BatchResultItem:
        content = await uf.read()
        if len(content) > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=400,
                detail=f"File {uf.filename or '?'} too large. Max {MAX_UPLOAD_BYTES // (1024*1024)} MB.",
            )
        if len(content) == 0:
            raise HTTPException(status_code=400, detail=f"File {uf.filename or '?'} is empty.")
        result = await analyze_resume_async(
            content,
            uf.filename or "resume.pdf",
            job_description.strip(),
            api_key,
        )
        return BatchResultItem(filename=uf.filename or "resume.pdf", result=result)

    try:
        tasks = [analyze_one(uf) for uf in resume_files]
        batch_results = await asyncio.gather(*tasks)
        return BatchAnalysisResponse(results=list(batch_results))
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RateLimitError as e:
        status_code, detail = _rate_limit_error_detail(e)
        raise HTTPException(status_code=status_code, detail=detail)
    except Exception as e:
        tb = traceback.format_exc()
        logger.error("Batch analysis failed: %s\n%s", e, tb)
        raise HTTPException(
            status_code=500,
            detail="Analysis failed. Please try again or check your API key and quota.",
        )
