#!/usr/bin/env python3
"""Le leghe per il 24/12/2026: carosello L1 (8 tavole), cinque storie, copertina della raccolta «Leghe», anteprima unica e testo.
Uso: python3 leghe.py <cartella con le/ e ev/> <uscita>"""
import os, sys, cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pacchetto import verticale
from base import CONTO, TAG
TESTO = f"""Chi vince più spesso a casa vostra? Con una lega di Desco tenete una classifica solo vostra: si comincia alla Vigilia e si va avanti fino al giorno che scegliete voi.

Dal telefono apri desco.games, scendi in fondo, tocca «Leghe tra amici» e crea la lega. Poi manda il link ad amici e parenti: per entrare scrivono solo il loro nome. Quando giocate, tocca «Gioca per la lega» e a fine partita i punti vanno in classifica, se giocano almeno due persone della lega, una contro l’altra.

Salva il post, così stasera hai i passi a portata di mano.

{CONTO}"""

def main(src, out):
    os.makedirs(f'{out}/carosello/tiktok', exist_ok=True); os.makedirs(f'{out}/storie', exist_ok=True)
    J = lambda f, a, q=95: (cv2.imwrite(f, a, [cv2.IMWRITE_JPEG_QUALITY, q]), os.path.getsize(f))[1]
    S = np.full((40 + 2 * 700 + 40 + 720, 40 + 4 * 560, 3), (230, 247, 255), np.uint8)
    for i in range(1, 9):
        a = cv2.imread(f'{src}/le/{i}.png'); assert a.shape == (1350, 1080, 3); J(f'{out}/carosello/{i}.jpg', a); verticale(f'{src}/le/{i}.png', f'{out}/carosello/tiktok/{i}.jpg')
        y, x = 40 + (i - 1) // 4 * 700, 40 + (i - 1) % 4 * 560; S[y:y + 660, x:x + 528] = cv2.resize(a, (528, 660), interpolation=cv2.INTER_AREA)
    for i in range(6):
        a = cv2.imread(f'{src}/le/cop.png' if not i else f'{src}/ev/l-{i}.png'); assert a.shape == (1920, 1080, 3)
        assert J(f'{out}/storie/{i or "0-copertina"}.jpg', a, 93) < 1_000_000
        x = 40 + i * 373; S[1480:1480 + 599, x:x + 337] = cv2.resize(a, (337, 599), interpolation=cv2.INTER_AREA)
    J(f'{out}/anteprima.jpg', S[:2120], 92)
    open(f'{out}/testo.txt', 'w').write(f'L1 · LE LEGHE\n\n--- Instagram e TikTok ---\n{TESTO}\n\n{TAG}\n\n--- Facebook ---\n{TESTO}\n')

if __name__ == '__main__': main(*sys.argv[1:3])
