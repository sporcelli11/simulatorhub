# Mette insieme il copione (scritto giusto) e le ore delle parole trascritte dalla voce.
#   python3 tempi.py <copione.txt> <parole.json> <uscita.json>      parole.json: [{text|word, start, end}, …]
#   python3 tempi.py <copione.txt> - <uscita.json>                  ore finte, per provare l'impaginazione senza voce
import json, sys, re, difflib, unicodedata
t = re.sub(r'\[[^\]]*\]', '', open(sys.argv[1]).read()).split()
nuda = lambda p: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', p.lower()))
if sys.argv[2] == '-':
    o = 0.15; r = []
    for p in t: d = .09 + .046 * len(p); r.append({'p': p, 'a': round(o, 3), 'z': round(o + d, 3)}); o += d + (.34 if p[-1] in '.?!' else .1 if p[-1] in ',:' else .025)
else:
    W = [(w.get('text') or w.get('word') or '', w['start'], w['end']) for w in json.load(open(sys.argv[2]))]; W = [w for w in W if nuda(w[0])]
    r = [None] * len(t); m = difflib.SequenceMatcher(None, [nuda(x) for x in t], [nuda(w[0]) for w in W], autojunk=False)
    for a, b, n in m.get_matching_blocks():
        for i in range(n): r[a + i] = {'p': t[a + i], 'a': W[b + i][1], 'z': W[b + i][2]}
    i = 0
    while i < len(t):                                    # parole non riconosciute: si dividono il buco
        if r[i] is None:
            j = i
            while j < len(t) and r[j] is None: j += 1
            a = r[i - 1]['z'] if i else 0; z = r[j]['a'] if j < len(t) else W[-1][2]; print('a mano:', t[i:j], round(a, 2), round(z, 2))
            for k in range(i, j): r[k] = {'p': t[k], 'a': a + (z - a) * (k - i) / (j - i), 'z': a + (z - a) * (k - i + 1) / (j - i)}
            i = j
        else: i += 1
json.dump([{'p': x['p'], 'a': round(x['a'], 3), 'z': round(x['z'], 3)} for x in r], open(sys.argv[3], 'w'), ensure_ascii=False); print(len(r), 'parole', round(r[-1]['z'], 2), 's')
