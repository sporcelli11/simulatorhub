// «Scegliere un gioco»: il capotavola tocca «Scegli il gioco», Briscola, «Via!» e si danno le carte. Quattro al tavolo, tocchi veri.
import { apri } from '../registra.mjs';
const g = await apri({ out: process.argv[2], gioco: 'briscola', scegli: false, nomi: ['Marta', 'Luca', 'Nonno', 'Giulia'], animali: ['gatto', 'volpe', 'orso', 'coniglio'], seme: Number(process.env.SEME) || 5 });
await g.reale(1200); await g.rallenta(); await g.filma(['tel0', 'tv']); await g.att(900);
await g.tocca(0, '[data-act="cambia-gioco"]', 'scegli'); await g.att(1300);
await g.tocca(0, '.gioco-riga[data-id="briscola"]', 'briscola'); await g.att(900);
await g.tel[0].evaluate(() => document.querySelector('.azione-schermo').scrollIntoView({ behavior: 'smooth', block: 'end' })); await g.att(900); // si scorre fino a «Via!»
await g.tocca(0, '.azione-schermo [data-act="via"]', 'via'); await g.att(6500); await g.chiudi();
