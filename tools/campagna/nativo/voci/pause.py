# Allunga le pause della voce dove il montaggio ha bisogno di tempo (una presa sulla TV, un conto alla rovescia) e sposta le ore delle parole.
#   python3 pause.py <voce.wav> <voci/x.json> <uscita.wav> parola:n:secondi …     dopo l'n-esima volta (da 0) che si dice la parola
import json, sys, re, unicodedata, numpy as np, soundfile as sf
w, sr = sf.read(sys.argv[1], dtype='float32'); L = json.load(open(sys.argv[2])); nuda = lambda p: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', p.lower()))
punti = []
for x in sys.argv[4:]:
    p, n, s = x.rsplit(':', 2); i = [k for k, q in enumerate(L) if nuda(q['p']) == nuda(p)][int(n)]; a = L[i]['z']; b = L[i + 1]['a'] if i + 1 < len(L) else a + .3
    # il punto piu' silenzioso fra le due parole
    z = np.array([np.sqrt(np.mean(w[int(t * sr):int((t + .04) * sr)] ** 2)) for t in np.arange(a - .02, max(b - .03, a), .01)]); punti.append((i, a - .02 + .01 * int(z.argmin()) + .02, float(s)))
punti.sort(); fuori = []; prima = 0; k = int(.008 * sr); su = np.linspace(0, 1, k, dtype='float32')
for i, t, s in punti:
    q = int(t * sr); pezzo = w[prima:q].copy(); pezzo[-k:] *= su[::-1]
    if prima: pezzo[:k] *= su
    fuori += [pezzo, np.zeros(int(s * sr), 'float32')]; prima = q
r = w[prima:].copy(); r[:k] *= su; fuori.append(r); sf.write(sys.argv[3], np.concatenate(fuori), sr)
for j, q in enumerate(L):
    d = sum(s for i, _, s in punti if i < j); q['a'] = round(q['a'] + d, 3); q['z'] = round(q['z'] + d, 3)
json.dump(L, open(sys.argv[2], 'w'), ensure_ascii=False); print(sys.argv[2], round(L[-1]['z'], 2), 's', [(L[i]['p'], round(t, 2)) for i, t, _ in punti])
