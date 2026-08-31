import ReactMarkdown from "react-markdown";
import { PlusIcon } from "./icons.jsx";
import { SUGGESTIONS } from "../answers.js";

// Bot answers come back as Markdown (the backend LLM writes **bold**, "*"
// bullets, etc.) - render them for real instead of showing raw asterisks.
// Only a few block-level elements are overridden, just to keep spacing
// compact and consistent with the rest of this chat bubble's inline styles
// (ReactMarkdown's default elements carry the browser's usual paragraph/list
// margins, which look too loose here).
const MARKDOWN_COMPONENTS = {
  p: ({ children }) => <p style={{ margin: "0 0 10px" }}>{children}</p>,
  ul: ({ children }) => <ul style={{ margin: "0 0 10px", paddingLeft: 20 }}>{children}</ul>,
  ol: ({ children }) => <ol style={{ margin: "0 0 10px", paddingLeft: 20 }}>{children}</ol>,
  li: ({ children }) => <li style={{ margin: "0 0 4px" }}>{children}</li>,
};

export default function ChatScreen({ messages, draft, onDraftChange, onSend, onSuggestionClick, onNewThread, atLimit, maxQuestions, isLoading }) {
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
          New Chat
        </button>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ fontSize: 10, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--color-neutral-700)", marginBottom: 10 }}>
            Suggested questions
          </div>
          {SUGGESTIONS.map((s) => (
            <button
              key={s.q}
              onClick={() => onSuggestionClick(s)}
              style={{
                textAlign: "left",
                background: "none",
                border: 0,
                padding: "10px 0",
                display: "flex",
                flexDirection: "column",
                gap: 4,
                cursor: "pointer",
                fontFamily: "var(--font-body)",
                color: "inherit",
                borderBottom: "1px solid var(--color-divider)",
              }}
            >
              <span style={{ fontSize: 10, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--color-accent-700)" }}>
                {s.cat}
              </span>
              <span style={{ fontSize: 13, lineHeight: 1.4 }}>{s.q}</span>
            </button>
          ))}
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
                    <div style={{ fontSize: 15, lineHeight: 1.6 }}>
                      <ReactMarkdown components={MARKDOWN_COMPONENTS}>{m.text}</ReactMarkdown>
                    </div>
                    {(m.cite || (m.sources && m.sources.length > 0) || (m.relatedPolicies && m.relatedPolicies.length > 0)) && (
                      <div style={{ fontSize: 12, color: "var(--color-neutral-700)", borderTop: "1px solid var(--color-divider)", paddingTop: 8, display: "flex", flexDirection: "column", gap: 4 }}>
                        {/* Plain-text citation: the offline/canned fallback path has no real files to link to. */}
                        {m.cite && !m.sources && <div>{m.cite}</div>}

                        {m.sources && m.sources.length > 0 && (
                          <div>
                            <strong>Sources: </strong>
                            {m.sources.map((s, i) => (
                              <span key={s.number}>
                                {i > 0 && "; "}
                                [{s.number}]{" "}
                                <a href={s.url} target="_blank" rel="noopener noreferrer">
                                  {s.label}
                                </a>
                                {s.pages.length > 0 && (
                                  <>
                                    {" "}
                                    Pg{" "}
                                    {s.pages.map((p, pi) => (
                                      <span key={p.page}>
                                        {pi > 0 && ", "}
                                        <a href={p.url} target="_blank" rel="noopener noreferrer">
                                          {p.page}
                                        </a>
                                      </span>
                                    ))}
                                  </>
                                )}
                              </span>
                            ))}
                          </div>
                        )}

                        {m.relatedPolicies && m.relatedPolicies.length > 0 && (
                          <div>
                            <strong>Related policies: </strong>
                            {m.relatedPolicies.map((r, i) => (
                              <span key={r.label}>
                                {i > 0 && ", "}
                                <a href={r.url} target="_blank" rel="noopener noreferrer">
                                  {r.label}
                                </a>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}

          {isLoading && (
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
              <div style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--color-neutral-700)" }}>
                <span className="typing-dot" style={{ animationDelay: "0s" }} />
                <span className="typing-dot" style={{ animationDelay: "0.2s" }} />
                <span className="typing-dot" style={{ animationDelay: "0.4s" }} />
              </div>
            </div>
          )}
        </div>

        <div style={{ borderTop: "2px solid var(--color-divider)", padding: "16px 32px 24px", background: "var(--color-bg)", position: "sticky", bottom: 0 }}>
          {atLimit ? (
            <div style={{ fontSize: 13, color: "var(--color-neutral-800)", maxWidth: 820 }}>
              You've reached the {maxQuestions}-question limit for this session. Start a new question to continue.
            </div>
          ) : (
            <>
              <form onSubmit={onSend} style={{ maxWidth: 820, display: "flex", gap: 10, alignItems: "flex-start" }}>
                <input
                  className="input"
                  placeholder={isLoading ? "Waiting for a response…" : "Ask about a rule, entitlement or procedure…"}
                  value={draft}
                  onChange={onDraftChange}
                  disabled={isLoading}
                  style={{ minHeight: 46, fontSize: 15 }}
                />
                <button className="btn btn-primary" type="submit" disabled={isLoading} style={{ minHeight: 46, paddingInline: 20 }}>
                  Send
                </button>
              </form>
              <div style={{ fontSize: 11, color: "var(--color-neutral-700)", marginTop: 10, maxWidth: 820 }}>
                Answers cite the source paragraph. Verify against the official issuance before acting.
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
