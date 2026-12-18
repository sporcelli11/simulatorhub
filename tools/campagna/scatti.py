# Conta i fotogrammi quasi uguali per scena (scatti): python3 scatti.py film.mp4 24 4.92,7.42,10.25 (tagli in secondi)
import sys, subprocess, numpy as np
f, fps = sys.argv[1], float(sys.argv[2]); cuts=[float(x) for x in sys.argv[3].split(',')]
w,h=270,480
raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={w}:{h},format=gray','-f','rawvideo','-'],capture_output=True).stdout
a=np.frombuffer(raw,np.uint8).reshape(-1,h,w).astype(np.int16)
d=np.abs(np.diff(a,axis=0)).mean(axis=(1,2))
seg=np.searchsorted(cuts,(np.arange(1,len(a)))/fps,side='right')
for s in range(len(cuts)+1):
    ds=d[seg==s]
    if len(ds)==0: continue
    med=np.median(ds); dup=(ds<0.15*med).sum()
    print(f's{s+1}: fotogrammi {len(ds)+1} mediana diff {med:.2f} quasi-uguali {dup}')
