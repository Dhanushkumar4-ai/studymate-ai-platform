from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from services.ai_client import get_embeddings, get_or_create_collection, get_llm

router = APIRouter()

MOCK_SUMMARIES = {
    "chapter": "## 📖 Chapter Summary (Demo Mode)\n\nAdd your Gemini API key to enable AI summarization.\n\n**Key Topics Covered:**\n- Introduction to the subject\n- Core concepts and definitions\n- Important theorems and principles\n- Practical applications\n\n*This is a demo summary. Real summaries are generated from your uploaded notes.*",
    "bullet": "## 📌 Bullet-Point Notes (Demo Mode)\n\n• Core concept 1: Definition and importance\n• Core concept 2: How it works\n• Key formula: [From your notes]\n• Important term: [From your notes]\n• Application: Real-world use case\n\n*Add your Gemini API key for real bullet points from your documents.*",
    "revision": "## 🗒️ One-Page Revision Note (Demo Mode)\n\n**Topic:** Your Course Material\n\n**Must Know:** Key definitions, formulas, and concepts\n\n**Remember:** Important points for exam\n\n**Quick Tips:** Study strategies and mnemonics\n\n*Add your Gemini API key for personalized revision notes.*",
    "exam": "## ⚡ Last-Minute Exam Summary (Demo Mode)\n\n🔴 **CRITICAL POINTS:**\n1. Most important concept\n2. Key formula to memorize\n3. Common exam trap to avoid\n\n🟡 **LIKELY QUESTIONS:**\n- Define and explain core terms\n- Apply formulas to problems\n\n*Add your Gemini API key for real exam summaries from your materials.*",
}

MODE_PROMPTS = {
    "chapter": "Write a comprehensive chapter summary covering all main topics, concepts, and examples from the material. Use clear headings and subheadings.",
    "bullet": "Extract the most important points as concise bullet points. Group by topic. Include key terms, definitions, and formulas.",
    "revision": "Create a one-page revision note with the most critical information a student needs to remember. Use clear headings, keep it scannable.",
    "exam": "Generate a last-minute exam summary with ONLY the most critical facts, formulas, and likely exam questions. Be very concise and highlight the most important points.",
}


class SummarizeRequest(BaseModel):
    materialId: Optional[str] = None
    courseId: str
    mode: str = "chapter"  # chapter | bullet | revision | exam


@router.post("/summarize")
async def summarize(req: SummarizeRequest):
    """Generate AI summaries from course materials."""
    try:
        embeddings_model = get_embeddings()
        collection = get_or_create_collection(f"course_{req.courseId}")

        # Retrieve all chunks for the material
        where = {"materialId": req.materialId} if req.materialId else None
        results = collection.query(
            query_embeddings=[embeddings_model.embed_query(f"summarize main topics and concepts")],
            n_results=15,
            where=where,
        )

        if not results["documents"] or not results["documents"][0]:
            return {"summary": MOCK_SUMMARIES.get(req.mode, MOCK_SUMMARIES["chapter"]), "mode": req.mode}

        context = "\n\n".join(results["documents"][0])
        llm = get_llm()

        if not llm:
            return {"summary": MOCK_SUMMARIES.get(req.mode, MOCK_SUMMARIES["chapter"]), "mode": req.mode}

        mode_instruction = MODE_PROMPTS.get(req.mode, MODE_PROMPTS["chapter"])
        prompt = f"""You are an expert academic tutor. {mode_instruction}

=== STUDY MATERIAL ===
{context[:8000]}

=== SUMMARY (use markdown formatting with headers, bullets, bold for key terms) ==="""

        from langchain_core.messages import HumanMessage
        response = await llm.ainvoke([HumanMessage(content=prompt)])
        return {"summary": response.content, "mode": req.mode, "success": True}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
