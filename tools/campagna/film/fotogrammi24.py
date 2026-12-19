# fotogrammi dello screencast (tempi variabili) -> video a 24 fps: python3 fotogrammi24.py <cartella> <schermo> <out.mp4>
import json, sys, subprocess, os
d, k, out = sys.argv[1:4]
m = json.load(open(os.path.join(d, 'meta.json'))); q = sorted(m['schermi'][k], key=lambda x: x['t'])
lst = os.path.join(d, k + '.txt')
with open(lst, 'w') as f:
    for a, b in zip(q, q[1:] + [{'t': q[-1]['t'] + 3000}]):
        f.write(f"file '{os.path.abspath(os.path.join(d, k, a['file']))}'\nduration {(b['t'] - a['t']) / 1000:.4f}\n")
    f.write(f"file '{os.path.abspath(os.path.join(d, k, q[-1]['file']))}'\n")
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-vf', 'fps=24,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', out], check=True)
print(out, 'parte a', round(q[0]['t'] / 1000, 3), 's')
