// Talks to the FastAPI backend (server.py), proxied to :8000 in
// vite.config.js. If the backend is unreachable or errors out, askQuestion
// falls back to the supplied canned answer so the chat UI still works.

export async function fetchConfig() {
  const res = await fetch("/api/config");
  if (!res.ok) throw new Error(`backend responded ${res.status}`);
  return res.json();
}

export async function fetchCorpusInfo() {
  const res = await fetch("/api/corpus");
  if (!res.ok) throw new Error(`backend responded ${res.status}`);
  return res.json();
}

// No client-side timeout: a real pipeline run (query planner -> retrieval ->
// grading, with up to 2 retries -> answer generation) can legitimately take
// well over a minute, and there's no fixed upper bound worth guessing at.
// fetch() with no AbortController simply waits for the backend to respond -
// the catch below only fires on an actual failure (backend unreachable,
// connection dropped, non-2xx status), never on "took too long."
export async function askQuestion(question, history, fallbackAnswer) {
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: question, history }),
    });
    if (!res.ok) throw new Error(`backend responded ${res.status}`);
    const data = await res.json();
    return { text: data.answer, sources: data.sources, relatedPolicies: data.relatedPolicies };
  } catch {
    return fallbackAnswer;
  }
}

export async function dashboardLogin(password) {
  const res = await fetch("/api/dashboard/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) throw new Error(`backend responded ${res.status}`);
  const data = await res.json();
  return data.ok;
}

export async function fetchDashboardSummary() {
  const res = await fetch("/api/dashboard/summary");
  if (!res.ok) throw new Error(`backend responded ${res.status}`);
  return res.json();
}

export async function fetchUncoveredQuestions(category) {
  const res = await fetch(`/api/dashboard/uncovered/${encodeURIComponent(category)}`);
  if (!res.ok) throw new Error(`backend responded ${res.status}`);
  const data = await res.json();
  return data.questions;
}
