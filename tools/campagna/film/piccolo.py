# Inserisce la registrazione di un telefono su uno schermo verde piccolo (telefono in mano, con dita sopra o sfocato).
# Per ogni fotogramma: maschera del verde nella zona -> involucro convesso -> rettangolo ruotato minimo; angoli lisciati
# nel tempo; la registrazione deformata sul rettangolo e messa solo dove c'era il verde (le dita restano sopra).
# python3 piccolo.py --clip c.mp4 --schermo tel.mp4 --inizio 10.9 --zona x,y,l,a --out o.mp4 [--sfoca 0] [--luce 0.85]
import argparse, subprocess
import cv2
import numpy as np

a = argparse.ArgumentParser()
a.add_argument('--clip', required=True); a.add_argument('--schermo', required=True); a.add_argument('--out', required=True)
a.add_argument('--inizio', type=float, default=0); a.add_argument('--zona', required=True)
a.add_argument('--sfoca', type=float, default=0); a.add_argument('--luce', type=float, default=0.85)
a.add_argument('--soglia', type=float, default=25); a.add_argument('--allarga', type=float, default=1.04)
o = a.parse_args()
zx, zy, zl, za = map(int, o.zona.split(','))

cap = cv2.VideoCapture(o.clip); fps = cap.get(cv2.CAP_PROP_FPS)
quadri = []
while True:
    ok, f = cap.read()
    if not ok: break
    quadri.append(f)
scr = cv2.VideoCapture(o.schermo); sfps = scr.get(cv2.CAP_PROP_FPS)
scr.set(cv2.CAP_PROP_POS_MSEC, o.inizio * 1000)
schermi = []
for i in range(len(quadri)):
    ok, s = scr.read()
    if not ok: s = schermi[-1]
    schermi.append(s)


def verde(img):
    f = img.astype(np.float32)
    return f[..., 1] - np.maximum(f[..., 0], f[..., 2])


rett = []
for f in quadri:
    g = verde(f)
    m = np.zeros(g.shape, np.uint8)
    m[zy:zy + za, zx:zx + zl] = (g[zy:zy + za, zx:zx + zl] > o.soglia).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    if n < 2: rett.append(None); continue
    j = 1 + int(np.argmax(st[1:, 4]))
    pts = np.column_stack(np.where(lab == j)[::-1]).astype(np.float32)
    (cx, cy), (w, h), ang = cv2.minAreaRect(cv2.convexHull(pts))
    if w > h: w, h, ang = h, w, ang - 90   # h = lato lungo
    rett.append((cx, cy, w, h, ang))

idx = [i for i, r in enumerate(rett) if r is not None]
if len(idx) < 0.5 * len(rett): raise SystemExit('schermo trovato in troppo pochi fotogrammi')
R = np.array([rett[i] if rett[i] is not None else rett[min(idx, key=lambda k: abs(k - i))] for i in range(len(rett))], np.float64)
# angolo senza salti di 180 gradi, poi media mobile centrata
for i in range(1, len(R)):
    while R[i, 4] - R[i - 1, 4] > 90: R[i, 4] -= 180
    while R[i, 4] - R[i - 1, 4] < -90: R[i, 4] += 180
k = 5
L = np.vstack([np.convolve(np.pad(R[:, c], (k // 2, k // 2), mode='edge'), np.ones(k) / k, mode='valid') for c in range(5)]).T
# lato lungo e corto stabili: la mediana (il telefono non cambia misura in 4 secondi, il dito sì)
L[:, 2] = np.median(R[:, 2]); L[:, 3] = np.median(R[:, 3])

out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{quadri[0].shape[1]}x{quadri[0].shape[0]}',
                        '-r', str(fps), '-i', '-', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', o.out], stdin=subprocess.PIPE)
for f, s, (cx, cy, w, h, ang) in zip(quadri, schermi, L):
    w *= o.allarga; h *= o.allarga
    box = cv2.boxPoints(((cx, cy), (w, h), ang))
    # ordina: alto-sinistra, alto-destra, basso-destra, basso-sinistra rispetto al lato lungo verticale
    box = box[np.argsort(box[:, 1])]
    alto = box[:2][np.argsort(box[:2, 0])]; basso = box[2:][np.argsort(box[2:, 0])]
    dst = np.float32([alto[0], alto[1], basso[1], basso[0]])
    sh, sw = s.shape[:2]
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [sw, 0], [sw, sh], [0, sh]]), dst)
    W = cv2.warpPerspective((s.astype(np.float32) * o.luce).clip(0, 255).astype(np.uint8), M, (f.shape[1], f.shape[0]), flags=cv2.INTER_AREA)
    dentro = cv2.warpPerspective(np.full((sh, sw), 255, np.uint8), M, (f.shape[1], f.shape[0]))
    g = verde(f)
    chiave = np.clip((g - o.soglia * 0.4) / (o.soglia * 1.2), 0, 1)   # 1 dove c'è verde, 0 sulle dita
    zona = np.zeros_like(chiave); zona[zy:zy + za, zx:zx + zl] = 1
    # dentro il rettangolo il verde residuo (bordi) va comunque coperto, le dita no
    alfa = np.clip(chiave * 1.6, 0, 1) * (dentro.astype(np.float32) / 255) * zona
    alfa = cv2.GaussianBlur(alfa.astype(np.float32), (0, 0), 0.8)
    if o.sfoca > 0: W = cv2.GaussianBlur(W, (0, 0), o.sfoca)
    # il verde che resta fuori dalla registrazione (bordo) si spegne: canale verde portato alla media degli altri
    r = f.astype(np.float32)
    sp = (chiave * zona * (dentro == 0))[..., None]
    r[..., 1:2] = r[..., 1:2] * (1 - sp) + np.maximum(r[..., 0:1], r[..., 2:3]) * sp
    c = r * (1 - alfa[..., None]) + W.astype(np.float32) * alfa[..., None]
    out.stdin.write(c.clip(0, 255).astype(np.uint8).tobytes())
out.stdin.close(); out.wait()
print('scritto', o.out, 'trovato in', len(idx), 'di', len(rett))
