# Cooky

App web React 18 + Vite + TypeScript + Tailwind/ShadCN + TanStack Query, backend Supabase (PostgreSQL + Auth + RLS, projet linké `leepmopiexgvrkjdrtnw`).

## Base locale

Tester en local, jamais sur la vraie base : voir `docs/local.md` (`scripts/local-db.sh start | rebuild | sync | test | stop`). Comptes locaux dans `scripts/local_seed.py`. La vraie base n'a que les deux comptes du foyer, sans compte de test.

Le cahier des charges est dans `docs/cahier-des-charges.md`. Tests : `npm test`, `scripts/local-db.sh test`, et `deno test --allow-env` dans `supabase/functions/mcp`.

## Notes de dev

- **Node 22 requis** (cf. `.nvmrc`). Le node par défaut du shell est v16 : préfixer avec `export PATH="$HOME/.nvm/versions/node/v22.19.0/bin:$PATH"` pour `npm run lint` / `build`.
- **Supabase CLI** : le token est dans `.env.supabase` (non versionné). Usage : `set -a && source .env.supabase && set +a && supabase db push` (ou `gen types typescript --linked --schema public > src/integrations/supabase/types.ts`).
- **SQL direct sur la base distante** (seed/cleanup de test) : Management API `POST https://api.supabase.com/v1/projects/leepmopiexgvrkjdrtnw/database/query` avec le header `Authorization: Bearer $SUPABASE_ACCESS_TOKEN`.
- Serveur de dev : port 8080 (`.claude/launch.json`, config `cooky-dev`).
