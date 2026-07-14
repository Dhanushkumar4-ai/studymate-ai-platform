import io
import requests
from typing import List, Tuple


def extract_text_from_url(url: str, file_type: str) -> List[Tuple[str, int]]:
    """Download file and extract text. Returns list of (text, page_number) tuples."""
    response = requests.get(url, timeout=30)
    response.raise_for_status()
    content = response.content

    if file_type in ("pdf",):
        return _extract_pdf(content)
    elif file_type in ("ppt", "pptx"):
        return _extract_pptx(content)
    elif file_type in ("doc", "docx"):
        return _extract_docx(content)
    elif file_type == "txt":
        text = content.decode("utf-8", errors="ignore")
        # Split into chunks of ~1000 chars as "pages"
        chunks = [text[i:i+1000] for i in range(0, len(text), 1000)]
        return [(chunk, i+1) for i, chunk in enumerate(chunks)]
    else:
        # Try as plain text
        try:
            text = content.decode("utf-8", errors="ignore")
            return [(text[:5000], 1)]
        except Exception:
            return [("Could not extract text from this file type.", 1)]


def _extract_pdf(content: bytes) -> List[Tuple[str, int]]:
    try:
        import fitz  # PyMuPDF
        doc = fitz.open(stream=content, filetype="pdf")
        pages = []
        for page_num in range(len(doc)):
            page = doc.load_page(page_num)
            text = page.get_text()
            if text.strip():
                pages.append((text, page_num + 1))
        return pages if pages else [("No text could be extracted from this PDF.", 1)]
    except Exception as e:
        return [(f"PDF extraction error: {str(e)}", 1)]


def _extract_pptx(content: bytes) -> List[Tuple[str, int]]:
    try:
        from pptx import Presentation
        prs = Presentation(io.BytesIO(content))
        slides = []
        for i, slide in enumerate(prs.slides):
            text_parts = []
            for shape in slide.shapes:
                if hasattr(shape, "text") and shape.text.strip():
                    text_parts.append(shape.text)
            if text_parts:
                slides.append(("\n".join(text_parts), i + 1))
        return slides if slides else [("No text found in presentation.", 1)]
    except Exception as e:
        return [(f"PPTX extraction error: {str(e)}", 1)]


def _extract_docx(content: bytes) -> List[Tuple[str, int]]:
    try:
        from docx import Document
        doc = Document(io.BytesIO(content))
        full_text = "\n".join([p.text for p in doc.paragraphs if p.text.strip()])
        # Split into chunks as pseudo-pages
        chunk_size = 800
        chunks = [full_text[i:i+chunk_size] for i in range(0, len(full_text), chunk_size)]
        return [(chunk, i+1) for i, chunk in enumerate(chunks)] if chunks else [("Empty document.", 1)]
    except Exception as e:
        return [(f"DOCX extraction error: {str(e)}", 1)]


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
    """Split text into overlapping chunks."""
    words = text.split()
    chunks = []
    for i in range(0, len(words), chunk_size - overlap):
        chunk = " ".join(words[i:i + chunk_size])
        if chunk.strip():
            chunks.append(chunk)
    return chunks
