import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from services.ai_client import get_embeddings, get_or_create_collection, get_llm

router = APIRouter()

MOCK_QUESTIONS = [
    {"type": "mcq", "question": "What is the primary purpose of this concept? (Demo - add API key for real questions)", "options": ["Option A", "Option B", "Option C", "Option D"], "correctAnswer": 0, "explanation": "This is a demo question. Add your Gemini API key to generate real quiz questions from your materials.", "difficulty": "medium", "topic": "Demo Topic", "points": 1},
    {"type": "true_false", "question": "This platform supports AI-powered quizzes. (Demo Question)", "options": ["True", "False"], "correctAnswer": 0, "explanation": "StudyMate AI generates real questions from your uploaded study materials when an API key is configured.", "difficulty": "easy", "topic": "Demo Topic", "points": 1},
    {"type": "fill_blank", "question": "StudyMate AI uses _______ to find relevant content from documents. (Demo)", "options": [], "correctAnswer": "RAG (Retrieval-Augmented Generation)", "explanation": "RAG combines vector search with LLM generation.", "difficulty": "medium", "topic": "Demo Topic", "points": 1},
]


class QuizGenerateRequest(BaseModel):
    courseId: str
    materialId: Optional[str] = None
    type: str = "mixed"
    difficulty: str = "mixed"
    count: int = 10
    topic: Optional[str] = None


@router.post("/quiz/generate")
async def generate_quiz(req: QuizGenerateRequest):
    """Generate quiz questions from course materials using AI."""
    try:
        embeddings_model = get_embeddings()
        collection = get_or_create_collection(f"course_{req.courseId}")

        search_query = f"{req.topic or 'important concepts'} questions {req.difficulty}"
        query_embedding = embeddings_model.embed_query(search_query)

        where = {"materialId": req.materialId} if req.materialId else None
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=12,
            where=where,
        )

        if not results["documents"] or not results["documents"][0]:
            return {"questions": MOCK_QUESTIONS[:req.count], "success": True}

        context = "\n\n".join(results["documents"][0])
        llm = get_llm()

        if not llm:
            return {"questions": MOCK_QUESTIONS[:req.count], "success": True}

        type_instruction = ""
        if req.type == "mcq":
            type_instruction = "Generate ONLY Multiple Choice Questions with 4 options (A/B/C/D). correctAnswer should be the index (0-3)."
        elif req.type == "true_false":
            type_instruction = "Generate ONLY True/False questions. options should be ['True', 'False']. correctAnswer should be 0 (True) or 1 (False)."
        elif req.type == "fill_blank":
            type_instruction = "Generate ONLY Fill-in-the-Blank questions. Use _______ for the blank. correctAnswer is the word/phrase."
        elif req.type == "short_answer":
            type_instruction = "Generate ONLY Short Answer Questions. correctAnswer is the ideal 1-2 sentence answer."
        elif req.type == "coding":
            type_instruction = "Generate ONLY coding/programming questions relevant to the material. correctAnswer is the solution code."
        else:
            type_instruction = "Mix of MCQ, True/False, and Fill-in-the-Blank questions."

        difficulty_filter = f"Difficulty: {req.difficulty}." if req.difficulty != "mixed" else "Mix of easy, medium, and hard questions."

        prompt = f"""You are an expert exam question generator. Create {req.count} high-quality quiz questions from the study material below.

{type_instruction}
{difficulty_filter}
{f'Focus on topic: {req.topic}' if req.topic else 'Cover various topics from the material.'}

=== STUDY MATERIAL ===
{context[:6000]}

Return ONLY a valid JSON array. Each object must have these exact fields:
- type: "mcq" | "true_false" | "fill_blank" | "short_answer" | "coding"
- question: string
- options: array of strings (empty [] for fill_blank/short_answer/coding)
- correctAnswer: number (index) for mcq/true_false, string for others
- explanation: string (why this is the correct answer)
- difficulty: "easy" | "medium" | "hard"
- topic: string (topic name from the material)
- points: number (1 for easy, 2 for medium, 3 for hard)

JSON array only, no markdown, no explanation outside JSON:"""

        from langchain_core.messages import HumanMessage
        response = await llm.ainvoke([HumanMessage(content=prompt)])

        # Parse JSON
        raw = response.content.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip()

        questions = json.loads(raw)
        return {"questions": questions[:req.count], "success": True}

    except json.JSONDecodeError:
        return {"questions": MOCK_QUESTIONS[:req.count], "success": True, "note": "AI returned non-JSON, using fallback"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
