"""Testi da copiare in ordine di uscita, da 05-testi.md: python3 testi.py"""
import os, re
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../../docs/campagna/partyduels/05-testi.md")
s=open(D).read().split('## Attacchi di riserva')[0]
bl={}
for m in re.finditer(r'\*\*([NCV]\d) · (.+?)\*\*\n((?:> .*\n?)+)(?:\nTikTok: «(.+)»\. Copertina: «(.+)»)?',s):
    bl[m[1]]=(m[2],'\n'.join(x[2:] for x in m[3].strip().split('\n')),m[4])
ord_=[('N1','domenica 27 dicembre, 18:30 (già programmato con Buffer)','reel/N1-dopo-cena.mp4','copertine/N1-dopo-cena.jpg'),('N2','venerdì 1° gennaio, 17:30 (già programmato con Buffer)','reel/N2-che-animale-sei.mp4','copertine/N2-che-animale-sei.jpg'),('SQ3','venerdì 1° gennaio, sera'),('V2','sabato 2 gennaio, 18:30 su Instagram e Facebook (esce con Buffer; su TikTok è già uscito il 25 dicembre)','reel/V2-annuncio-usate-i-telefoni.mp4','copertine/V2-annuncio-usate-i-telefoni.jpg'),('N3','giovedì 7 gennaio, 20:30','reel/N3-la-telecronaca.mp4','copertine/N3-la-telecronaca.jpg'),('SQ4','giovedì 7 gennaio, sera'),('SQ1','venerdì 8 gennaio, mattina'),('C4','sabato 9 gennaio, 12:00','carosello-animali/ (8 immagini)',''),('N4','domenica 10 gennaio, 18:30','reel/N4-tu-che-cosa-giochi.mp4','copertine/N4-tu-che-cosa-giochi.jpg'),('N7','martedì 12 gennaio, 18:30','reel/N7-la-primiera.mp4','copertine/N7-la-primiera.jpg'),('SQ2','mercoledì 13 gennaio, sera'),('N8','giovedì 14 gennaio, 20:30','reel/N8-un-film-o-un-gioco.mp4','copertine/N8-un-film-o-un-gioco.jpg'),('C5','venerdì 15 gennaio, 13:30','carosello-primiera/ (7 immagini)',''),('SQ5','venerdì 15 gennaio, sera'),('C6','sabato 16 gennaio, 12:00','carosello-frasi/ (7 immagini)',''),('N6','domenica 17 gennaio, 18:30','reel/N6-minuti-senza-litigare.mp4','copertine/N6-minuti-senza-litigare.jpg'),('N5','martedì 19 gennaio, 18:30','reel/N5-chi-ha-preso-il-settebello.mp4','copertine/N5-chi-ha-preso-il-settebello.jpg')]
ST={'SQ1':('Da soli, adesso','Sulla terza storia metti l\'adesivo con il link.'),'SQ2':('Il tribunale delle regole','Sulla prima storia metti il sondaggio: «Vale un punto» e «Non vale niente». Sulla terza metti il link.'),'SQ3':('Chi è?','Sulla prima storia metti il quiz con quattro risposte: lupo, ape, gufo, pulcino. Quella giusta è il pulcino. Sulla terza metti la casella delle domande.'),'SQ4':('Tocca a te','Sulla prima storia metti il quiz: «Gioco il due» e «Gioco il cinque». Quella giusta è il cinque. Sulla terza metti il link.'),'SQ5':('Chi conta i punti?','Sulla prima storia metti il sondaggio: «Sempre lo stesso» e «Nessuno, si litiga». Sulla terza metti il link.')}
# Il 2/1 esce la versione senza tombola (sì di Sergio il 24/12)
bl['V2']=(bl['V2'][0],bl['V2'][1].replace('il Burraco, gli Scacchi e la tombola','il Cucù, gli Scacchi e il Quiz'),bl['V2'][2])
L='='*60
o=['TESTI DA COPIARE, IN ORDINE DI USCITA','','I file sono in questa stessa cartella. Il calendario arriva al 19 gennaio.','Per i Reel da N1 a N8 accendi l\'etichetta AI prima di pubblicare: la voce è sintetica. V2 non ha voce.','Sergio ha detto sì a tutti i pezzi.','N1, N2 e V2 escono con Buffer, V1 è già uscito il 23 dicembre: non si pubblicano a mano, se no escono due volte.','']
for r in ord_:
    k=r[0]; o+=[L]
    if k in ST:
        t,ist=ST[k]; o+=[f'{r[1].upper()} · STORIE · {k}',t,'',f'File: storie/{k}-1.jpg, {k}-2.jpg, {k}-3.jpg',ist]
        if 'link' in ist: o+=[f'Link: desco.games/?utm_source=instagram&utm_medium=storia&utm_campaign=animali-{k.lower()}']
        o+=['']
    else:
        t,c,tk=bl[k]; car=k[0]=='C'
        o+=[f'{r[1].upper()} · {"CAROSELLO" if car else "REEL"} · {k}',t,'',f'{"Cartella" if car else "Video"}: {r[2]}']+([f'Copertina: {r[3]}'] if r[3] else [])+['','--- Testo per Instagram ---',c,'']
        if tk: o+=['--- Testo per TikTok ---',tk,'']
open('/mnt/project-files/campagna/partyduels-22-12/testi-da-copiare.txt','w').write('\n'.join(o))
print(len(bl),"testi")
