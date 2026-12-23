// La TV aspetta con il codice QR e gli animali si siedono uno alla volta, poi tutti insieme: node copioni/sala.mjs <cartella>
// GIOCO=<id>, QUANTI=<persone al tavolo, fino a 30>. Chi arriva è un telefono vero per il tavolo: si collega e saluta come fa l'app.
// Il QR e l'indirizzo del tavolo di prova porterebbero a questo computer: nel video diventano quelli di desco.games.
import { apri } from '../registra.mjs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { WebSocket as Ws } from 'ws';
import { ANIMALI } from '../../../../packages/giocatore/src/avatar.js';
const Q = Number(process.env.QUANTI) || 30;
const NOMI = 'Marta Nonno Luca Giulia Zia Paolo Sara Nonna Teo Anna Zio Bea Piero Lia Carlo Ida Nino Rosa Ugo Mia Leo Elsa Gino Ada Dario Nina Bruno Emma Vito Olga'.split(' ');
const PRIMI = ['gatto', 'orso', 'volpe', 'coniglio'], animali = [...PRIMI, ...ANIMALI.map((a) => a.id).filter((a) => !PRIMI.includes(a))];
const g = await apri({ out: process.argv[2], gioco: process.env.GIOCO || 'tombola', nomi: ['Marta'], animali, seme: Number(process.env.SEME) || 4 });
const qr = createRequire(import.meta.url)('qrcode-generator')(0, 'M'); qr.addData('https://desco.games/'); qr.make();
await g.tv.evaluate((svg) => {
  const metti = () => { const q = document.querySelector('.tv-qr'); if (q && !q.dataset.desco){ q.innerHTML = svg; q.dataset.desco = '1'; } for (const b of document.querySelectorAll('.tv-passo b')) if (/127\.0\.0\.1/.test(b.textContent)) b.textContent = 'desco.games'; };
  metti(); new MutationObserver(metti).observe(document.body, { childList: true, subtree: true, characterData: true });
}, qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }));
await g.reale(500); await g.rallenta(); await g.filma(['tv']); await g.att(1200);
const entra = (i) => new Promise((ok) => { const w = new Ws(`${g.srv.url.replace('http', 'ws')}/api/tavoli/${g.code}/ws?role=p`, { origin: g.srv.url }); w.on('open', () => { w.send(JSON.stringify({ t: 'ciao', name: NOMI[i], key: String(i).padStart(32, 'a'), animale: animali[i % animali.length] })); g.segna('entra', { nome: NOMI[i] }); ok(w); }); w.on('message', (d) => { if (/"errore"/.test(d)) console.log(String(d)); }); w.on('error', (e) => { console.log('ERRORE', e.message); ok(); }); });
for (let i = 1; i < Q; i++){ await entra(i); await g.att(i < 4 ? 420 : i === 4 ? 1500 : 75); }
await g.att(1500); await g.tv.screenshot({ path: join(g.out, 'sala.png') });
if (process.env.VIA){ await g.manda(0, { t: 'via' }); await g.tv.waitForSelector('.tv-tavolo'); await g.att(6000); await g.tv.screenshot({ path: join(g.out, 'gioco.png') }); }
await g.chiudi();
