import { ArrowRightIcon } from "./icons.jsx";

export default function GateScreen({ pw, pwErr, pwChecking, onPwChange, onSubmit, onGoHome }) {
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
              Incorrect password.
            </div>
          )}
          <button className="btn btn-primary" type="submit" disabled={pwChecking} style={{ alignSelf: "flex-start", gap: 10 }}>
            {pwChecking ? "Checking…" : "Unlock"}
            <ArrowRightIcon />
          </button>
          <div className="hr" style={{ margin: "8px 0" }}></div>
          <button className="btn btn-ghost" type="button" onClick={onGoHome} style={{ alignSelf: "flex-start" }}>
            ← Back to home
          </button>
        </form>
      </section>
    </main>
  );
}
