#!/bin/bash
# fai.sh <pagina.html?…> <nome>: rende a 60 fotogrammi, porta a 30 con la scia, sintetizza il suono, unisce (−16 LUFS).
# Si lancia dalla cartella di lavoro fuori dal repository (LEGGIMI.md). SOLO_SUONO=1: rifà solo l'audio. SCIA= (vuota): niente scia, le parole che scattano restano nitide. VOCE=file.wav (48 kHz): la voce narrante.
set -e
Q="$(cd "$(dirname "$0")" && pwd)"; p=$1; n=$2; mkdir -p parti out
[ -n "$SOLO_SUONO" ] || node "$Q/rendi.mjs" "$p" parti/$n.60.mp4 60
[ -n "$SOLO_SUONO" ] || ffmpeg -v error -y -i parti/$n.60.mp4 -vf "${SCIA-tmix=frames=2:weights='1 1',}fps=30" -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p parti/$n.muto.mp4
python3 "$Q/suono.py" parti/$n.60.suoni.json parti/$n.wav ${VOCE:+"$VOCE"}
ffmpeg -v error -y -i parti/$n.muto.mp4 -i parti/$n.wav -af "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000" -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest out/$n.mp4
echo "$n: $(ffprobe -v error -show_entries format=duration,size -of csv=p=0 out/$n.mp4)"
