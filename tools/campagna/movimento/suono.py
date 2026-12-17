# Colonna sonora sintetizzata dagli eventi dichiarati nella scena: python3 suono.py <eventi.json> <uscita.wav>
# I suoni sono quelli di Desco (apps/hub/src/suoni.js: carta, turno, fine) piu' colpi sulle parole e fruscii nei passaggi.
import json, math, random, struct, sys, wave
J = json.load(open(sys.argv[1])); SR = 48000; D = J['durata']; N = int(SR * D); L = [0.0] * N; Rr = [0.0] * N
random.seed(3)
def add(t0, s, vol=1.0, pan=0.0):
    n0 = int(t0 * SR); gl = vol * (1 - pan) if pan > 0 else vol; gr = vol * (1 + pan) if pan < 0 else vol
    for i, x in enumerate(s):
        j = n0 + i
        if 0 <= j < N: L[j] += x * gl; Rr[j] += x * gr
def nota(f, d, tipo='sine', vol=0.1, f1=None):
    o = []; ph = 0
    for i in range(int((d + 0.02) * SR)):
        t = i / SR; g = 0.0001 * (vol / 0.0001) ** (t / 0.01) if t < 0.01 else (vol * (0.0001 / vol) ** ((t - 0.01) / (d - 0.01)) if t < d else 0)
        ff = f if f1 is None else f + (f1 - f) * min(1, t / d); ph += ff / SR
        o.append(g * (math.sin(2 * math.pi * ph) if tipo == 'sine' else 4 * abs(ph % 1 - 0.5) - 1))
    return o
def fruscio(d, f0, f1, vol=0.2):
    o = []; lp = 0; bp = 0
    for i in range(int(d * SR)):
        k = i / (d * SR); env = math.sin(math.pi * k) ** 2; fc = f0 + (f1 - f0) * k; a = min(0.99, 2 * math.pi * fc / SR)
        x = random.uniform(-1, 1); lp += a * (x - lp); bp += a * 0.5 * (lp - bp); o.append((lp - bp) * env * vol * 3)
    return o
def colpo(vol=0.3, f=95):
    return [a + b for a, b in zip(nota(f, 0.16, 'sine', vol, f * 0.5), nota(1800, 0.03, 'triangle', vol * 0.15) + [0] * int(0.14 * SR))]
for e in J['suoni']:
    t = e['t']; k = e['tipo']; pan = e.get('pan', 0)
    if k == 'parola': add(t, colpo(0.38)); add(t + 0.25, nota(520, 0.05, 'triangle', 0.1))
    elif k == 'carta': add(t, nota(220, 0.07, 'triangle', e.get('v', 0.5)), pan=pan)
    elif k == 'fruscio': add(t, fruscio(e['d'], e['f0'], e['f1'], e.get('vol', 0.2)), pan=pan)
    elif k == 'colpo': add(t, colpo(e.get('vol', 0.3), e.get('f', 95)))
    elif k == 'accordo': add(t + 0.05, nota(392, 0.5, 'sine', 0.14)); add(t + 0.05, nota(587, 0.5, 'sine', 0.1))
    elif k == 'turno': add(t, nota(660, 0.12, 'sine', 0.12)); add(t + 0.12, nota(880, 0.18, 'sine', 0.12))
    elif k == 'tocco': add(t, nota(880, 0.05, 'triangle', 0.2))
    elif k == 'nota': add(t, nota(e['f'], e.get('d', 0.15), e.get('onda', 'sine'), e.get('vol', 0.12)), pan=pan)
    elif k == 'arrivo': add(t, nota(220, 0.07, 'triangle', 0.9)); add(t, colpo(0.38, 80)); add(t + 0.02, nota(e.get('f', 659), 0.25, 'sine', 0.13))
    elif k == 'fine':
        for f, dt, d in ((523, 0, 0.16), (659, 0.16, 0.16), (784, 0.32, 0.45), (1047, 0.32, 0.45)): add(t + dt, nota(f, d, 'sine', 0.2))
        add(t, colpo(0.5, 65))
    else: raise SystemExit('suono sconosciuto: ' + k)
import os
for i in range(N if not os.environ.get('SENZA_LETTO') else 0):
    t = i / SR; e = min(1, t / 2) * min(1, (D - t) / 1.5) * 0.018
    v = e * (math.sin(2 * math.pi * 98 * t) + 0.6 * math.sin(2 * math.pi * 147 * t) + 0.4 * math.sin(2 * math.pi * 196 * t) * (0.5 + 0.5 * math.sin(t * 0.9)))
    L[i] += v; Rr[i] += v
w = wave.open(sys.argv[2], 'w'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes(b''.join(struct.pack('<hh', int(max(-1, min(1, a * 1.6)) * 32767), int(max(-1, min(1, b * 1.6)) * 32767)) for a, b in zip(L, Rr))); w.close()
