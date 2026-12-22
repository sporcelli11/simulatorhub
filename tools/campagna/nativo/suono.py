# Colonna sonora originale dei Reel, tutta sintetizzata: python3 suono.py <eventi.suoni.json> <uscita.wav> [voce.wav]
# Con una voce (48 kHz) la musica si abbassa da sola mentre si parla e i suoni di scena un poco.
# Le musiche sono scritte qui sotto nota per nota (corde pizzicate, tamburello, mani, marimba): nessun campione, nessun
# brano di altri, nessuna musica generata. I suoni di carta, turno e fine sono quelli dell'app (apps/hub/src/suoni.js).
import json, sys
import numpy as np
from scipy.signal import lfilter, fftconvolve, butter, sosfilt
from scipy.io import wavfile
J = json.load(open(sys.argv[1])); SR = 48000; D = J['durata']; N = int(SR * D); rng = np.random.default_rng(3)
mus, sfx = np.zeros((N, 2)), np.zeros((N, 2)); eco = np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, f, tipo): return sosfilt(butter(2, np.array(f) / (SR / 2), tipo, output='sos'), x)
def add(dove, t0, s, vol=1.0, pan=0.0, riv=0.0):
    a = int(t0 * SR)
    if a < 0: s = s[-a:]; a = 0
    s = s[:max(0, N - a)]; w = np.stack([s * vol * min(1, 1 - pan), s * vol * min(1, 1 + pan)], 1); dove[a:a + len(s)] += w
    if riv: eco[a:a + len(s)] += w * riv
# ---------- strumenti ----------
def tempo(d): return np.arange(int(d * SR)) / SR
def pizzico(m, d=.7, luce=.5, forza=1.0):           # corda pizzicata (Karplus-Strong)
    f = hz(m); p = int(SR / f - .5); n = int(d * SR); x = np.zeros(n); b = rng.uniform(-1, 1, p); b = luce * b + (1 - luce) * np.convolve(b, np.ones(5) / 5, 'same'); x[:p] = b - b.mean()
    a = np.zeros(p + 2); a[0] = 1; k = .996 if m > 60 else .9985; a[p] = -k * .5; a[p + 1] = -k * .5
    y = lfilter([1], a, x); y *= np.minimum(1, (n - np.arange(n)) / (.04 * SR)); return y * forza * .5
def mando(m, d=.5, forza=1.0): return pizzico(m, d, .9, forza) + pizzico(m + .07, d, .85, forza) * .8
def basso(m, d=.4, forza=1.0): t = tempo(d); f = hz(m); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 7) * np.minimum(1, t / .004) * forza * .55
def marimba(m, d=.5, forza=1.0): t = tempo(d); f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 8) + .3 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 22)) * np.minimum(1, t / .002) * forza * .4
def cassa(forza=1.0): t = tempo(.3); return np.sin(2 * np.pi * (48 * t + 60 * (1 - np.exp(-t * 28)) / 28 * 2)) * np.exp(-t * 11) * forza * .9
def tamburello(d=.16, forza=1.0): t = tempo(d); r = filt(rng.normal(0, 1, len(t)), 6500, 'high'); return r * (np.exp(-t * 26) + .35 * np.exp(-((t - .035) / .012) ** 2)) * forza * .16
def mani(forza=1.0): t = tempo(.22); r = filt(rng.normal(0, 1, len(t)), [900, 3800], 'band'); e = sum(np.exp(-np.maximum(0, t - o) * 45) * (t >= o) for o in (0, .011, .023)); return r * e * forza * .28
def rullata(d, forza=1.0): t = tempo(d); r = filt(rng.normal(0, 1, len(t)), [180, 5200], 'band'); return r * (.5 + .5 * np.sign(np.sin(2 * np.pi * 23 * t))) * (t / d) ** 1.6 * forza * .3
def soffio(d, f0, f1, vol=.2):
    n = int(d * SR); r = rng.normal(0, 1, n); o = np.zeros(n); P = 24
    for i in range(P):
        a, b = n * i // P, n * (i + 1) // P; f = f0 + (f1 - f0) * i / P; o[a:b] = filt(r, [max(60, f * .6), min(20000, f * 1.6)], 'band')[a:b]
    return o * np.sin(np.pi * np.arange(n) / n) ** 2 * vol * 1.6
def sale(d, forza=1.0): t = tempo(d); ph = 2 * np.pi * np.cumsum(180 * 2 ** (t / d * 3)) / SR; return (np.sin(ph) * .3 + filt(rng.normal(0, 1, len(t)), 2500, 'high') * .25) * (t / d) ** 2.2 * forza * .4
def nota(f, d, onda='sine', vol=.1): t = tempo(d + .02); s = np.sin(2 * np.pi * f * t) if onda == 'sine' else 2 * np.abs(2 * ((f * t) % 1) - 1) - 1; return s * np.minimum(1, t / .008) * np.exp(-t * 4.6 / d) * vol * 1.6
def campana(f=1047, d=1.6, vol=.2): t = tempo(d); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for a, r, k in ((1, 1, 3), (.6, 2.76, 5), (.35, 5.4, 9), (.2, 8.9, 14))) * vol
def colpo(vol=.3, f=95): t = tempo(.24); return np.sin(2 * np.pi * (f * .5 * t + f * .5 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 15) * vol * 1.7
# ---------- musiche ----------
def accordo(t, ms, d=.4, forza=.5, strum=.012, st=mando, pan=0.0):
    for i, m in enumerate(ms): add(mus, t + i * strum, st(m, d, forza), 1, pan, .25)
def tarantella(e):                                    # 6/8 in la minore, melodia scritta per Desco
    bpm = e.get('bpm', 152); q = 60 / bpm; o = q / 3; fino = e['fino']; t = e.get('t', 0)
    giro = [('Am', 45, [57, 60, 64]), ('Am', 45, [57, 60, 64]), ('Dm', 38, [57, 62, 65]), ('Am', 45, [57, 60, 64]), ('E', 40, [56, 59, 64]), ('E', 40, [56, 59, 62]), ('Am', 45, [57, 60, 64]), ('E', 40, [56, 59, 64])]
    mel = [[76, 75, 76, 81, 76, 72], [69, 72, 76, 74, 72, 71], [77, 76, 77, 81, 77, 74], [76, 74, 72, 69, 0, 0], [71, 74, 77, 76, 74, 71], [68, 71, 76, 74, 71, 68], [69, 71, 72, 76, 74, 72], [71, 0, 68, 64, 0, 0]]
    b = 0
    while t < fino - .05:
        _, r, ac = giro[b % 8]; k = min(1, b / 4 + e.get('piena', .45))
        for h in (0, 1):
            tb = t + h * q
            if tb >= fino - .05: break
            add(mus, tb, basso(r + (7 if h else 0), .32, .85)); add(mus, tb, cassa(.42 * k)); accordo(tb + o, ac, .2, .26 * k, .006, pan=-.3); accordo(tb + 2 * o, ac, .16, .2 * k, .006, pan=-.3)
            for j in range(3): add(mus, tb + j * o, tamburello(.15, (1.0 if j == 0 else .5) * k), 1, .35, .1)
            for j in range(3):
                m = mel[b % 8][h * 3 + j]
                if m and tb + j * o < fino: add(mus, tb + j * o, mando(m, .34, .8 if j == 0 else .6), .85, .12, .3)
            if h: add(mus, tb, mani(.55 * k), 1, -.1, .2)
        t += 2 * q; b += 1
def quiz(e):                                           # l'orologio che stringe, poi la festa
    bpm = 120; q = 60 / bpm; t = 0; i = 0; sv = e.get('svela', 9)
    ost = [50, 57, 62, 57, 53, 57, 62, 65]
    while t < sv - .3:
        k = min(1, .4 + t / sv * .7); add(mus, t, marimba(ost[i % 8] + 12, .4, .8 * k), 1, -.2 + .4 * (i % 2), .25)
        if i % 2 == 0: add(mus, t, basso([38, 38, 34, 36][(i // 8) % 4], .4, .9 * k))
        if i % 4 == 0: add(mus, t, cassa(.55 * k))
        if t > sv * .45: add(mus, t + q / 4, marimba(ost[(i + 3) % 8] + 24, .2, .35 * k), 1, .3, .3)
        add(mus, t, tamburello(.08, .35 * k), 1, .4); t += q / 2; i += 1
    add(mus, sv - 1.2, sale(1.15, .8)); festa({'t': sv, 'fino': e['fino'], 'bpm': 120})
def festa(e):                                          # re maggiore, corde e mani
    bpm = e.get('bpm', 124); q = 60 / bpm; t = e.get('t', 0); fino = e['fino']; b = 0
    giro = [(38, [62, 66, 69]), (43, [62, 67, 71]), (35, [62, 66, 71]), (45, [61, 64, 69])]; mel = [[78, 81, 86, 81], [83, 79, 83, 86], [78, 83, 81, 78], [76, 81, 85, 88]]
    while t < fino - .05:
        r, ac = giro[(b // 4) % 4]; w = b % 4
        add(mus, t, cassa(.75)); add(mus, t, basso(r + (12 if w == 2 else 0), .34, .9)); accordo(t + q / 2, ac, .22, .34, .008, pan=-.3)
        if w % 2: add(mus, t, mani(.9), 1, .05, .25)
        for j in range(4): add(mus, t + j * q / 4, tamburello(.1, .75 if j == 2 else .38), 1, .35)
        m = mel[(b // 4) % 4][w]; add(mus, t, mando(m, .3, .75), 1, .15, .3); add(mus, t + q * .75, mando(m - (5 if w % 2 else 3), .22, .5), 1, .15, .3); t += q; b += 1
def sospeso(e):                                        # pizzicati in punta di piedi, l'orologio a cucù
    bpm = e.get('bpm', 100); q = 60 / bpm; t = e.get('t', 0); fino = e['fino']; b = 0; r = [45, 52, 44, 51, 43, 50, 42, 49]; al = [0, 72, 0, 71, 0, 70, 69, 68]
    buchi = e.get('buchi', [])
    while t < fino - .05:
        if not any(a <= t < z for a, z in buchi):
            add(mus, t, pizzico(r[b % 8], .5, .3, 1.0), 1.1, 0, .2); add(mus, t, nota(2400 if b % 2 else 1900, .03, 'triangle', .035), 1, .3, .4)
            if al[b % 8]: add(mus, t + q / 2, pizzico(al[b % 8], .3, .6, .6), 1, -.25, .4)
            if b % 8 in (3, 7): add(mus, t + q / 2, marimba(al[b % 8] + 12 if al[b % 8] else 80, .3, .3), 1, .3, .5)
        t += q; b += 1
def galoppo(e):                                        # tre colpi di zoccolo, sempre piu' stretti
    t = e.get('t', 0); fino = e['fino']; b = 0; giro = [(43, [59, 62, 67]), (48, [60, 64, 67]), (43, [59, 62, 67]), (50, [62, 66, 69])]; mel = [67, 71, 74, 71, 72, 76, 79, 76, 74, 71, 67, 71, 74, 78, 81, 78]
    while t < fino - .05:
        k = (t - e.get('t', 0)) / max(1, fino - e.get('t', 0)); q = 60 / (e.get('da', 118) + (e.get('a', 168) - e.get('da', 118)) * k); r, ac = giro[(b // 4) % 4]
        for j, v in ((0, 1), (.5, .5), (.75, .7)): add(mus, t + j * q, colpo(.16 * v, 210 if j else 150)); add(mus, t + j * q, filt(rng.normal(0, 1, 1400), [700, 2400], 'band') * np.exp(-np.arange(1400) / 260), .13 * v, .2 if j else -.2)
        add(mus, t, basso(r + (7 if b % 2 else 0), .3, .9)); accordo(t + q / 2, ac, .16, .3, .006, pan=-.3)
        add(mus, t, mando(mel[b % 16], .25, .7), 1, .15, .25); add(mus, t + q / 2, mando(mel[(b * 3 + 5) % 16], .2, .45), 1, .15, .25)
        if k > .45: add(mus, t + q / 2, mani(.6), 1, 0, .15)
        t += q; b += 1
MUS = {'tarantella': tarantella, 'quiz': quiz, 'festa': festa, 'sospeso': sospeso, 'galoppo': galoppo}
# ---------- eventi ----------
for e in J['suoni']:
    t = e['t']; k = e['tipo']; pan = e.get('pan', 0); v = e.get('vol', 1)
    if k == 'musica': MUS[e['stile']](e)
    elif k == 'parola': add(sfx, t, colpo(.34)); add(sfx, t, soffio(.12, 900, 3000, .1))
    elif k == 'carta': add(sfx, t, nota(220, .07, 'triangle', .3), pan=pan); add(sfx, t, soffio(.07, 3000, 6000, .14))
    elif k == 'fruscio': add(sfx, t, soffio(e['d'], e['f0'], e['f1'], e.get('vol', .2)), 1, pan, .1)
    elif k == 'colpo': add(sfx, t, colpo(e.get('vol', .3), e.get('f', 95)))
    elif k == 'accordo': add(sfx, t, nota(392, .5, vol=.12), riv=.3); add(sfx, t, nota(587, .5, vol=.09), riv=.3)
    elif k == 'turno': add(sfx, t, nota(660, .12, vol=.13)); add(sfx, t + .12, nota(880, .18, vol=.13), riv=.2)
    elif k == 'tocco': add(sfx, t, nota(880, .05, 'triangle', .16)); add(sfx, t, colpo(.12, 160))
    elif k == 'nota': add(sfx, t, nota(e['f'], e.get('d', .15), e.get('onda', 'sine'), e.get('vol', .12)), 1, pan, .2)
    elif k == 'arrivo': add(sfx, t, colpo(.42, 80)); add(sfx, t, nota(220, .07, 'triangle', .3)); add(sfx, t + .02, nota(e.get('f', 659), .25, vol=.13), riv=.3)
    elif k == 'tic': add(sfx, t, nota(2300 if e.get('alto') else 1700, .03, 'triangle', .13 * v), 1, .1, .25)
    elif k == 'pop': add(sfx, t, nota(e.get('f', 520), .07, 'sine', .22)); add(sfx, t, colpo(.18, 150))
    elif k == 'campana': add(sfx, t, campana(e.get('f', 1047), 1.6, .1 * v), 1, pan, .4)
    elif k == 'rullo': add(sfx, t, rullata(e['d'], v), 1, 0, .1)
    elif k == 'sale': add(sfx, t, sale(e['d'], v), 1, 0, .1)
    elif k == 'cucu': add(sfx, t, nota(740, .2, vol=.2), 1, 0, .5); add(sfx, t + .27, nota(587, .32, vol=.2), 1, 0, .5)
    elif k == 'cuore':
        for q in (0, .17): add(sfx, t + q, colpo(.5 * v if not q else .34 * v, 62))
    elif k == 'spettro':
        x = tempo(1.3); f = 420 + 160 * np.sin(np.pi * x / 1.3) + 9 * np.sin(2 * np.pi * 6 * x); add(sfx, t, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / 1.3) * .1 * v, 1, pan, .9)
    elif k == 'triste':
        for i, f in enumerate((392, 370, 349, 311)): add(sfx, t + i * .22, nota(f, .3 if i < 3 else .7, 'triangle', .13), 1, 0, .3)
    elif k == 'folla':                                  # il pubblico: rumore filtrato che sale e scende, con le mani
        x = tempo(e['d']); r = filt(rng.normal(0, 1, len(x)), [350, 2600], 'band') * np.minimum(1, x / .12) * np.exp(-x * 1.6) * (1 + .3 * np.sin(2 * np.pi * 5.5 * x)); add(sfx, t, r * .22 * v, 1, 0, .3)
        for _ in range(int(e['d'] * 16)): add(sfx, t + rng.uniform(.05, e['d'] * .8), mani(.35 * v), 1, rng.uniform(-.7, .7), .15)
    elif k == 'fine':
        for f, dt, d in ((523, 0, .16), (659, .16, .16), (784, .32, .45), (1047, .32, .45)): add(sfx, t + dt, nota(f, d, vol=.16), 1, 0, .4)
        add(sfx, t, colpo(.5, 65)); add(sfx, t + .5, nota(1568, .09, vol=.06)); add(sfx, t + .57, nota(2093, .12, vol=.05), 1, 0, .4)
    else: raise SystemExit('suono sconosciuto: ' + k)
# ---------- stanza e somma ----------
n = int(1.3 * SR); ir = rng.normal(0, 1, (n, 2)) * np.exp(-np.arange(n) / SR * 5.2)[:, None]; ir = np.stack([filt(ir[:, c], [250, 6500], 'band') for c in (0, 1)], 1) * .045
riv = np.stack([fftconvolve(eco[:, c], ir[:, c])[:N] for c in (0, 1)], 1)
g = np.ones(N); voce = np.zeros((N, 2))
if len(sys.argv) > 3:
    fv, v = wavfile.read(sys.argv[3]); assert fv == SR, 'la voce va portata a 48 kHz'; v = v.astype(float) / 32768; v = v.mean(1) if v.ndim > 1 else v; v = filt(v, 80, 'high')[:N]; v *= .6 / np.percentile(np.abs(v[np.abs(v) > .02]), 97); voce[:len(v)] = v[:, None]
    e = np.zeros(N); w = int(.02 * SR); e[:len(v)] = np.convolve(np.abs(v), np.ones(w) / w, 'same') > .03; g = 1 - .68 * np.clip(np.convolve(e, np.hanning(int(.3 * SR)) / np.hanning(int(.3 * SR)).sum(), 'same') * 1.6, 0, 1)
x = mus * float(J.get('musica', .62)) * g[:, None] + (sfx + riv) * (.55 + .45 * g[:, None]) + voce; x *= np.minimum(1, (N - np.arange(N)) / (.35 * SR))[:, None]; x = np.tanh(x * 1.25) * .8
wavfile.write(sys.argv[2], SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
