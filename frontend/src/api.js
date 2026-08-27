// Talks to the FastAPI backend (server.py), proxied to :8000 in
// vite.config.js. If the backend is unreachable or errors out, askQuestion
// falls back to the supplied canned answer so the chat UI still works.

// A real pipeline run (query planner -> retrieval -> grading -> answer
// generation, with up to 2 retries) can take well over the old 3s mock
// timeout, so this is generous.
const CHAT_TIMEOUT_MS = 45000;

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

export async function askQuestion(question, history, fallbackAnswer) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: question, history }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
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
