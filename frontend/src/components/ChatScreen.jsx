import { PlusIcon } from "./icons.jsx";
import { SUGGESTIONS } from "../answers.js";

const THREAD_HISTORY = [
  "Home leave every 24 months?",
  "DSA rate for Nairobi mission",
  "Vendor sanction check steps",
  "Outside activity approval",
  "Paternity leave duration",
];

export default function ChatScreen({ messages, draft, onDraftChange, onSend, onSuggestionClick, onNewThread }) {
  const noMessages = messages.length === 0;

  return (
    <main data-screen-label="Assistant" style={{ flex: 1, display: "flex", flexWrap: "wrap", alignItems: "stretch", minHeight: 0 }}>
      <aside
        style={{
          width: 262,
          flex: "none",
          borderRight: "2px solid var(--color-divider)",
          padding: "24px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        <button className="btn btn-secondary btn-block" onClick={onNewThread} style={{ margin: 0, gap: 8 }}>
          <PlusIcon />
          New question
        </button>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ fontSize: 10, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--color-neutral-700)", marginBottom: 10 }}>
            This week
          </div>
          {THREAD_HISTORY.map((title, i) => (
            <div
              key={title}
              style={{
                fontSize: 13,
                padding: "9px 0",
                borderBottom: i < THREAD_HISTORY.length - 1 ? "1px solid var(--color-divider)" : "none",
                cursor: "pointer",
              }}
            >
              {title}
            </div>
          ))}
        </div>
        <div style={{ marginTop: "auto", fontSize: 12, color: "var(--color-neutral-700)", borderTop: "2px solid var(--color-divider)", paddingTop: 12 }}>
          Corpus updated 21 Aug 2026 · 2,410 documents
        </div>
      </aside>

      <section style={{ flex: 1, minWidth: 320, display: "flex", flexDirection: "column" }}>
        <div style={{ flex: 1, padding: "40px 32px", display: "flex", flexDirection: "column", gap: 28, maxWidth: 820, width: "100%" }}>
          {noMessages && (
            <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
              <div>
                <div style={{ fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--color-accent-700)", marginBottom: 14 }}>
                  Policy assistant
                </div>
                <h1 style={{ fontSize: "clamp(30px,4vw,46px)", margin: 0, maxWidth: "22ch" }}>
                  What do you need from the policy library?
                </h1>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 2, background: "var(--color-divider)" }}>
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s.q}
                    onClick={() => onSuggestionClick(s)}
                    style={{
                      textAlign: "left",
                      background: "var(--color-bg)",
                      border: 0,
                      padding: 18,
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                      cursor: "pointer",
                      fontFamily: "var(--font-body)",
                      color: "inherit",
                      minHeight: 112,
                    }}
                  >
                    <span style={{ fontSize: 10, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--color-accent-700)" }}>
                      {s.cat}
                    </span>
                    <span style={{ fontSize: 14, lineHeight: 1.4 }}>{s.q}</span>
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 13, color: "var(--color-neutral-700)", borderLeft: "2px solid var(--color-divider)", paddingLeft: 12, maxWidth: "52ch" }}>
                Out of scope: personal advice, anything outside published policy, and non-policy requests. Those are
                logged for the dashboard, not answered.
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i}>
              {m.isUser && (
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <div style={{ maxWidth: "80%", background: "var(--color-text)", color: "var(--color-bg)", padding: "12px 16px", fontSize: 14, lineHeight: 1.5 }}>
                    {m.text}
                  </div>
                </div>
              )}
              {m.isBot && (
                <div style={{ display: "flex", gap: 14, maxWidth: "92%" }}>
                  <div
                    style={{
                      width: 26,
                      height: 26,
                      flex: "none",
                      background: "var(--color-accent)",
                      color: "var(--color-bg)",
                      fontFamily: "var(--font-heading)",
                      fontWeight: 800,
                      fontSize: 11,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    UN
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ fontSize: 15, lineHeight: 1.6 }}>{m.text}</div>
                    <div style={{ fontSize: 12, color: "var(--color-neutral-700)", borderTop: "1px solid var(--color-divider)", paddingTop: 8 }}>
                      {m.cite}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div style={{ borderTop: "2px solid var(--color-divider)", padding: "16px 32px 24px", background: "var(--color-bg)", position: "sticky", bottom: 0 }}>
          <form onSubmit={onSend} style={{ maxWidth: 820, display: "flex", gap: 10, alignItems: "flex-start" }}>
            <input
              className="input"
              placeholder="Ask about a rule, entitlement or procedure…"
              value={draft}
              onChange={onDraftChange}
              style={{ minHeight: 46, fontSize: 15 }}
            />
            <button className="btn btn-primary" type="submit" style={{ minHeight: 46, paddingInline: 20 }}>
              Send
            </button>
          </form>
          <div style={{ fontSize: 11, color: "var(--color-neutral-700)", marginTop: 10, maxWidth: 820 }}>
            Answers cite the source paragraph. Verify against the official issuance before acting.
          </div>
        </div>
      </section>
    </main>
  );
}
