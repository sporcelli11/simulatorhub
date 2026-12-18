#!/bin/bash
# fai.sh <pagina.html> <nome> [suono.wav già fatto]: rende a 60 fotogrammi, porta a 30 con la scia, sintetizza il suono, unisce.
# Con MUSICA=<file> la musica va sotto i suoni (e il letto sintetico si toglie). Con SOLO_SUONO=1 non si rende di nuovo.
set -e
cd "$(dirname "$0")/.."; p=$1; n=$2; mkdir -p out/$n
if [ -z "$SOLO_SUONO" ]; then
  PAGINA=$p node src/rendi.mjs out/$n/muto60.mp4 60 > out/$n/rendi.log 2>&1
  ffmpeg -v error -y -i out/$n/muto60.mp4 -vf "tmix=frames=2:weights='1 1',fps=30" -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p out/$n/muto.mp4
fi
if [ -n "$3" ]; then cp "$3" out/$n/suono.wav; else SENZA_LETTO=$MUSICA python3 src/suono.py out/$n/muto60.suoni.json out/$n/suono.wav; fi
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/$n/muto.mp4)
if [ -n "$MUSICA" ]; then
  ffmpeg -v error -y -i out/$n/muto.mp4 -i out/$n/suono.wav -ss ${MUSICA_DA:-0} -i "$MUSICA" -filter_complex "[2]volume=0.5,afade=t=in:d=0.25,afade=t=out:st=$(echo "$d - 1.6" | bc):d=1.6[m];[1][m]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-16:TP=-2:LRA=11,alimiter=limit=0.8:level=disabled[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -movflags +faststart out/$n.mp4
else
  ffmpeg -v error -y -i out/$n/muto.mp4 -i out/$n/suono.wav -af "loudnorm=I=-16:TP=-1.5:LRA=11,alimiter=limit=0.8:level=disabled" -c:v copy -c:a aac -b:a 192k -movflags +faststart out/$n.mp4
fi
echo "$n fatto"
