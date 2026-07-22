# UN Policies ChatBot

A local, retrieval-augmented chatbot that answers questions about a set of UN
policy PDFs. Everything runs locally: PDF parsing, embeddings, the vector
store, and the LLM itself (via Ollama) - no cloud API keys required.

## How it works

Two separate scripts, run in order:

```
ingestion.py:   PDFs ("UN docs/") -> Docling (extract + chunk) -> chunks.md
                                                                -> Chroma vector store

retrieval.py:   Query Planner (LLM) -> Retriever -> [in scope?] -> Policy Dependency Mapper
                                                   -> Answer Generator (LLM) -> Citation Formatter -> answer
                                    -> [out of scope] -> fixed "not covered" response
```

**Ingestion** (`ingestion.py`) only needs to be run once, and again whenever
`UN docs/` changes: it converts each PDF with Docling, chunks it, embeds the
chunks with a local HuggingFace embedding model, and stores them in a Chroma
collection (`chroma_db/`). It also writes every chunk to `chunks.md` so the
output can be reviewed by eye.

**Retrieval** (`retrieval.py`) is a LangGraph pipeline that answers one
question at a time against that same Chroma collection:

1. **Query Planner** (LLM) - rewrites the user's question into a few
   differently-angled search queries, instead of searching on the raw
   question alone.
2. **Retriever** - runs semantic search (once per planned query) plus a
   simple keyword scan, and merges/dedupes the results. It also tracks the
   single closest semantic distance seen across all planned queries.
3. **Scope check** - a conditional edge (no LLM call) that looks at that
   closest distance. If nothing retrieved is actually close to the question,
   the graph skips straight to a fixed "not covered by these documents"
   response instead of asking the LLM to answer from irrelevant chunks.
4. **Policy Dependency Mapper** - checks whether the retrieved text mentions
   any other known policy document by name (plain string matching, no AI).
5. **Answer Generator** (LLM) - writes an answer using only the retrieved
   excerpts, and reports which excerpts it actually relied on.
6. **Citation Formatter** - appends the sources actually used, plus any
   related policies found in step 4.

No memory is kept between questions; each one is answered independently.

## Setup

1. Install [Ollama](https://ollama.com) and pull the model used for
   answering questions:
   ```bash
   ollama pull gpt-oss:20b
   ollama serve
   ```
2. Create a virtual environment and install dependencies:
   ```bash
   python -m venv .venv
   .venv\Scripts\activate      # Windows
   pip install -r requirements.txt
   ```
3. Put your source PDFs in `UN docs/`.

## Usage

```bash
python ingestion.py     # parse + chunk + embed the PDFs into Chroma (run once, or after doc changes)
python retrieval.py     # interactive chat loop against the ingested documents
python generate_report.py   # optional: Excel summary of document/chunk stats
```

`retrieval.py` starts an interactive prompt - type a question, get an
answer with sources, type `exit` or `quit` to stop.

## Folder structure

```
UN Policies ChatBot/
├── UN docs/                 # source PDFs (input)
├── chroma_db/                # Chroma vector store (generated, gitignored)
├── chunks.md                 # human-readable dump of every ingested chunk (generated)
├── ingestion_report.xlsx     # per-document stats from generate_report.py (generated)
├── ingestion.py               # PDF -> chunks -> Chroma
├── retrieval.py                # LangGraph question-answering pipeline
├── generate_report.py          # optional ingestion stats report
├── requirements.txt
└── README.md
```

## Known limitations

- Single local LLM, no cloud fallback - answer quality depends on the
  Ollama model in use (`gpt-oss:20b` by default, set in `retrieval.py`).
- No access-control/role filtering - anyone using the chatbot can retrieve
  from any ingested document.
- The relevance/abstention check compares the closest semantic distance
  against `SCOPE_DISTANCE_THRESHOLD` (`retrieval.py`), which is currently a
  rough starting guess, not a calibrated number - it should be tuned against
  known-relevant and known-irrelevant questions for this embedding model and
  document set before being trusted.
- No evaluation/test suite yet to measure answer quality against a known
  set of questions.
