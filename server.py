"""
server.py

FastAPI backend for the React frontend (frontend/). Wraps the same
LangGraph pipeline (retrieval.py), Q&A logging (db.py) and categorization
(categorize.py) that gui.py already uses, behind a small JSON API instead
of Streamlit's server-rendered pages. The Vite dev server proxies /api/*
here (see frontend/vite.config.js), so no CORS setup is needed.

Usage:
    uvicorn server:app --reload --port 8000
"""

import os
import sys
from datetime import datetime, timezone
from urllib.parse import quote

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

import db
from categorize import categorize_question
from retrieval import BASE_DIR, MAX_QUESTIONS_PER_SESSION, OUT_OF_SCOPE_MESSAGE, build_graph, trim_history

load_dotenv()

app = FastAPI()

# Source PDFs, served for the chat screen's clickable citations. "static" is
# a directory junction to "UN docs" (see gui.py, which serves the same
# folder through Streamlit's enableStaticServing instead).
app.mount("/api/docs", StaticFiles(directory=str(BASE_DIR / "static")), name="docs")

_graph = None


# Built lazily (not at import time) so the embedding model/Chroma
# connection only spin up on the first real request, same as gui.py's
# @st.cache_resource get_app().
def get_graph():
    global _graph
    if _graph is None:
        _graph = build_graph()
    return _graph


class ConfigResponse(BaseModel):
    maxQuestionsPerSession: int


@app.get("/api/config", response_model=ConfigResponse)
def get_config():
    return ConfigResponse(maxQuestionsPerSession=MAX_QUESTIONS_PER_SESSION)


class CorpusResponse(BaseModel):
    documentCount: int
    updatedAt: str | None


# Real corpus size/freshness, read straight off the same PDFs served at
# /api/docs, rather than the mockup's hardcoded "2,410 documents" figure.
@app.get("/api/corpus", response_model=CorpusResponse)
def get_corpus():
    files = list((BASE_DIR / "static").glob("*.pdf"))
    updated_at = None
    if files:
        latest = max(f.stat().st_mtime for f in files)
        updated_at = datetime.fromtimestamp(latest, tz=timezone.utc).isoformat()
    return CorpusResponse(documentCount=len(files), updatedAt=updated_at)


# --- Chat ------------------------------------------------------------------

class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    query: str
    history: list[ChatMessage] = []


class PageLink(BaseModel):
    page: int
    url: str


class SourceCitation(BaseModel):
    number: int
    label: str
    url: str
    pages: list[PageLink]


class RelatedPolicy(BaseModel):
    label: str
    url: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceCitation]
    relatedPolicies: list[RelatedPolicy]


# Same source PDFs as gui.py's doc_link_html, served from the /api/docs
# mount above. Appending "#page=N" makes most browsers' built-in PDF viewer
# jump straight to that page.
def doc_url(source: str, page: int | None = None) -> str:
    url = f"/api/docs/{quote(source)}"
    if page is not None and page >= 0:
        url += f"#page={page}"
    return url


# Structured equivalent of gui.py's format_citations_html - returns data for
# the React chat bubble to render as real <a target="_blank"> links instead
# of pre-built HTML.
def build_citation(used_sources: list[dict], related_policies: list[str]) -> tuple[list[SourceCitation], list[RelatedPolicy]]:
    sources = []
    if used_sources:
        # Each entry already carries the citation "number" retrieval.py's
        # answer_generator_node showed the LLM inline (see its docstring) -
        # reuse it here instead of re-enumerating, so "[2]" in the answer
        # text and "[2]" in this list always refer to the same document.
        pages_by_source: dict[str, list[int]] = {}
        number_by_source: dict[str, int] = {}
        for entry in used_sources:
            source = entry["source"]
            number_by_source[source] = entry["number"]
            if source not in pages_by_source:
                pages_by_source[source] = []
            page = entry.get("page", -1)
            if page is not None and page >= 0 and page not in pages_by_source[source]:
                pages_by_source[source].append(page)

        for source in sorted(pages_by_source, key=lambda s: number_by_source[s]):
            pages = pages_by_source[source]
            sources.append(SourceCitation(
                number=number_by_source[source],
                label=source,
                url=doc_url(source),
                pages=[PageLink(page=p, url=doc_url(source, p)) for p in pages],
            ))

    used_source_names = {entry["source"] for entry in used_sources}
    related = [
        RelatedPolicy(label=source, url=doc_url(source))
        for source in related_policies
        if source not in used_source_names
    ]

    return sources, related


# Ported from gui.py: logs the Q&A for the manager dashboard and swallows
# failures (e.g. Turso not configured) so a dashboard hiccup never breaks
# the chat response already sent to the user.
def log_qa_safely(query: str, answer: str) -> None:
    try:
        # The out-of-scope path always returns this exact fixed string (see
        # retrieval.py's out_of_scope_response_node) - checking for it
        # directly is a reliable "was this covered?" signal, unlike asking
        # categorize.py's LLM to judge it, which has misjudged this same
        # fixed text as "covered" before. Skips that LLM call entirely too.
        if answer == OUT_OF_SCOPE_MESSAGE:
            category, covered = "Out of Scope", False
        else:
            category, covered = categorize_question(query, answer, db.distinct_categories())
        db.log_qa(query, answer, covered, category)
    except Exception as e:
        print(f"Failed to log Q&A to dashboard: {e}", file=sys.stderr)


# Same swallow-failures approach as log_qa_safely, for the manager
# dashboard's "top documents" chart.
def log_doc_usage_safely(sources: list[SourceCitation]) -> None:
    try:
        db.log_doc_usage([s.label for s in sources])
    except Exception as e:
        print(f"Failed to log document usage to dashboard: {e}", file=sys.stderr)


@app.post("/api/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    chat_history = trim_history([m.model_dump() for m in req.history])
    result = get_graph().invoke({
        "query": req.query,
        "chat_history": chat_history,
        "search_queries": [],
        "tried_queries": [],
        "retrieved_chunks": [],
        "best_distance": None,
        "retrieval_attempts": 0,
        "retrieval_good": False,
        "grader_feedback": "",
        "related_policies": [],
        "llm_answer": "",
        "used_sources": [],
        "final_answer": "",
    })
    answer = result["llm_answer"]
    sources, related = build_citation(result["used_sources"], result["related_policies"])
    log_qa_safely(req.query, answer)
    log_doc_usage_safely(sources)
    return ChatResponse(answer=answer, sources=sources, relatedPolicies=related)


# --- Manager dashboard -------------------------------------------------------

class LoginRequest(BaseModel):
    password: str


class LoginResponse(BaseModel):
    ok: bool


@app.post("/api/dashboard/login", response_model=LoginResponse)
def dashboard_login(req: LoginRequest):
    manager_password = os.environ.get("MANAGER_PASSWORD")
    ok = bool(manager_password) and req.password == manager_password
    return LoginResponse(ok=ok)


class CategoryCount(BaseModel):
    category: str
    count: int


class WeekVolume(BaseModel):
    week: str
    count: int


class DocumentCount(BaseModel):
    document: str
    count: int


class DashboardSummary(BaseModel):
    totalQuestions: int
    topCategories: list[CategoryCount]
    uncoveredCategories: list[CategoryCount]
    weeklyVolume: list[WeekVolume]
    topDocuments: list[DocumentCount]


@app.get("/api/dashboard/summary", response_model=DashboardSummary)
def dashboard_summary():
    return DashboardSummary(
        totalQuestions=db.total_questions(),
        topCategories=[CategoryCount(category=c, count=n) for c, n in db.top_categories(limit=5)],
        uncoveredCategories=[CategoryCount(category=c, count=n) for c, n in db.uncovered_categories(limit=20)],
        weeklyVolume=[WeekVolume(week=w, count=n) for w, n in db.weekly_volume(weeks=12)],
        topDocuments=[DocumentCount(document=d, count=n) for d, n in db.top_documents(limit=10)],
    )


class UncoveredQuestionsResponse(BaseModel):
    questions: list[str]


@app.get("/api/dashboard/uncovered/{category}", response_model=UncoveredQuestionsResponse)
def dashboard_uncovered_questions(category: str):
    return UncoveredQuestionsResponse(questions=db.uncovered_questions(category))
