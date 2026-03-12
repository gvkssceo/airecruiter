# OpenAI GPT client for ATS analysis (sync and async, single request per analysis)

import json
import re
from typing import Optional

from openai import AsyncOpenAI, OpenAI, OpenAIError, RateLimitError
from models.response_models import (
    ATSAnalysisResponse,
    SectionScores,
    compute_weighted_score,
)

# System prompt for ATS-style analysis (weighted by section)
ATS_SYSTEM_PROMPT = """You are an advanced ATS system and AI recruiter used by large tech companies.
Analyze the candidate's resume against the job description and evaluate how well the resume matches the role.

Score the resume in these five sections (each 0–100). We will combine them with these weights:
- Skills: weight 40 — match between resume skills and JD requirements
- Experience: weight 30 — relevance and depth of work experience
- Projects: weight 15 — relevance of projects to the role
- Education: weight 10 — education fit for the role
- Certifications: weight 5 — relevant certifications

Also provide:
- matching_skills: list of skills from the resume that match the JD
- missing_skills: skills from the JD not found in the resume
- strengths: resume strengths
- weaknesses: resume weaknesses
- suggestions: how to improve the resume
- missing_keywords: important JD keywords missing in the resume

Return ONLY valid JSON in this format (no other text):
{
  "section_scores": {
    "skills": 0,
    "experience": 0,
    "projects": 0,
    "education": 0,
    "certifications": 0
  },
  "matching_skills": [],
  "missing_skills": [],
  "strengths": [],
  "weaknesses": [],
  "suggestions": [],
  "missing_keywords": []
}

Each value in section_scores must be an integer from 0 to 100. Do not return any explanation outside JSON. No markdown code blocks. Only the raw JSON object."""


def get_openai_client(api_key: Optional[str] = None) -> OpenAI:
    """Create sync OpenAI client. Uses OPENAI_API_KEY from env if not passed."""
    return OpenAI(api_key=api_key)


def get_async_openai_client(api_key: Optional[str] = None) -> AsyncOpenAI:
    """Create async OpenAI client. Single request, no retries."""
    return AsyncOpenAI(api_key=api_key, max_retries=0)


def extract_json_from_response(text: str) -> str:
    """Extract JSON object from model response (handles markdown code blocks)."""
    text = text.strip()
    # Remove markdown code block if present
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```\s*$", "", text)
    return text.strip()


def _parse_ats_response(raw_content: str) -> ATSAnalysisResponse:
    """Parse raw model output into ATSAnalysisResponse."""
    json_str = extract_json_from_response(raw_content or "{}")
    try:
        data = json.loads(json_str)
    except json.JSONDecodeError as e:
        raise ValueError(f"Invalid JSON from model: {e}. Raw (first 500 chars): {(raw_content or '')[:500]}") from e

    def _int_score(v):
        try:
            return int(v) if v is not None else 0
        except (TypeError, ValueError):
            return 0

    def _str_list(v):
        if v is None:
            return []
        if isinstance(v, list):
            return [str(x) for x in v]
        return []

    section_scores = None
    raw_sections = data.get("section_scores")
    if isinstance(raw_sections, dict):
        section_scores = SectionScores(
            skills=max(0, min(100, _int_score(raw_sections.get("skills")))),
            experience=max(0, min(100, _int_score(raw_sections.get("experience")))),
            projects=max(0, min(100, _int_score(raw_sections.get("projects")))),
            education=max(0, min(100, _int_score(raw_sections.get("education")))),
            certifications=max(0, min(100, _int_score(raw_sections.get("certifications")))),
        )

    if section_scores is not None:
        ats_score = compute_weighted_score(section_scores)
    else:
        ats_score = max(0, min(100, _int_score(data.get("ats_score"))))

    return ATSAnalysisResponse(
        ats_score=ats_score,
        section_scores=section_scores,
        matching_skills=_str_list(data.get("matching_skills")),
        missing_skills=_str_list(data.get("missing_skills")),
        strengths=_str_list(data.get("strengths")),
        weaknesses=_str_list(data.get("weaknesses")),
        suggestions=_str_list(data.get("suggestions")),
        missing_keywords=_str_list(data.get("missing_keywords")),
    )


async def analyze_resume_with_gpt_async(
    resume_text: str,
    job_description: str,
    api_key: Optional[str] = None,
) -> ATSAnalysisResponse:
    """
    Single OpenAI chat completion per call. No retries; 429 is surfaced to the caller.
    """
    client = get_async_openai_client(api_key=api_key)
    user_content = f"""JOB DESCRIPTION:
{job_description}

---
CANDIDATE RESUME:
{resume_text}
"""
    try:
        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": ATS_SYSTEM_PROMPT},
                {"role": "user", "content": user_content},
            ],
            temperature=0.3,
        )
    except RateLimitError:
        raise
    except OpenAIError as e:
        msg = getattr(e, "message", None) or getattr(e, "body", None) or str(e)
        raise RuntimeError(f"OpenAI API error: {msg}") from e
    raw_content = response.choices[0].message.content or "{}"
    return _parse_ats_response(raw_content)


def analyze_resume_with_gpt(
    resume_text: str,
    job_description: str,
    api_key: Optional[str] = None,
) -> ATSAnalysisResponse:
    """
    Sync version: one chat completion per call. Use analyze_resume_with_gpt_async for async.
    """
    client = get_openai_client(api_key=api_key)
    user_content = f"""JOB DESCRIPTION:
{job_description}

---
CANDIDATE RESUME:
{resume_text}
"""
    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": ATS_SYSTEM_PROMPT},
                {"role": "user", "content": user_content},
            ],
            temperature=0.3,
        )
    except RateLimitError:
        raise
    except OpenAIError as e:
        msg = getattr(e, "message", None) or getattr(e, "body", None) or str(e)
        raise RuntimeError(f"OpenAI API error: {msg}") from e
    raw_content = response.choices[0].message.content or "{}"
    return _parse_ats_response(raw_content)
