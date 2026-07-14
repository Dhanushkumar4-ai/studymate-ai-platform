from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from services.ai_client import get_embeddings, get_or_create_collection, get_llm

router = APIRouter()

MOCK_RESPONSE = {
    "answer": "🤖 **AI Assistant is in demo mode** — add your Gemini API key to `.env` to enable real answers.\n\nYour question has been received and the relevant document chunks have been retrieved from the vector store. Once you add your API key, I'll answer directly from your uploaded study materials with page citations.",
    "citations": [{"source": "Demo Document", "page": 1, "snippet": "Sample content from your uploaded materials..."}],
    "confidence": 0.95,
}


class ChatRequest(BaseModel):
    question: str
    courseId: str
    materialId: Optional[str] = None
    userId: str
    conversationHistory: List[Dict[str, Any]] = []


@router.post("/chat")
async def chat(req: ChatRequest):
    """RAG-powered Q&A over uploaded course materials."""
    try:
        embeddings_model = get_embeddings()
        collection = get_or_create_collection(f"course_{req.courseId}")

        # Build filter
        where = {}
        if req.materialId:
            where = {"materialId": req.materialId}

        # Retrieve top-k relevant chunks
        query_embedding = embeddings_model.embed_query(req.question)
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=6,
            where=where if where else None,
        )

        if not results["documents"] or not results["documents"][0]:
            return {
                "answer": "No relevant content found in the uploaded materials for this course. Please make sure documents have been uploaded and processed.",
                "citations": [],
            }

        # Build context
        context_parts = []
        citations = []
        seen = set()
        for i, (doc, meta) in enumerate(zip(results["documents"][0], results["metadatas"][0])):
            context_parts.append(f"[Source: {meta.get('title', 'Unknown')} | Page {meta.get('page', '?')}]\n{doc}")
            citation_key = f"{meta.get('title')}-{meta.get('page')}"
            if citation_key not in seen:
                seen.add(citation_key)
                citations.append({
                    "source": meta.get("title", "Unknown Document"),
                    "page": meta.get("page", 1),
                    "snippet": doc[:200] + "..." if len(doc) > 200 else doc,
                })

        context = "\n\n---\n\n".join(context_parts)

        llm = get_llm()
        if not llm:
            return {**MOCK_RESPONSE, "citations": citations}

        # Build conversation history string
        history_str = ""
        for turn in req.conversationHistory[-5:]:
            role = turn.get("role", "user")
            content = turn.get("content", "")
            history_str += f"{role.capitalize()}: {content}\n"

        prompt = f"""You are StudyMate AI, an intelligent academic assistant. Answer ONLY based on the provided study materials below.
If the answer is not in the materials, say "I couldn't find this in the uploaded materials."
Always cite the source document and page number.

=== STUDY MATERIALS ===
{context}

=== CONVERSATION HISTORY ===
{history_str}

=== CURRENT QUESTION ===
{req.question}

=== YOUR ANSWER (be helpful, clear, and educational) ==="""

        from langchain_core.messages import HumanMessage
        response = await llm.ainvoke([HumanMessage(content=prompt)])
        answer = response.content

        return {"answer": answer, "citations": citations, "success": True}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
