#!/bin/bash
set -e
BIN="/home/USER/Work/projects/assistant_nexus/neaigon_cpp/build/neaigon"
echo "verify ls -la" | "$BIN" --no-auto
