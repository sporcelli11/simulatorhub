#!/usr/bin/env python3
"""Mette la partita vera di Desco sullo schermo di una TV (o di un telefono) dentro una clip generata.

Le clip della campagna si generano con lo schermo acceso su un verde uniforme (docs/campagna/direzione-creativa.md):
questo script trova lo schermo, ci piega sopra la registrazione vera (tools/campagna/schermate.mjs, scena «sincro») e
scrive la clip nuova con l'audio di quella vecchia.

    python3 tools/campagna/schermo.py --clip scena.mp4 --schermo briscola-tv.webm --out scena-tv.mp4
        [--angoli "x,y x,y x,y x,y"]   angoli dello schermo nel primo fotogramma: in alto a sinistra, in alto a destra,
                                        in basso a destra, in basso a sinistra. Senza: li cerca nel verde.
        [--colore "#1aa36f"]            il verde dello schermo nella clip (di base: lo misura dentro gli angoli)
        [--segui verde|punti|no]        verde: ritrova lo schermo verde a ogni fotogramma (camera che si muove);
                                        punti: segue i dettagli intorno alla TV (schermo non più verde); no: fermo
        [--chiave]                      sostituisce solo i pixel verdi: una mano davanti allo schermo resta davanti
        [--inizio 4.5]                  secondo della registrazione da cui partire
        [--ritaglio "x,y,l,a"]          parte della registrazione da usare (per il telefono: "0,0,400,860")
        [--luce 0.9]                    luminosità dello schermo montato rispetto alla registrazione
        [--prova fotogramma.png]        scrive solo il primo fotogramma montato, per controllare gli angoli

Serve OpenCV: pip install opencv-python-headless (non è una dipendenza del progetto). Serve ffmpeg per scrivere il video.
"""
import argparse
import subprocess
import sys

import cv2
import numpy as np


def leggi_punti(testo):
    p = np.array([[float(v) for v in c.split(',')] for c in testo.split()], dtype=np.float32)
    if p.shape != (4, 2):
        sys.exit('--angoli vuole 4 punti «x,y» separati da spazi')
    return p


def ordina(p):
    """In alto a sinistra, in alto a destra, in basso a destra, in basso a sinistra."""
    p = np.asarray(p, dtype=np.float32).reshape(4, 2)
    s, d = p.sum(1), np.diff(p, axis=1).ravel()
    return np.array([p[s.argmin()], p[d.argmin()], p[s.argmax()], p[d.argmax()]], dtype=np.float32)


def hsv_di(colore_bgr):
    return cv2.cvtColor(np.uint8([[colore_bgr]]), cv2.COLOR_BGR2HSV)[0, 0].astype(int)


def maschera_verde(img, hsv_rif, tol_h=12):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    h, s, v = int(hsv_rif[0]), int(hsv_rif[1]), int(hsv_rif[2])
    basso = np.array([max(h - tol_h, 0), max(s * 0.45, 40), max(v * 0.35, 25)], dtype=np.uint8)
    alto = np.array([min(h + tol_h, 179), 255, 255], dtype=np.uint8)
    m = cv2.inRange(hsv, basso, alto)
    return cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))


def trova_schermo(img, hsv_rif):
    m = maschera_verde(img, hsv_rif)
    cont, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cont:
        return None
    c = max(cont, key=cv2.contourArea)
    if cv2.contourArea(c) < img.shape[0] * img.shape[1] * 0.004:
        return None
    hull = cv2.convexHull(c)
    for eps in (0.01, 0.02, 0.03, 0.05):
        a = cv2.approxPolyDP(hull, eps * cv2.arcLength(hull, True), True)
        if len(a) == 4:
            return ordina(a)
    return ordina(cv2.boxPoints(cv2.minAreaRect(hull)))


def colore_dentro(img, angoli):
    m = np.zeros(img.shape[:2], np.uint8)
    cv2.fillConvexPoly(m, angoli.astype(np.int32), 255)
    m = cv2.erode(m, np.ones((15, 15), np.uint8))
    return np.median(img[m > 0], axis=0)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--clip', required=True)
    a.add_argument('--schermo', required=True, help='registrazione (video) o schermata (immagine) di Desco')
    a.add_argument('--out')
    a.add_argument('--angoli')
    a.add_argument('--colore')
    a.add_argument('--segui', default='no', choices=['verde', 'punti', 'no'])
    a.add_argument('--chiave', action='store_true')
    a.add_argument('--inizio', type=float, default=0.0)
    a.add_argument('--ritaglio')
    a.add_argument('--luce', type=float, default=0.92)
    a.add_argument('--prova')
    o = a.parse_args()

    clip = cv2.VideoCapture(o.clip)
    ok, primo = clip.read()
    if not ok:
        sys.exit(f'non riesco a leggere {o.clip}')
    fps = clip.get(cv2.CAP_PROP_FPS) or 24
    H, W = primo.shape[:2]

    if o.colore:
        c = o.colore.lstrip('#')
        hsv_rif = hsv_di([int(c[4:6], 16), int(c[2:4], 16), int(c[0:2], 16)])
    else:
        hsv_rif = hsv_di([112, 163, 26])  # verde di partenza (#1aa370), poi si misura dentro lo schermo
    angoli = leggi_punti(o.angoli) if o.angoli else trova_schermo(primo, hsv_rif)
    if angoli is None:
        sys.exit('schermo verde non trovato: passa --angoli o --colore')
    angoli = ordina(angoli)
    if not o.colore:
        hsv_rif = hsv_di(colore_dentro(primo, angoli).astype(np.uint8).tolist())
    print('angoli:', ' '.join(f'{x:.0f},{y:.0f}' for x, y in angoli), '· verde HSV', hsv_rif.tolist())

    immagine = cv2.imread(o.schermo) if o.schermo.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')) else None
    sorgente = None
    if immagine is None:
        sorgente = cv2.VideoCapture(o.schermo)
        sorgente.set(cv2.CAP_PROP_POS_MSEC, o.inizio * 1000)
    rit = [int(v) for v in o.ritaglio.split(',')] if o.ritaglio else None
    ultimo = immagine

    def fotogramma_schermo(t):
        nonlocal ultimo
        if sorgente is not None:
            while True:
                pos = sorgente.get(cv2.CAP_PROP_POS_MSEC) / 1000
                if ultimo is not None and pos >= o.inizio + t:
                    break
                ok, f = sorgente.read()
                if not ok:
                    break
                ultimo = f
        f = ultimo
        if rit:
            x, y, l, h = rit
            f = f[y:y + h, x:x + l]
        return f

    lk = dict(winSize=(21, 21), maxLevel=3, criteria=(cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 30, 0.01))
    grigio_prima = cv2.cvtColor(primo, cv2.COLOR_BGR2GRAY)
    punti = None
    if o.segui == 'punti':
        zona = np.zeros((H, W), np.uint8)
        cv2.fillConvexPoly(zona, angoli.astype(np.int32), 255)
        intorno = cv2.dilate(zona, np.ones((121, 121), np.uint8)) - cv2.dilate(zona, np.ones((9, 9), np.uint8))
        punti = cv2.goodFeaturesToTrack(grigio_prima, 300, 0.01, 8, mask=intorno)

    scrittore = None
    if not o.prova:
        if not o.out:
            sys.exit('serve --out (o --prova)')
        scrittore = subprocess.Popen(
            ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', f'{fps}',
             '-i', '-', '-i', o.clip, '-map', '0:v', '-map', '1:a?', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium',
             '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', o.out],
            stdin=subprocess.PIPE)

    n, img, liscio = 0, primo, angoli.copy()
    while True:
        if n:
            ok, img = clip.read()
            if not ok:
                break
            if o.segui == 'verde':
                trovati = trova_schermo(img, hsv_rif)
                if trovati is not None and np.abs(trovati - liscio).max() < 0.08 * W:
                    liscio = 0.6 * liscio + 0.4 * trovati
                angoli = liscio
            elif o.segui == 'punti' and punti is not None and len(punti) >= 8:
                grigio = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
                nuovi, st, _ = cv2.calcOpticalFlowPyrLK(grigio_prima, grigio, punti, None, **lk)
                buoni = st.ravel() == 1
                if buoni.sum() >= 8:
                    M, _ = cv2.findHomography(punti[buoni], nuovi[buoni], cv2.RANSAC, 3.0)
                    if M is not None:
                        angoli = cv2.perspectiveTransform(angoli.reshape(-1, 1, 2), M).reshape(4, 2)
                    punti = nuovi[buoni].reshape(-1, 1, 2)
                grigio_prima = grigio

        s = fotogramma_schermo(n / fps)
        sh, sw = s.shape[:2]
        M = cv2.getPerspectiveTransform(np.float32([[0, 0], [sw, 0], [sw, sh], [0, sh]]), angoli.astype(np.float32))
        piegato = cv2.warpPerspective(s, M, (W, H), flags=cv2.INTER_AREA if sw > W / 2 else cv2.INTER_LINEAR)
        piegato = cv2.GaussianBlur(piegato, (0, 0), 0.6)
        piegato = np.clip(piegato.astype(np.float32) * o.luce + 6, 0, 255)
        m = cv2.warpPerspective(np.full((sh, sw), 255, np.uint8), M, (W, H))
        m = cv2.erode(m, np.ones((3, 3), np.uint8))
        if o.chiave:
            m = cv2.bitwise_and(m, cv2.dilate(maschera_verde(img, hsv_rif), np.ones((3, 3), np.uint8)))
        m = cv2.GaussianBlur(m, (0, 0), 1.0).astype(np.float32)[..., None] / 255
        uscita = (piegato * m + img.astype(np.float32) * (1 - m)).astype(np.uint8)
        if o.prova:
            cv2.imwrite(o.prova, uscita)
            print('scritto', o.prova)
            return
        scrittore.stdin.write(uscita.tobytes())
        n += 1
    scrittore.stdin.close()
    scrittore.wait()
    print(f'scritto {o.out}: {n} fotogrammi')


if __name__ == '__main__':
    main()
