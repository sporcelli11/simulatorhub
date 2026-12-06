#!/usr/bin/env bash
# Postgres locale per sviluppo e prove, senza docker: un cluster in una cartella fuori dal repository.
#   tools/db/pg-locale.sh avvia     crea il cluster la prima volta, lo avvia, crea ruoli e database «tavolata»
#   tools/db/pg-locale.sh ferma     lo ferma
#   tools/db/pg-locale.sh cancella  lo ferma e cancella la cartella
#   tools/db/pg-locale.sh stato
# Variabili: PG_BIN (predefinito /usr/lib/postgresql/16/bin), TAVOLATA_PG_DIR (/var/tmp/tavolata-pg), TAVOLATA_PG_PORT (54329).
# Solo 127.0.0.1, password «sviluppo» per tutti i ruoli: NON è una configurazione da usare fuori dal proprio computer.
# Con docker si può usare invece compose.yaml (stessi ruoli, stessa porta).
set -euo pipefail
PG_BIN="${PG_BIN:-/usr/lib/postgresql/16/bin}"
DIR="${TAVOLATA_PG_DIR:-/var/tmp/tavolata-pg}"
PORT="${TAVOLATA_PG_PORT:-54329}"
PASS=sviluppo

# initdb e postgres non girano come root: in quel caso si usa l'utente di sistema «postgres»
come() { if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else "$@"; fi; }
psql_su() { PGPASSWORD=$PASS "$PG_BIN/psql" -v ON_ERROR_STOP=1 -q -h 127.0.0.1 -p "$PORT" -U postgres "$@"; }

case "${1:-}" in
  avvia)
    if [ ! -f "$DIR/PG_VERSION" ]; then
      mkdir -p "$DIR"; [ "$(id -u)" = 0 ] && chown postgres "$DIR"
      pw="$(mktemp)"; echo "$PASS" > "$pw"; chmod 644 "$pw"
      come "$PG_BIN/initdb" -D "$DIR" -U postgres --pwfile="$pw" --auth-local=trust --auth-host=scram-sha-256 -E UTF8 --locale=C.UTF-8 >/dev/null
      rm -f "$pw"
    fi
    if ! come "$PG_BIN/pg_ctl" -D "$DIR" status >/dev/null 2>&1; then
      come "$PG_BIN/pg_ctl" -D "$DIR" -l "$DIR/registro.log" -o "-p $PORT -c listen_addresses=127.0.0.1 -k $DIR" -w start >/dev/null
    fi
    # ruoli come in produzione: proprietario dello schema (migrazioni) e utente dell'app (membro di tavolata_app)
    psql_su -d postgres -f "$(dirname "$0")/ruoli-locali.sql" >/dev/null
    echo "Postgres locale su 127.0.0.1:$PORT (cartella $DIR)"
    echo "  MIGRATION_DATABASE_URL=postgres://tavolata_owner:$PASS@127.0.0.1:$PORT/tavolata"
    echo "  DATABASE_URL=postgres://tavolata_app_login:$PASS@127.0.0.1:$PORT/tavolata"
    echo "  TEST_DATABASE_URL=postgres://postgres:$PASS@127.0.0.1:$PORT/postgres"
    ;;
  ferma) come "$PG_BIN/pg_ctl" -D "$DIR" -m fast stop ;;
  cancella) come "$PG_BIN/pg_ctl" -D "$DIR" -m fast stop 2>/dev/null || true; rm -rf "$DIR"; echo "cancellato $DIR" ;;
  stato) come "$PG_BIN/pg_ctl" -D "$DIR" status ;;
  *) echo "uso: $0 avvia|ferma|cancella|stato"; exit 2 ;;
esac
