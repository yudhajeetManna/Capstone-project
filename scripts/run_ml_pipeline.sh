#!/usr/bin/env bash
# Reproducible end-to-end data + ML pipeline.
set -euo pipefail
cd "$(dirname "$0")/.."
PY="${PYTHON:-backend/.venv/bin/python}"
[ -x "$PY" ] || PY=python3
echo "== 1/6 preprocess scheme dataset";      "$PY" -I ml/preprocessing/preprocess_schemes.py
echo "== 2/6 generate synthetic profiles";    "$PY" -I ml/preprocessing/generate_profiles.py
echo "== 3/6 generate rule-derived labels";   "$PY" -I ml/preprocessing/generate_labels.py
echo "== 4/6 train models";                   "$PY" -I ml/training/train.py
echo "== 5/6 evaluate models";                "$PY" -I ml/evaluation/evaluate.py
echo "== 6/6 import schemes into database";   "$PY" -I scripts/import_schemes.py
echo "Pipeline complete."
