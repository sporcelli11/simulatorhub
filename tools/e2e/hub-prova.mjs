// Prova nel browser dei giri di prova (L1): per ogni gioco con «Fai un giro di prova» si apre #/prova/<id> su un
// telefono (390x844 e 360x640, con il tocco) e su un computer (1280x800, con il mouse) e si fa tutto il giro toccando
// SOLO i punti accesi dalla guida, nell'ordine. Controlla: ogni mossa ha almeno un anello, l'anello sta nello schermo
// e sotto il suo centro c'è davvero l'elemento da toccare (non il riquadro della guida); il giro arriva all'ultimo
// passo; dopo «Ricomincia», «Avanti» e «Indietro» tornano al passo 1; «Ricomincia» riporta al passo 1 con lo stesso testo; il secondo giro
// arriva in fondo come il primo; «Chiudi» porta alla scheda del gioco; nessun errore nella pagina e nessuna
// connessione a un tavolo vero; i ricordi del telefono (desco.*: cammino, tavoli, posti) restano quelli di prima
// (l'animale scelto e gli aiuti già visti possono restare: il giro li mostra davvero).
// LINGUA=en: gli stessi giri nel sito in inglese, a caccia di italiano rimasto (docs/gaming-hub/inglese.md §7).
// Uso: node tools/e2e/hub-prova.mjs [id ...]. Schermate in tools/e2e/out/prova-*.
import { createRequire } from 'node:module';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { PROVE } from '../../games/prove.js';
import { avvia } from './lib/motori.mjs';
import { raccogli, testiDi, italiani } from './lib/caccia.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;
const OUT = new URL('./out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SCHERMI = [
  { nome: 'telefono', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  { nome: 'piccolo', viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true },
  { nome: 'computer', viewport: { width: 1280, height: 800 } },
].filter((s) => !process.env.SCHERMO || process.env.SCHERMO === s.nome);   // SCHERMO=piccolo: uno solo, più in fretta
const EN = process.env.LINGUA === 'en', CASA = EN ? '/en/' : '/hub/', STATI = EN ? ['Your turn', 'Tap twice'] : ['Tocca a te', 'Tocca 2 volte'];
const giochi = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PROVE);
const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
let falliti = 0;

const leggi = (p) => p.evaluate(() => ({
  conto: document.querySelector('.guida-conto')?.textContent.replace(/Passo |Step /, '') || '',
  testo: document.querySelector('.guida-testo')?.textContent || '',
  avanti: !!document.querySelector('[data-guida="avanti"]'),
  indietro: !!document.querySelector('[data-guida="indietro"]:not([disabled])'),
  fine: !!document.querySelector('[data-guida="gioca"]'),
  stato: document.querySelector('.guida-stato')?.textContent || '',
  anelli: document.querySelectorAll('.guida-anello').length,
  // la mano disegnata della prima partita (gesti.js) non c'entra con il giro di prova: trascinava un'altra carta
  aiuto: !!document.querySelector('.gesti-aiuto'),
}));
/** L'anello numero j: centro, se sta nello schermo, e che cosa c'è sotto il centro. */
const anello = (p, j) => p.evaluate((j) => {
  const a = document.querySelectorAll('.guida-anello')[j]; if (!a) return null;
  const r = a.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const sotto = document.elementFromPoint(x, y);
  return { x, y, dentro: r.width > 8 && r.height > 8 && x > 0 && y > 0 && x < innerWidth && y < innerHeight,
    guida: !!sotto?.closest('.guida-prova'), tocco: !!sotto?.closest('[data-play],[data-act],[data-drop],button,a,input'), campo: !!sotto?.matches('input'), che: sotto ? (sotto.closest('[data-play],[data-act],[data-drop]')?.outerHTML || sotto.outerHTML).slice(0, 90) : 'niente' };
}, j);

/** Fa il giro fino all'ultimo passo toccando solo gli anelli. → i passi visti [{ conto, testo }] */
async function giro(p, dove, foto){
  const visti = []; let fermo = 0, ultimo = '', senza = 0;
  for (let k = 0; k < 400; k++){
    await p.waitForTimeout(250);
    const i = await leggi(p);
    const chiave = i.conto + i.testo;
    if (i.aiuto) throw new Error(`passo ${i.conto}: nel giro di prova compare la mano disegnata del primo trascinamento`);
    if (chiave !== ultimo){ ultimo = chiave; fermo = 0; visti.push({ conto: i.conto, testo: i.testo }); if (foto) await p.screenshot({ path: `${OUT}prova-${dove}-${String(visti.length).padStart(2, '0')}.png` }); }
    else if (++fermo > 60) throw new Error(`fermo al passo ${i.conto}: «${i.testo}» (${i.stato || 'senza stato'}, ${i.anelli} anelli)`);
    if (i.fine) return visti;
    if (i.avanti){ await p.click('[data-guida="avanti"]'); continue; }
    if (STATI.includes(i.stato)){
      if (!i.anelli){ if (++senza > 16) throw new Error(`passo ${i.conto}: tocca a te ma nessun punto acceso («${i.testo}»)`); continue; }   // il pulsante può arrivare un attimo dopo (scena in corso)
      senza = 0;
      const volte = i.stato === STATI[1] ? 2 : 1;
      for (let j = 0; j < i.anelli * volte; j++){
        const a = await anello(p, volte === 2 ? 0 : j);
        if (!a) break;                                   // la mossa è passata prima dell'ultimo tocco
        if (!a.dentro) throw new Error(`passo ${i.conto}: il punto acceso è fuori dallo schermo`);
        if (a.guida) throw new Error(`passo ${i.conto}: il riquadro della guida copre il punto da toccare`);
        if (!a.tocco) throw new Error(`passo ${i.conto}: sotto il punto acceso non c'è niente da toccare (${a.che})`);
        await p.mouse.click(a.x, a.y);
        if (a.campo){ await p.keyboard.type((await p.evaluate(() => document.querySelector('.nc-lettera')?.textContent.trim().slice(0, 1))) === 'M' ? 'Marco' : 'Bruno'); await p.evaluate(() => document.activeElement?.blur()); }   // testo libero: si scrive e si esce dal campo
        await p.waitForTimeout(380);
        if ((await leggi(p)).conto !== i.conto) break;
      }
    }
  }
  throw new Error('il giro non finisce');
}

for (const id of giochi){
  for (const s of SCHERMI){
    const dove = `${id}-${s.nome}`;
    const { nome, ...opz } = s;
    const ctx = await browser.newContext({ ...opz, ...(EN ? { locale: 'en-GB' } : {}) });
    if (EN) await raccogli(ctx);
    const p = await ctx.newPage();
    const errori = [], prese = [];
    p.on('pageerror', (e) => errori.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/status of 503/.test(m.text())) errori.push(m.text()); });   // 503: le API senza database, nel server di sviluppo
    p.on('websocket', (ws) => prese.push(ws.url()));
    try {
      await p.goto(`${srv.url}${CASA}#/gioco/${id}`);
      await p.waitForSelector('a[href="#/prova/' + id + '"]', { timeout: 8000 });
      const prima = await p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('desco.') && !/^desco\.(aiuto\.|animale$|colore$|nome$)/.test(k)).sort()));
      await p.click('a[href="#/prova/' + id + '"]');
      await p.waitForSelector('.guida-prova', { timeout: 8000 });
      const uno = await giro(p, dove, s.nome !== 'piccolo');
      // Ricomincia: passo 1, stesso testo dell'inizio
      await p.click('[data-guida="ricomincia"]'); await p.waitForTimeout(700);
      const capo = await leggi(p);
      if (capo.conto !== uno[0].conto || capo.testo !== uno[0].testo) throw new Error(`«Ricomincia» non torna all'inizio: ${capo.conto} «${capo.testo}»`);
      // Avanti e poi Indietro: si torna al passo 1
      if (capo.avanti){
        await p.click('[data-guida="avanti"]'); await p.waitForTimeout(400);
        if ((await leggi(p)).conto === capo.conto) throw new Error('«Avanti» non cambia passo');
        await p.click('[data-guida="indietro"]'); await p.waitForTimeout(500);
        const dietro = await leggi(p);
        if (dietro.conto !== capo.conto || dietro.testo !== capo.testo) throw new Error(`«Indietro» non torna al passo di prima: ${dietro.conto}`);
      }
      const due = await giro(p, dove, false);
      if (JSON.stringify(due) !== JSON.stringify(uno.slice(-due.length)) || due.length < uno.length - 1) throw new Error(`il secondo giro è diverso dal primo:\n${JSON.stringify(uno)}\n${JSON.stringify(due)}`);
      // Chiudi: alla scheda del gioco, senza guida
      await p.click('[data-guida="esci"]'); await p.waitForTimeout(500);
      if (await p.$('.guida-prova')) throw new Error('dopo «Chiudi» la guida è ancora lì');
      if (!new URL(p.url()).hash.startsWith(`#/gioco/${id}`)) throw new Error(`dopo «Chiudi» si è a ${new URL(p.url()).hash}`);
      const dopo = await p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('desco.') && !/^desco\.(aiuto\.|animale$|colore$|nome$)/.test(k)).sort()));
      if (await p.evaluate(() => localStorage.getItem('desco.aiuto.trascina'))) throw new Error('il giro di prova ha segnato come già vista la mano disegnata del primo trascinamento');
      if (dopo !== prima) throw new Error(`il giro di prova ha cambiato i ricordi del telefono:\n${prima}\n${dopo}`);
      const tavoli = prese.filter((u) => /\/t\/|tavolo|table/i.test(u));
      if (tavoli.length) throw new Error(`il giro di prova ha aperto una connessione: ${tavoli.join(', ')}`);
      if (errori.length) throw new Error(`errori nella pagina: ${errori.join(' | ')}`);
      if (EN){ const resti = italiani(await testiDi(p), ['Marco', 'Bruno', 'Anna', 'Carla']); if (resti.length) throw new Error(`italiano rimasto:\n${resti.map(([t, w]) => `  ${t} [${w}]`).join('\n')}`); }
      console.log(`ok ${dove}: ${uno.length} passi`);
    } catch (e){
      falliti++;
      await p.screenshot({ path: `${OUT}prova-${dove}-ERRORE.png` }).catch(() => {});
      console.error(`NO ${dove}: ${e.message}`);
    }
    await ctx.close().catch(() => {});
  }
}
await browser.close();
await srv.close();
if (falliti){ console.error(`${falliti} giri di prova con problemi`); process.exit(1); }
console.log('OK: giri di prova superati');
