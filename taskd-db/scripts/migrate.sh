#!/usr/bin/env bash
# Applique, dans l'ordre, les migrations qui n'ont pas encore été jouées.
# Usage : DATABASE_URL=postgres://user:pass@localhost:5432/taskd ./scripts/migrate.sh
set -euo pipefail
: "${DATABASE_URL:?Définis DATABASE_URL (ex : postgres://taskd:taskd@localhost:5432/taskd)}"
DIR="$(cd "$(dirname "$0")/.." && pwd)/migrations"

# Les options doivent précéder l'URL : psql arrête d'en lire après le premier argument positionnel.
psql -v ON_ERROR_STOP=1 -q -c \
  "CREATE TABLE IF NOT EXISTS public.schema_migrations (filename text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());" \
  "$DATABASE_URL"

for f in "$DIR"/*.sql; do
  name="$(basename "$f")"
  already="$(psql -tA -c "SELECT 1 FROM public.schema_migrations WHERE filename = '$name'" "$DATABASE_URL")"
  if [ -n "$already" ]; then
    echo "déjà appliquée : $name"
    continue
  fi
  echo "application   : $name"
  # --single-transaction : si une instruction échoue, TOUT le fichier est annulé.
  psql -v ON_ERROR_STOP=1 -q --single-transaction \
    -f "$f" -c "INSERT INTO public.schema_migrations (filename) VALUES ('$name');" \
    "$DATABASE_URL"
done
echo "Migrations terminées."
