from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from utils.doc_parser import extract_text_from_url, chunk_text
from services.ai_client import get_embeddings, get_or_create_collection
import uuid

router = APIRouter()


class IngestRequest(BaseModel):
    materialId: str
    courseId: str
    fileUrl: str
    fileType: str
    title: str


@router.post("/ingest")
async def ingest_document(req: IngestRequest):
    """Extract text from a document, embed it, and store in ChromaDB."""
    try:
        # Extract text with page numbers
        pages = extract_text_from_url(req.fileUrl, req.fileType)
        if not pages:
            raise HTTPException(status_code=422, detail="No text could be extracted from document")

        embeddings_model = get_embeddings()
        collection = get_or_create_collection(f"course_{req.courseId}")

        all_chunks = []
        all_embeddings = []
        all_metadatas = []
        all_ids = []

        for page_text, page_num in pages:
            chunks = chunk_text(page_text, chunk_size=400, overlap=50)
            for chunk in chunks:
                if not chunk.strip():
                    continue
                embedding = embeddings_model.embed_query(chunk)
                chunk_id = str(uuid.uuid4())
                all_chunks.append(chunk)
                all_embeddings.append(embedding)
                all_metadatas.append({
                    "materialId": req.materialId,
                    "courseId": req.courseId,
                    "title": req.title,
                    "page": page_num,
                    "fileType": req.fileType,
                })
                all_ids.append(chunk_id)

        if all_chunks:
            # Batch upsert in groups of 100
            batch_size = 100
            for i in range(0, len(all_chunks), batch_size):
                collection.upsert(
                    documents=all_chunks[i:i+batch_size],
                    embeddings=all_embeddings[i:i+batch_size],
                    metadatas=all_metadatas[i:i+batch_size],
                    ids=all_ids[i:i+batch_size],
                )

        return {
            "success": True,
            "materialId": req.materialId,
            "chunksIndexed": len(all_chunks),
            "pagesProcessed": len(pages),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
