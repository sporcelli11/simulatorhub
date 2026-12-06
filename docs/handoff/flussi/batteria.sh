#!/bin/bash
# Batteria di prove nel browser prima di ogni pubblicazione: una riga di esito per prova.
# Uso: cp docs/handoff/flussi/batteria.sh /tmp/ && CARTELLA=<cartella del ramo> ESITI=/tmp/batteria /tmp/batteria.sh
cd "${CARTELLA:-/home/user/wt-unione3}"
L="${ESITI:-/tmp/batteria}"
mkdir -p $L; : > $L/esiti.log
npx vite build > $L/build.log 2>&1 || { echo "build ROSSA" >> $L/esiti.log; echo FINE >> $L/esiti.log; exit 1; }
corri(){ nome=$1; t=$2; shift 2; s=$(date +%s); timeout $t "$@" > $L/$nome.log 2>&1; c=$?; echo "$nome: uscita $c, $(( $(date +%s)-s )) s, $(tail -1 $L/$nome.log | cut -c1-120)" >> $L/esiti.log; }
for i in 1 2; do LARGO=360 corri bu-360-$i 1200 node tools/e2e/hub-gesti-giochi.mjs burraco; done
corri bu-412 1200 node tools/e2e/hub-gesti-giochi.mjs burraco
LARGO=360 corri s40-360 900 node tools/e2e/hub-gesti-giochi.mjs scala-40
corri s40-412 900 node tools/e2e/hub-gesti-giochi.mjs scala-40
corri hub-tavolo 900 node tools/e2e/hub-tavolo.mjs
corri hub-rete 600 node tools/e2e/hub-rete.mjs
corri hub-trasmissione 400 node tools/e2e/hub-trasmissione.mjs
corri hub-tocchi 600 node tools/e2e/hub-tocchi.mjs
corri hub-gesti 600 node tools/e2e/hub-gesti.mjs
corri hub-giochi 900 node tools/e2e/hub-giochi.mjs
corri hub-partita 900 node tools/e2e/hub-partita.mjs
corri hub-ritmo 600 node tools/e2e/hub-ritmo.mjs
corri hub-sostituto 400 node tools/e2e/hub-sostituto.mjs
corri hub-sigillo 900 node tools/e2e/hub-sigillo.mjs
corri gesti-giochi-a 1200 node tools/e2e/hub-gesti-giochi.mjs briscola tressette rubamazzo scopa
corri gesti-giochi-b 900 node tools/e2e/hub-gesti-giochi.mjs scopone sette-e-mezzo cucu mercante-in-rete
corri design 600 node tools/e2e/design-check.mjs inizio come regole
corri leghe-412 1500 node tools/e2e/hub-leghe.mjs
LARGO=360 corri leghe-360 1500 node tools/e2e/hub-leghe.mjs
cd "${CARTELLA:-/home/user/wt-unione3}" && git checkout -- tools/e2e/out && git clean -fdq tools/e2e/out
echo FINE >> $L/esiti.log
