# Monta una prova: video di base 1080x1920 + strati PNG che entrano scivolando + chiusura di Desco.
import json, subprocess, sys
def monta(base, strati, out, dur, audio_base=True, musica=None, vol_musica=.5, musica_da=0, coda='/tmp/claude-0/s/345929833090/scratchpad/ms/coda.mp4', crop=None):
    args = ['ffmpeg', '-v', 'error', '-y', '-i', base]
    for s in strati: args += ['-loop', '1', '-t', str(dur), '-i', s['png']]
    vf = f"[0]{crop + ',' if crop else ''}scale=1080:1920:flags=lanczos,unsharp=5:5:0.6,setsar=1,fps=30,trim=0:{dur},setpts=PTS-STARTPTS[v0]"
    cur = 'v0'; parts = [vf]
    for i, s in enumerate(strati, 1):
        t0, t1 = s['t0'], s['t1']; dy = s.get('dy', 140); dx = s.get('dx', 0)
        parts.append(f"[{i}]fps=30,format=rgba,fade=in:st={t0}:d=0.3:alpha=1,fade=out:st={t1 - .3:.2f}:d=0.3:alpha=1[s{i}]")
        k = f"pow(max(0\\,1-(t-{t0})/0.4)\\,3)"
        x = s['x'] if isinstance(s['x'], str) else f"{s['x']}+{dx}*{k}"
        y = s['y'] if isinstance(s['y'], str) else f"{s['y']}+{dy}*{k}{s.get('float', '')}"
        parts.append(f"[{cur}][s{i}]overlay=x='{x}':y='{y}':enable='between(t,{t0},{t1})'[v{i}]"); cur = f'v{i}'
    args += ['-filter_complex', ';'.join(parts), '-map', f'[{cur}]']
    args += ['-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-t', str(dur), '-an', out + '.v.mp4']
    subprocess.run(args, check=True)
    # audio: voce originale + musica, poi la coda
    a = ['ffmpeg', '-v', 'error', '-y', '-i', out + '.v.mp4', '-i', base]
    if musica: a += ['-ss', str(musica_da), '-i', musica]
    fc = []
    if audio_base and musica: fc.append(f"[1:a]atrim=0:{dur},asetpts=PTS-STARTPTS[a1];[2:a]atrim=0:{dur},asetpts=PTS-STARTPTS,volume={vol_musica},afade=t=out:st={dur - .8:.2f}:d=0.8[m];[a1][m]amix=inputs=2:normalize=0[a]")
    elif musica: fc.append(f"[2:a]atrim=0:{dur},asetpts=PTS-STARTPTS,afade=t=out:st={dur - .8:.2f}:d=0.8[a]")
    else: fc.append(f"[1:a]atrim=0:{dur},asetpts=PTS-STARTPTS[a]")
    a += ['-filter_complex', ';'.join(fc), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-t', str(dur), out + '.c.mp4']
    subprocess.run(a, check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', out + '.c.mp4', '-i', coda, '-filter_complex',
        '[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a0];[a0]loudnorm=I=-16:TP=-2:LRA=11,alimiter=limit=0.8:level=disabled[a]',
        '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', out], check=True)
