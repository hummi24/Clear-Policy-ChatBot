import { useEffect, useState } from "react";
import { ArrowRightIcon, DashboardIcon } from "./icons.jsx";
import { fetchCorpusInfo, fetchDashboardSummary } from "../api.js";

export default function HomeScreen({ onGoChat, onGoDash }) {
  const [summary, setSummary] = useState(null);
  const [corpus, setCorpus] = useState(null);

  useEffect(() => {
    fetchDashboardSummary().then(setSummary).catch(() => {});
    fetchCorpusInfo().then(setCorpus).catch(() => {});
  }, []);

  const totalUncovered = summary ? summary.uncoveredCategories.reduce((sum, c) => sum + c.count, 0) : null;

  return (
    <main data-screen-label="Home" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
      <section style={{ padding: "56px 32px 40px", borderBottom: "2px solid var(--color-divider)" }}>
        <div style={{ maxWidth: 1100 }}>
          <div style={{ fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--color-accent-700)", marginBottom: 16 }}>
            Internal · Secretariat staff &amp; managers
          </div>
          <h1 style={{ fontSize: "clamp(38px,6vw,72px)", margin: "0 0 20px", maxWidth: "16ch" }}>Every policy, answered.</h1>
          <p style={{ fontSize: 17, maxWidth: "56ch", margin: 0, color: "var(--color-neutral-800)" }}>
            Ask questions about staff regulations, travel entitlements, procurement rules and conduct standards —
            answered from the current policy corpus, with the paragraph it came from.
          </p>
        </div>
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", flex: 1 }}>
        <div
          style={{
            padding: "40px 32px",
            borderRight: "2px solid var(--color-divider)",
            display: "flex",
            flexDirection: "column",
            gap: 20,
            minHeight: 340,
          }}
        >
          <div style={{ fontSize: 11, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--color-accent-700)" }}>
            01 — Open access
          </div>
          <h2 style={{ fontSize: 34, margin: 0 }}>Ask the assistant</h2>
          <p style={{ margin: 0, fontSize: 15, maxWidth: "40ch", color: "var(--color-neutral-800)" }}>
            Natural-language questions against {corpus ? corpus.documentCount.toLocaleString() : "—"} indexed policy
            documents.
          </p>
          <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <span className="tag tag-neutral">Staff rules</span>
              <span className="tag tag-neutral">Travel &amp; DSA</span>
              <span className="tag tag-neutral">Procurement</span>
            </div>
            <button className="btn btn-primary" onClick={onGoChat} style={{ gap: 10 }}>
              Start a conversation
              <ArrowRightIcon />
            </button>
          </div>
        </div>

        <div style={{ padding: "40px 32px", display: "flex", flexDirection: "column", gap: 20, minHeight: 340, background: "var(--color-surface)" }}>
          <div style={{ fontSize: 11, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--color-neutral-700)", display: "flex", alignItems: "center", gap: 8 }}>
            <DashboardIcon />
            02 — Password required
          </div>
          <h2 style={{ fontSize: 34, margin: 0 }}>Analytics dashboard</h2>
          <p style={{ margin: 0, fontSize: 15, maxWidth: "40ch", color: "var(--color-neutral-800)" }}>
            Volume, top categories and every out-of-scope question the assistant declined. Restricted to managers.
          </p>
          <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
            <div style={{ display: "flex", gap: 28 }}>
              <div>
                <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 28, lineHeight: 1 }}>
                  {summary ? summary.totalQuestions.toLocaleString() : "—"}
                </div>
                <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--color-neutral-700)" }}>Questions</div>
              </div>
              <div>
                <div style={{ fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 28, lineHeight: 1, color: "var(--color-accent-700)" }}>
                  {totalUncovered !== null ? totalUncovered.toLocaleString() : "—"}
                </div>
                <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--color-neutral-700)" }}>Out of scope</div>
              </div>
            </div>
            <button className="btn btn-secondary" onClick={onGoDash} style={{ gap: 10 }}>
              Unlock dashboard
              <ArrowRightIcon />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
