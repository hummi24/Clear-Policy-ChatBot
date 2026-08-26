export default function Footer() {
  return (
    <footer
      style={{
        borderTop: "2px solid var(--color-divider)",
        padding: "18px 32px",
        display: "flex",
        flexWrap: "wrap",
        gap: 16,
        justifyContent: "space-between",
        fontSize: 12,
        color: "var(--color-neutral-700)",
      }}
    >
      <span>UNPOL Policy Assistant — internal mockup</span>
      <span>Corpus 21 Aug 2026 · 2,410 documents</span>
    </footer>
  );
}
