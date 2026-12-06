#!/usr/bin/env bash
# Ripristino di un backup di tools/db/backup.sh in un database NUOVO e vuoto: mai sopra quello in uso. Dopo il
# controllo si sposta l'app sul database ripristinato (06-ambienti-e-rilascio.md §7).
#
# Uso (caso normale: il database in uso c'è ancora, ma è rovinato da una migrazione sbagliata o da un errore):
#   BACKUP_CHIAVE_PRIVATA=/percorso/sicuro/tavolata-backup.key \
#   RIPRISTINO_DATABASE_URL=postgres://tavolata_owner:…@host/tavolata_ripristino \
#   RIPRISTINO_REGISTRO_URL=postgres://tavolata_owner:…@host/tavolata \
#   CANCELLAZIONI_CHIAVE=… \
#   tools/db/ripristina.sh tavolata-20261204T022300Z.dump.age
#
# Gli account cancellati dopo il backup NON tornano: il registro delle cancellazioni (deletion_log) si legge dal
# database in uso (RIPRISTINO_REGISTRO_URL), si ricalcolano le impronte degli utenti del backup con la chiave
# (CANCELLAZIONI_CHIAVE, ed eventualmente CANCELLAZIONI_CHIAVE_PRECEDENTE) e quelli che compaiono si cancellano di nuovo,
# nella STESSA transazione del ripristino: o tutto (dati e cancellazioni) o niente. Con una chiave che non è quella del
# registro il ripristino si rifiuta. Se il database in uso non c'è più (06 §7: prima il ripristino a un momento preciso
# di Neon), si dichiara con RIPRISTINO_SENZA_REGISTRO=si: le cancellazioni delle ultime ore possono tornare, e vanno
# rifatte a mano dalle richieste ricevute (06 §7).
#
# Prima:
#   - il database di destinazione esiste, è vuoto e appartiene al proprietario dello schema (tavolata_owner);
#   - sul server esiste il ruolo tavolata_app (senza accesso), con un ruolo di accesso suo membro (tavolata_app_login):
#     sullo stesso server ci sono già, su un server nuovo si creano prima (06 §7). I permessi dell'app tornano dal backup.
#   - PG_BIN (facoltativa): cartella di pg_restore e psql, della stessa versione principale del server o più nuova.
#   - node (22 o più) per ricalcolare le impronte (tools/db/registro-cancellazioni.mjs, senza dipendenze).
set -euo pipefail
umask 077

errore(){ echo "ripristino: $*" >&2; exit 1; }
qui="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
file="${1:-}"
[ -n "$file" ] && [ -f "$file" ] || errore "indica il file del backup (tavolata-….dump.age)"
[ -n "${BACKUP_CHIAVE_PRIVATA:-}" ] && [ -f "$BACKUP_CHIAVE_PRIVATA" ] || errore "BACKUP_CHIAVE_PRIVATA: il file con la chiave privata age"
[ -n "${RIPRISTINO_DATABASE_URL:-}" ] || errore "manca RIPRISTINO_DATABASE_URL (database nuovo e vuoto)"
if [ -z "${RIPRISTINO_REGISTRO_URL:-}" ] && [ "${RIPRISTINO_SENZA_REGISTRO:-}" != si ]; then
  errore "manca RIPRISTINO_REGISTRO_URL (il database in uso, da cui si legge il registro delle cancellazioni). Se quel database non c'è più, leggere 06 §7 e dichiararlo con RIPRISTINO_SENZA_REGISTRO=si"
fi
command -v age >/dev/null || errore "manca age (sudo apt-get install age)"
command -v node >/dev/null || errore "manca node (22 o più)"
bin="${PG_BIN:+$PG_BIN/}"
q(){ "${bin}psql" "$RIPRISTINO_DATABASE_URL" -X -v ON_ERROR_STOP=1 -A -t -c "$1"; }

lavoro="$(mktemp -d)"
trap 'rm -rf "$lavoro"' EXIT

age --decrypt --identity "$BACKUP_CHIAVE_PRIVATA" --output "$lavoro/db.dump" "$file" || errore "non si decifra: chiave sbagliata o file rovinato"
"${bin}pg_restore" --list "$lavoro/db.dump" > "$lavoro/elenco" || errore "il file decifrato non è un dump leggibile"
for t in users deletion_log; do
  grep -qE "TABLE DATA public $t " "$lavoro/elenco" || errore "nel backup manca la tabella $t (backup di prima della migrazione 0002?)"
done

# mai sopra un database con delle tabelle
oggetti="$(q "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public'")"
[ "$oggetti" = 0 ] || errore "il database di destinazione non è vuoto ($oggetti oggetti in public): si ripristina solo in un database nuovo"
# i permessi dell'app (GRANT … TO tavolata_app) tornano dal backup: il ruolo deve esistere già
[ "$(q "SELECT count(*) FROM pg_roles WHERE rolname = 'tavolata_app'")" = 1 ] || errore "manca il ruolo tavolata_app sul server (06 §7)"
[ "$(q "SELECT count(*) FROM pg_auth_members m JOIN pg_roles r ON r.oid = m.roleid WHERE r.rolname = 'tavolata_app'")" != 0 ] \
  || echo "ripristino: attenzione, nessun ruolo con accesso è membro di tavolata_app (l'app non potrà collegarsi: 06 §7)" >&2

# registro delle cancellazioni del database in uso (solo impronte, contrassegni della chiave e date)
if [ -n "${RIPRISTINO_REGISTRO_URL:-}" ]; then
  "${bin}psql" "$RIPRISTINO_REGISTRO_URL" -X -v ON_ERROR_STOP=1 -A -t -F $'\t' -c \
    "SELECT user_hmac, key_id, to_char(deleted_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') FROM deletion_log ORDER BY deleted_at" \
    > "$lavoro/registro.tsv" \
    || errore "non si legge deletion_log da RIPRISTINO_REGISTRO_URL: niente ripristino (se il database in uso non c'è più: 06 §7)"
else
  : > "$lavoro/registro.tsv"
  echo "ripristino: ATTENZIONE, senza il registro del database in uso: gli account cancellati dopo il backup tornano. Vanno cancellati di nuovo a mano dalle richieste ricevute (06 §7)." >&2
fi

# chi cancellare di nuovo: impronte degli utenti del backup confrontate con il registro (si rifiuta una chiave sbagliata)
"${bin}pg_restore" --data-only --table=users --file=- "$lavoro/db.dump" \
  | node "$qui/registro-cancellazioni.mjs" "$lavoro/registro.tsv" > "$lavoro/riapplica.sql" \
  || errore "niente ripristino: il database di destinazione resta vuoto"

# tutto o niente: il dump completo e le cancellazioni in una transazione sola, ci si ferma al primo errore. Il dump
# passa da un file (non da una pipe): se pg_restore si fermasse a metà, psql non riceverebbe un ripristino a metà.
"${bin}pg_restore" --no-owner --file="$lavoro/ripristino.sql" "$lavoro/db.dump"
# pg_restore 17 o più nuovo scrive «SET transaction_timeout», che un server 16 non conosce: la riga si toglie (è solo
# un'impostazione della sessione, il contenuto del ripristino non cambia)
sed -i '/^SET transaction_timeout = /d' "$lavoro/ripristino.sql"
"${bin}psql" "$RIPRISTINO_DATABASE_URL" -X -q -v ON_ERROR_STOP=1 --single-transaction \
  -f "$lavoro/ripristino.sql" -f "$lavoro/riapplica.sql" > /dev/null \
  || errore "ripristino non riuscito: la transazione è annullata, il database di destinazione resta vuoto"

echo "ripristino: fatto. Righe nel database ripristinato:"
q "SELECT format('  %-16s %s', t, n) FROM (VALUES
  ('utenti', (SELECT count(*) FROM users)), ('sessioni', (SELECT count(*) FROM sessions)),
  ('partite', (SELECT count(*) FROM matches)), ('posti', (SELECT count(*) FROM match_players)),
  ('statistiche', (SELECT count(*) FROM user_game_stats)), ('consensi', (SELECT count(*) FROM consents)),
  ('cancellazioni', (SELECT count(*) FROM deletion_log)), ('migrazioni', (SELECT count(*) FROM kysely_migration))) AS x (t, n)"
echo "ripristino: ora npm run db:status con MIGRATION_DATABASE_URL verso questo database, poi le prove di 06 §7."
