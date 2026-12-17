# Prepara le schermate catturate per le scene: python3 prepara.py <cartella di lavoro>
# Dentro la cartella: cap/ e cap1/ (cattura.mjs), cap3/ (cattura3.mjs). Scrive web/a, web/b, web/c.
import json, math, os, sys
from PIL import Image
os.chdir(sys.argv[1])
TV = (2560, 1440); TEL = (1200, 2580); TAGLIO = 1740   # sotto il TAGLIO c'è la mano: serve allo strato «misto»
def cp(src, dst, size): Image.open(src).convert('RGB').resize(size, Image.LANCZOS).save(dst, quality=93)
def misto(su, giu, dst):   # sopra il tavolo di prima, sotto la mano di dopo: la carta è partita e non è ancora arrivata
    a = Image.open(su).convert('RGB').resize(TEL, Image.LANCZOS); b = Image.open(giu).convert('RGB').resize(TEL, Image.LANCZOS)
    a.paste(b.crop((0, TAGLIO, 1200, 2580)), (0, TAGLIO)); a.save(dst, quality=93)
def facce(C, A):
    k = 0
    for i in range(4):
        im = Image.open(C + f'tel{i}-0.png').convert('RGB')
        for x in (34, 148, 262): im.crop((x * 4, int(667.2 * 4), (x + 104) * 4, int((667.2 + 176.8) * 4))).save(A + f'f{k}.jpg', quality=93); k += 1
def dorso(C, A, g):
    tv = Image.open(C + 'tv-pre1.png').convert('RGB'); r = [r for r in g['tvPrima'] if 'pila' in r['c']][0]
    tv.crop((int(r['x'] * 2) + 2, int(r['y'] * 2) + 2, int((r['x'] + r['w']) * 2) - 2, int((r['y'] + r['h']) * 2) - 2)).save(A + 'dorso.jpg', quality=95)
def arrivo(g):   # centro e angolo della carta sul tavolo della TV, dal rettangolo che la contiene
    t = [r for r in g['tvDopo'] if r['card'] == g['key']][0]
    a = min((abs(153 * math.cos(a) + 260 * math.sin(a) - t['w']) + abs(260 * math.cos(a) + 153 * math.sin(a) - t['h']), a) for a in [i / 2000 for i in range(700)])[1]
    return {'cx': t['x'] + t['w'] / 2, 'cy': t['y'] + t['h'] / 2, 'ang': round(math.degrees(a), 2)}
for d in ('web/a', 'web/b', 'web/c'): os.makedirs(d, exist_ok=True)

# a: la sequenza dimostrativa (quattro giocate di una Briscola in quattro)
C, A = 'cap/', 'web/a/'; m = json.load(open(C + 'meta.json')); G = m['giocate'][:4]
for f in ['tv-pre1', 'tv-post1', 'tv-post2', 'tv-post3', 'tv-post4']: cp(C + f + '.png', A + f + '.jpg', TV)
for g in G:
    i, n = g['chi'], g['n']
    cp(C + f'tel{i}-pre1.png', A + f'tel{i}-a.jpg', TEL); cp(C + f'tel{i}-pre{n}.png', A + f'tel{i}-b.jpg', TEL); cp(C + f'tel{i}-post{n}.png', A + f'tel{i}-c.jpg', TEL)
    misto(C + f'tel{i}-pre{n}.png', C + f'tel{i}-post{n}.png', A + f'tel{i}-m.jpg')
    Image.open(C + f'carta{n}.png').convert('RGB').save(A + f'carta{n}.jpg', quality=95)
facce(C, A); dorso(C, A, G[0])
json.dump([{'n': g['n'], 'chi': g['chi'], 'nome': g['nome'], 'tel': g['tel'], 'tv': arrivo(g)} for g in G], open(A + 'giocate.json', 'w'), indent=1)

# b: «Come si comincia» e «Le tue carte»
C, A = 'cap1/', 'web/b/'; m = json.load(open(C + 'meta.json')); g = m['giocate'][0]
for f in ['tv-codice', 'tv-pronti', 'tv-0', 'tv-pre1', 'tv-post1']: cp(C + f + '.png', A + f + '.jpg', TV)
for f in ['tel-nome-vuoto', 'tel-nome', 'tel-giochi', 'tel-via']: cp(C + f + '.png', A + f + '.jpg', TEL)
for i in range(4): cp(C + f'tel{i}-0.png', A + f'tel{i}-0.jpg', TEL)
cp(C + 'tel0-pre1.png', A + 'tel0-pre.jpg', TEL); cp(C + 'tel0-post1.png', A + 'tel0-post.jpg', TEL); misto(C + 'tel0-pre1.png', C + 'tel0-post1.png', A + 'tel0-misto.jpg')
Image.open(C + 'carta1.png').convert('RGB').save(A + 'carta1.jpg', quality=95)
facce(C, A); dorso(C, A, g)
json.dump({'tel': g['tel'], 'tv': arrivo(g)}, open(A + 'giocata.json', 'w'), indent=1)

# c: «Da lontano»
C, A = 'cap3/', 'web/c/'
for f in ['g-tavolo', 'g-invita', 'g-pronti', 'l-nome', 'l-seduto', 'l-pronto', 't0-pre1', 't1-pre1', 't0-post1', 't1-post1']: cp(C + f + '.png', A + f + '.jpg', TEL)
misto(C + 't0-pre1.png', C + 't0-post1.png', A + 't0-misto1.jpg')
Image.open(C + 'carta1.png').convert('RGB').save(A + 'carta1.jpg', quality=95)
