#!/bin/bash
set -e

# Start ollama service
echo "Starting ollama service..."
ollama serve &
OLLAMA_PID=$!

# Wait for ollama to be ready
echo "Waiting for ollama to be ready..."
for i in $(seq 1 30); do
  if curl -s http://localhost:11434/api/tags >/dev/null 2>&1; then
    echo "Ollama is ready."
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "Ollama did not start in time."
  fi
  sleep 1
done

# Run neaigon
if [ "${NEAIGON_TUI}" = "1" ] || [ "${NEAIGON_TUI}" = "true" ]; then
  echo "Starting neaigon in TUI mode..."
  exec neaigon --tui
else
  echo "Starting neaigon in default mode..."
  exec neaigon --no-auto
fi
