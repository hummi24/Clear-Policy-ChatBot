import { useEffect, useState } from "react";
import { fetchCorpusInfo } from "../api.js";

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function Footer() {
  const [corpus, setCorpus] = useState(null);

  useEffect(() => {
    fetchCorpusInfo().then(setCorpus).catch(() => {});
  }, []);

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
      <span>Clara Policy Assistant</span>
      <span>
        {corpus
          ? `Corpus ${corpus.updatedAt ? DATE_FORMAT.format(new Date(corpus.updatedAt)) : "—"} · ${corpus.documentCount.toLocaleString()} documents`
          : "Corpus —"}
      </span>
    </footer>
  );
}
