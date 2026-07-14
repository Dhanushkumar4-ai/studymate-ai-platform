import os
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_community.embeddings import HuggingFaceEmbeddings
import chromadb

_embeddings = None
_llm = None
_chroma_client = None


def get_embeddings():
    global _embeddings
    if _embeddings is None:
        model_name = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")
        _embeddings = HuggingFaceEmbeddings(model_name=model_name)
    return _embeddings


def get_llm():
    global _llm
    if _llm is None:
        api_key = os.getenv("GEMINI_API_KEY", "")
        if not api_key or api_key == "your_google_gemini_api_key_here":
            # Return a mock LLM for development without API key
            return None
        _llm = ChatGoogleGenerativeAI(
            model=os.getenv("LLM_MODEL", "gemini-1.5-pro"),
            google_api_key=api_key,
            temperature=0.3,
            convert_system_message_to_human=True,
        )
    return _llm


def get_chroma_client():
    global _chroma_client
    if _chroma_client is None:
        persist_dir = os.getenv("CHROMA_PERSIST_DIR", "./chroma_db")
        os.makedirs(persist_dir, exist_ok=True)
        _chroma_client = chromadb.PersistentClient(path=persist_dir)
    return _chroma_client


def get_or_create_collection(collection_name: str):
    client = get_chroma_client()
    return client.get_or_create_collection(
        name=collection_name,
        metadata={"hnsw:space": "cosine"},
    )
