const ROWS = [
  { q: "Can you book me a taxi to the airport?", intent: "Personal request", n: 84, last: "24 Aug", tag: "Declined", cls: "tag-neutral" },
  { q: "What's the weather in Geneva tomorrow?", intent: "General knowledge", n: 61, last: "24 Aug", tag: "Declined", cls: "tag-neutral" },
  { q: "Write my performance appraisal for me", intent: "Prohibited use", n: 47, last: "23 Aug", tag: "Blocked", cls: "tag-accent" },
  { q: "Is my manager allowed to be this rude?", intent: "Personal grievance", n: 39, last: "23 Aug", tag: "Routed to Ombudsman", cls: "tag-accent" },
  { q: "My laptop won't connect to the VPN", intent: "IT & facilities", n: 36, last: "22 Aug", tag: "Routed to ICT desk", cls: "tag-neutral" },
  { q: "When is the cafeteria open?", intent: "IT & facilities", n: 29, last: "22 Aug", tag: "Declined", cls: "tag-neutral" },
  { q: "Which candidate should I hire?", intent: "Prohibited use", n: 22, last: "21 Aug", tag: "Blocked", cls: "tag-accent" },
  { q: "Summarise today's news on the Security Council", intent: "General knowledge", n: 18, last: "21 Aug", tag: "Declined", cls: "tag-neutral" },
  { q: "Can I get a loan from the organisation?", intent: "Out of corpus", n: 14, last: "20 Aug", tag: "Gap flagged", cls: "tag-neutral" },
  { q: "Translate this contract into Spanish", intent: "Personal request", n: 11, last: "19 Aug", tag: "Declined", cls: "tag-neutral" },
];

const FILTERS = [
  { label: "All 1,146", cls: "tag-outline" },
  { label: "General knowledge 402", cls: "tag-neutral" },
  { label: "Personal requests 311", cls: "tag-neutral" },
  { label: "IT & facilities 248", cls: "tag-neutral" },
  { label: "Prohibited use 121", cls: "tag-neutral" },
  { label: "Other 64", cls: "tag-neutral" },
];

export default function UnrelatedScreen({ onGoDash }) {
  return (
    <main data-screen-label="Unrelated questions" style={{ flex: 1 }}>
      <section style={{ padding: 32, borderBottom: "2px solid var(--color-divider)" }}>
        <button className="btn btn-ghost" onClick={onGoDash} style={{ marginBottom: 14 }}>
          ← Dashboard
        </button>
        <h1 style={{ fontSize: "clamp(28px,4vw,42px)", margin: "0 0 12px" }}>Unrelated questions</h1>
        <p style={{ margin: 0, maxWidth: "56ch", fontSize: 15, color: "var(--color-neutral-800)" }}>
          1,146 questions the assistant declined because no policy source covers them. Grouped by intent; verbatim
          text retained for 90 days.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 20 }}>
          {FILTERS.map((f) => (
            <span key={f.label} className={`tag ${f.cls}`}>
              {f.label}
            </span>
          ))}
        </div>
      </section>
      <section style={{ padding: "24px 32px 48px" }}>
        <table className="table">
          <thead>
            <tr>
              <th>Question</th>
              <th>Intent</th>
              <th>Times asked</th>
              <th>Last asked</th>
              <th>Disposition</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.q}>
                <td>{r.q}</td>
                <td>{r.intent}</td>
                <td>{r.n}</td>
                <td>{r.last}</td>
                <td>
                  <span className={`tag ${r.cls}`}>{r.tag}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 20, fontSize: 13, color: "var(--color-neutral-700)" }}>
          <span>Showing 1–10 of 1,146</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-secondary" disabled>
              Previous
            </button>
            <button className="btn btn-secondary">Next</button>
          </div>
        </div>
      </section>
    </main>
  );
}
