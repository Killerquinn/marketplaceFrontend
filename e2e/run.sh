#!/usr/bin/env bash
# Starts a temporary Postgres, the Go backend and the built frontend, then runs the Playwright tests.
# With arguments it runs that command instead: bash e2e/run.sh sleep infinity
set -euo pipefail

cd "$(dirname "$0")/.."
backend=$(realpath "${BACKEND_DIR:-../marketplaceBackend}")
tmp=$(mktemp -d)
db_port=${E2E_DB_PORT:-55433}
api_port=${E2E_API_PORT:-58081}
web_port=${E2E_WEB_PORT:-5174}
demo_api_port=${E2E_DEMO_API_PORT:-58082}
demo_web_port=${E2E_DEMO_WEB_PORT:-5175}
pids=()

cleanup() {
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
  wait 2>/dev/null || true
  pg_ctl -D "$tmp/pg" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$tmp"
}
trap cleanup EXIT

initdb -D "$tmp/pg" -U postgres -A trust >/dev/null
pg_ctl -D "$tmp/pg" -o "-p $db_port -k $tmp -c listen_addresses=127.0.0.1 -c fsync=off" -l "$tmp/pg.log" -w start >/dev/null

export APP_POSTGRES_DSN="postgres://postgres@127.0.0.1:$db_port/postgres?sslmode=disable"
for file in "$backend"/migrations/*.up.sql; do
  psql "$APP_POSTGRES_DSN" -v ON_ERROR_STOP=1 -qf "$file"
done

export APP_SERVER_ENV=local APP_SERVER_PORT=$api_port
export APP_OPTIONS_BASE_URL="http://localhost:$api_port" APP_OPTIONS_FRONTEND_URL="http://localhost:$web_port"
APP_AUTH_OTP_SECRET=$(openssl rand -hex 32)
APP_KEYS_ENCRYPTION_KEY=$(openssl rand -hex 32)
export APP_AUTH_OTP_SECRET APP_KEYS_ENCRYPTION_KEY

(cd "$backend" && go build -o "$tmp/api" ./eneba/cmd && go build -o "$tmp/seed" ./eneba/seed)
export E2E_API_LOG="$tmp/api.log" E2E_WEB_URL="http://localhost:$web_port" E2E_DSN="$APP_POSTGRES_DSN"
# Started from the temporary folder, so the backend's own .env isn't read.
(cd "$tmp" && ./seed)
(cd "$tmp" && exec ./api >"$E2E_API_LOG" 2>&1) &
pids+=($!)
# The same database, but with demo mode on.
(cd "$tmp" && APP_DEMO_MODE=true APP_SERVER_PORT=$demo_api_port APP_OPTIONS_FRONTEND_URL="http://localhost:$demo_web_port" exec ./api >"$tmp/demo-api.log" 2>&1) &
pids+=($!)
export E2E_DEMO_URL="http://localhost:$demo_web_port" E2E_DEMO_API_LOG="$tmp/demo-api.log"
# The production build, so a running "npm run dev" isn't disturbed.
# --bypass-lock: Vite allows one preview per project, but these two only read a temporary folder.
node_modules/.bin/vite build --outDir "$tmp/web" --logLevel warn
API_URL="http://localhost:$api_port" node_modules/.bin/vite preview --outDir "$tmp/web" --port "$web_port" --strictPort --bypass-lock >"$tmp/web.log" 2>&1 &
pids+=($!)
API_URL="http://localhost:$demo_api_port" node_modules/.bin/vite preview --outDir "$tmp/web" --port "$demo_web_port" --strictPort --bypass-lock >"$tmp/demo-web.log" 2>&1 &
pids+=($!)

for url in "http://localhost:$api_port/healthz" "http://localhost:$demo_api_port/healthz" "$E2E_WEB_URL" "$E2E_DEMO_URL"; do
  curl -s -o /dev/null --max-time 3 --retry 15 --retry-delay 1 --retry-connrefused "$url" || { echo "$url did not start"; tail -n 20 "$tmp"/*.log; exit 1; }
done

if [ $# -gt 0 ]; then "$@"; else node_modules/.bin/playwright test; fi
