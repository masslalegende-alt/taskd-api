#!/usr/bin/env bash
# Charge les données de démonstration (développement uniquement).
set -euo pipefail
: "${DATABASE_URL:?Définis DATABASE_URL}"
DIR="$(cd "$(dirname "$0")/.." && pwd)/seeds"
for f in "$DIR"/*.sql; do
  echo "seed : $(basename "$f")"
  # Les options doivent précéder l'URL : sinon psql les ignore et ne charge rien.
  psql -v ON_ERROR_STOP=1 -q --single-transaction -f "$f" "$DATABASE_URL"
done
