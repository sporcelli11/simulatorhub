#!/usr/bin/env python3
"""I tre caroselli di base (B1-B3) pronti da pubblicare a mano: tavole in JPG 4:5 per Instagram e Facebook, 9:16 per TikTok,
un'anteprima per carosello e i testi. Uso: python3 base.py <cartella con b1-1.png …> <cartella d'uscita>"""
import os, sys, cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pacchetto import verticale
CONTO = 'Per aprire il tavolo con gli amici serve un account (dai 14 anni), per sedersi bastano un nome e un animale.'
TV = 'Per vedere il tavolo sulla TV serve una TV con il browser, o un computer collegato alla TV.'
TAG = '#giochidicarte #giochidatavolo #serataincasa'
B = [
    ('b1', 'b1-che-cos-e-desco', 'Che cos’è Desco', 6, f"""Desco porta i giochi di carte e da tavolo sulla TV di casa. Sulla TV c’è il tavolo, sul telefono hai le tue carte e le vedi soltanto tu.

Puoi giocare in salotto con la famiglia e gli amici, oppure da solo contro il computer. Non devi installare niente: apri desco.games dal telefono e scegli un gioco.

{TV}
{CONTO}"""),
    ('b2', 'b2-come-si-comincia', 'Come si comincia', 7, f"""Per cominciare basta il telefono. Apri desco.games, scegli un gioco e tocca «Con gli amici». Invita gli altri con il QR, collega la TV se vuoi vedere il tavolo in grande e poi tocca «Via!».

Se sei da solo, scegli «Contro il computer»: in quel caso non ti serve un account.

{TV}
{CONTO}"""),
    ('b3', 'b3-a-che-cosa-si-gioca', 'A che cosa si gioca', 7, f"""Su Desco trovi 29 giochi. Ci sono quelli di carte, come la Scopa, la Briscola e il Burraco, quelli da tavolo, come la Dama e gli Scacchi, e quelli di Natale, che restano anche dopo le feste.

Se un gioco non lo conosci, fai un giro di prova: impari le regole un passo alla volta.

Tu da quale gioco cominci? Scrivilo nei commenti. Si gioca su desco.games.

{TV}
{CONTO}"""),
]

def main(src, out):
    tutti = ['I CAROSELLI DI BASE DI DESCO', 'Su ogni canale pubblica prima B3, poi B2 e per ultimo B1: così «Che cos’è Desco» resta il più in alto. Poi fissali in alto sul profilo.', '']
    for k, d, nome, n, testo in B:
        os.makedirs(f'{out}/{d}/tiktok', exist_ok=True); im = []
        for i in range(1, n + 1):
            a = cv2.imread(f'{src}/{k}-{i}.png'); assert a.shape == (1350, 1080, 3), (k, i, a.shape)
            cv2.imwrite(f'{out}/{d}/{i}.jpg', a, [cv2.IMWRITE_JPEG_QUALITY, 95]); verticale(f'{src}/{k}-{i}.png', f'{out}/{d}/tiktok/{i}.jpg'); im.append(cv2.resize(a, (540, 675), interpolation=cv2.INTER_AREA))
        per = 4 if n > 6 else 3; righe = -(-n // per); S = np.full((righe * 691 + 16, per * 556 + 16, 3), 245, np.uint8)
        for i, a in enumerate(im): y, x = 16 + i // per * 691, 16 + i % per * 556; S[y:y + 675, x:x + 540] = a
        cv2.imwrite(f'{out}/anteprima-{d}.jpg', S, [cv2.IMWRITE_JPEG_QUALITY, 92])
        t = f'{k.upper()} · {nome.upper()}\n\n--- Instagram e TikTok ---\n{testo}\n\n{TAG}\n\n--- Facebook ---\n{testo}\n'
        open(f'{out}/{d}/testo.txt', 'w').write(t); tutti.append(t + '\n')
    open(f'{out}/testi.txt', 'w').write('\n'.join(tutti))

if __name__ == '__main__': main(*sys.argv[1:3])
