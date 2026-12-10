#!/usr/bin/env sh
set -e
cd /app
if [ ! -f ml/saved_models/logistic_regression.joblib ]; then
  echo "[entrypoint] trained models not found – running ML pipeline"
  python ml/training/train.py && python ml/evaluation/evaluate.py
fi
echo "[entrypoint] importing schemes"
python scripts/import_schemes.py
cd /app/backend
exec "$@"
