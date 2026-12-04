#!/usr/bin/env bash
# Ripristino di un backup di tools/db/backup.sh in un database NUOVO e vuoto: mai sopra quello in uso. Dopo il
# controllo si sposta l'app sul database ripristinato (06-ambienti-e-rilascio.md §7).
#
# Uso:
#   BACKUP_CHIAVE_PRIVATA=/percorso/sicuro/tavolata-backup.key \
#   RIPRISTINO_DATABASE_URL=postgres://tavolata_owner:…@host/tavolata_ripristino \
#   tools/db/ripristina.sh tavolata-20261204T022300Z.dump.age
#
# Prima:
#   - il database di destinazione esiste, è vuoto e appartiene al proprietario dello schema (tavolata_owner);
#   - sul server esiste il ruolo tavolata_app (senza accesso), con un ruolo di accesso suo membro (tavolata_app_login):
#     sullo stesso server ci sono già, su un server nuovo si creano prima (06 §7). I permessi dell'app tornano dal backup.
#   - PG_BIN (facoltativa): cartella di pg_restore e psql, della stessa versione principale del server o più nuova.
set -euo pipefail
umask 077

errore(){ echo "ripristino: $*" >&2; exit 1; }
file="${1:-}"
[ -n "$file" ] && [ -f "$file" ] || errore "indica il file del backup (tavolata-….dump.age)"
[ -n "${BACKUP_CHIAVE_PRIVATA:-}" ] && [ -f "$BACKUP_CHIAVE_PRIVATA" ] || errore "BACKUP_CHIAVE_PRIVATA: il file con la chiave privata age"
[ -n "${RIPRISTINO_DATABASE_URL:-}" ] || errore "manca RIPRISTINO_DATABASE_URL (database nuovo e vuoto)"
command -v age >/dev/null || errore "manca age (sudo apt-get install age)"
bin="${PG_BIN:+$PG_BIN/}"
q(){ "${bin}psql" "$RIPRISTINO_DATABASE_URL" -X -v ON_ERROR_STOP=1 -A -t -c "$1"; }

lavoro="$(mktemp -d)"
trap 'rm -rf "$lavoro"' EXIT

age --decrypt --identity "$BACKUP_CHIAVE_PRIVATA" --output "$lavoro/db.dump" "$file" || errore "non si decifra: chiave sbagliata o file rovinato"
"${bin}pg_restore" --list "$lavoro/db.dump" > /dev/null || errore "il file decifrato non è un dump leggibile"

# mai sopra un database con delle tabelle
oggetti="$(q "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public'")"
[ "$oggetti" = 0 ] || errore "il database di destinazione non è vuoto ($oggetti oggetti in public): si ripristina solo in un database nuovo"
# i permessi dell'app (GRANT … TO tavolata_app) tornano dal backup: il ruolo deve esistere già
[ "$(q "SELECT count(*) FROM pg_roles WHERE rolname = 'tavolata_app'")" = 1 ] || errore "manca il ruolo tavolata_app sul server (06 §7)"
[ "$(q "SELECT count(*) FROM pg_auth_members m JOIN pg_roles r ON r.oid = m.roleid WHERE r.rolname = 'tavolata_app'")" != 0 ] \
  || echo "ripristino: attenzione, nessun ruolo con accesso è membro di tavolata_app (l'app non potrà collegarsi: 06 §7)" >&2

# tutto o niente: una transazione sola, ci si ferma al primo errore
"${bin}pg_restore" --no-owner --exit-on-error --single-transaction --dbname="$RIPRISTINO_DATABASE_URL" "$lavoro/db.dump"

echo "ripristino: fatto. Righe nel database ripristinato:"
q "SELECT format('  %-16s %s', t, n) FROM (VALUES
  ('utenti', (SELECT count(*) FROM users)), ('sessioni', (SELECT count(*) FROM sessions)),
  ('partite', (SELECT count(*) FROM matches)), ('posti', (SELECT count(*) FROM match_players)),
  ('statistiche', (SELECT count(*) FROM user_game_stats)), ('consensi', (SELECT count(*) FROM consents)),
  ('migrazioni', (SELECT count(*) FROM kysely_migration))) AS x (t, n)"
echo "ripristino: ora npm run db:status con MIGRATION_DATABASE_URL verso questo database, poi le prove di 06 §7."
