# Response models for API - Pydantic schemas

from pydantic import BaseModel, Field
from typing import List, Optional

# Weights for weighted ATS score (must sum to 100)
SECTION_WEIGHTS = {
    "skills": 40,
    "experience": 30,
    "projects": 15,
    "education": 10,
    "certifications": 5,
}


class SectionScores(BaseModel):
    """Per-section scores (0-100 each), used to compute weighted total."""
    skills: int = Field(0, ge=0, le=100)
    experience: int = Field(0, ge=0, le=100)
    projects: int = Field(0, ge=0, le=100)
    education: int = Field(0, ge=0, le=100)
    certifications: int = Field(0, ge=0, le=100)


def compute_weighted_score(section_scores: SectionScores) -> int:
    """Compute overall ATS score from section scores and SECTION_WEIGHTS."""
    total = 0
    for key, weight in SECTION_WEIGHTS.items():
        total += getattr(section_scores, key, 0) * weight
    return min(100, max(0, round(total / 100)))


class BatchResultItem(BaseModel):
    """Single result in a batch analysis response."""
    filename: str
    result: "ATSAnalysisResponse"


class BatchAnalysisResponse(BaseModel):
    """Response for batch resume analysis."""
    results: List[BatchResultItem]


class ATSAnalysisResponse(BaseModel):
    """Structured response from ATS analysis."""

    ats_score: int = Field(..., ge=0, le=100, description="ATS compatibility score 0-100 (weighted)")
    section_scores: Optional[SectionScores] = Field(default=None, description="Per-section scores 0-100")
    matching_skills: List[str] = Field(default_factory=list, description="Skills that match the JD")
    missing_skills: List[str] = Field(default_factory=list, description="Skills from JD not found in resume")
    strengths: List[str] = Field(default_factory=list, description="Resume strengths")
    weaknesses: List[str] = Field(default_factory=list, description="Resume weaknesses")
    suggestions: List[str] = Field(default_factory=list, description="Improvement suggestions")
    missing_keywords: List[str] = Field(default_factory=list, description="Important JD keywords missing in resume")

    model_config = {"json_schema_extra": {"example": {
        "ats_score": 78,
        "section_scores": {"skills": 85, "experience": 75, "projects": 70, "education": 80, "certifications": 60},
        "matching_skills": ["Python", "FastAPI", "SQL"],
        "missing_skills": ["Docker", "AWS"],
        "strengths": ["Strong backend experience"],
        "weaknesses": ["Missing cloud experience"],
        "suggestions": ["Add cloud deployment experience"],
        "missing_keywords": ["microservices", "docker", "kubernetes"]
    }}}


# Update forward ref for BatchResultItem
BatchResultItem.model_rebuild()
