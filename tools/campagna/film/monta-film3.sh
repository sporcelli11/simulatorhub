#!/bin/bash
# Film 3 con le voci: dissolvenze, avvicinamento C2→C3, J-cut del narratore, musica che si abbassa sotto le voci.
set -e
D=${FILM3:?serve FILM3=<cartella del film 3, con m/ e voci/>}
mkdir -p $D/v; cd $D/v
V=$D/voci; M=$D/m
# tempi delle battute (s) nel film nuovo
T0=${T0:-0.55}; T2=${T2:-2.90}; T4=${T4:-4.10}; T7=${T7:-6.05}; T9=${T9:-14.95}
ms(){ python3 -c "print(int(round($1*1000)))"; }
ffmpeg -v error -y \
 -i $M/s1.mp4 -i $M/s2.mp4 -i $M/s3.mp4 -i $M/s4.mp4 -i $M/s5.mp4 -i $M/s6.mp4 \
 -i $V/v0.mp3 -i $V/v2.mp3 -i $V/v4.mp3 -i $V/v7.mp3 -i $V/v9.mp3 -i $M/mus1.wav \
 -filter_complex "
 [0:v]fps=24,format=yuv420p,setsar=1,settb=1/24000[a1];
 [1:v]fps=24,format=yuv420p,setsar=1,scale=w='trunc(1080*(1+0.06*pow(max(0,(t-2.508)/0.7),2))/2)*2':h='trunc(1920*(1+0.06*pow(max(0,(t-2.508)/0.7),2))/2)*2':eval=frame:flags=lanczos,crop=1080:1920:'(iw-1080)/2':'(ih-1920)/2',settb=1/24000[a2];
 [2:v]fps=24,format=yuv420p,setsar=1,scale=w='trunc(1080*(1+0.06*pow(max(0,1-t/1.4),2))/2)*2':h='trunc(1920*(1+0.06*pow(max(0,1-t/1.4),2))/2)*2':eval=frame:flags=lanczos,crop=1080:1920:'(iw-1080)/2':'(ih-1920)/2',settb=1/24000[a3];
 [3:v]fps=24,format=yuv420p,setsar=1,settb=1/24000[a4];
 [4:v]fps=24,format=yuv420p,setsar=1,tpad=start_mode=clone:start_duration=0.0416667,settb=1/24000[a5];
 [5:v]fps=24,format=yuv420p,setsar=1,tpad=start_mode=clone:start_duration=0.5:stop_mode=clone:stop_duration=0.5,settb=1/24000[a6];
 [a1][a2]xfade=transition=fade:duration=0.33333:offset=3.66667[x1];
 [x1][a3]xfade=transition=fade:duration=0.5:offset=6.375[x2];
 [x2][a4]xfade=transition=fade:duration=0.5:offset=9.875[x3];
 [x3][a5]xfade=transition=fade:duration=0.0416667:offset=13.8333333[x4];
 [x4][a6]xfade=transition=fade:duration=0.5:offset=16.375,format=yuv420p[vid];
 [6:a]aresample=48000,silenceremove=start_periods=1:start_threshold=-50dB,volume=-1.3dB,aecho=0.8:0.6:23|41:0.10|0.06,adelay=$(ms $T0)|$(ms $T0)[b0];
 [7:a]aresample=48000,silenceremove=start_periods=1:start_threshold=-50dB,volume=-1.1dB,aecho=0.8:0.6:23|41:0.10|0.06,adelay=$(ms $T2)|$(ms $T2)[b2];
 [8:a]aresample=48000,silenceremove=start_periods=1:start_threshold=-50dB,volume=-7.5dB,aecho=0.8:0.6:23|41:0.10|0.06,adelay=$(ms $T4)|$(ms $T4)[b4];
 [9:a]aresample=48000,silenceremove=start_periods=1:start_threshold=-50dB,volume=2.0dB,adelay=$(ms $T7)|$(ms $T7)[b7];
 [10:a]aresample=48000,silenceremove=start_periods=1:start_threshold=-50dB,volume=-1.5dB,aecho=0.8:0.6:23|41:0.12|0.07,adelay=$(ms $T9)|$(ms $T9)[b9];
 [b0][b2][b4][b7][b9]amix=inputs=5:normalize=0,aformat=channel_layouts=stereo,apad=whole_dur=19.96,asplit=2[voci][catena];
 [11:a]aresample=48000,aformat=channel_layouts=stereo,volume=-3dB,afade=t=out:st=18.4:d=1.55,atrim=0:19.96[mus];
 [mus][catena]sidechaincompress=threshold=0.012:ratio=10:attack=25:release=500:makeup=1[musbassa];
 [musbassa][voci]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[aud]
 " -map "[vid]" -map "[aud]" -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest film3-voci.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 film3-voci.mp4
