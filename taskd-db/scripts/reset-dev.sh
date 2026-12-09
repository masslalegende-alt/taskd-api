#!/usr/bin/env bash
# DANGER : supprime les schémas identity et offer. Développement uniquement.
# Usage : CONFIRM=yes DATABASE_URL=... ./scripts/reset-dev.sh
set -euo pipefail
: "${DATABASE_URL:?Définis DATABASE_URL}"
if [ "${CONFIRM:-}" != "yes" ]; then
  echo "Refusé. Relance avec CONFIRM=yes pour confirmer la suppression des données." >&2
  exit 1
fi
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -c \
  "DROP SCHEMA IF EXISTS identity CASCADE; DROP SCHEMA IF EXISTS offer CASCADE; DROP TABLE IF EXISTS public.schema_migrations;"
echo "Base remise à zéro. Relance ./scripts/migrate.sh"
