# Riscrive in lettere i numeri che il riconoscimento della voce scrive in cifre e riunisce «settebello», poi sposta tutto di r secondi.
#   python3 numeri.py <parole.json> <uscita.json> [r]
import json, sys, re
L = {'1': 'uno', '2': 'due', '3': 'tre', '4': 'quattro', '5': 'cinque', '6': 'sei', '7': 'sette', '10': 'dieci', '15': 'quindici', '16': 'sedici', '18': 'diciotto', '21': 'ventuno', '24': 'ventiquattro', '30': 'trenta', '47': 'quarantasette', '73': 'settantatré', '76': 'settantasei', 'tv': 'TV'}
r = float(sys.argv[3]) if len(sys.argv) > 3 else 0; W = []
for w in json.load(open(sys.argv[1])):
    n = re.sub(r'\W', '', w['text'].lower()); t = L.get(n, w['text']); a, z = w['start'] + r, w['end'] + r
    if n == 'bello' and W and W[-1]['text'] == 'sette': W[-1].update(text='settebello', end=z); continue
    if n == 'descogames': W += [{'text': 'Desco', 'start': a, 'end': a + .42}, {'text': 'punto', 'start': a + .42, 'end': a + .8}, {'text': 'games', 'start': a + .8, 'end': max(z, a + 1.2)}]; continue
    W.append({'text': t, 'start': a, 'end': z})
json.dump(W, open(sys.argv[2], 'w'), ensure_ascii=False)
