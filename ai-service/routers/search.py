from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from services.ai_client import get_embeddings, get_or_create_collection

router = APIRouter()


class SearchRequest(BaseModel):
    query: str
    courseId: Optional[str] = None
    userId: str
    topK: int = 10


@router.post("/semantic-search")
async def semantic_search(req: SearchRequest):
    """Semantic (concept-level) search across all course materials."""
    try:
        embeddings_model = get_embeddings()
        query_embedding = embeddings_model.embed_query(req.query)

        results_list = []

        if req.courseId:
            # Search within specific course
            collection_names = [f"course_{req.courseId}"]
        else:
            # Search all courses (limited scope)
            collection_names = [f"course_{req.courseId}"] if req.courseId else []

        for coll_name in collection_names:
            try:
                collection = get_or_create_collection(coll_name)
                results = collection.query(
                    query_embeddings=[query_embedding],
                    n_results=min(req.topK, 20),
                )
                if results["documents"] and results["documents"][0]:
                    for doc, meta, dist in zip(
                        results["documents"][0],
                        results["metadatas"][0],
                        results["distances"][0],
                    ):
                        results_list.append({
                            "snippet": doc[:400] + "..." if len(doc) > 400 else doc,
                            "source": meta.get("title", "Unknown"),
                            "page": meta.get("page", 1),
                            "materialId": meta.get("materialId", ""),
                            "courseId": meta.get("courseId", ""),
                            "relevanceScore": round(1 - dist, 3),
                        })
            except Exception:
                continue

        # Sort by relevance
        results_list.sort(key=lambda x: x["relevanceScore"], reverse=True)

        # If no results, return helpful message
        if not results_list:
            return {
                "results": [],
                "query": req.query,
                "message": "No relevant content found. Make sure documents are uploaded and processed.",
                "success": True,
            }

        return {"results": results_list[:req.topK], "query": req.query, "success": True}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
