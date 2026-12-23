#!/usr/bin/env python3
"""Le storie in evidenza e il carosello di solo testo B0, pronti per uscire. Storie in JPG 1080 × 1920 sotto 1 MB (Facebook), una
cartella per raccolta e una «aspetta-la-prova». Uso: python3 evidenza.py <cartella con ev/ te/ insieme.png> <copertine> <uscita storie> <uscita B0>"""
import os, shutil, sys, cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pacchetto import verticale
from base import CONTO, TAG
R = [('c', '1-si-comincia', 'si-comincia', 5, {3, 4, 5}), ('g', '2-giochi', 'giochi', 5, set()), ('d', '3-domande', 'domande', 5, {5}), ('f', '4-feste', 'feste', 4, set())]
TESTO = f"""Desco è un modo per giocare sulla TV usando il telefono. Sulla TV c’è il tavolo e lo vedono tutti, sul telefono hai le tue carte e le vedi soltanto tu.

Ti servono un telefono a testa, una connessione a internet e una TV con il browser, o un computer collegato alla TV. Se la TV non c’è, il tavolo si vede sul telefono. Non devi installare niente: apri desco.games dal telefono e scegli un gioco.

Alle patatine pensi tu.

{CONTO}"""

def main(src, cop, out, b0):
    for k, d, nome, n, asp in R:
        os.makedirs(f'{out}/{d}/aspetta-la-prova' if asp else f'{out}/{d}', exist_ok=True)
        cv2.imwrite(f'{out}/{d}/0-copertina.jpg', cv2.imread(f'{cop}/instagram-{nome}-1080x1920.png'), [cv2.IMWRITE_JPEG_QUALITY, 95])
        for i in range(1, n + 1):
            a = cv2.imread(f'{src}/ev/{k}-{i}.png'); assert a.shape == (1920, 1080, 3)
            f = f"{out}/{d}/{'aspetta-la-prova/' if i in asp else ''}{i}.jpg"; cv2.imwrite(f, a, [cv2.IMWRITE_JPEG_QUALITY, 93]); assert os.path.getsize(f) < 1_000_000, f
    cv2.imwrite(f'{out}/tutte-le-storie.jpg', cv2.imread(f'{src}/insieme.png'), [cv2.IMWRITE_JPEG_QUALITY, 92])
    os.makedirs(f'{b0}/tiktok', exist_ok=True); im = []
    for i in range(1, 9):
        a = cv2.imread(f'{src}/te/{i}.png'); assert a.shape == (1350, 1080, 3)
        cv2.imwrite(f'{b0}/{i}.jpg', a, [cv2.IMWRITE_JPEG_QUALITY, 95]); verticale(f'{src}/te/{i}.png', f'{b0}/tiktok/{i}.jpg'); im.append(cv2.resize(a, (540, 675), interpolation=cv2.INTER_AREA))
    os.makedirs(f'{b0}/aspetta-la-prova', exist_ok=True); cv2.imwrite(f'{b0}/aspetta-la-prova/5.jpg', cv2.imread(f'{src}/te/5b.png'), [cv2.IMWRITE_JPEG_QUALITY, 95])  # la tavola 5 con gli amici e la TV
    S = np.full((2 * 691 + 16, 4 * 556 + 16, 3), 245, np.uint8)
    for i, a in enumerate(im): y, x = 16 + i // 4 * 691, 16 + i % 4 * 556; S[y:y + 675, x:x + 540] = a
    cv2.imwrite(f'{b0}/anteprima.jpg', S, [cv2.IMWRITE_JPEG_QUALITY, 93])
    open(f'{b0}/testo.txt', 'w').write(f'B0 · CHE COS’È DESCO, A PAROLE\n\n--- Instagram e TikTok ---\n{TESTO}\n\n{TAG}\n\n--- Facebook ---\n{TESTO}\n')

if __name__ == '__main__': main(*sys.argv[1:5])
