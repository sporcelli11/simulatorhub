# Inserimento preciso della registrazione di Desco sullo schermo verde di una clip (telefono o TV).
# Due passate: 1) per ogni fotogramma trova i quattro lati dritti dello schermo (rette stimate sul bordo del verde,
# lontano dagli angoli arrotondati) e li incrocia; 2) liscia gli angoli nel tempo senza ritardo (filtro centrato,
# con i fotogrammi sbagliati scartati) e monta lo schermo con una chiave morbida sul verde, il verde tolto dai bordi,
# la luce dello schermo generato e il mosso quando il telefono si muove.
#
# python3 schermo3.py --clip scena.mp4 --schermo partita.mp4 --out uscita.mp4 --inizio 12.3 [--zona x,y,l,a]
#   [--luce 0.88] [--bordo 2] [--sigma 1.0] [--mosso 0.5] [--prova N prova.png] [--riduci 0] [--escludi x,y,l,a]
import argparse, subprocess, sys
import cv2
import numpy as np


def ordina(p):
    p = np.asarray(p, dtype=np.float64).reshape(4, 2)
    s, d = p.sum(1), np.diff(p, axis=1).ravel()
    return np.array([p[s.argmin()], p[d.argmin()], p[s.argmax()], p[d.argmax()]])


def verdezza(img):
    f = img.astype(np.float32)
    return f[..., 1] - np.maximum(f[..., 0], f[..., 2])


def interseca(l1, l2):
    (vx1, vy1, x1, y1), (vx2, vy2, x2, y2) = l1, l2
    A = np.array([[vx1, -vx2], [vy1, -vy2]])
    b = np.array([x2 - x1, y2 - y1])
    t = np.linalg.solve(A, b)
    return np.array([x1 + t[0] * vx1, y1 + t[0] * vy1])


def trova(img, rif, zona, escludi, taglio=0.2):
    g = verdezza(img)
    m = (g > 0.5 * rif).astype(np.uint8) * 255
    if zona:
        x, y, l, a = zona; z = np.zeros_like(m); z[y:y + a, x:x + l] = 255; m &= z
    if escludi:
        x, y, l, a = escludi; m[y:y + a, x:x + l] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    cont, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not cont:
        return None
    c = max(cont, key=cv2.contourArea)
    if cv2.contourArea(c) < m.size * 0.003:
        return None
    hull = cv2.convexHull(c)
    grezzo = None
    for eps in (0.01, 0.015, 0.02, 0.03, 0.05):
        a = cv2.approxPolyDP(hull, eps * cv2.arcLength(hull, True), True)
        if len(a) == 4:
            grezzo = ordina(a); break
    if grezzo is None:
        grezzo = ordina(cv2.boxPoints(cv2.minAreaRect(hull)))
    # i lati si stimano sui tratti dritti dell'involucro convesso: salta la tacca della fotocamera e le dita sul bordo
    hv = hull.reshape(-1, 2).astype(np.float64)
    seg = [(hv[i], hv[(i + 1) % len(hv)]) for i in range(len(hv))]
    rette = []
    for k in range(4):
        A, B = grezzo[k], grezzo[(k + 1) % 4]
        d = B - A; L = np.linalg.norm(d); u = d / L; n = np.array([-u[1], u[0]])
        punti = []
        for P, Q in seg:
            v = Q - P; l = np.linalg.norm(v)
            if l < 4:
                continue
            if abs(v @ u) / l < np.cos(np.radians(8)):
                continue
            mid = (P + Q) / 2
            if abs((mid - A) @ n) > max(4.0, 0.05 * L):
                continue
            tt = (mid - A) @ u / L
            if tt < taglio * 0.5 or tt > 1 - taglio * 0.5:
                continue
            m = int(l) + 1
            punti.append(P + np.outer(np.linspace(0, 1, m), v))
        if not punti:
            return None
        punti = np.concatenate(punti)
        if len(punti) < 0.25 * L:
            return None
        rette.append(cv2.fitLine(punti.astype(np.float32), cv2.DIST_L2, 0, 0.01, 0.01).ravel())
    ang = np.array([interseca(rette[(k - 1) % 4], rette[k]) for k in range(4)])
    if np.abs(ang - grezzo).max() > 0.15 * np.linalg.norm(grezzo[2] - grezzo[0]):
        return None
    return ang


def allarga(q, e):
    """Sposta ogni lato verso l'esterno di e pixel e rifà gli angoli."""
    c = q.mean(0); rette = []
    for k in range(4):
        A, B = q[k], q[(k + 1) % 4]
        u = (B - A) / np.linalg.norm(B - A); n = np.array([-u[1], u[0]])
        if (A - c) @ n < 0:
            n = -n
        P = A + n * e
        rette.append((u[0], u[1], P[0], P[1]))
    return np.array([interseca(rette[(k - 1) % 4], rette[k]) for k in range(4)])


def liscia(seq, sigma):
    """seq: (N,4,2) con NaN dove non trovato. Scarta i salti, riempie i buchi, filtro gaussiano centrato."""
    N = len(seq); s = seq.copy()
    ok = ~np.isnan(s[:, 0, 0])
    for i in range(N):
        if not ok[i]:
            continue
        w = [j for j in range(max(0, i - 3), min(N, i + 4)) if ok[j] and j != i]
        if len(w) >= 3:
            med = np.median(s[w], axis=0)
            if np.abs(s[i] - med).max() > 10:
                ok[i] = False
    idx = np.arange(N)
    if ok.sum() < 2:
        sys.exit('schermo trovato in troppo pochi fotogrammi')
    for a in range(4):
        for b in range(2):
            s[:, a, b] = np.interp(idx, idx[ok], s[ok, a, b])
    if sigma <= 0:
        return s, ok
    r = int(np.ceil(sigma * 3)); k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum()
    pad = np.concatenate([np.repeat(s[:1], r, 0), s, np.repeat(s[-1:], r, 0)])
    out = np.stack([np.tensordot(k, pad[i:i + 2 * r + 1], axes=(0, 0)) for i in range(N)])
    return out, ok


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--clip', required=True); a.add_argument('--schermo', required=True); a.add_argument('--out')
    a.add_argument('--inizio', type=float, default=0.0); a.add_argument('--zona'); a.add_argument('--escludi')
    a.add_argument('--luce', type=float, default=0.88); a.add_argument('--bordo', type=float, default=2.0)
    a.add_argument('--sigma', type=float, default=1.0); a.add_argument('--mosso', type=float, default=0.5)
    a.add_argument('--taglio', type=float, default=0.2); a.add_argument('--morbido', type=float, default=0.6)
    a.add_argument('--prova', nargs=2); a.add_argument('--riduci', type=float, default=0.0); a.add_argument('--angoli-out')
    o = a.parse_args()
    zona = [int(v) for v in o.zona.split(',')] if o.zona else None
    escludi = [int(v) for v in o.escludi.split(',')] if o.escludi else None

    cap = cv2.VideoCapture(o.clip); fps = cap.get(cv2.CAP_PROP_FPS) or 24
    clip = []
    while True:
        ok, f = cap.read()
        if not ok: break
        clip.append(f)
    H, W = clip[0].shape[:2]
    # verde di riferimento: la mediana della verdezza dove è chiaramente verde, nel primo fotogramma
    g0 = verdezza(clip[0])
    if zona:
        x, y, l, aa = zona; zz = np.zeros_like(g0, bool); zz[y:y + aa, x:x + l] = True; g0 = np.where(zz, g0, 0)
    alto = float(np.percentile(g0, 99.5)); rif = float(np.median(g0[g0 > 0.5 * alto])) if alto > 15 else 120.0

    seq = np.full((len(clip), 4, 2), np.nan)
    for i, f in enumerate(clip):
        q = trova(f, rif, zona, escludi, o.taglio)
        if q is not None:
            seq[i] = q
    angoli, ok = liscia(seq, o.sigma)
    if o.angoli_out:
        import json; json.dump({'fps': fps, 'rif': rif, 'angoli': angoli.tolist()}, open(o.angoli_out, 'w'))
        if not o.out and not o.prova:
            print('angoli scritti', o.angoli_out); return
    print(f'verde {rif:.0f} · schermo trovato in {int((~np.isnan(seq[:, 0, 0])).sum())} di {len(clip)} fotogrammi, tenuti {int(ok.sum())}')

    src = cv2.VideoCapture(o.schermo); src.set(cv2.CAP_PROP_POS_MSEC, o.inizio * 1000); ultimo = None

    def sorgente(t):
        nonlocal ultimo
        while True:
            pos = src.get(cv2.CAP_PROP_POS_MSEC) / 1000
            if ultimo is not None and pos >= o.inizio + t:
                break
            ok2, f = src.read()
            if not ok2: break
            ultimo = f
        return ultimo

    scrittore = None
    if not o.prova:
        scrittore = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', f'{fps}',
                                      '-i', '-', '-i', o.clip, '-map', '0:v', '-map', '1:a?', '-c:v', 'libx264', '-crf', '15', '-preset', 'medium',
                                      '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', o.out], stdin=subprocess.PIPE)
    solo = int(o.prova[0]) if o.prova else None
    for n, img in enumerate(clip):
        s = sorgente(n / fps)
        if solo is not None and n != solo:
            continue
        q = angoli[n]
        qe = allarga(q, o.bordo)
        wt = max(np.linalg.norm(qe[1] - qe[0]), np.linalg.norm(qe[2] - qe[3]))
        ht = max(np.linalg.norm(qe[3] - qe[0]), np.linalg.norm(qe[2] - qe[1]))
        sh, sw = s.shape[:2]
        if o.riduci:
            # la registrazione copre lo schermo intero; riduci > 0 la allarga oltre il bordo verde (pixel della registrazione)
            pass
        tw, th = max(8, int(round(wt * 1.6))), max(8, int(round(ht * 1.6)))
        piccolo = cv2.resize(s, (tw, th), interpolation=cv2.INTER_AREA) if tw < sw else s
        ph, pw = piccolo.shape[:2]
        M = cv2.getPerspectiveTransform(np.float32([[0, 0], [pw, 0], [pw, ph], [0, ph]]), qe.astype(np.float32))
        cont = cv2.warpPerspective(piccolo, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
        # mosso: lunghezza pari a una parte dello spostamento del centro tra un fotogramma e l'altro
        if o.mosso > 0 and 0 < n < len(clip) - 1:
            v = (angoli[n + 1].mean(0) - angoli[n - 1].mean(0)) / 2
            L = np.linalg.norm(v) * o.mosso
            if L > 1.2:
                k = int(np.ceil(L)) | 1
                ker = np.zeros((k, k), np.float32); c = k // 2; u = v / np.linalg.norm(v)
                for t in np.linspace(-L / 2, L / 2, 4 * k):
                    ker[int(round(c + u[1] * t)), int(round(c + u[0] * t))] = 1
                cont = cv2.filter2D(cont, -1, ker / ker.sum())
        # luce dello schermo generato: le sfumature del verde passano sullo schermo montato
        g = verdezza(img)
        regione = np.zeros((H, W), np.uint8)
        cv2.fillConvexPoly(regione, np.round(allarga(q, o.bordo + 2) * 4).astype(np.int32), 255, lineType=cv2.LINE_AA, shift=2)
        reg = regione.astype(np.float32) / 255
        chiave = np.clip((g - 0.15 * rif) / (0.45 * rif), 0, 1) * reg
        if o.morbido:
            chiave = cv2.GaussianBlur(chiave, (0, 0), o.morbido)
        Gch = img[..., 1].astype(np.float32)
        dentro = chiave > 0.95
        if dentro.sum() > 50:
            medG = float(np.median(Gch[dentro]))
            luce = cv2.GaussianBlur(np.where(dentro, Gch / medG, 1.0).astype(np.float32), (0, 0), 12)
            luce = np.clip(luce, 0.82, 1.15)[..., None]
        else:
            luce = 1.0
        cont = np.clip(cont * o.luce * luce + 4, 0, 255)
        # il verde rimasto sui bordi e sulle dita si toglie
        base = img.astype(np.float32)
        lim = np.maximum(base[..., 0], base[..., 2])
        fasc = cv2.dilate(regione, np.ones((9, 9), np.uint8)) > 0
        base[..., 1] = np.where(fasc & (base[..., 1] > lim), lim + (base[..., 1] - lim) * 0.15, base[..., 1])
        al = chiave[..., None]
        out = np.clip(cont * al + base * (1 - al), 0, 255).astype(np.uint8)
        if solo is not None:
            dbg = out.copy()
            cv2.polylines(dbg, [np.round(q).astype(np.int32)], True, (0, 0, 255), 1)
            cv2.imwrite(o.prova[1], np.hstack([out, dbg]))
            print('scritto', o.prova[1], 'angoli', np.round(q, 1).tolist())
            return
        scrittore.stdin.write(out.tobytes())
    scrittore.stdin.close(); scrittore.wait()
    print('scritto', o.out)


if __name__ == '__main__':
    main()
