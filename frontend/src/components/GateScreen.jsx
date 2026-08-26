import { ArrowRightIcon } from "./icons.jsx";

export default function GateScreen({ pw, pwErr, onPwChange, onSubmit, onGoHome }) {
  return (
    <main
      data-screen-label="Dashboard password"
      style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(340px,1fr))" }}
    >
      <section
        style={{
          padding: "56px 32px",
          borderRight: "2px solid var(--color-divider)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 20,
        }}
      >
        <div style={{ fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--color-accent-700)" }}>
          Restricted area
        </div>
        <h1 style={{ fontSize: "clamp(32px,4.5vw,52px)", margin: 0, maxWidth: "18ch" }}>Manager access only.</h1>
        <p style={{ margin: 0, fontSize: 15, maxWidth: "44ch", color: "var(--color-neutral-800)" }}>
          Dashboard metrics include verbatim employee questions. Access is logged against your index number.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 380, marginTop: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, paddingBottom: 8, borderBottom: "1px solid var(--color-divider)" }}>
            <span>Requested by</span>
            <span style={{ color: "var(--color-neutral-700)" }}>m.okonjo@example.int</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, paddingBottom: 8, borderBottom: "1px solid var(--color-divider)" }}>
            <span>Role</span>
            <span style={{ color: "var(--color-neutral-700)" }}>Manager, P-4</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
            <span>Session</span>
            <span style={{ color: "var(--color-neutral-700)" }}>Expires in 30 min</span>
          </div>
        </div>
      </section>
      <section style={{ padding: "56px 32px", background: "var(--color-surface)", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <form onSubmit={onSubmit} style={{ width: "100%", maxWidth: 380, display: "flex", flexDirection: "column", gap: 16 }}>
          <h2 style={{ fontSize: 22, margin: 0 }}>Enter dashboard password</h2>
          <div className="field">
            <label>Password</label>
            <input className="input" type="password" placeholder="••••••••" value={pw} onChange={onPwChange} />
          </div>
          {pwErr && (
            <div style={{ fontSize: 13, color: "var(--color-accent-700)", borderLeft: "2px solid var(--color-accent)", paddingLeft: 10 }}>
              Password must be at least 4 characters. Try <strong>unpol2026</strong>.
            </div>
          )}
          <button className="btn btn-primary" type="submit" style={{ alignSelf: "flex-start", gap: 10 }}>
            Unlock
            <ArrowRightIcon />
          </button>
          <div className="hr" style={{ margin: "8px 0" }}></div>
          <div style={{ fontSize: 12, color: "var(--color-neutral-700)" }}>
            Demo password: <strong>unpol2026</strong> — any 4+ characters unlock this mockup.
          </div>
          <button className="btn btn-ghost" type="button" onClick={onGoHome} style={{ alignSelf: "flex-start" }}>
            ← Back to home
          </button>
        </form>
      </section>
    </main>
  );
}
