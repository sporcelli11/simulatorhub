#!/usr/bin/env bash
# Backup cifrato del database di Tavolata. Lo lancia ogni giorno .github/workflows/database.yml (se la variabile del
# repository BACKUP_ATTIVO vale «si»); si prova in locale con BACKUP_DESTINAZIONE=cartella.
# Procedura completa e ripristino: docs/piattaforma/06-ambienti-e-rilascio.md §7.
#
#   1. pg_dump in formato «custom» (compresso), senza proprietari, verso l'uscita standard (si ripristina con
#      tools/db/ripristina.sh)
#   2. il flusso va DIRETTAMENTE nella cifratura con age verso la CHIAVE PUBBLICA (BACKUP_CHIAVE_PUBBLICA, «age1…»):
#      il dump in chiaro non tocca mai il disco della macchina che fa il backup (07-dati-personali.md §5). La chiave
#      privata non sta né su GitHub né su Cloudflare: chi ruba un segreto della CI o del bucket non legge i backup
#   3. controllo, sullo stesso flusso (tee): pg_restore --list legge l'indice, che nel formato custom sta all'inizio
#      anche quando l'uscita non è un file, e ci devono essere i dati delle tabelle principali
#   4. copia su Cloudflare R2 (API compatibile S3, con `aws s3 cp`) oppure in una cartella
#
# Variabili:
#   BACKUP_DATABASE_URL      collegamento DIRETTO (su Neon: l'host senza «-pooler») con un ruolo che legge tutto: il
#                            proprietario dello schema. Mai stampato.
#   BACKUP_CHIAVE_PUBBLICA   uno o più destinatari age separati da spazi (non è un segreto)
#   BACKUP_DESTINAZIONE      r2 (predefinito) | cartella
#   BACKUP_CARTELLA          la cartella, con BACKUP_DESTINAZIONE=cartella
#   R2_ACCOUNT_ID, R2_BUCKET, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
#                            con BACKUP_DESTINAZIONE=r2 (token R2 «Object Read & Write» limitato a quel bucket)
#   R2_GIURISDIZIONE         «eu» per un bucket con la giurisdizione UE (indirizzo …eu.r2.cloudflarestorage.com)
#   PG_BIN                   cartella di pg_dump e pg_restore (es. /usr/lib/postgresql/17/bin); facoltativa.
#                            pg_dump deve avere la stessa versione principale del server, o una più nuova.
# Nella cartella temporanea (leggibile solo da chi lancia, cancellata alla fine) stanno solo il file cifrato e l'elenco
# dell'indice (nomi di tabelle e oggetti, nessun dato).
set -euo pipefail
umask 077

errore(){ echo "backup: $*" >&2; exit 1; }
[ -n "${BACKUP_DATABASE_URL:-}" ] || errore "manca BACKUP_DATABASE_URL"
[ -n "${BACKUP_CHIAVE_PUBBLICA:-}" ] || errore "manca BACKUP_CHIAVE_PUBBLICA (chiave pubblica age, «age1…»)"
command -v age >/dev/null || errore "manca age (sudo apt-get install age)"
bin="${PG_BIN:+$PG_BIN/}"
destinazione="${BACKUP_DESTINAZIONE:-r2}"
case "$destinazione" in
  cartella) [ -n "${BACKUP_CARTELLA:-}" ] || errore "manca BACKUP_CARTELLA" ;;
  r2) for v in R2_ACCOUNT_ID R2_BUCKET AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY; do [ -n "${!v:-}" ] || errore "manca $v"; done
      command -v aws >/dev/null || errore "manca aws (AWS CLI)" ;;
  *) errore "BACKUP_DESTINAZIONE deve essere r2 o cartella" ;;
esac
destinatari=()
for k in $BACKUP_CHIAVE_PUBBLICA; do
  [[ "$k" =~ ^age1[0-9a-z]{58}$ ]] || errore "BACKUP_CHIAVE_PUBBLICA: «$k» non è una chiave pubblica age"
  destinatari+=(--recipient "$k")
done

lavoro="$(mktemp -d)"
trap 'rm -rf "$lavoro"' EXIT
nome="tavolata-$(date -u +%Y%m%dT%H%M%SZ).dump.age"

echo "backup: $("${bin}pg_dump" --version)"
# pg_dump → tee → age → file cifrato; tee manda una copia del flusso a pg_restore --list attraverso una fifo (un tubo
# con un nome: i dati passano in memoria, non sul disco). pg_restore legge l'indice all'inizio e si ferma: con -p tee
# non si offende se quel tubo si chiude prima e continua a passare tutto ad age.
mkfifo "$lavoro/indice.fifo"
"${bin}pg_restore" --list < "$lavoro/indice.fifo" > "$lavoro/indice.txt" 2> "$lavoro/indice.err" &
lettore=$!
set +e
"${bin}pg_dump" --format=custom --compress=6 --no-owner --dbname="$BACKUP_DATABASE_URL" \
  | tee -p "$lavoro/indice.fifo" \
  | age --encrypt "${destinatari[@]}" --output "$lavoro/$nome"
stati=("${PIPESTATUS[@]}")
wait "$lettore"
stato_indice=$?
set -e
# prima age: se age si ferma, pg_dump riceve SIGPIPE e sembrerebbe lui il colpevole
[ "${stati[2]}" = 0 ] || errore "age non è riuscito a cifrare"
[ "${stati[0]}" = 0 ] || errore "pg_dump non è riuscito (collegamento, permessi o versione di pg_dump più vecchia del server)"
[ "${stati[1]}" = 0 ] || errore "il flusso del dump si è interrotto (tee)"
[ "$stato_indice" = 0 ] || errore "pg_restore non riesce a leggere l'indice del dump: $(head -c 300 "$lavoro/indice.err")"

# l'indice c'è e contiene i dati delle tabelle che contano
for t in users sessions matches match_players user_game_stats consents deletion_log kysely_migration; do
  grep -Eq "TABLE DATA public $t " "$lavoro/indice.txt" || errore "nel dump mancano i dati della tabella $t"
done
tabelle="$(grep -c ' TABLE DATA ' "$lavoro/indice.txt")"
byte="$(stat -c %s "$lavoro/$nome")"
impronta="$(sha256sum "$lavoro/$nome" | cut -d' ' -f1)"

case "$destinazione" in
  cartella)
    mkdir -p "$BACKUP_CARTELLA"
    cp "$lavoro/$nome" "$BACKUP_CARTELLA/$nome"
    dove="$BACKUP_CARTELLA/$nome" ;;
  r2)
    # R2 non vuole le somme di controllo che le versioni recenti della CLI aggiungono da sole
    export AWS_DEFAULT_REGION=auto AWS_REQUEST_CHECKSUM_CALCULATION=when_required AWS_RESPONSE_CHECKSUM_VALIDATION=when_required
    case "${R2_GIURISDIZIONE:-}" in
      '') endpoint="https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com" ;;
      eu|fedramp) endpoint="https://$R2_ACCOUNT_ID.$R2_GIURISDIZIONE.r2.cloudflarestorage.com" ;;
      *) errore "R2_GIURISDIZIONE: vuota, eu o fedramp" ;;
    esac
    chiave="giornalieri/$nome"
    aws s3 cp "$lavoro/$nome" "s3://$R2_BUCKET/$chiave" --endpoint-url "$endpoint" --only-show-errors
    arrivati="$(aws s3api head-object --bucket "$R2_BUCKET" --key "$chiave" --endpoint-url "$endpoint" --query ContentLength --output text)"
    [ "$arrivati" = "$byte" ] || errore "su R2 ci sono $arrivati byte invece di $byte"
    dove="r2://$R2_BUCKET/$chiave" ;;
esac
echo "backup: $dove · $tabelle tabelle · $byte byte · sha256 $impronta"
