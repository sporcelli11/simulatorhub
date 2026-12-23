#!/usr/bin/env python3
"""Il pacchetto dei contenuti social, uno zip per canale (Instagram, Facebook, TikTok, YouTube).

    python3 tools/campagna/nativo/pacchetto.py <cartella-di-lavoro>

Prende i pezzi finiti da /mnt/project-files/campagna/{piano,partyduels}-22-12/ e mette ogni uscita in una cartella
numerata per data, con i file nel formato del canale e testo.txt. Le date e i testi vengono dal piano
(docs/campagna/piano-editoriale-22-12.md) e, per i pezzi N, C4-C6 e SQ, da testi-da-copiare.txt. Non pubblica niente.
Il calendario in PDF lo fa `calendario.mjs`, dal file calendario.json che questo script scrive.
"""
import json, os, re, shutil, subprocess, sys
import cv2, numpy as np

M = '/mnt/project-files/campagna/'
P, D, SOC = M + 'piano-22-12/', M + 'partyduels-22-12/', '/mnt/project-files/social/profili-20-12/'
OUT = os.path.abspath(sys.argv[1])
CONTO = 'Per aprire il tavolo con gli amici serve un account (dai 14 anni), per sedersi bastano un nome e un animale.'
GIORNI = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom']

# id, data, ora, tipo, titolo, file, testo, indirizzo del gioco, hashtag, titolo per YouTube, nota
R = [
 ('R1', '2026-12-23', '18:30', 'Ferma il video', 'R1-ferma-il-video', 'Ferma il video: quello che esce è il gioco di stasera. Scrivi nei commenti che cosa ti è uscito.', 'natale', '#natale #giochidicarte #famiglia', 'Ferma il video: quello che esce è il gioco di stasera', 'Dopo la pubblicazione fissalo in alto nel profilo.'),
 ('R2', '2026-12-24', '12:30', 'Quiz del capitone', 'R2-quiz-capitone', 'Che pesce è il capitone? Conta i secondi e scrivi quanti te ne sono serviti. Luca ha risposto in fretta e ha detto trota.', 'quiz', '#vigilia #quiz #famiglia', 'Che pesce è il capitone? Hai 10 secondi', ''),
 ('R3', '2026-12-25', '17:30', 'Scegli un numero', 'R3-tombola-scegli-un-numero', 'Dodici numeri, e a Marta nemmeno uno. Il tuo è uscito? Scrivi il numero nei commenti.', 'tombola', '#natale #smorfia #famiglia', 'Scegli un numero da 1 a 90. È uscito?', 'Prima di pubblicare accendi il filtro delle parole nei commenti: la Smorfia ha anche nomi volgari.'),
 ('R4', '2026-12-26', '18:30', 'Scegli un cavallo', 'R4-scegli-un-cavallo', 'In Sicilia si chiama Cavadduzzu: ognuno sceglie un cavallo e le carte lo fanno correre. Qual era il tuo?', 'cavadduzzu', '#cavadduzzu #sicilia #giochidicarte', 'Cavadduzzu: scegli un cavallo, le carte lo fanno correre', 'Non si sponsorizza. Se nei commenti si parla di denaro, nascondi il commento.'),
 ('R6', '2026-12-28', '18:30', 'Lei non lo sapeva', 'R6-cucu-lei-non-lo-sapeva', 'Tu hai visto tutte e due le carte. Marta vedeva solo la sua. Nel Cucù perde chi resta con la più bassa: sto o cambio?', 'cucu', '#cucu #giochidicarte #natale', 'Cucù: Marta ha un 3 e vuole cambiare. Tu sai perché non deve', ''),
 ('R5', '2026-12-29', '18:30', 'A Natale ha vinto Nonno', 'R5-lega-ha-vinto-nonno', 'Nonno ha vinto a Natale e lo ha raccontato a tutti. Poi è arrivata la bella. Le partite giocate per la lega entrano in classifica da sole. A chi devi ancora una rivincita?', '', '#briscola #giochidicarte #famiglia', 'A Natale ha vinto Nonno. E poi arriva la bella', 'Prima di pubblicare apri una lega sul sito con il tuo account e gioca una partita.'),
 ('R7', '2026-12-30', '18:30', 'Non rispondere al Nonno', 'R7-cucu-non-rispondere-al-nonno', 'A Bari chi è fuori può ancora parlare, e se gli rispondi gli cedi una vita. In Desco è una regola che scegliete prima del Via! Da voi chi è fuori può parlare?', 'cucu', '#cucu #bari #giochidicarte', 'Non rispondere al Nonno: il gioco del morto di Bari', ''),
 ('R8', '2026-12-31', '12:30', 'Quiz dell’uva', 'R8-quiz-uva', 'Dieci secondi per rispondere. Nonno ci sta ancora pensando. E tu, in quanti secondi?', 'quiz', '#capodanno #quiz #famiglia', 'Quanti chicchi d’uva si mangiano a Capodanno in Spagna?', ''),
 ('R9', '2027-01-03', '18:30', 'Guarda il telefono', 'R9-guarda-il-telefono', 'La TV è il tavolo. Il telefono è la tua mano. Le tue carte le vedi solo tu.', 'scopa', '#scopa #giochidicarte #serataincasa', 'Guarda il telefono. Adesso guarda la TV', ''),
 ('R10', '2027-01-05', '13:30', 'Quiz dei Re Magi', 'R10-quiz-re-magi', 'Tre doni e un intruso. Hai dieci secondi. Luca ha detto incenso.', 'quiz', '#epifania #quiz #famiglia', 'Quale di questi non è un dono dei Re Magi?', ''),
]
C = [
 ('C1', '2026-12-27', '13:30', 'Da voi come si gioca?', 'regole-di-casa', 'Ogni casa ha la sua regola, e ogni casa è sicura di avere quella giusta. In Desco si sceglie prima di cominciare. Qual è la vostra?\n\n' + CONTO, '#giochidicarte #famiglia #natale', ''),
 ('C2', '2027-01-02', '12:00', 'Quanti siete stasera?', 'quanti-siete', 'Conta le sedie e scegli il gioco. Salvalo: serve quando arrivano i cugini.', '#giochidicarte #famiglia #serataincasa', 'Non si sponsorizza.'),
 ('C3', '2027-01-04', '18:30', 'Una Briscola prima di cena', 'da-solo', 'Pochi tocchi e hai le carte in mano. Da solo si gioca senza account.\n\nSi gioca su desco.games/briscola.', '#briscola #giochidicarte', ''),
]
LEGA = 'desco.games/?utm_source=instagram&utm_medium=storia&utm_campaign=feste&utm_content=lega'
SOLO = 'desco.games/briscola?utm_source=instagram&utm_medium=storia&utm_campaign=feste&utm_content=da-solo'
S = [
 ('S10', '2026-12-23', 'sera', 'Provalo adesso, da solo', '10-da-solo', 'Metti l’adesivo «Link» con il testo «Gioca adesso».', SOLO),
 ('S1', '2026-12-24', 'mattina', 'Quiz del capitone', '01-quiz-capitone', 'Metti l’adesivo «Quiz» con quattro risposte: Un merluzzo, Un tonno, Un’anguilla, Una trota. Quella giusta è «Un’anguilla».', ''),
 ('S2', '2026-12-25', 'sera', 'Come si chiamano i numeri', '02-smorfia', 'Metti l’adesivo «Sondaggio» con tre risposte: Napoletana, Siciliana, Solo il numero.', ''),
 ('S4', '2026-12-26', 'sera', 'Per quale cavallo tifi', '04-corsa', 'Metti l’adesivo «Sondaggio» con quattro risposte: Denari, Coppe, Spade, Bastoni. Questa storia non si sponsorizza.', ''),
 ('S6', '2026-12-27', 'sera', 'La regola di casa tua', '06-regola-di-casa', 'Metti l’adesivo «Domande» con la scritta «Scrivi la regola di casa tua».', ''),
 ('S3', '2026-12-28', 'sera', 'Sto o cambio', '03-sto-o-cambio', 'Metti l’adesivo «Sondaggio» con due risposte: Sto, Cambio.', ''),
 ('S7', '2026-12-29', 'sera', 'La lega', '07-lega', 'Metti l’adesivo «Link» con il testo «Crea la tua lega». Prima apri una lega sul sito con il tuo account e gioca una partita.', LEGA),
 ('S5', '2026-12-30', 'sera', 'Chi è fuori può parlare?', '05-fantasma', 'Metti l’adesivo «Sondaggio» con due risposte: Sì, da noi sì. No, chi è fuori tace.', ''),
 ('S8', '2026-12-31', 'sera', 'Quanti chicchi', '08-uva', 'Metti l’adesivo «Quiz» con quattro risposte: Ventiquattro, Sette, Tre, Dodici. Quella giusta è «Dodici».', ''),
 ('S9', '2027-01-05', 'sera', 'Uno è di troppo', '09-magi', 'Metti l’adesivo «Quiz» con quattro risposte: Incenso, Mirra, Oro, Argento. Quella giusta è «Argento».', ''),
 ('S7b', '2027-01-06', 'mattina', 'Chi ha vinto la lega di casa?', '07-lega', 'È la stessa immagine del 29/12. Metti l’adesivo «Domande» con la scritta «Chi ha vinto la lega di casa?».', ''),
]
YT = {'N1': 'In famiglia si gioca a carte dopo cena. Mai prima', 'N2': 'Che animale sei al tavolo?', 'N3': 'La telecronaca di una mano di Scopa: Nonno contro Marta',
      'N4': 'Scopa: il settebello o due carte? Tu che cosa giochi?', 'N5': 'Chi ha preso il settebello? Guarda bene', 'N6': 'Quanti minuti passano senza litigare a Briscola?',
      'N7': 'La primiera si conta così, in trenta secondi', 'N8': 'Un film o un gioco? Quattro persone sul divano'}
MESI = {'DICEMBRE': '2026-12', 'GENNAIO': '2027-01'}


def leggi_animali():
    """I pezzi N, C4-C6 e SQ da testi-da-copiare.txt, che è la fonte dei testi approvati."""
    pezzi = []
    for b in re.split(r'={20,}\n', open(D + 'testi-da-copiare.txt', encoding='utf-8').read())[1:]:
        righe = b.strip().split('\n')
        m = re.match(r'\w+[ÌI]? (\d+)°? (\w+), ([\w:]+) · (\w+) · (\w+)', righe[0])
        g, mese, ora, tipo, idp = m.groups()
        parti = re.split(r'--- Testo per (\w+) ---\n', b)
        testi = {parti[i]: parti[i + 1].strip() for i in range(1, len(parti), 2)}
        file = (re.search(r'Video: reel/(\S+)\.mp4', b) or re.search(r'Cartella: (\S+)/', b))
        link = re.search(r'^Link: (\S+)', b, re.M)
        istr = '\n'.join(r for r in righe[2:] if r and not re.match(r'File:|Link:|Video:|Copertina:|Cartella:|---', r)) if tipo == 'STORIE' else ''
        pezzi.append(dict(id=idp, data=f'{MESI[mese]}-{int(g):02d}', ora=ora.lower(), tipo=tipo, titolo=righe[1], file=file and file[1], testi=testi,
                          istr=istr, link=link[1] if link else ''))
    return pezzi


def via_hashtag(t): return re.sub(r'\n*(?:\s*#\w+)+\s*$', '', t).strip()
def hashtag(t): return ' '.join(re.findall(r'#\w+', t))
def slug(t):
    import unicodedata
    t = unicodedata.normalize('NFD', t.replace('’', '-')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def jpg(src, dst):
    cv2.imwrite(dst, cv2.imread(src), [cv2.IMWRITE_JPEG_QUALITY, 94])


def verticale(src, dst):
    """Una tavola 4:5 dentro 9:16 per TikTok: un riquadro con gli angoli tondi sul suo colore, lontano dalle scritte dell'app."""
    W, H, w, h, x, y, r = 1080, 1920, 1000, 1250, 40, 190, 44
    im = cv2.resize(cv2.imread(src), (w, h), interpolation=cv2.INTER_AREA).astype(np.float32)
    colore = np.median(im[:, :8].reshape(-1, 3), 0) * .62
    luce = 1.18 - .36 * np.linspace(0, 1, H)[:, None, None]
    fondo = np.clip(colore * luce, 0, 255) * np.ones((H, W, 1), np.float32)
    masc = np.zeros((H, W), np.float32)
    cv2.rectangle(masc, (x + r, y), (x + w - r - 1, y + h - 1), 1, -1); cv2.rectangle(masc, (x, y + r), (x + w - 1, y + h - r - 1), 1, -1)
    for cx in (x + r, x + w - r - 1):
        for cy in (y + r, y + h - r - 1): cv2.circle(masc, (cx, cy), r, 1, -1, cv2.LINE_AA)
    ombra = cv2.GaussianBlur(np.roll(masc, 18, 0), (0, 0), 26)[..., None] * .45
    masc = cv2.GaussianBlur(masc, (3, 3), 0)[..., None]
    sopra = np.zeros_like(fondo); sopra[y:y + h, x:x + w] = im
    out = fondo * (1 - ombra) * (1 - masc) + sopra * masc
    cv2.imwrite(dst, np.clip(out + np.random.default_rng(1).uniform(-.6, .6, out.shape), 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 94])


def uscite():
    u = []
    for i, d, o, tit, f, t, l, h, yt, nota in R:
        corpo = t + (f'\n\nSi gioca su desco.games/{l}.' if l else '') + '\n\n' + CONTO
        u.append(dict(id=i, data=d, ora=o, tipo='Reel', titolo=tit, video=P + f'reel/{f}.mp4', cop=P + f'copertine/{f}.jpg', nome=f, ig=f'{corpo}\n\n{h}', tt=f'{corpo}\n\n{h}', yt=yt, nota=nota, voce=False))
    for i, d, o, tit, c, t, h, nota in C:
        n = len(os.listdir(P + 'caroselli/' + c))
        u.append(dict(id=i, data=d, ora=o, tipo='Carosello', titolo=tit, img=[P + f'caroselli/{c}/{k:02d}.png' for k in range(1, n + 1)], nome=f'{i}-{slug(tit)}', ig=f'{t}\n\n{h}', tt=f'{t}\n\n{h}', nota=nota))
    for i, d, o, tit, f, istr, l in S:
        u.append(dict(id=i, data=d, ora=o, tipo='Storia', titolo=tit, img=[P + f'storie/{f}.png'], nome=f'{i}-{slug(tit)}', istr=istr, link=l))
    for p in leggi_animali():
        base = dict(id=p['id'], data=p['data'], ora=p['ora'], titolo=p['titolo'])
        if p['tipo'] == 'REEL':
            u.append(dict(base, tipo='Reel', video=D + f"reel/{p['file']}.mp4", cop=D + f"copertine/{p['file']}.jpg", nome=p['file'], ig=p['testi']['Instagram'], tt=p['testi']['TikTok'], yt=YT[p['id']], nota='', voce=True))
        elif p['tipo'] == 'CAROSELLO':
            c = D + p['file'] + '/'
            u.append(dict(base, tipo='Carosello', img=[c + f"{p['id']}-{k}.jpg" for k in range(1, len(os.listdir(c)) + 1)], nome=f"{p['id']}-{slug(p['titolo'])}", ig=p['testi']['Instagram'], tt=p['testi']['Instagram'], nota=''))
        else:
            u.append(dict(base, tipo='Storia', img=[D + f"storie/{p['id']}-{k}.jpg" for k in (1, 2, 3)], nome=f"{p['id']}-{slug(p['titolo'])}", istr=p['istr'], link=p['link']))
    ordine = {'mattina': '10:00', 'sera': '21:30'}
    return sorted(u, key=lambda x: (x['data'], ordine.get(x['ora'], x['ora'])))


def n3_breve(dst):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '24.1', '-i', D + 'reel/N3-la-telecronaca.mp4', '-af', 'afade=t=in:d=0.12', '-c:v', 'libx264', '-crf', '17',
                    '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', dst], check=True)


PROFILI = {
 'Instagram': ('Nome: Desco · Il tuo tavolo da gioco\n\nBio:\nCarte e giochi da tavolo italiani, dal browser. La TV è il tavolo, il telefono è la tua mano. Prova subito contro il computer.\n\nLink: desco.games/ig\nTitolo del link: Gioca dal browser\nCategoria: Videogioco, oppure Sito web di giochi\n\nLe quattro immagini «evidenza» sono le copertine delle storie in evidenza.',
               ['desco-profilo-1080.png', 'instagram-evidenza-domande.png', 'instagram-evidenza-feste.png', 'instagram-evidenza-giochi.png', 'instagram-evidenza-si-comincia.png']),
 'Facebook': ('Nome della pagina: Desco\n\nPresentazione:\nCarte e giochi da tavolo italiani dal browser. La TV è il tavolo, il telefono è la tua mano.\n\nSito web: desco.games/fb\nCategoria: Videogioco, oppure Sito web di giochi',
              ['desco-profilo-1080.png', 'facebook-copertina-1640x624.png']),
 'TikTok': ('Nome: Desco\n\nBio:\nCarte e giochi italiani dal browser. La TV è il tavolo, il telefono è la mano.\n\nLink: desco.games/tt\nSe TikTok non ti lascia ancora mettere il link, usa questa bio:\nCarte e giochi italiani sulla TV, le carte sul telefono. Apri desco.games', ['desco-profilo-1080.png']),
 'YouTube': ('Nome del canale: Desco\n\nDescrizione:\nCarte e giochi da tavolo italiani dal browser. La TV è il tavolo, il telefono è la tua mano.\n\nLink: desco.games/yt', ['desco-profilo-1080.png', 'youtube-banner-2560x1440.png']),
}
AI = {'Instagram': 'Accendi l’etichetta AI prima di pubblicare: la voce è sintetica.', 'Facebook': 'Accendi l’etichetta AI prima di pubblicare: la voce è sintetica.',
      'TikTok': 'Accendi l’etichetta dei contenuti AI prima di pubblicare: la voce è sintetica.', 'YouTube': 'Nelle opzioni del video segnala il contenuto sintetico: la voce è fatta con l’AI.'}


COMUNE = """COME SI USA
Ogni cartella è un'uscita, in ordine di data: il numero, il giorno, l'ora e il pezzo. Dentro trovi i file da caricare e
testo.txt, con il testo da copiare e le cose da fare. In calendario.pdf vedi tutto insieme. In 00-profilo ci sono
l'immagine e i testi del profilo.

PRIMA DI COMINCIARE
1. Guarda e ascolta i video: l'audio è controllato con le misure, non a orecchio.
2. Prova una partita vera con la tua TV e due telefoni. Quasi tutti i post mostrano la TV come tavolo, e su una TV vera
   non l'ha ancora provata nessuno.
3. I pezzi dal 10 gennaio in poi (N4-N8, C5 e C6) aspettano il controllo legale dei testi.
"""
SUO = {
 'Instagram': "SU INSTAGRAM\nReel e caroselli si possono programmare da Meta Business Suite. Le storie si pubblicano dal telefono, perché l'adesivo si mette nell'app.\nPer ogni Reel carica copertina.jpg come copertina.",
 'Facebook': "SU FACEBOOK\nServe la pagina «Desco», collegata a Instagram in Meta Business Suite. I testi sono quelli di Instagram senza hashtag.\nSe la pagina apre più avanti, salta le uscite passate: quelle dal 7 gennaio non parlano di feste.",
 'TikTok': "SU TIKTOK\nI caroselli sono già in verticale: si caricano come foto, in ordine. Le storie qui non ci sono.\nL'11 gennaio esce un pezzo in più, solo per TikTok: il finale della telecronaca.",
 'YouTube': "SU YOUTUBE\nSono tutti Short. Ogni testo.txt ha il titolo e la descrizione. copertina.jpg è la miniatura: per caricarla il canale deve essere verificato.\nPrima del primo Short va decisa con il controllo legale la risposta a «È destinato ai bambini?», perché i video con gli animali sembrano cartoni.\nIl piano proponeva di aprire YouTube dopo il 6 gennaio. Se fai così, comincia dai pezzi dal 7 gennaio e aggiungi «A Natale ha vinto Nonno» e «Guarda il telefono», che vanno bene tutto l'anno.",
}


def scrivi(f, t): open(f, 'w', encoding='utf-8-sig', newline='\r\n').write(t.strip() + '\n')


def main():
    tutte, cal = uscite(), {}
    for canale in PROFILI:
        dc = f'{OUT}/Desco-{canale}'
        shutil.rmtree(dc, ignore_errors=True); os.makedirs(dc + '/00-profilo')
        testo, imm = PROFILI[canale]
        scrivi(dc + '/00-profilo/testo.txt', testo)
        for i in imm: shutil.copyfile(SOC + i, f'{dc}/00-profilo/{i}')
        elenco = [x for x in tutte if not (x['tipo'] == 'Storia' and canale in ('TikTok', 'YouTube')) and not (x['tipo'] == 'Carosello' and canale == 'YouTube')]
        if canale == 'TikTok':
            n3 = next(x for x in tutte if x['id'] == 'N3')
            elenco.append(dict(n3, id='N3b', data='2027-01-11', ora='18:30', titolo='L’ultima scopa', nome='N3b-l-ultima-scopa', breve=True,
                               tt='Al nonno resta una carta sola, e deve giocarla. ' + via_hashtag(n3['tt'].split('chi lo prende? ')[1]) + ' #scopa #giochidicarte #famiglia',
                               nota='È il finale della telecronaca del 7/1, da solo: serve a vedere se funziona meglio il video corto.'))
            elenco.sort(key=lambda x: (x['data'], x['ora']))
        cal[canale], insieme = [], []
        for k, x in enumerate(elenco, 1):
            import datetime
            g = datetime.date.fromisoformat(x['data'])
            quando = f"{GIORNI[g.weekday()]} {g.day}/{g.month}"
            tipo = {'Reel': {'TikTok': 'Video', 'YouTube': 'Short'}.get(canale, 'Reel'), 'Carosello': {'TikTok': 'Foto'}.get(canale, 'Carosello'), 'Storia': 'Storia'}[x['tipo']]
            ora = x['ora'].replace(':', '.')
            nome = f"{k:02d}_{g.month:02d}-{g.day:02d}_{GIORNI[g.weekday()]}_{ora}_{tipo}_{x['nome']}"
            d = f'{dc}/{nome}'; os.makedirs(d)
            note, copia, link = [], '', ''
            if x['tipo'] == 'Reel':
                if x.get('breve'): n3_breve(d + '/video.mp4')
                else: shutil.copyfile(x['video'], d + '/video.mp4')
                shutil.copyfile(x['cop'], d + '/copertina.jpg')
                copia = {'Instagram': x['ig'], 'Facebook': via_hashtag(x['ig']), 'TikTok': x['tt'], 'YouTube': x['ig']}[canale]
                if x['voce']: note.append(AI[canale])
                if x['nota'] and not (canale == 'YouTube' and x['id'] == 'R1'): note.append(x['nota'])
                if canale == 'YouTube': note.append('Alla domanda «È destinato ai bambini?» rispondi solo dopo il controllo legale: vedi LEGGIMI.')
            elif x['tipo'] == 'Carosello':
                for j, s in enumerate(x['img'], 1): (verticale if canale == 'TikTok' else jpg)(s, f'{d}/{j}.jpg')
                copia = {'Instagram': x['ig'], 'Facebook': via_hashtag(x['ig']), 'TikTok': x['tt']}[canale]
                note.append(f"Carica le {len(x['img'])} immagini in ordine, dalla 1 alla {len(x['img'])}.")
                if x['nota']: note.append(x['nota'])
            else:
                for j, s in enumerate(x['img'], 1): jpg(s, f'{d}/{j}.jpg')
                link = x['link'].replace('utm_source=instagram', f'utm_source={canale.lower()}')
                note.append(x['istr'])
                if canale == 'Facebook': note.append('Se in Facebook non trovi l’adesivo «Link», scrivi desco.games sull’immagine con lo strumento del testo.' if link else 'Se in Facebook non trovi questo adesivo, usa il sondaggio a due risposte oppure salta la storia.')
            t = f"{x['titolo'].upper()}\n{canale} · {tipo} · {quando}, {x['ora']}\n\n"
            if canale == 'YouTube': t += f"=== TITOLO DA COPIARE ===\n{x['yt']}\n\n=== DESCRIZIONE DA COPIARE ===\n{copia}\n\n"; assert len(x['yt']) <= 100
            elif copia: t += f'=== TESTO DA COPIARE ===\n{copia}\n\n'
            if link: t += f'=== LINK DA COPIARE ===\nhttps://{link}\n\n'
            if note: t += '=== DA FARE ===\n' + '\n'.join(note)
            scrivi(d + '/testo.txt', t); insieme.append(t.strip())
            os.makedirs(OUT + '/mini', exist_ok=True); mini = f"{OUT}/mini/{x['id']}.jpg"
            im = cv2.imread(x.get('cop') or x['img'][0]); cv2.imwrite(mini, cv2.resize(im, (420, 420 * im.shape[0] // im.shape[1]), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 86])
            cal[canale].append(dict(n=k, quando=quando, ora=x['ora'], tipo=tipo, titolo=x['titolo'], id=x['id'], img=mini, k=len(x.get('img', [])) or 1))
        scrivi(dc + '/LEGGIMI.txt', f'DESCO SU {canale.upper()}\n{len(elenco)} uscite, dal 23 dicembre 2026 al 19 gennaio 2027. Niente è stato pubblicato.\n\n{COMUNE}\n{SUO[canale]}')
        scrivi(dc + '/tutti-i-testi.txt', f'\n\n{"-" * 60}\n\n'.join(insieme))
        print(canale, len(elenco), subprocess.run(['du', '-sh', dc], capture_output=True, text=True).stdout.split()[0])
    json.dump(cal, open(OUT + '/calendario.json', 'w'), ensure_ascii=False, indent=1)


if __name__ == "__main__": main()
