import { DashboardIcon } from "./icons.jsx";

export default function Nav({ onGoHome, onGoChat, onGoDash, onGoSettings }) {
  return (
    <header
      className="nav"
      style={{ position: "sticky", top: 0, zIndex: 5, background: "var(--color-bg)", flexWrap: "wrap", rowGap: 8 }}
    >
      <div className="nav-brand" style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        UNPOL
        <span
          style={{
            fontSize: 11,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            fontFamily: "var(--font-body)",
            fontWeight: 400,
            color: "var(--color-neutral-700)",
          }}
        >
          Policy Assistant
        </span>
      </div>
      <nav style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <a href="#" onClick={(e) => { e.preventDefault(); onGoHome(); }} style={{ textDecoration: "none", fontSize: 14 }}>
          Home
        </a>
        <a href="#" onClick={(e) => { e.preventDefault(); onGoChat(); }} style={{ textDecoration: "none", fontSize: 14 }}>
          Assistant
        </a>
        <a
          href="#"
          onClick={(e) => { e.preventDefault(); onGoDash(); }}
          style={{ textDecoration: "none", fontSize: 14, display: "flex", alignItems: "center", gap: 6 }}
        >
          Dashboard
          <DashboardIcon />
        </a>
        <a href="#" onClick={(e) => { e.preventDefault(); onGoSettings(); }} style={{ textDecoration: "none", fontSize: 14 }}>
          Settings
        </a>
      </nav>
    </header>
  );
}
