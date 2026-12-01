#!/usr/bin/env bash
# Runs the database tests against a throwaway Postgres (CI service container or local Docker).
# Loads a minimal `auth` stub, every migration in order, the test helpers, then each test file.
# Connection: standard libpq variables (PGHOST, PGUSER, PGPASSWORD, PGDATABASE...).
#
# Local run with Docker: npm run test:sql (scripts/test_sql_docker.mjs)
set -euo pipefail

if [[ "${1:-}" == "--local" ]]; then
  # Inside the postgres image: start a temporary server.
  export PGDATA=/tmp/pgdata PGUSER=postgres PGHOST=/tmp
  su postgres -c "initdb -D $PGDATA -U postgres --auth=trust >/dev/null"
  su postgres -c "pg_ctl -D $PGDATA -o '-k /tmp -c listen_addresses=' -w start >/dev/null"
fi

run() {
  # Strips a UTF-8 BOM (0001_init.sql has one), stops at the first error.
  sed '1s/^\xEF\xBB\xBF//' "$1" | psql -X -q -v ON_ERROR_STOP=1 --set=client_min_messages=warning -f - \
    || { echo "✗ $1" >&2; exit 1; }
}

PGOPTIONS='-c client_min_messages=warning' psql -X -q -v ON_ERROR_STOP=1 -c 'drop database if exists cairn_test' -c 'create database cairn_test'
export PGDATABASE=cairn_test

run supabase/tests/setup/auth_stub.sql
for migration in supabase/migrations/*.sql; do run "$migration"; done
run supabase/tests/setup/helpers.sql

status=0
for test in supabase/tests/*.sql; do
  if output=$(sed '1s/^\xEF\xBB\xBF//' "$test" | psql -X -q -v ON_ERROR_STOP=1 -f - 2>&1); then
    echo "✓ $test ($(grep -c 'ok - ' <<<"$output") assertions)"
  else
    echo "✗ $test" >&2
    echo "$output" | grep -v 'NOTICE:  ok - ' >&2
    status=1
  fi
done
exit $status
