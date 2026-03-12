# ATS analysis service: orchestrate parsing + GPT analysis

import asyncio
from typing import Optional

from models.response_models import ATSAnalysisResponse
from services.resume_parser import parse_resume
from utils.gpt_client import analyze_resume_with_gpt, analyze_resume_with_gpt_async


def analyze_resume(
    resume_file_content: bytes,
    resume_filename: str,
    job_description: str,
    openai_api_key: Optional[str] = None,
) -> ATSAnalysisResponse:
    """
    Sync pipeline: extract text from resume, then one GPT call. Use analyze_resume_async for async + retries.
    """
    resume_text = parse_resume(resume_file_content, resume_filename)
    return analyze_resume_with_gpt(
        resume_text=resume_text,
        job_description=job_description.strip(),
        api_key=openai_api_key,
    )


async def analyze_resume_async(
    resume_file_content: bytes,
    resume_filename: str,
    job_description: str,
    openai_api_key: Optional[str] = None,
) -> ATSAnalysisResponse:
    """
    Async pipeline: extract text in thread, then single OpenAI request.
    """
    resume_text = await asyncio.to_thread(
        parse_resume, resume_file_content, resume_filename
    )
    return await analyze_resume_with_gpt_async(
        resume_text=resume_text,
        job_description=job_description.strip(),
        api_key=openai_api_key,
    )
