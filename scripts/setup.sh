#!/usr/bin/env bash
# One-shot local setup: Python venv + backend deps, frontend deps, .env, data pipeline.
set -euo pipefail
cd "$(dirname "$0")/.."
PYBIN="${PYTHON:-python3}"
echo "== backend virtualenv"
[ -d backend/.venv ] || "$PYBIN" -m venv backend/.venv
backend/.venv/bin/pip install -q --upgrade pip
backend/.venv/bin/pip install -q -r backend/requirements.txt
[ -f backend/.env ] || cp backend/.env.example backend/.env
echo "== frontend dependencies"
(cd frontend && npm install --silent)
[ -f frontend/.env ] || cp frontend/.env.example frontend/.env
echo "== data + ML pipeline"
bash scripts/run_ml_pipeline.sh
echo
echo "Setup complete. Start the app with:"
echo "  bash scripts/start_backend.sh     # http://localhost:8000/docs"
echo "  bash scripts/start_frontend.sh    # http://localhost:5173"
