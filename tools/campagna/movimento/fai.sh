#!/bin/bash
# fai.sh <pagina.html> <nome>: rende a 60 fotogrammi, porta a 30 con la scia, sintetizza il suono, unisce.
set -e
cd "$(dirname "$0")/.."; p=$1; n=$2; mkdir -p out/$n
PAGINA=$p node src/rendi.mjs out/$n/muto60.mp4 60 > out/$n/rendi.log 2>&1
ffmpeg -v error -y -i out/$n/muto60.mp4 -vf "tmix=frames=2:weights='1 1',fps=30" -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p out/$n/muto.mp4
if [ -n "$3" ]; then cp "$3" out/$n/suono.wav; else python3 src/suono.py out/$n/muto60.suoni.json out/$n/suono.wav; fi
ffmpeg -v error -y -i out/$n/muto.mp4 -i out/$n/suono.wav -af "loudnorm=I=-16:TP=-1.5:LRA=11" -c:v copy -c:a aac -b:a 192k -movflags +faststart out/$n.mp4
echo "$n fatto"
