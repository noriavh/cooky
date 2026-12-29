#!/bin/bash
# Base Supabase locale de Cooky, séparée de la production (voir docs/local.md).
#   scripts/local-db.sh start    démarre la base (données conservées)
#   scripts/local-db.sh rebuild  repart de la copie de données et rejoue les migrations depuis « foyer unique »
#   scripts/local-db.sh sync     recopie les migrations et les fonctions, puis applique les nouvelles migrations
#   scripts/local-db.sh test     vérifie les droits et les règles de la base (rien n'est conservé)
#   scripts/local-db.sh stop     arrête la base (données conservées)
set -euo pipefail
cd "$(dirname "$0")/.."

local_dir=migration/local
household_migration=20261230090000_foyer_unique.sql
services_off=studio,realtime,imgproxy,logflare,vector,postgres-meta,supavisor

prepare() {
  mkdir -p "$local_dir/supabase"
  rsync -a --delete --delete-excluded --exclude deno.lock supabase/migrations supabase/functions "$local_dir/supabase/"
  sed -e 's/^project_id = .*/project_id = "cooky-local"/' \
      -e 's#^site_url = .*#site_url = "http://localhost:8080"\nadditional_redirect_urls = ["http://localhost:8080/**"]#' \
      supabase/config.toml > "$local_dir/supabase/config.toml"
  cat >> "$local_dir/supabase/config.toml" <<'TOML'

[api]
port = 55321

[db]
port = 55322
shadow_port = 55320
major_version = 17

[studio]
enabled = false

[inbucket]
port = 55324

[analytics]
enabled = false
TOML
}

remove_migrations_from_household() {
  local migration
  for migration in "$local_dir"/supabase/migrations/*.sql; do
    if [[ ! "$(basename "$migration")" < "$household_migration" ]]; then rm "$migration"; fi
  done
}

query() { docker exec -i -e PGPASSWORD=postgres supabase_db_cooky-local psql -h 127.0.0.1 -U supabase_admin -d postgres -v ON_ERROR_STOP=1 -q; }

run_supabase() { supabase --workdir "$local_dir" "$@"; }

write_app_settings() {
  local key
  key=$(run_supabase status -o env | sed -n 's/^ANON_KEY="\(.*\)"$/\1/p')
  printf 'VITE_SUPABASE_URL=http://127.0.0.1:55321\nVITE_SUPABASE_PUBLISHABLE_KEY=%s\n' "$key" > .env.development.local
}

case "${1:-}" in
  start)
    prepare
    run_supabase start -x "$services_off"
    write_app_settings
    ;;
  rebuild)
    prepare
    run_supabase stop --no-backup
    remove_migrations_from_household
    run_supabase start -x "$services_off"
    python3 scripts/local_seed.py "$local_dir/data" | query
    prepare
    run_supabase migration up --local
    write_app_settings
    ;;
  sync)
    prepare
    run_supabase migration up --local
    ;;
  test)
    query < supabase/tests/household_test.sql 2>&1 | grep -E "ÉCHEC|ERROR|ok :"
    ;;
  stop)
    run_supabase stop
    ;;
  *)
    sed -n '2,8p' "$0"
    exit 1
    ;;
esac
