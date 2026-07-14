from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from services.ai_client import get_embeddings, get_or_create_collection, get_llm

router = APIRouter()

ACTION_PROMPTS = {
    "explain": "Explain this code clearly, covering what it does, how it works, and the underlying concepts. Use simple language suitable for a student.",
    "debug": "Analyze this code for bugs, errors, and issues. Explain what's wrong and provide the corrected version with explanations.",
    "practice": "Generate 3 practice problems related to this code/concept that progressively increase in difficulty.",
    "hint": "Provide helpful hints to guide the student toward solving this problem without giving away the complete answer.",
    "algorithm": "Explain the algorithm used, its time complexity (Big O), space complexity, and compare it with alternative approaches.",
}

MOCK_CODE_RESPONSE = "🤖 **Coding Assistant Demo Mode**\n\nAdd your Gemini API key to enable AI-powered code assistance.\n\nOnce configured, I can:\n- 📖 Explain code step-by-step\n- 🐛 Debug and fix errors\n- 💡 Provide hints and guidance\n- 📊 Analyze algorithm complexity\n- 🎯 Generate practice problems\n\nAll explanations are grounded in your uploaded course materials."


class CodeAssistRequest(BaseModel):
    code: Optional[str] = None
    question: str
    courseId: Optional[str] = None
    action: str = "explain"  # explain | debug | practice | hint | algorithm


@router.post("/code-assist")
async def code_assist(req: CodeAssistRequest):
    """AI coding assistant with course material context."""
    try:
        course_context = ""
        if req.courseId:
            embeddings_model = get_embeddings()
            collection = get_or_create_collection(f"course_{req.courseId}")
            query_embedding = embeddings_model.embed_query(req.question)
            results = collection.query(query_embeddings=[query_embedding], n_results=4)
            if results["documents"] and results["documents"][0]:
                course_context = "\n\n".join(results["documents"][0][:4])

        llm = get_llm()
        if not llm:
            return {"response": MOCK_CODE_RESPONSE, "success": True}

        action_instruction = ACTION_PROMPTS.get(req.action, ACTION_PROMPTS["explain"])

        code_section = f"\n\n```\n{req.code}\n```" if req.code else ""
        context_section = f"\n\n=== RELEVANT COURSE MATERIAL ===\n{course_context[:2000]}" if course_context else ""

        prompt = f"""You are StudyMate AI's Coding Assistant, an expert programming tutor.
{action_instruction}

Student's Question: {req.question}{code_section}{context_section}

Provide a clear, educational response with:
- Step-by-step explanation where applicable
- Code examples with comments
- Key concepts highlighted
- Connections to course material when available

Response (use markdown formatting):"""

        from langchain_core.messages import HumanMessage
        response = await llm.ainvoke([HumanMessage(content=prompt)])
        return {"response": response.content, "success": True}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
