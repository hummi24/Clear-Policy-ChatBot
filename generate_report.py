"""
generate_report.py

Builds an Excel summary (one row per PDF) covering document structure
stats from Docling (pages, tables, headings, lists, OCR pages) and
chunk-size stats from the same HybridChunker used in ingestion.py.

This re-runs Docling's conversion step on every PDF (tables/headings/
lists/pages are only available on the live DoclingDocument, not in
chunks.md or Chroma) but does not re-embed or touch the vector store.

Usage:
    python generate_report.py
"""

import statistics
from pathlib import Path

import pandas as pd
from docling.chunking import HybridChunker
from docling.document_converter import DocumentConverter
from docling_core.types.doc import DocItemLabel, GroupLabel
from pypdf import PdfReader

BASE_DIR = Path(__file__).parent
PDF_DIR = BASE_DIR / "UN docs"
REPORT_OUTPUT = BASE_DIR / "ingestion_report.xlsx"

HEADING_LABELS = {DocItemLabel.SECTION_HEADER, DocItemLabel.TITLE}
LIST_LABELS = {GroupLabel.LIST, GroupLabel.ORDERED_LIST}

# A page with fewer native, embedded characters than this is treated as
# scanned / OCR'd — Docling exposes no direct "OCR was used" flag, so this
# is a proxy: a page with (almost) no text layer of its own must have had
# its content produced by OCR.
OCR_TEXT_THRESHOLD = 20


def count_ocr_pages(pdf_path: Path) -> int:
    reader = PdfReader(str(pdf_path))
    return sum(
        1 for page in reader.pages
        if len((page.extract_text() or "").strip()) < OCR_TEXT_THRESHOLD
    )


def analyze_pdf(converter: DocumentConverter, chunker: HybridChunker, pdf_path: Path) -> dict:
    result = converter.convert(str(pdf_path))
    doc = result.document

    num_pages = len(doc.pages)
    tables_extracted = len(doc.tables)
    headings_detected = sum(1 for t in doc.texts if t.label in HEADING_LABELS)
    lists_detected = sum(1 for g in doc.groups if g.label in LIST_LABELS)
    ocr_pages_used = count_ocr_pages(pdf_path)

    chunk_word_counts = [len(chunker.contextualize(chunk).split()) for chunk in chunker.chunk(doc)]
    chunks_made = len(chunk_word_counts)
    total_words = sum(chunk_word_counts)

    return {
        "File Name": pdf_path.name,
        "Chunks Made": chunks_made,
        "Pages": num_pages,
        "File Size (MB)": round(pdf_path.stat().st_size / (1024 * 1024), 2),
        "Total Words": total_words,
        "Avg Chunk Size (words)": round(total_words / chunks_made, 1) if chunks_made else 0,
        "Min Chunk Size (words)": min(chunk_word_counts) if chunk_word_counts else 0,
        "Max Chunk Size (words)": max(chunk_word_counts) if chunk_word_counts else 0,
        "Median Chunk Size (words)": statistics.median(chunk_word_counts) if chunk_word_counts else 0,
        "Tables Extracted": tables_extracted,
        "Headings Detected": headings_detected,
        "Lists Detected": lists_detected,
        "OCR Pages Used": ocr_pages_used,
        "Chunks per Page": round(chunks_made / num_pages, 2) if num_pages else 0,
    }


def main() -> None:
    converter = DocumentConverter()
    chunker = HybridChunker()

    rows = []
    for pdf_path in sorted(PDF_DIR.glob("*.pdf")):
        print(f"Analyzing {pdf_path.name} ...")
        try:
            rows.append(analyze_pdf(converter, chunker, pdf_path))
        except Exception as exc:  # one bad PDF should not stop the whole run
            print(f"  !! failed to analyze {pdf_path.name}: {exc}")

    df = pd.DataFrame(rows)
    df.to_excel(REPORT_OUTPUT, index=False, sheet_name="Ingestion Report")
    print(f"\nSaved report for {len(rows)} files to {REPORT_OUTPUT}")


if __name__ == "__main__":
    main()
