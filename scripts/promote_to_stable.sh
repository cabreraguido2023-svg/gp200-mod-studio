#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
echo "→ Promoviendo rama 'dev' a 'main' (Estable para todos los usuarios)..."
git checkout main
git merge --ff-only dev || git merge dev -m "Release: promote tested dev features to stable"
git push origin main
git checkout dev
echo "✓ Publicado en 'main' (Estable). Volviste a tu rama 'dev' de experimentos."
