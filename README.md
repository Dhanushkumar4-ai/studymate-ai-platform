# 🎓 StudyMate AI — Intelligent Learning Platform

> A production-ready, AI-powered student learning platform combining features of Microsoft Teams, Google Classroom, and ChatGPT — all in one modern application.

![StudyMate AI](https://img.shields.io/badge/StudyMate-AI-7c3aed?style=for-the-badge&logo=graduation-cap)
![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)
![Python](https://img.shields.io/badge/FastAPI-Python-009688?style=for-the-badge&logo=fastapi)
![MongoDB](https://img.shields.io/badge/MongoDB-green?style=for-the-badge&logo=mongodb)

## ✨ Features

| Feature | Description |
|---|---|
| 🤖 **AI Assistant (RAG)** | Ask questions grounded in uploaded course materials with page citations |
| 📝 **AI Quiz Generator** | MCQ, True/False, Fill-in-Blank, Short Answer, Coding questions with difficulty levels |
| 📖 **AI Summarizer** | Chapter summaries, bullet points, one-page revision, exam-ready notes |
| ⚡ **AI Flashcards** | Auto-generated study flashcards with 3D flip animations and mastery tracking |
| 📅 **Study Planner** | Personalized AI timetable based on exam dates and weak topics |
| 💻 **Coding Assistant** | Code explanation, debugging, algorithm analysis with course context |
| 📊 **Performance Dashboard** | Score history, topic heatmap, radar chart, streak tracking |
| 🔍 **Semantic Search** | Search concepts instead of filenames (powered by vector embeddings) |
| 👥 **Role-Based Access** | Faculty (create/upload) and Student (access/learn) roles |
| 🌗 **5 Themes** | Light, Dark, Vibrant, Ocean, Forest — student-friendly palettes |

---

## 🏗️ Architecture

```
studymate-ai/
├── frontend/          # Next.js 14 + TypeScript + Tailwind CSS
├── backend/           # Node.js + Express + MongoDB
└── ai-service/        # Python FastAPI + LangChain + ChromaDB
```

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- Python 3.11+
- MongoDB (local or Atlas)
- Google Gemini API key (optional for demo mode)
- Cloudinary account (optional for file storage)

### 1. Clone and Install

```bash
# Install frontend
cd frontend
npm install

# Install backend
cd ../backend
npm install

# Install AI service
cd ../ai-service
pip install -r requirements.txt
```

### 2. Environment Setup

**Backend** (`backend/.env`):
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/studymate
JWT_SECRET=your_secret_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret
AI_SERVICE_URL=http://localhost:8000
```

**AI Service** (`ai-service/.env`):
```env
GEMINI_API_KEY=your_gemini_api_key
CHROMA_PERSIST_DIR=./chroma_db
```

**Frontend** (`frontend/.env.local`):
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 3. Start Services

```bash
# Terminal 1 — Frontend
cd frontend && npm run dev

# Terminal 2 — Backend
cd backend && npm run dev

# Terminal 3 — AI Service
cd ai-service && python main.py
```

Visit **http://localhost:3000** 🎉

---

## 🎨 Design System

- **Themes**: Light / Dark / Vibrant (purple) / Ocean (blue) / Forest (green)
- **Font**: Inter (body) + JetBrains Mono (code)
- **Animations**: Framer Motion micro-interactions
- **Components**: Glassmorphism cards, gradient buttons, 3D flip cards

## 📡 API Overview

| Service | Base URL | Description |
|---|---|---|
| Backend | `http://localhost:5000/api` | Auth, courses, materials, assignments |
| AI Service | `http://localhost:8000/ai` | RAG chat, quiz, summarizer, flashcards |

## 🔑 Demo Mode

All AI features work in **demo mode** without an API key — you'll see placeholder responses. Add your Gemini API key to unlock real AI functionality.

## 📝 License

MIT © StudyMate AI
