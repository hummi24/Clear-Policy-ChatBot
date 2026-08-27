import { useEffect, useState } from "react";
import { fetchDashboardSummary } from "../api.js";

const CATEGORY_COLORS = [
  "var(--color-accent)",
  "var(--color-accent-600)",
  "var(--color-neutral-700)",
  "var(--color-neutral-600)",
  "var(--color-neutral-500)",
];

export default function DashboardScreen({ onGoUnrelated }) {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardSummary().then(setSummary).catch((e) => setError(e.message));
  }, []);

  return (
    <main data-screen-label="Dashboard" style={{ flex: 1 }}>
      <section
        style={{
          padding: "32px 32px 24px",
          borderBottom: "2px solid var(--color-divider)",
        }}
      >
        <div style={{ fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--color-accent-700)", marginBottom: 10 }}>
          Analytics
        </div>
        <h1 style={{ fontSize: "clamp(28px,4vw,44px)", margin: 0 }}>Assistant usage</h1>
      </section>

      {error && (
        <div style={{ padding: 32 }}>Couldn't load dashboard data: {error}</div>
      )}

      {!error && !summary && <div style={{ padding: 32 }}>Loading…</div>}

      {summary && (() => {
        const totalUncovered = summary.uncoveredCategories.reduce((sum, c) => sum + c.count, 0);
        const uncoveredPct = summary.totalQuestions
          ? ((totalUncovered / summary.totalQuestions) * 100).toFixed(1)
          : "0.0";
        const maxWeekly = Math.max(1, ...summary.weeklyVolume.map((w) => w.count));
        const maxCategory = summary.topCategories.length ? summary.topCategories[0].count : 1;
        const maxDocument = summary.topDocuments.length ? summary.topDocuments[0].count : 1;

        return (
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
                  {summary.totalQuestions.toLocaleString()}
                </div>
              </div>
              <div style={{ background: "var(--color-accent)", color: "var(--color-bg)", padding: 24 }}>
                <div style={{ fontSize: 11, letterSpacing: ".09em", textTransform: "uppercase", opacity: 0.85 }}>
                  Unrelated / out of scope
                </div>
                <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 44, lineHeight: 1.05, margin: "10px 0 6px" }}>
                  {totalUncovered.toLocaleString()}
                </div>
                <div style={{ fontSize: 12, opacity: 0.9 }}>{uncoveredPct}% of all questions</div>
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
                <p style={{ fontSize: 12, color: "var(--color-neutral-700)", margin: "0 0 24px" }}>
                  Questions per week, last {summary.weeklyVolume.length} weeks
                </p>
                <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 180, borderBottom: "2px solid var(--color-divider)" }}>
                  {summary.weeklyVolume.map((w, i) => (
                    <div
                      key={w.week}
                      title={`${w.week}: ${w.count}`}
                      style={{
                        flex: 1,
                        height: `${(w.count / maxWeekly) * 100}%`,
                        minHeight: w.count > 0 ? 2 : 0,
                        background: i === summary.weeklyVolume.length - 1 ? "var(--color-accent)" : "var(--color-neutral-400)",
                      }}
                    />
                  ))}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--color-neutral-700)", marginTop: 8 }}>
                  <span>{summary.weeklyVolume[0]?.week}</span>
                  <span>{summary.weeklyVolume[Math.floor(summary.weeklyVolume.length / 2)]?.week}</span>
                  <span>{summary.weeklyVolume[summary.weeklyVolume.length - 1]?.week}</span>
                </div>
              </div>
              <div style={{ background: "var(--color-bg)", padding: "28px 24px" }}>
                <h3 style={{ fontSize: 18, margin: "0 0 4px" }}>Top 5 categories</h3>
                <p style={{ fontSize: 12, color: "var(--color-neutral-700)", margin: "0 0 24px" }}>Share of all answered questions</p>
                {summary.topCategories.length === 0 && <div style={{ fontSize: 13, color: "var(--color-neutral-700)" }}>No questions logged yet.</div>}
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  {summary.topCategories.map((c, i) => (
                    <div key={c.category}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                        <span>{c.category}</span>
                        <span style={{ fontFamily: "var(--font-heading)", fontWeight: 800 }}>{c.count}</span>
                      </div>
                      <div style={{ height: 12, background: "var(--color-neutral-200)" }}>
                        <div style={{ height: 12, width: `${(c.count / maxCategory) * 100}%`, background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section style={{ padding: "28px 24px", borderBottom: "2px solid var(--color-divider)" }}>
              <h3 style={{ fontSize: 18, margin: "0 0 4px" }}>Top 10 documents</h3>
              <p style={{ fontSize: 12, color: "var(--color-neutral-700)", margin: "0 0 24px" }}>
                Most-cited source documents across all answers
              </p>
              {summary.topDocuments.length === 0 ? (
                <div style={{ fontSize: 13, color: "var(--color-neutral-700)" }}>No documents cited yet.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 640 }}>
                  {summary.topDocuments.map((d) => (
                    <div key={d.document}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6, gap: 12 }}>
                        <a
                          href={`/api/docs/${encodeURIComponent(d.document)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                        >
                          {d.document}
                        </a>
                        <span style={{ fontFamily: "var(--font-heading)", fontWeight: 800, flex: "none" }}>{d.count}</span>
                      </div>
                      <div style={{ height: 10, background: "var(--color-neutral-200)" }}>
                        <div style={{ height: 10, width: `${(d.count / maxDocument) * 100}%`, background: "var(--color-accent)" }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section style={{ padding: "28px 24px" }}>
              <h3 style={{ fontSize: 18, margin: "0 0 4px" }}>Unrelated questions</h3>
              <p style={{ fontSize: 12, color: "var(--color-neutral-700)", margin: "0 0 20px" }}>
                Declined as outside the policy corpus — {totalUncovered.toLocaleString()} in total
              </p>
              {summary.uncoveredCategories.length === 0 ? (
                <div style={{ fontSize: 13, color: "var(--color-neutral-700)" }}>
                  Nothing yet — every question so far was answerable from the ingested documents.
                </div>
              ) : (
                <>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Times asked</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.uncoveredCategories.slice(0, 5).map((c) => (
                        <tr key={c.category}>
                          <td>{c.category}</td>
                          <td>{c.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <button className="btn btn-ghost" onClick={onGoUnrelated} style={{ marginTop: 16 }}>
                    View all {totalUncovered.toLocaleString()} →
                  </button>
                </>
              )}
            </section>
          </div>
        );
      })()}
    </main>
  );
}
