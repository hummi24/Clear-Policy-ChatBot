export default function SettingsScreen({ onGoHome }) {
  return (
    <main data-screen-label="Settings" style={{ flex: 1 }}>
      <section style={{ padding: 32, borderBottom: "2px solid var(--color-divider)" }}>
        <div style={{ fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--color-accent-700)", marginBottom: 10 }}>
          Administration
        </div>
        <h1 style={{ fontSize: "clamp(28px,4vw,42px)", margin: 0 }}>Assistant settings</h1>
      </section>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 2, background: "var(--color-divider)" }}>
        <div style={{ background: "var(--color-bg)", padding: "28px 24px", display: "flex", flexDirection: "column", gap: 18 }}>
          <h3 style={{ fontSize: 18, margin: 0 }}>Scope &amp; corpus</h3>
          <div className="field">
            <label>Assistant name</label>
            <input className="input" defaultValue="UNPOL Policy Assistant" />
          </div>
          <div className="field">
            <label>Corpus refresh</label>
            <div className="seg" style={{ display: "flex" }}>
              <label className="seg-opt">
                <input type="radio" name="refresh" />
                <span>Manual</span>
              </label>
              <label className="seg-opt">
                <input type="radio" name="refresh" defaultChecked />
                <span>Weekly</span>
              </label>
              <label className="seg-opt">
                <input type="radio" name="refresh" />
                <span>Nightly</span>
              </label>
            </div>
          </div>
          <div className="field">
            <label>Answer style</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 6 }}>
              <label className="radio">
                <input type="radio" name="tone" defaultChecked />
                <span className="dot"></span>Cite the paragraph, then summarise
              </label>
              <label className="radio">
                <input type="radio" name="tone" />
                <span className="dot"></span>Summary only
              </label>
              <label className="radio">
                <input type="radio" name="tone" />
                <span className="dot"></span>Verbatim quotation
              </label>
            </div>
          </div>
        </div>
        <div style={{ background: "var(--color-bg)", padding: "28px 24px", display: "flex", flexDirection: "column", gap: 18 }}>
          <h3 style={{ fontSize: 18, margin: 0 }}>Access &amp; escalation</h3>
          <div className="field">
            <label>Dashboard password</label>
            <input className="input" type="password" defaultValue="unpol2026" />
          </div>
          <div className="field">
            <label>Escalation mailbox</label>
            <input className="input" defaultValue="hr.policy@example.int" />
          </div>
          <div className="field">
            <label>Retain verbatim unrelated questions</label>
            <div className="seg" style={{ display: "flex" }}>
              <label className="seg-opt">
                <input type="radio" name="retain" />
                <span>30 days</span>
              </label>
              <label className="seg-opt">
                <input type="radio" name="retain" defaultChecked />
                <span>90 days</span>
              </label>
              <label className="seg-opt">
                <input type="radio" name="retain" />
                <span>Never</span>
              </label>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
            <button className="btn btn-primary">Save changes</button>
            <button className="btn btn-secondary" onClick={onGoHome}>
              Cancel
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
