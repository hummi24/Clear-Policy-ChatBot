FROM python:3.11-slim

WORKDIR /app

# curl: needed by the Ollama install script and start.sh's readiness check.
# zstd: needed by the Ollama install script to extract its own archive.
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl zstd \
    && rm -rf /var/lib/apt/lists/*

# Ollama daemon - proxies "-cloud" model requests to Ollama Cloud, see
# retrieval.py's get_llm() / OLLAMA_MODEL. Auth is via OLLAMA_API_KEY at
# runtime (set as a Render secret), not baked into the image.
RUN curl -fsSL https://ollama.com/install.sh | sh

COPY requirements-runtime.txt .
RUN pip install --no-cache-dir -r requirements-runtime.txt

COPY gui.py retrieval.py ./
COPY chroma_db ./chroma_db
COPY ["UN docs", "./UN docs"]
COPY .streamlit ./.streamlit
COPY start.sh .
RUN chmod +x start.sh \
    # Streamlit's enableStaticServing needs a folder literally named
    # "static" (see gui.py's doc_link_html) - on Windows this is a
    # directory junction (gitignored), here it's just a symlink.
    && ln -s "UN docs" static

EXPOSE 8501

CMD ["./start.sh"]
