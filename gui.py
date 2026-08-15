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

import streamlit as st

from retrieval import build_graph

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

st.title("UN Policies ChatBot")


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
        pages_by_source: dict[str, list[int]] = {}
        for entry in used_sources:
            page = entry.get("page", -1)
            page_list = pages_by_source.setdefault(entry["source"], [])
            if page is not None and page >= 0 and page not in page_list:
                page_list.append(page)

        items = "".join(
            f"<li>{source_citation_html(i, source, pages)}</li>"
            for i, (source, pages) in enumerate(pages_by_source.items(), start=1)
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


if "messages" not in st.session_state:
    st.session_state.messages = []

for message in st.session_state.messages:
    with st.chat_message(message["role"]):
        st.markdown(message["content"])
        if message.get("citations_html"):
            st.markdown(message["citations_html"], unsafe_allow_html=True)

query = st.chat_input("Ask a question about UN policies...")

if query:
    st.session_state.messages.append({"role": "user", "content": query})
    with st.chat_message("user"):
        st.markdown(query)

    with st.chat_message("assistant"):
        with st.spinner("Thinking..."):
            result = get_app().invoke({
                "query": query,
                "search_queries": [],
                "retrieved_chunks": [],
                "best_distance": None,
                "retrieval_attempts": 0,
                "retrieval_good": False,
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
