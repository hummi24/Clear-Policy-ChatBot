// Talks to a future backend at /api/chat (proxied to :8000 in vite.config.js).
// No backend exists yet, so this always falls back to the supplied canned
// answer today — wiring a real one later is a one-function change here,
// nothing in the components needs to move.
export async function askQuestion(question, fallbackAnswer) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: question }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`backend responded ${res.status}`);
    const data = await res.json();
    return { text: data.answer, cite: data.citation };
  } catch {
    return fallbackAnswer;
  }
}
