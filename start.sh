#!/bin/sh
# Starts the local Ollama daemon (which proxies "-cloud" model requests to
# Ollama Cloud, authenticated via OLLAMA_API_KEY) and Streamlit together in
# one container. Render only runs one process per service, so both have to
# be launched from here.
set -e

ollama serve &

echo "Waiting for the Ollama daemon to come up..."
until curl -sf http://localhost:11434/api/tags > /dev/null 2>&1; do
  sleep 1
done

# Cheap even on every boot: for a "-cloud" model this just registers the
# model reference with the daemon, it does not re-download model weights.
ollama pull gpt-oss:120b-cloud

exec streamlit run gui.py --server.port="${PORT:-8501}" --server.address=0.0.0.0
