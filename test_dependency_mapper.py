"""
test_dependency_mapper.py

Standalone check for the centroid-based Policy Dependency Mapper
(retrieval.py's policy_dependency_mapper_node / suggest_related_policies),
run before wiring the change into gui.py / server.py for real use.

Runs one question through the full graph, then prints:
  - which documents the Answer Generator actually cited (used_sources)
  - the top RELATED_POLICIES_TOP_N documents the dependency mapper suggests
    for those citations, with their combined cosine-similarity scores

Requires ingestion.py to have been re-run since this change, so that the
"un_policies_centroids" Chroma collection exists.

Usage:
    python test_dependency_mapper.py
"""

import sys

from retrieval import build_graph, suggest_related_policies

QUESTION = "What do the documents mention about gifts by the UN or the Secretary-General?"


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")

    app = build_graph()
    result = app.invoke({
        "query": QUESTION,
        "chat_history": [],
        "search_queries": [],
        "tried_queries": [],
        "retrieved_chunks": [],
        "best_distance": None,
        "retrieval_attempts": 0,
        "retrieval_good": False,
        "grader_feedback": "",
        "related_policies": [],
        "llm_answer": "",
        "used_sources": [],
        "final_answer": "",
    })

    cited_sources = sorted({entry["source"] for entry in result["used_sources"]})

    print(f"Question: {QUESTION}\n")
    print(f"Answer text:\n{result['llm_answer']}\n")
    print(f"Cited documents ({len(cited_sources)}):")
    for source in cited_sources:
        print(f"  - {source}")

    print(f"\nSuggested related documents (top {len(result['related_policies'])}, from graph run):")
    for source in result["related_policies"]:
        print(f"  - {source}")

    print("\nSame suggestions with their combined similarity scores:")
    if not cited_sources:
        print("  (no cited documents - nothing to compare centroids against)")
        return

    for source, score in suggest_related_policies(cited_sources):
        print(f"  - {source}: {score:.4f}")


if __name__ == "__main__":
    main()
