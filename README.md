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

## Manager dashboard

`gui.py` opens on a landing screen with two options: **Chatbot** (the flow
above) or **Manager Dashboard** (password-gated via `MANAGER_PASSWORD`).

Every question asked through the chatbot is logged (`db.py`) along with
whether it was actually answered from the ingested documents or fell
through as out-of-scope, and a short topic category assigned by the LLM
(`categorize.py`) from the question text alone - so even an unanswered
question still gets a sensible category. The dashboard shows:

- The 5 most-asked categories overall.
- Categories that were asked about but never answered from the ingested
  documents - i.e. topics worth ingesting new policy documents for.

This data is stored in **Turso** (hosted libSQL), not local SQLite.
Streamlit Community Cloud's filesystem is ephemeral - a local `.db` file
would lose everything written to it on the next redeploy or sleep/wake
cycle, which defeats the point of a dashboard meant to accumulate data over
time. See `db.py` for details, and the Setup section below for how to
create a database.

## Setup

1. Create a free account at [ollama.com](https://ollama.com), then create an
   API key at [ollama.com/settings/keys](https://ollama.com/settings/keys)
   and set `OLLAMA_API_KEY` in `.env` (see step 3). `retrieval.py` connects
   directly to Ollama Cloud over HTTPS using that key - no local `ollama`
   install or `ollama serve` daemon needed, which is what makes this
   deployable to a host like Streamlit Community Cloud.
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
5. For the manager dashboard: create a free Turso database and set
   `TURSO_DATABASE_URL`/`TURSO_AUTH_TOKEN` in `.env`:
   ```bash
   turso db create un-policies-chatbot
   turso db show un-policies-chatbot --url
   turso db tokens create un-policies-chatbot
   ```
   Also set `MANAGER_PASSWORD` in `.env` to whatever password should gate
   the dashboard. Skip this step if you only want the chatbot - `gui.py`
   still runs without it, just with dashboard logging disabled.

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

## Deployment (Streamlit Community Cloud)

The app needs no local daemon or generated-at-runtime data - everything it
depends on is either in the git repo or reached over HTTPS with an API
key, which is what makes Streamlit Community Cloud's free tier viable:

1. Push this repo to GitHub (already required by Streamlit Community
   Cloud) with `chroma_db/` and `static/` included - see the note in
   `.gitignore` for why those are committed rather than ignored here.
2. At [share.streamlit.io](https://share.streamlit.io), create a new app
   pointing at this repo, branch `main`, main file `gui.py`.
3. In the app's **Settings → Secrets**, paste the same key/value pairs as
   your local `.env` (`OLLAMA_API_KEY`, `TURSO_DATABASE_URL`,
   `TURSO_AUTH_TOKEN`, `MANAGER_PASSWORD` - `LANGSMITH_*` only if you want
   tracing there too). Streamlit injects these as environment variables,
   which is all `load_dotenv()` + `os.environ` need.
4. Deploy. First load may be slow while dependencies install (see the
   `sentence-transformers`/`torch`/`docling` note in `requirements.txt`);
   subsequent loads are fast.

If `UN docs/` changes, re-run `ingestion.py` locally, then commit the
updated `chroma_db/` (and `static/` if PDFs were added/removed/renamed)
and push - the deployed app picks it up on next redeploy.

## Folder structure

```
UN Policies ChatBot/
├── UN docs/                 # source PDFs (input)
├── static/                   # directory junction to "UN docs" (Windows) - committed through it, see .gitignore
├── chroma_db/                # Chroma vector store (generated by ingestion.py, committed)
├── chunks.md                 # human-readable dump of every ingested chunk (generated)
├── ingestion_report.xlsx     # per-document stats from generate_report.py (generated)
├── ingestion.py               # PDF -> chunks -> Chroma
├── retrieval.py                # LangGraph question-answering pipeline
├── gui.py                       # Streamlit interface: landing screen, chatbot, manager dashboard
├── db.py                        # Turso persistence for logged Q&A (manager dashboard)
├── categorize.py                # LLM topic categorization for logged Q&A
├── generate_report.py          # optional ingestion stats report
├── requirements.txt
└── README.md
```

## Known limitations

- Answer quality depends on the Ollama Cloud model in use
  (`gpt-oss:120b-cloud` by default, set in `retrieval.py`) and now requires
  network access and an ollama.com account - there is no offline fallback.
- No access-control/role filtering - anyone using the chatbot can retrieve
  from any ingested document.
- The relevance/abstention check compares the closest semantic distance
  against `SCOPE_DISTANCE_THRESHOLD` (`retrieval.py`), calibrated to `0.95`
  from `baseline.py`'s 50-question test set (25 in-scope / 25 out-of-scope,
  `baseline_results/baseline_20260813_193223.csv`) - `best_distance` came
  out 0.430-0.816 for every in-scope question and 1.039-1.663 for every
  out-of-scope one, a clean gap with no overlap. Only valid for this
  embedding model and document set - re-run `baseline.py` + `analysis.ipynb`
  if either changes.
- If the Retrieval Grader still isn't satisfied after `MAX_RETRIEVAL_RETRIES`
  attempts, the graph proceeds anyway rather than abstaining outright - a
  weak/irrelevant answer is possible in that case if the Answer Generator
  doesn't reliably follow its "say so plainly if insufficient" instruction.
- `baseline.py` + `analysis.ipynb` cover scope-classification accuracy,
  parser failure rate, and token/latency cost against a fixed 50-question
  set - but there's no automated check of *answer* quality/correctness
  against expected content.
