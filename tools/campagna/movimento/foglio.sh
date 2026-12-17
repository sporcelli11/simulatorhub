#!/bin/bash
# foglio.sh <cartella> <uscita.jpg> <colonne>: mette in fila i fermi in ordine di tempo
d=$1; n=$(ls $d/f-*.jpg | wc -l); c=${3:-6}
i=0; rm -rf $d/o; mkdir $d/o
for f in $(ls $d/f-*.jpg | sed 's/.*f-//;s/.jpg//' | sort -n); do cp $d/f-$f.jpg $d/o/$(printf %03d $i).jpg; i=$((i+1)); done
ffmpeg -v error -y -pattern_type glob -i "$d/o/*.jpg" -vf "scale=270:480,tile=${c}x$(( (n + c - 1) / c ))" $2
