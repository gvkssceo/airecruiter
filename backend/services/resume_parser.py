# Resume text extraction from PDF and DOCX

import io
from pathlib import Path
from typing import Optional

import pdfplumber
from docx import Document as DocxDocument


ALLOWED_EXTENSIONS = {".pdf", ".docx"}
MAX_FILE_SIZE_MB = 10


def extract_text_from_pdf(file_content: bytes) -> str:
    """Extract text from PDF bytes using pdfplumber."""
    text_parts = []
    with pdfplumber.open(io.BytesIO(file_content)) as pdf:
        for page in pdf.pages:
            t = page.extract_text()
            if t:
                text_parts.append(t)
    return "\n".join(text_parts).strip()


def extract_text_from_docx(file_content: bytes) -> str:
    """Extract text from DOCX bytes using python-docx."""
    doc = DocxDocument(io.BytesIO(file_content))
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    # Also get text from tables if any
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                if cell.text.strip():
                    paragraphs.append(cell.text.strip())
    return "\n".join(paragraphs).strip()


def get_extension(filename: str) -> str:
    """Return lowercase file extension including dot."""
    return Path(filename).suffix.lower()


def parse_resume(file_content: bytes, filename: str) -> str:
    """
    Parse resume file (PDF or DOCX) and return extracted text.
    Raises ValueError for unsupported format or empty content.
    """
    ext = get_extension(filename)
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(f"Unsupported format. Allowed: PDF, DOCX. Got: {ext or 'unknown'}")

    if ext == ".pdf":
        text = extract_text_from_pdf(file_content)
    else:
        text = extract_text_from_docx(file_content)

    if not text or not text.strip():
        raise ValueError("Could not extract any text from the resume. File may be empty or image-only.")

    return text
