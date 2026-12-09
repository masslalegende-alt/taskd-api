#!/usr/bin/env bash
# Lance les tests de contraintes (la base doit être migrée et seedée).
set -euo pipefail
: "${DATABASE_URL:?Définis DATABASE_URL}"
# Les options doivent précéder l'URL : sinon psql les ignore et ne lance aucun test.
psql -v ON_ERROR_STOP=1 -q -f "$(cd "$(dirname "$0")/.." && pwd)/tests/constraints_test.sql" "$DATABASE_URL"
