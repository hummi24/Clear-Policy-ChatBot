"""
gui.py

Minimal Streamlit chat interface for the UN Policies ChatBot.

All the actual work (retrieval, grading, answer generation) happens in
retrieval.py - this file only builds the graph once, keeps chat history in
Streamlit's session state, and renders the conversation.

Usage:
    streamlit run gui.py
"""

import html
import os
import sys

import streamlit as st

import db
from categorize import categorize_question
from retrieval import MAX_QUESTIONS_PER_SESSION, OUT_OF_SCOPE_MESSAGE, build_graph, trim_history

# UN website palette: UN blue for accents. Background/text stay whatever
# Streamlit's active theme (light or dark) already uses, so chat bubbles
# never clash with the surrounding page.
UN_BLUE = "#009EDB"
UN_BLUE_DARK = "#0072BC"

st.set_page_config(page_title="UN Policies ChatBot", page_icon="🇺🇳")

st.markdown(
    f"""
    <style>
        [data-testid="stChatMessageContent"] a {{
            color: {UN_BLUE_DARK};
        }}
        .stChatInput textarea {{
            border-color: {UN_BLUE} !important;
        }}
        [data-testid="stChatMessageAvatarUser"] {{
            background-color: {UN_BLUE_DARK} !important;
        }}
        [data-testid="stChatMessageAvatarAssistant"] {{
            background-color: {UN_BLUE} !important;
        }}
        h1 {{
            color: {UN_BLUE_DARK};
        }}
    </style>
    """,
    unsafe_allow_html=True,
)

@st.cache_resource
def get_app():
    return build_graph()


# Source PDFs are served from the "static" folder (a directory junction to
# "UN docs" - see .gitignore) via Streamlit's enableStaticServing config.
# Appending "#page=N" makes most browsers' built-in PDF viewers jump straight
# to that page. Links open in a new tab (target="_blank") so clicking one
# doesn't navigate away from the chat and lose its history.
#
# Built as raw HTML (rendered separately from the LLM's own answer text,
# never mixed with it) since plain Markdown links can't set target="_blank".
# Inputs here are always our own filenames/page numbers, never raw LLM
# output, but they're html-escaped anyway as a defensive measure.
def doc_link_html(source: str, page: int | None, label: str | None = None) -> str:
    url = f"app/static/{source}"
    if label is None:
        label = source
    if page is not None and page >= 0:
        url += f"#page={page}"
    url = html.escape(url, quote=True)
    label = html.escape(label)
    return f'<a href="{url}" target="_blank" rel="noopener noreferrer">{label}</a>'


# Renders one numbered citation per source, e.g. "[1] filename.pdf Pg 1, 4, 8"
# with the filename and each page number as its own link (each jumps straight
# to that page) - instead of a separate list item per (source, page) pair.
def source_citation_html(number: int, source: str, pages: list[int]) -> str:
    name_link = doc_link_html(source, None)
    if not pages:
        return f"[{number}] {name_link}"
    page_links = ", ".join(doc_link_html(source, page, label=str(page)) for page in pages)
    return f"[{number}] {name_link} Pg {page_links}"


def format_citations_html(used_sources: list[dict], related_policies: list[str]) -> str:
    parts = []
    if used_sources:
        # Each entry already carries the citation "number" retrieval.py's
        # answer_generator_node showed the LLM inline (see its docstring) -
        # reuse it here instead of re-enumerating, so "[2]" in the answer
        # text and "[2]" here always refer to the same document.
        pages_by_source: dict[str, list[int]] = {}
        number_by_source: dict[str, int] = {}
        for entry in used_sources:
            source = entry["source"]
            number_by_source[source] = entry["number"]
            page = entry.get("page", -1)
            page_list = pages_by_source.setdefault(source, [])
            if page is not None and page >= 0 and page not in page_list:
                page_list.append(page)

        items = "".join(
            f"<li>{source_citation_html(number_by_source[source], source, pages)}</li>"
            for source, pages in sorted(pages_by_source.items(), key=lambda pair: number_by_source[pair[0]])
        )
        parts.append(f"<p><strong>Sources:</strong></p><ul>{items}</ul>")

    # A document already listed under "Sources" shouldn't also show up here
    # just because another chunk happened to name-drop it.
    used_source_names = {entry["source"] for entry in used_sources}
    related_policies = [s for s in related_policies if s not in used_source_names]
    if related_policies:
        items = "".join(
            f"<li>{doc_link_html(source, None)}</li>" for source in related_policies
        )
        parts.append(
            f"<p><strong>Related policies referenced in these chunks:</strong></p><ul>{items}</ul>"
        )
    return "".join(parts)


# Logs the question/answer pair for the manager dashboard (db.py) and
# assigns it a topic category (categorize.py) along the way. Runs after the
# answer is already shown to the user, and failure here (e.g. Turso not
# configured, or a transient network error) is swallowed rather than
# breaking the chat - the dashboard is a secondary feature, not the user's
# reason for being on this page.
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


def render_chatbot() -> None:
    st.title("UN Policies ChatBot")

    if "messages" not in st.session_state:
        st.session_state.messages = []
    if "question_count" not in st.session_state:
        st.session_state.question_count = 0

    for message in st.session_state.messages:
        with st.chat_message(message["role"]):
            st.markdown(message["content"])
            if message.get("citations_html"):
                st.markdown(message["citations_html"], unsafe_allow_html=True)

    if st.session_state.question_count >= MAX_QUESTIONS_PER_SESSION:
        st.info(
            f"You've reached the {MAX_QUESTIONS_PER_SESSION}-question limit for "
            "this session. Refresh the page to start a new one."
        )
        return

    query = st.chat_input("Ask a question about UN policies...")

    if query:
        # Snapshot prior turns (role/content only, no citations_html) before
        # appending this question, so the LLM sees earlier conversation as
        # context and can follow up naturally instead of starting fresh.
        chat_history = trim_history([
            {"role": message["role"], "content": message["content"]}
            for message in st.session_state.messages
        ])

        st.session_state.question_count += 1
        st.session_state.messages.append({"role": "user", "content": query})
        with st.chat_message("user"):
            st.markdown(query)

        with st.chat_message("assistant"):
            with st.spinner("Thinking..."):
                result = get_app().invoke({
                    "query": query,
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
                citations_html = format_citations_html(result["used_sources"], result["related_policies"])
            st.markdown(answer)
            if citations_html:
                st.markdown(citations_html, unsafe_allow_html=True)

        st.session_state.messages.append({
            "role": "assistant",
            "content": answer,
            "citations_html": citations_html,
        })

        log_qa_safely(query, answer)


def render_dashboard() -> None:
    st.title("Manager Dashboard")

    if not st.session_state.get("dashboard_authed"):
        password = st.text_input("Manager password", type="password")
        if st.button("Log in"):
            manager_password = os.environ.get("MANAGER_PASSWORD")
            if manager_password and password == manager_password:
                st.session_state.dashboard_authed = True
                st.rerun()
            else:
                st.error("Incorrect password.")
        return

    try:
        total = db.total_questions()
        top = db.top_categories(limit=5)
        uncovered = db.uncovered_categories(limit=20)
    except Exception as e:
        st.error(f"Dashboard data unavailable: {e}")
        return

    st.metric("Total questions asked", total)

    st.subheader("Top 5 categories")
    if top:
        st.bar_chart({category: count for category, count in top})
    else:
        st.write("No questions logged yet.")

    st.subheader("Asked about, but not covered by any ingested document")
    st.caption(
        "Topics people asked about where no document had a good enough "
        "answer - candidates for new policies to ingest."
    )
    if uncovered:
        for category, count in uncovered:
            st.write(f"- **{category}** ({count})")

        selected_category = st.selectbox(
            "See the actual questions asked in a category",
            options=[category for category, _ in uncovered],
        )
        try:
            questions = db.uncovered_questions(selected_category)
        except Exception as e:
            st.error(f"Could not load questions for this category: {e}")
        else:
            for question in questions:
                st.write(f"- {question}")
    else:
        st.write("Nothing yet - every question so far was answerable from the ingested documents.")


def render_landing() -> None:
    st.title("UN Policies ChatBot")
    st.write("Choose where you'd like to go:")

    col1, col2 = st.columns(2)
    with col1:
        if st.button("💬 Chatbot", use_container_width=True):
            st.session_state.view = "chatbot"
            st.rerun()
    with col2:
        if st.button("📊 Manager Dashboard", use_container_width=True):
            st.session_state.view = "dashboard"
            st.rerun()


if "view" not in st.session_state:
    st.session_state.view = "landing"

if st.session_state.view != "landing":
    if st.button("← Back"):
        st.session_state.view = "landing"
        st.session_state.dashboard_authed = False
        st.rerun()

if st.session_state.view == "chatbot":
    render_chatbot()
elif st.session_state.view == "dashboard":
    render_dashboard()
else:
    render_landing()
