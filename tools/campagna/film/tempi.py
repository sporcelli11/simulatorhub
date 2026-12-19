# inizio della registrazione per schermo2.py: secondo del video dello schermo che va al tempo 0 della clip,
# dato l'evento di riferimento e il secondo della clip in cui deve cadere
import json, sys
cart, schermo, cosa, nome, t_clip = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5])
m = json.load(open(f'{cart}/meta.json'))
t0 = m['schermi'][schermo][0]['t'] / 1000
ev = [e for e in m['eventi'] if e['cosa'] == cosa and (nome == '-' or e.get('nome') == nome)][0]
print(round(ev['t'] - t0 - t_clip, 3))
