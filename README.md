# UN Policies ChatBot

A retrieval-augmented chatbot that answers questions about a set of UN policy
PDFs. PDF parsing, embeddings, and the vector store all run locally; the LLM
that plans searches and writes answers runs on **Ollama Cloud** (see
[Setup](#setup)) rather than on this machine's CPU/GPU.

## How it works

Two separate scripts, run in order:

```
ingestion.py:   PDFs ("UN docs/") -> Docling (extract + chunk) -> chunks.md
                                                                -> Chroma vector store

retrieval.py:   Query Planner (LLM) -> Retriever -> [in scope?] -> Retrieval Grader (LLM) -> [good enough?] -> Policy Dependency Mapper
                                                   -> Answer Generator (LLM) -> Citation Formatter -> answer
                                    -> [out of scope] -> fixed "not covered" response
                                                                            -> [not good enough, retries left] -> back to Query Planner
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
4. **Retrieval Grader** (LLM) - for chunks that did pass the scope check,
   asks the LLM directly whether they actually contain enough to answer the
   question. If not, and fewer than `MAX_RETRIEVAL_RETRIES` retries have been
   used, the graph loops back to the Query Planner to try different search
   queries. Once retries run out, it proceeds anyway rather than looping
   forever - relying on the Answer Generator's own instruction to say so
   plainly if the excerpts still aren't enough.
5. **Policy Dependency Mapper** - checks whether the retrieved text mentions
   any other known policy document by name (plain string matching, no AI).
6. **Answer Generator** (LLM) - writes an answer using only the retrieved
   excerpts, and reports which excerpts it actually relied on.
7. **Citation Formatter** - appends the sources actually used, plus any
   related policies found in step 5.

No memory is kept between questions; each one is answered independently.

## Setup

1. Install [Ollama](https://ollama.com), then sign in once to enable Ollama
   Cloud (needs a free account at ollama.com):
   ```bash
   ollama signin
   ollama pull gpt-oss:120b-cloud
   ollama serve
   ```
   `ollama serve` still needs to be running locally - it's the local daemon
   that proxies `-cloud` model requests to Ollama's servers, not an inference
   process itself. For headless/non-interactive setups where `ollama signin`
   isn't possible, create an API key at ollama.com/settings/keys and set
   `OLLAMA_API_KEY` in `.env` instead (see step 3).
2. Create a virtual environment and install dependencies:
   ```bash
   python -m venv .venv
   .venv\Scripts\activate      # Windows
   pip install -r requirements.txt
   ```
3. Copy `.env.example` to `.env` and fill in any values you need
   (`OLLAMA_API_KEY` for headless auth, `LANGSMITH_API_KEY` for tracing -
   see [Tracing](#tracing-optional)). `.env` is gitignored.
4. Put your source PDFs in `UN docs/`.

## Usage

```bash
python ingestion.py     # parse + chunk + embed the PDFs into Chroma (run once, or after doc changes)
python retrieval.py     # interactive chat loop against the ingested documents
python generate_report.py   # optional: Excel summary of document/chunk stats
```

`retrieval.py` starts an interactive prompt - type a question, get an
answer with sources, type `exit` or `quit` to stop.

## Tracing (optional)

To see exactly how each question is handled - which search queries the
Query Planner wrote, what the Retrieval Grader decided, whether it looped
back, what the Answer Generator saw - set these in `.env` (see
`.env.example`):

```
LANGSMITH_TRACING=true
LANGSMITH_API_KEY=<your key from smith.langchain.com>
LANGSMITH_PROJECT=un-policies-chatbot
```

No code changes are needed beyond loading `.env`: LangChain/LangGraph trace
automatically once these are set. Leave `LANGSMITH_TRACING` unset to run
with no tracing at all, at no cost.

## Deploying to Render

The app ships as a Docker image (`Dockerfile` + `start.sh`) because it needs
a background Ollama daemon running next to Streamlit - platforms that only
run the Streamlit process itself (e.g. Streamlit Community Cloud) can't host
this app.

1. Push this repo to GitHub (`chroma_db/` is intentionally committed - see
   `.gitignore` - so Render never has to re-run ingestion).
2. In Render: **New > Blueprint**, point it at this repo. It reads
   `render.yaml` and creates the service automatically.
3. In the service's **Environment** tab, set `OLLAMA_API_KEY` (from
   https://ollama.com/settings/keys) - this is the one secret `render.yaml`
   deliberately leaves blank (`sync: false`), since it can't be committed.
4. Deploy. First boot pulls/starts Ollama and Streamlit together
   (`start.sh`); the public URL is on the service's Render dashboard page.

Notes:
- The free plan spins the service down after ~15 min idle; the next visit
  takes ~30-60s to wake back up, then runs normally until idle again.
- `RENDER=true` (set in `render.yaml`) caps each browser session to 10
  questions (`gui.py`) - this limit does not apply when running locally.
- Re-run `ingestion.py` and commit the updated `chroma_db/` whenever
  `UN docs/` changes; Render doesn't rebuild it automatically.

## Folder structure

```
UN Policies ChatBot/
├── UN docs/                 # source PDFs (input)
├── chroma_db/                # Chroma vector store (generated, committed - see Deploying to Render)
├── chunks.md                 # human-readable dump of every ingested chunk (generated)
├── ingestion_report.xlsx     # per-document stats from generate_report.py (generated)
├── ingestion.py               # PDF -> chunks -> Chroma
├── retrieval.py                # LangGraph question-answering pipeline
├── gui.py                       # Streamlit chat interface
├── generate_report.py          # optional ingestion stats report
├── requirements.txt             # full deps (local dev: ingestion + app)
├── requirements-runtime.txt     # app-only deps used by the Docker image
├── Dockerfile / start.sh        # Render deployment - see Deploying to Render
├── render.yaml                  # Render service config
└── README.md
```

## Known limitations

- Answer quality depends on the Ollama Cloud model in use
  (`gpt-oss:120b-cloud` by default, set in `retrieval.py`) and now requires
  network access and an ollama.com account - there is no offline fallback.
- No access-control/role filtering - anyone using the chatbot can retrieve
  from any ingested document.
- The relevance/abstention check compares the closest semantic distance
  against `SCOPE_DISTANCE_THRESHOLD` (`retrieval.py`), which is currently a
  rough starting guess, not a calibrated number - it should be tuned against
  known-relevant and known-irrelevant questions for this embedding model and
  document set before being trusted.
- If the Retrieval Grader still isn't satisfied after `MAX_RETRIEVAL_RETRIES`
  attempts, the graph proceeds anyway rather than abstaining outright - a
  weak/irrelevant answer is possible in that case if the Answer Generator
  doesn't reliably follow its "say so plainly if insufficient" instruction.
- No evaluation/test suite yet to measure answer quality against a known
  set of questions.
