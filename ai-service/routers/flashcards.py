import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from services.ai_client import get_embeddings, get_or_create_collection, get_llm

router = APIRouter()

MOCK_CARDS = [
    {"front": "What is RAG?", "back": "Retrieval-Augmented Generation — a technique that combines vector search with LLM generation to answer questions from specific documents.", "topic": "AI Concepts", "difficulty": "medium"},
    {"front": "What is StudyMate AI?", "back": "An AI-powered learning platform that combines course management, RAG-based Q&A, quiz generation, flashcards, and study planning in one application.", "topic": "Platform", "difficulty": "easy"},
    {"front": "What is ChromaDB?", "back": "An open-source vector database used to store and retrieve document embeddings for semantic search.", "topic": "Technology", "difficulty": "medium"},
]


class FlashcardRequest(BaseModel):
    courseId: str
    materialId: Optional[str] = None
    count: int = 20


@router.post("/flashcards")
async def generate_flashcards(req: FlashcardRequest):
    """Generate study flashcards from course materials."""
    try:
        embeddings_model = get_embeddings()
        collection = get_or_create_collection(f"course_{req.courseId}")

        query_embedding = embeddings_model.embed_query("key concepts definitions terms important facts")
        where = {"materialId": req.materialId} if req.materialId else None
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=15,
            where=where,
        )

        if not results["documents"] or not results["documents"][0]:
            return {"cards": MOCK_CARDS, "success": True}

        context = "\n\n".join(results["documents"][0])
        llm = get_llm()

        if not llm:
            return {"cards": MOCK_CARDS, "success": True}

        prompt = f"""You are a study tool expert. Create {req.count} high-quality flashcards from the study material.

Each flashcard should test ONE concept, term, definition, or fact.
The front should be a clear question or term.
The back should be the complete, accurate answer.

=== STUDY MATERIAL ===
{context[:6000]}

Return ONLY a valid JSON array. Each object must have:
- front: string (question or term, max 100 chars)
- back: string (answer, max 300 chars)
- topic: string (topic from the material)
- difficulty: "easy" | "medium" | "hard"

JSON array only, no markdown:"""

        from langchain_core.messages import HumanMessage
        response = await llm.ainvoke([HumanMessage(content=prompt)])

        raw = response.content.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip()

        cards = json.loads(raw)
        return {"cards": cards[:req.count], "success": True}

    except json.JSONDecodeError:
        return {"cards": MOCK_CARDS, "success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
