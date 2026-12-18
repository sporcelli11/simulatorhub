# Pezzi grafici per il montaggio delle prove Marketing Studio: card con testo, telefono e TV con schermate vere.
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = '/tmp/claude-0/s/345929833090/scratchpad/p800.ttf'
ORO, PANNA, SCURO = (255, 200, 61), (255, 248, 234), (11, 42, 35)

def card(righe, out, misura=74, larg=None):
    """righe: lista di (testo, colore). Card scura con bordo d'oro, testo in maiuscolo."""
    f = ImageFont.truetype(F, misura)
    righe = [(t.upper(), c) for t, c in righe]
    ws = [f.getbbox(t)[2] - f.getbbox(t)[0] for t, _ in righe]
    lh = int(misura * 1.18); pad = int(misura * .55)
    W = (larg or max(ws)) + pad * 2; H = lh * len(righe) + pad * 2 - int(misura * .1)
    im = Image.new('RGBA', (W + 40, H + 40), (0, 0, 0, 0))
    om = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(om).rounded_rectangle((22, 28, W + 22, H + 28), radius=int(misura * .5), fill=(0, 0, 0, 110))
    im = Image.alpha_composite(im, om.filter(ImageFilter.GaussianBlur(10)))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((20, 20, W + 20, H + 20), radius=int(misura * .5), fill=SCURO + (240,), outline=ORO + (170,), width=max(3, misura // 18))
    for i, ((t, c), w) in enumerate(zip(righe, ws)):
        d.text((20 + (W - w) // 2, 20 + pad + i * lh - f.getbbox(t)[1] + int(misura * .02)), t, font=f, fill=c)
    im.save(out)

def telefono(src, out, w=520):
    s = Image.open(src).convert('RGB'); h = int(s.height * w / s.width)
    s = s.resize((w, h), Image.LANCZOS); b = 22; W, H = w + b * 2, h + b * 2; r = 64
    im = Image.new('RGBA', (W + 80, H + 80), (0, 0, 0, 0))
    om = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(om).rounded_rectangle((40, 52, W + 40, H + 52), radius=r, fill=(0, 0, 0, 150))
    im = Image.alpha_composite(im, om.filter(ImageFilter.GaussianBlur(18)))
    ImageDraw.Draw(im).rounded_rectangle((40, 40, W + 40, H + 40), radius=r, fill=(18, 20, 22, 255), outline=(70, 74, 78, 255), width=3)
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), radius=r - 18, fill=255)
    im.paste(s, (40 + b, 40 + b), m); im.save(out)

def tv(src, out, w=960):
    s = Image.open(src).convert('RGB'); h = int(s.height * w / s.width)
    s = s.resize((w, h), Image.LANCZOS); b = 16; W, H = w + b * 2, h + b * 2
    im = Image.new('RGBA', (W + 80, H + 110), (0, 0, 0, 0))
    om = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(om).rounded_rectangle((40, 54, W + 40, H + 54), radius=18, fill=(0, 0, 0, 150))
    im = Image.alpha_composite(im, om.filter(ImageFilter.GaussianBlur(18)))
    d = ImageDraw.Draw(im); d.rounded_rectangle((40, 40, W + 40, H + 40), radius=14, fill=(14, 15, 17, 255))
    d.rectangle((40 + W * .2, H + 40, 40 + W * .2 + 10, H + 70), fill=(14, 15, 17, 255)); d.rectangle((40 + W * .8 - 10, H + 40, 40 + W * .8, H + 70), fill=(14, 15, 17, 255))
    im.paste(s, (40 + b, 40 + b)); im.save(out)

if __name__ == '__main__':
    pass
