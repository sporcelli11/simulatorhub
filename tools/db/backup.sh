#!/usr/bin/env bash
# Backup cifrato del database di Tavolata. Lo lancia ogni giorno .github/workflows/database.yml (se la variabile del
# repository BACKUP_ATTIVO vale «si»); si prova in locale con BACKUP_DESTINAZIONE=cartella.
# Procedura completa e ripristino: docs/piattaforma/06-ambienti-e-rilascio.md §7.
#
#   1. pg_dump in formato «custom» (compresso), senza proprietari: si ripristina con tools/db/ripristina.sh
#   2. controllo: pg_restore --list deve leggere l'indice e trovarci i dati delle tabelle principali
#   3. cifratura con age verso la CHIAVE PUBBLICA (BACKUP_CHIAVE_PUBBLICA, «age1…»). La chiave privata non sta né su
#      GitHub né su Cloudflare: chi ruba un segreto della CI o del bucket non può leggere i backup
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
# Il file intero non cifrato resta solo nella cartella temporanea, leggibile solo da chi lancia, e si cancella alla fine.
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
"${bin}pg_dump" --format=custom --compress=6 --no-owner --dbname="$BACKUP_DATABASE_URL" --file="$lavoro/db.dump" \
  || errore "pg_dump non è riuscito (collegamento, permessi o versione di pg_dump più vecchia del server)"

# il file si rilegge e contiene i dati delle tabelle che contano
"${bin}pg_restore" --list "$lavoro/db.dump" > "$lavoro/indice.txt" || errore "pg_restore non riesce a leggere il dump"
for t in users sessions matches match_players user_game_stats consents deletion_log kysely_migration; do
  grep -Eq "TABLE DATA public $t " "$lavoro/indice.txt" || errore "nel dump mancano i dati della tabella $t"
done
tabelle="$(grep -c ' TABLE DATA ' "$lavoro/indice.txt")"

age --encrypt "${destinatari[@]}" --output "$lavoro/$nome" "$lavoro/db.dump"
rm -f "$lavoro/db.dump"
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
