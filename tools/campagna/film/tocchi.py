# Dove e quando il dito tocca lo schermo verde di una clip.
# Raddrizza lo schermo di ogni fotogramma (angoli da schermo3.py --angoli-out) in un rettangolo grande come lo schermo
# del telefono in Desco (400 x 860 punti CSS), cerca la parte non verde che entra dal bordo (dito o pollice) e la sua
# punta. Scrive una riga per fotogramma e un foglio con gli schermi raddrizzati.
# python3 tocchi.py clip.mp4 angoli.json uscita.json foglio.jpg [da a]
import json, sys
import cv2
import numpy as np

clip, fang, fout, ffoglio = sys.argv[1:5]
da, a = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (0, 10 ** 9)
W, H = 400, 860
d = json.load(open(fang)); ang = np.array(d['angoli']); rif = d['rif']
cap = cv2.VideoCapture(clip); righe = []; tiles = []
n = -1
while True:
    ok, f = cap.read()
    if not ok: break
    n += 1
    if n < da or n > a: continue
    q = ang[n].astype(np.float32)
    M = cv2.getPerspectiveTransform(q, np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    s = cv2.warpPerspective(f, M, (W, H), flags=cv2.INTER_LINEAR)
    g = s[..., 1].astype(np.float32) - np.maximum(s[..., 0], s[..., 2]).astype(np.float32)
    occ = (g < 0.35 * rif).astype(np.uint8)
    occ[:36, 110:290] = 0          # tacca della fotocamera
    occ = cv2.morphologyEx(occ, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    k, lab, st, cen = cv2.connectedComponentsWithStats(occ)
    punta, area = None, 0
    if k > 1:
        i = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); area = int(st[i, cv2.CC_STAT_AREA])
        if area > 300:
            ys, xs = np.nonzero(lab == i)
            bordo = (xs < 6) | (xs > W - 7) | (ys < 6) | (ys > H - 7)
            if bordo.any():
                e = np.array([xs[bordo].mean(), ys[bordo].mean()])
                dd = (xs - e[0]) ** 2 + (ys - e[1]) ** 2
                j = int(np.argmax(dd)); punta = [int(xs[j]), int(ys[j])]
    righe.append({'n': n, 't': round(n / d['fps'], 3), 'area': area, 'punta': punta})
    v = s.copy()
    if punta: cv2.circle(v, tuple(punta), 9, (0, 0, 255), 2)
    cv2.putText(v, str(n), (8, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
    tiles.append(cv2.resize(v, (100, 215)))
json.dump(righe, open(fout, 'w'))
cols = 16
while len(tiles) % cols: tiles.append(np.zeros_like(tiles[0]))
foglio = np.vstack([np.hstack(tiles[r * cols:(r + 1) * cols]) for r in range(len(tiles) // cols)])
cv2.imwrite(ffoglio, foglio, [cv2.IMWRITE_JPEG_QUALITY, 85])
for r in righe:
    if r['punta']: print(r['n'], r['t'], r['area'], r['punta'])
