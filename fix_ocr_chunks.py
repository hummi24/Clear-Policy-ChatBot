"""
fix_ocr_chunks.py

One-off correction tool for chunks whose OCR text came out garbled (see
generate_report.py's OCR_TEXT_THRESHOLD, and chunks.md for the readable
dump used to spot them by eye).

Editing chunks.md directly does nothing: ingestion.py regenerates it from
scratch on every run and nothing ever reads it back in, and retrieval reads
from Chroma, not the Markdown file. To actually change what the chatbot
retrieves, the corrected text has to be re-embedded - similarity search
matches on the embedding, not the stored text - and upserted into Chroma
under the SAME chunk id ingestion.py originally assigned
(f"{pdf_stem}-{i}"), so it overwrites that one record instead of adding a
duplicate.

Usage:
    1. Find the chunk id in chunks.md, e.g. "## Chunk 17_ns000024-1".
    2. Check the corrected reading against the actual PDF page.
    3. Add {"17_ns000024-1": "corrected text here"} to CORRECTIONS below.
    4. python fix_ocr_chunks.py
"""

from pathlib import Path

import chromadb
from langchain_huggingface import HuggingFaceEmbeddings

BASE_DIR = Path(__file__).parent
CHROMA_DIR = BASE_DIR / "chroma_db"
COLLECTION_NAME = "un_policies"
EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

# chunk id -> corrected text, filled in by hand after checking the source PDF
CORRECTIONS: dict[str, str] = {
    # "17_ns000024-1": "...",
}


def main() -> None:
    if not CORRECTIONS:
        print("CORRECTIONS is empty - add at least one chunk id/text pair before running.")
        return

    client = chromadb.PersistentClient(path=str(CHROMA_DIR))
    collection = client.get_collection(COLLECTION_NAME)

    ids = list(CORRECTIONS.keys())
    existing = collection.get(ids=ids, include=["metadatas"])
    metadata_by_id = dict(zip(existing["ids"], existing["metadatas"]))
    missing = set(ids) - set(metadata_by_id)
    if missing:
        raise ValueError(f"Chunk id(s) not found in Chroma: {sorted(missing)}")

    print("Loading embedding model...")
    embedder = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)

    texts = [CORRECTIONS[i] for i in ids]
    embeddings = embedder.embed_documents(texts)
    metadatas = [metadata_by_id[i] for i in ids]

    collection.upsert(ids=ids, documents=texts, embeddings=embeddings, metadatas=metadatas)
    print(f"Corrected {len(ids)} chunk(s): {ids}")


if __name__ == "__main__":
    main()
