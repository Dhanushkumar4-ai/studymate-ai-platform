import json
from datetime import datetime, timedelta
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from services.ai_client import get_llm

router = APIRouter()


class StudyPlanRequest(BaseModel):
    courseId: str
    examDate: str  # ISO date string
    dailyHours: float
    weakTopics: List[str] = []
    studentId: str


@router.post("/study-plan")
async def generate_study_plan(req: StudyPlanRequest):
    """Generate a personalized day-by-day study schedule."""
    try:
        exam_date = datetime.fromisoformat(req.examDate.replace("Z", "+00:00"))
        today = datetime.now()
        days_remaining = max((exam_date - today).days, 1)
        total_hours = days_remaining * req.dailyHours

        llm = get_llm()
        if not llm:
            # Generate a mock plan
            schedule = []
            for i in range(min(days_remaining, 14)):
                study_date = today + timedelta(days=i)
                schedule.append({
                    "date": study_date.isoformat(),
                    "topic": f"Study Session {i+1} (Demo - Add API key for personalized plan)",
                    "duration": req.dailyHours,
                    "completed": False,
                    "notes": "Review notes, practice problems, and take breaks every 45 minutes.",
                })
            return {"schedule": schedule, "success": True}

        weak_str = ", ".join(req.weakTopics) if req.weakTopics else "not specified"

        prompt = f"""You are an expert academic study planner. Create a personalized day-by-day study schedule.

Student Details:
- Days until exam: {days_remaining}
- Daily study hours available: {req.dailyHours}
- Total study hours: {total_hours:.1f}
- Weak topics (prioritize these): {weak_str}

Create a realistic {min(days_remaining, 30)}-day study plan. Allocate MORE time to weak topics.
Include revision days and mock test days.

Return ONLY a valid JSON array with one entry per day:
- date: ISO date string (starting from tomorrow)
- topic: string (what to study today)
- duration: number (hours, equal to daily hours)
- completed: false
- notes: string (specific study tips for this session)

JSON array only, no markdown:"""

        from langchain_core.messages import HumanMessage
        response = await llm.ainvoke([HumanMessage(content=prompt)])

        raw = response.content.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip()

        schedule = json.loads(raw)
        return {"schedule": schedule, "daysRemaining": days_remaining, "totalHours": total_hours, "success": True}

    except json.JSONDecodeError:
        return {"schedule": [], "success": False, "error": "Could not parse study plan"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
