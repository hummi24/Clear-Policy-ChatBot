import { useEffect, useState } from "react";
import { fetchDashboardSummary, fetchUncoveredQuestions } from "../api.js";

export default function UnrelatedScreen({ onGoDash }) {
  const [categories, setCategories] = useState(null);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [questions, setQuestions] = useState(null);

  useEffect(() => {
    fetchDashboardSummary()
      .then((s) => setCategories(s.uncoveredCategories))
      .catch((e) => setError(e.message));
  }, []);

  const selectCategory = (category) => {
    setSelected(category);
    setQuestions(null);
    fetchUncoveredQuestions(category)
      .then(setQuestions)
      .catch((e) => setError(e.message));
  };

  const total = categories ? categories.reduce((sum, c) => sum + c.count, 0) : 0;

  return (
    <main data-screen-label="Unrelated questions" style={{ flex: 1 }}>
      <section style={{ padding: 32, borderBottom: "2px solid var(--color-divider)" }}>
        <button className="btn btn-ghost" onClick={onGoDash} style={{ marginBottom: 14 }}>
          ← Dashboard
        </button>
        <h1 style={{ fontSize: "clamp(28px,4vw,42px)", margin: "0 0 12px" }}>Unrelated questions</h1>
        <p style={{ margin: 0, maxWidth: "56ch", fontSize: 15, color: "var(--color-neutral-800)" }}>
          Questions the assistant couldn't answer from the ingested policy documents, grouped by topic category. Pick
          a category to see the actual questions asked.
        </p>
      </section>

      {error && <div style={{ padding: 32 }}>Couldn't load data: {error}</div>}

      {!error && !categories && <div style={{ padding: 32 }}>Loading…</div>}

      {categories && categories.length === 0 && (
        <div style={{ padding: 32, fontSize: 13, color: "var(--color-neutral-700)" }}>
          Nothing yet — every question so far was answerable from the ingested documents.
        </div>
      )}

      {categories && categories.length > 0 && (
        <section style={{ padding: "24px 32px 48px", display: "flex", gap: 32, flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 320px" }}>
            <div style={{ fontSize: 12, color: "var(--color-neutral-700)", marginBottom: 12 }}>
              {total.toLocaleString()} uncovered questions across {categories.length} categories
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Times asked</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr
                    key={c.category}
                    onClick={() => selectCategory(c.category)}
                    style={{ cursor: "pointer", background: selected === c.category ? "var(--color-surface)" : undefined }}
                  >
                    <td>{c.category}</td>
                    <td>{c.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ flex: "1 1 360px" }}>
            {!selected && (
              <div style={{ fontSize: 13, color: "var(--color-neutral-700)" }}>
                Select a category to see the questions asked.
              </div>
            )}
            {selected && (
              <>
                <h3 style={{ fontSize: 16, margin: "0 0 14px" }}>{selected}</h3>
                {questions === null && <div style={{ fontSize: 13, color: "var(--color-neutral-700)" }}>Loading…</div>}
                {questions && questions.length === 0 && (
                  <div style={{ fontSize: 13, color: "var(--color-neutral-700)" }}>No questions found.</div>
                )}
                {questions && questions.length > 0 && (
                  <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 10 }}>
                    {questions.map((q, i) => (
                      <li key={i} style={{ fontSize: 14, lineHeight: 1.5 }}>
                        {q}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
