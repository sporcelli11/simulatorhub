"""Lampi in un video (WCAG 2.3.1, misura nostra): python3 lampi.py video.mp4. Sotto un quarto del quadro oltre 3 lampi al secondo va bene."""
import subprocess,sys,numpy as np
r=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-vf','scale=54:96,format=gray','-f','rawvideo','-'],capture_output=True).stdout
a=(np.frombuffer(r,np.uint8).reshape(-1,96,54).astype(float)/255)**2.2
n=a.shape[0]; est=a[0].copy(); dirz=np.zeros(a[0].shape); inv=np.zeros(a.shape,bool)
for i in range(1,n):
    su=a[i]-est
    est=np.where((dirz>=0)&(a[i]>est)|(dirz<=0)&(a[i]<est),a[i],est)
    g=(su>=.1)&(dirz<=0)|(su<=-.1)&(dirz>=0); inv[i]=g; dirz=np.where(g,np.sign(su),dirz); est=np.where(g,a[i],est)
c=np.cumsum(inv,0); m=max(((c[i+30]-c[i])>6).mean() for i in range(n-31)); q=max(((c[i+30]-c[i])>=6).mean() for i in range(n-31))
print('quota del quadro oltre 3 lampi in un secondo:',round(m,4),' a 3 lampi:',round(q,4))
