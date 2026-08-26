const WEEKLY_VOLUME = [38, 44, 41, 52, 58, 49, 63, 71, 66, 79, 88, 100];

const CATEGORIES = [
  { name: "Staff regulations & rules", count: "4,812", pct: 100, color: "var(--color-accent)" },
  { name: "Travel & DSA entitlements", count: "3,190", pct: 66, color: "var(--color-accent-600)" },
  { name: "Procurement & vendors", count: "2,455", pct: 51, color: "var(--color-neutral-700)" },
  { name: "Leave & flexible working", count: "1,908", pct: 40, color: "var(--color-neutral-600)" },
  { name: "Conduct & ethics", count: "1,320", pct: 27, color: "var(--color-neutral-500)" },
];

const UNRELATED_PREVIEW = [
  { q: "Can you book me a taxi to the airport?", n: "84×", tag: "Not policy", cls: "tag-neutral" },
  { q: "What's the weather in Geneva tomorrow?", n: "61×", tag: "Not policy", cls: "tag-neutral" },
  { q: "Write my performance appraisal for me", n: "47×", tag: "Prohibited use", cls: "tag-accent" },
  { q: "Is my manager allowed to be this rude?", n: "39×", tag: "Route to Ombudsman", cls: "tag-accent" },
];

export default function DashboardScreen({ onGoUnrelated }) {
  return (
    <main data-screen-label="Dashboard" style={{ flex: 1 }}>
      <section
        style={{
          padding: "32px 32px 24px",
          borderBottom: "2px solid var(--color-divider)",
          display: "flex",
          flexWrap: "wrap",
          gap: 20,
          alignItems: "flex-end",
          justifyContent: "space-between",
        }}
      >
        <div>
          <div style={{ fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--color-accent-700)", marginBottom: 10 }}>
            Analytics · last 30 days
          </div>
          <h1 style={{ fontSize: "clamp(28px,4vw,44px)", margin: 0 }}>Assistant usage</h1>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div className="seg">
            <label className="seg-opt">
              <input type="radio" name="period" />
              <span>7d</span>
            </label>
            <label className="seg-opt">
              <input type="radio" name="period" defaultChecked />
              <span>30d</span>
            </label>
            <label className="seg-opt">
              <input type="radio" name="period" />
              <span>Quarter</span>
            </label>
          </div>
          <button className="btn btn-secondary">Export CSV</button>
        </div>
      </section>

      <div>
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))",
            gap: 2,
            background: "var(--color-divider)",
            borderBottom: "2px solid var(--color-divider)",
          }}
        >
          <div style={{ background: "var(--color-bg)", padding: 24 }}>
            <div style={{ fontSize: 11, letterSpacing: ".09em", textTransform: "uppercase", color: "var(--color-neutral-700)" }}>
              Questions asked
            </div>
            <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 44, lineHeight: 1.05, margin: "10px 0 6px" }}>
              18,432
            </div>
            <div style={{ fontSize: 12, color: "var(--color-accent-700)" }}>▲ 12.4% vs previous 30d</div>
          </div>
          <div style={{ background: "var(--color-bg)", padding: 24 }}>
            <div style={{ fontSize: 11, letterSpacing: ".09em", textTransform: "uppercase", color: "var(--color-neutral-700)" }}>
              Staff reached
            </div>
            <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 44, lineHeight: 1.05, margin: "10px 0 6px" }}>
              1,204
            </div>
            <div style={{ fontSize: 12, color: "var(--color-neutral-700)" }}>of 1,860 in scope</div>
          </div>
          <div style={{ background: "var(--color-bg)", padding: 24 }}>
            <div style={{ fontSize: 11, letterSpacing: ".09em", textTransform: "uppercase", color: "var(--color-neutral-700)" }}>
              Answered from corpus
            </div>
            <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 44, lineHeight: 1.05, margin: "10px 0 6px" }}>
              91.3%
            </div>
            <div style={{ fontSize: 12, color: "var(--color-neutral-700)" }}>412 escalated to HR</div>
          </div>
          <div style={{ background: "var(--color-accent)", color: "var(--color-bg)", padding: 24 }}>
            <div style={{ fontSize: 11, letterSpacing: ".09em", textTransform: "uppercase", opacity: 0.85 }}>
              Unrelated / out of scope
            </div>
            <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 44, lineHeight: 1.05, margin: "10px 0 6px" }}>
              1,146
            </div>
            <div style={{ fontSize: 12, opacity: 0.9 }}>6.2% of all questions</div>
          </div>
        </section>

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(360px,1fr))",
            gap: 2,
            background: "var(--color-divider)",
            borderBottom: "2px solid var(--color-divider)",
          }}
        >
          <div style={{ background: "var(--color-bg)", padding: "28px 24px" }}>
            <h3 style={{ fontSize: 18, margin: "0 0 4px" }}>Volume by week</h3>
            <p style={{ fontSize: 12, color: "var(--color-neutral-700)", margin: "0 0 24px" }}>Questions per week, 12 weeks</p>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 180, borderBottom: "2px solid var(--color-divider)" }}>
              {WEEKLY_VOLUME.map((h, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: `${h}%`,
                    background: i === WEEKLY_VOLUME.length - 1 ? "var(--color-accent)" : "var(--color-neutral-400)",
                  }}
                />
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--color-neutral-700)", marginTop: 8 }}>
              <span>Jun 02</span>
              <span>Jul 14</span>
              <span>Aug 24</span>
            </div>
          </div>
          <div style={{ background: "var(--color-bg)", padding: "28px 24px" }}>
            <h3 style={{ fontSize: 18, margin: "0 0 4px" }}>Top 5 categories</h3>
            <p style={{ fontSize: 12, color: "var(--color-neutral-700)", margin: "0 0 24px" }}>Share of all answered questions</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {CATEGORIES.map((c) => (
                <div key={c.name}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                    <span>{c.name}</span>
                    <span style={{ fontFamily: "var(--font-heading)", fontWeight: 800 }}>{c.count}</span>
                  </div>
                  <div style={{ height: 12, background: "var(--color-neutral-200)" }}>
                    <div style={{ height: 12, width: `${c.pct}%`, background: c.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section style={{ padding: "28px 24px", display: "flex", flexWrap: "wrap", gap: 32, justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ flex: 1, minWidth: 300 }}>
            <h3 style={{ fontSize: 18, margin: "0 0 4px" }}>Unrelated questions</h3>
            <p style={{ fontSize: 12, color: "var(--color-neutral-700)", margin: "0 0 20px" }}>
              Declined as outside the policy corpus — 1,146 in this period
            </p>
            <table className="table">
              <thead>
                <tr>
                  <th>Question</th>
                  <th>Asked</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {UNRELATED_PREVIEW.map((r) => (
                  <tr key={r.q}>
                    <td>{r.q}</td>
                    <td>{r.n}</td>
                    <td>
                      <span className={`tag ${r.cls}`}>{r.tag}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button className="btn btn-ghost" onClick={onGoUnrelated} style={{ marginTop: 16 }}>
              View all 1,146 →
            </button>
          </div>
          <div style={{ width: 280, flex: "none", background: "var(--color-surface)", padding: 22 }}>
            <div style={{ fontSize: 10, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--color-neutral-700)", marginBottom: 14 }}>
              Signals
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 26, lineHeight: 1 }}>3.4s</div>
                <div style={{ fontSize: 12, color: "var(--color-neutral-700)" }}>Median response</div>
              </div>
              <div>
                <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 26, lineHeight: 1 }}>4.6 / 5</div>
                <div style={{ fontSize: 12, color: "var(--color-neutral-700)" }}>Helpfulness rating</div>
              </div>
              <div>
                <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 26, lineHeight: 1 }}>218</div>
                <div style={{ fontSize: 12, color: "var(--color-neutral-700)" }}>Gaps flagged in corpus</div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
