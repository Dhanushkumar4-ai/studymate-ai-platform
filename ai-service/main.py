from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import uvicorn

load_dotenv()

from routers import ingest, chat, summarize, quiz, flashcards, study_plan, code_assist, search

app = FastAPI(
    title="StudyMate AI Service",
    description="AI-powered learning assistant API using RAG + Gemini",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ingest.router, prefix="/ai", tags=["Ingestion"])
app.include_router(chat.router, prefix="/ai", tags=["Chat"])
app.include_router(summarize.router, prefix="/ai", tags=["Summarizer"])
app.include_router(quiz.router, prefix="/ai", tags=["Quiz"])
app.include_router(flashcards.router, prefix="/ai", tags=["Flashcards"])
app.include_router(study_plan.router, prefix="/ai", tags=["Study Planner"])
app.include_router(code_assist.router, prefix="/ai", tags=["Coding Assistant"])
app.include_router(search.router, prefix="/ai", tags=["Search"])


@app.get("/health")
async def health():
    return {"status": "ok", "service": "StudyMate AI"}


if __name__ == "__main__":
    import os
    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", 8000)), reload=True)
