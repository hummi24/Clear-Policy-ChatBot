"""
db.py

Manager-dashboard persistence: every question asked to the chatbot is
logged here, along with the topic category an LLM assigns to it (see
categorize.py) and whether it was actually answered from the ingested
documents or fell through as out-of-scope (see ChatState["answered"] in
retrieval.py).

This uses Turso (hosted libSQL, SQLite-compatible) instead of a local
SQLite file. Streamlit Community Cloud's filesystem is ephemeral - any file
written at runtime is lost on the next redeploy or sleep/wake cycle, which
would silently erase the dashboard's data. Turso persists across restarts
while keeping SQLite's SQL dialect.

Talks to Turso's HTTP API (the "v2/pipeline" endpoint) directly via
urllib, rather than the libsql/libsql_client packages: libsql has no
prebuilt wheel for every Python version and falls back to a Rust source
build that isn't guaranteed to succeed everywhere, and libsql_client's
async/WebSocket client hung indefinitely against this project's actual
Turso database on Windows/Python 3.14 even though the same credentials
work fine over plain HTTP. A few dozen lines of stdlib HTTP calls avoided
both problems entirely - no extra dependency at all.

Requires TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in .env (see
.env.example). Create a database at https://turso.tech (dashboard or CLI),
then generate a read+write auth token for it.
"""

import json
import os
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv

load_dotenv()

_pipeline_url = None
_token = None
_table_ready = False
_doc_usage_table_ready = False


def _get_pipeline_url() -> str:
    global _pipeline_url
    if _pipeline_url is None:
        base = os.environ["TURSO_DATABASE_URL"].replace("libsql://", "https://").rstrip("/")
        _pipeline_url = f"{base}/v2/pipeline"
    return _pipeline_url


def _get_token() -> str:
    global _token
    if _token is None:
        _token = os.environ["TURSO_AUTH_TOKEN"]
    return _token


def _to_arg(value) -> dict:
    if value is None:
        return {"type": "null"}
    if isinstance(value, bool):
        return {"type": "integer", "value": str(int(value))}
    if isinstance(value, int):
        return {"type": "integer", "value": str(value)}
    if isinstance(value, float):
        return {"type": "float", "value": value}
    return {"type": "text", "value": str(value)}


def _from_value(cell: dict):
    cell_type = cell.get("type")
    value = cell.get("value")
    if cell_type == "null":
        return None
    if cell_type == "integer":
        return int(value)
    if cell_type == "float":
        return float(value)
    return value


def _execute(sql: str, args: list | None = None) -> list[list]:
    """Run one SQL statement over Turso's HTTP pipeline API and return its
    rows, each already converted from Hrana's {"type", "value"} cell format
    into plain Python values."""
    stmt = {"sql": sql}
    if args:
        stmt["args"] = [_to_arg(a) for a in args]

    body = json.dumps({
        "requests": [
            {"type": "execute", "stmt": stmt},
            {"type": "close"},
        ]
    }).encode()

    request = urllib.request.Request(
        _get_pipeline_url(),
        data=body,
        method="POST",
        headers={
            "Authorization": f"Bearer {_get_token()}",
            "Content-Type": "application/json",
        },
    )

    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            payload = json.loads(response.read())
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"Turso request failed ({e.code}): {e.read().decode(errors='replace')}") from e

    result = payload["results"][0]
    if result["type"] == "error":
        raise RuntimeError(result["error"]["message"])

    raw_rows = result["response"]["result"].get("rows", [])
    return [[_from_value(cell) for cell in row] for row in raw_rows]


def _ensure_table() -> None:
    global _table_ready
    if not _table_ready:
        _execute(
            """
            CREATE TABLE IF NOT EXISTS qa_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                question TEXT NOT NULL,
                answer TEXT NOT NULL,
                answered INTEGER NOT NULL,
                category TEXT NOT NULL
            )
            """
        )
        _table_ready = True


def _ensure_doc_usage_table() -> None:
    global _doc_usage_table_ready
    if not _doc_usage_table_ready:
        _execute(
            """
            CREATE TABLE IF NOT EXISTS doc_usage_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                source TEXT NOT NULL
            )
            """
        )
        _doc_usage_table_ready = True


def log_doc_usage(sources: list[str]) -> None:
    """One row per source document actually cited in an answer - see
    server.py's build_citation(), whose `used_sources` this is called with.
    Powers the manager dashboard's "top documents" chart."""
    if not sources:
        return
    _ensure_doc_usage_table()
    created_at = datetime.now(timezone.utc).isoformat()
    for source in sources:
        _execute(
            "INSERT INTO doc_usage_log (created_at, source) VALUES (?, ?)",
            [created_at, source],
        )


def top_documents(limit: int = 10) -> list[tuple[str, int]]:
    """Most-cited source documents overall - which policies the assistant
    actually draws answers from most often."""
    _ensure_doc_usage_table()
    rows = _execute(
        "SELECT source, COUNT(*) AS n FROM doc_usage_log "
        "GROUP BY source ORDER BY n DESC LIMIT ?",
        [limit],
    )
    return [(row[0], row[1]) for row in rows]


def log_qa(question: str, answer: str, answered: bool, category: str) -> None:
    _ensure_table()
    _execute(
        "INSERT INTO qa_log (created_at, question, answer, answered, category) "
        "VALUES (?, ?, ?, ?, ?)",
        [datetime.now(timezone.utc).isoformat(), question, answer, int(answered), category],
    )


def distinct_categories(limit: int = 30) -> list[str]:
    """Existing category names, most recently used first - handed to the
    categorizer so it reuses a matching category instead of coining a
    near-duplicate name for the same topic."""
    _ensure_table()
    rows = _execute(
        "SELECT category, MAX(created_at) AS latest FROM qa_log "
        "GROUP BY category ORDER BY latest DESC LIMIT ?",
        [limit],
    )
    return [row[0] for row in rows]


def top_categories(limit: int = 5) -> list[tuple[str, int]]:
    """Most-asked categories overall, answered or not."""
    _ensure_table()
    rows = _execute(
        "SELECT category, COUNT(*) AS n FROM qa_log "
        "GROUP BY category ORDER BY n DESC LIMIT ?",
        [limit],
    )
    return [(row[0], row[1]) for row in rows]


def uncovered_categories(limit: int = 20) -> list[tuple[str, int]]:
    """Categories asked about but never answered from the ingested
    documents - topics worth ingesting new policy documents for."""
    _ensure_table()
    rows = _execute(
        "SELECT category, COUNT(*) AS n FROM qa_log WHERE answered = 0 "
        "GROUP BY category ORDER BY n DESC LIMIT ?",
        [limit],
    )
    return [(row[0], row[1]) for row in rows]


def uncovered_questions(category: str, limit: int = 100) -> list[str]:
    """Questions logged under the given category that were NOT answered from
    the ingested documents - the manager dashboard's drill-down for a
    category picked from uncovered_categories()."""
    _ensure_table()
    rows = _execute(
        "SELECT question FROM qa_log WHERE category = ? AND answered = 0 "
        "ORDER BY created_at DESC LIMIT ?",
        [category, limit],
    )
    return [row[0] for row in rows]


def total_questions() -> int:
    _ensure_table()
    rows = _execute("SELECT COUNT(*) FROM qa_log")
    return rows[0][0]


def all_questions() -> list[str]:
    """Every question ever logged, oldest first - used by the one-off
    backfill script that replays past questions to populate doc_usage_log
    with citations for conversations that predate that table."""
    _ensure_table()
    rows = _execute("SELECT question FROM qa_log ORDER BY created_at ASC")
    return [row[0] for row in rows]


def weekly_volume(weeks: int = 12) -> list[tuple[str, int]]:
    """Question counts for the last `weeks` ISO weeks, oldest first. Weeks
    with no questions logged are included with a count of 0 so charts get a
    continuous axis instead of gaps."""
    _ensure_table()
    rows = _execute(
        "SELECT strftime('%Y-%W', created_at) AS week, COUNT(*) AS n FROM qa_log "
        "GROUP BY week ORDER BY week DESC LIMIT ?",
        [weeks],
    )
    by_week = {row[0]: row[1] for row in rows}

    today = datetime.now(timezone.utc)
    result = []
    for i in range(weeks - 1, -1, -1):
        week_date = today - timedelta(weeks=i)
        key = week_date.strftime("%Y-%W")
        result.append((key, by_week.get(key, 0)))
    return result
