"""
categorize.py

One LLM call, per logged Q&A, that does two things for the manager
dashboard (see db.py):

1. Assigns a short topic category to the question.
2. Judges whether the answer actually addresses it using real UN policy
   content ("covered"), or effectively says the topic isn't addressed by
   the ingested documents ("not covered").

Both look at the question AND the final answer text - not just the
question - since "covered" specifically depends on what the answer says,
and retrieval can pass its earlier relevance checks (topically similar
chunks) while the Answer Generator still correctly concludes none of them
apply (e.g. a question about a personal, non-UN matter that only surfaced
UN-asset-loss chunks). Reading the actual answer is a direct judgment
instead of inferring "covered" from a side effect of a differently-purposed
field (retrieval.py's used_sources, which is built for the citation list).
"""

import re

from retrieval import get_llm

CATEGORIZE_SYSTEM_PROMPT = """
You review a question asked to a UN policy chatbot, and the answer it was
given.

1. Choose a short topic category (2-4 words, Title Case) describing the
question's general subject (e.g. "Sick Leave", "Official Travel",
"Education Grant") - not the specific question itself.

If the question clearly matches one of these existing categories, reuse it
exactly as written instead of inventing a new one:
{existing}

2. Judge whether the answer actually addresses the question using real UN
policy content, or whether it effectively says the topic isn't covered by
the ingested documents / there wasn't enough information to answer.

Respond with exactly two lines, in this exact format:

CATEGORY: <category name>
COVERED: yes

or

CATEGORY: <category name>
COVERED: no
"""

CATEGORY_PATTERN = re.compile(r"CATEGORY:\s*(.+)", re.IGNORECASE)
COVERED_PATTERN = re.compile(r"COVERED:\s*(yes|no)", re.IGNORECASE)


def categorize_question(question: str, answer: str, existing_categories: list[str]) -> tuple[str, bool]:
    existing = "\n".join(f"- {c}" for c in existing_categories) or "(none yet)"

    response = get_llm().invoke([
        {"role": "system", "content": CATEGORIZE_SYSTEM_PROMPT.format(existing=existing)},
        {"role": "user", "content": f"Question: {question}\n\nAnswer given: {answer}"},
    ])
    content = response.content

    category_match = CATEGORY_PATTERN.search(content)
    category = category_match.group(1).strip().strip('"').strip("'") if category_match else ""
    category = category or "Uncategorized"

    covered_match = COVERED_PATTERN.search(content)
    covered = bool(covered_match) and covered_match.group(1).lower() == "yes"

    return category, covered
