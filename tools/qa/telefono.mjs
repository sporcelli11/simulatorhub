// QA · ogni gioco entra nel telefono? (richiesta di Sergio del 1/1/2027: «Le carte non entrano tutte… la gente abbandona
// per questo problema su tutti i giochi»). Gioca partite intere al tavolo vero (simula.mjs), tiene le situazioni più
// piene che vede il telefono di Anna (ogni fase, suo turno e turno degli altri, fine della partita) e le dà alla pagina
// vera di dist/ al posto del tavolo (il collegamento si finge nel browser). Per ogni situazione cambia lo schermo e
// misura da sé:
//   pagina     la pagina intera scorre (in su o di lato): in partita non deve succedere mai
//   scorre     una parte del tavolo o della mano scorre in verticale: qualcosa sta fuori dalla vista
//   fuori      una carta, un posto o un pulsante si vede per meno di metà (tagliato dallo schermo o dal suo riquadro)
//   tocco      un punto che si tocca non ha almeno 24×24 px liberi per il dito
//   testo      una scritta tagliata
// Gli schermi sono l'altezza che RESTA con le barre del browser e di Android in vista, non quella della scheda tecnica:
// un Galaxy S23 è 360×780, ma con l'indirizzo in alto e i tre pulsanti in basso a Desco restano circa 360×640.
// Uso (dopo npm run build): node tools/qa/telefono.mjs [--giochi a,b] [--posti 2,4] [--schermi 360x640,320x568] [--semi 6]
//      [--testo 1.3] (i testi ingranditi dal telefono) [--foto cartella] [--rapporto file.md] [--tutte] (foto anche dove va bene)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { GAMES } from '../../games/index.js';
import { CATALOG } from '../../games/catalog.js';
import { simula, postiAmmessi } from './simula.mjs';
import { misuraTelefono } from './lib-telefono.mjs';

const require = createRequire(import.meta.url);
const pw = require('playwright');
const arg = (k, d = null) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
export const SCHERMI = ['320x568', '360x512', '360x640', '375x553', '390x664', '412x732'];
const schermi = String(arg('schermi', SCHERMI.join(','))).split(',').map((s) => s.split('x').map(Number));
const giochi = arg('giochi') ? String(arg('giochi')).split(',') : CATALOG.filter((g) => g.stato === 'gioca' && GAMES[g.id]).map((g) => g.id);
const semi = Number(arg('semi', 4)), testo = Number(arg('testo', 1)), foto = arg('foto'), tutte = !!arg('tutte');
if (foto) mkdirSync(foto, { recursive: true });

/** Quanti posti provare: il minimo, uno di mezzo e il massimo (fino a 20). */
function postiDi(id){
  const a = postiAmmessi(GAMES[id].rules, 20);
  if (arg('posti')) return String(arg('posti')).split(',').map(Number).filter((n) => a.includes(n));
  return [...new Set([a[0], a[Math.floor(a.length / 2)], a[a.length - 1]])];
}
/** Le situazioni più piene di tante partite: una per fase, per turno e per tipo di mosse. */
async function situazioni(id, n){
  const piene = new Map();
  for (let k = 0; k < semi; k++){
    await simula({ gioco: id, seme: `tel-${k}`, posti: n, opzioni: {}, disturbi: false, quantePersone: 1, osserva: (st) => {
      const v = st.view; if (!v) return false;
      const tipi = [...new Set((st.legal || []).map((a) => a.type))].sort().join('+');
      const chiave = `${st.table.phase === 'fine' ? 'fine' : v.phase ?? 'gioca'}|${tipi}`;
      const testoSt = JSON.stringify({ ...st, prova: undefined }), peso = JSON.stringify({ ...v, last: null, log: null }).length + (v.hand?.length || 0) * 40;
      const gia = piene.get(chiave);
      if (!gia || peso > gia.peso) piene.set(chiave, { chiave, peso, st: testoSt, seme: k });
      return false;
    } });
  }
  return [...piene.values()];
}

const srv = await startDevServer({ port: 0 });
const browser = await pw.chromium.launch();
const esiti = [];
for (const id of giochi) for (const n of postiDi(id)){
  const casi = await situazioni(id, n);
  await Promise.all(schermi.map(async ([w, h]) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: foto ? 2 : 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce', locale: 'it-IT' });
    await ctx.addInitScript(() => { const s = { 'desco.chiave': 'qa-telefono-anna-chiave-lunga', 'desco.nome': 'Anna', 'desco.intro': '1', 'desco.aiuto.posti': '1', 'desco.aiuto.trascina': '1', 'desco.consenso': '{"v":2,"p":1,"scelta":"no","giorno":"2027-01-01"}' }; try { for (const k in s) localStorage.setItem(k, s[k]); } catch { /* about:blank */ } });
    const p = await ctx.newPage(), errori = [];
    p.on('pageerror', (e) => errori.push(e.message));
    if (testo !== 1){ const c = await ctx.newCDPSession(p); await c.send('Page.setFontSizes', { fontSizes: { standard: Math.round(16 * testo), fixed: 13 } }); }
    let adesso = casi[0].st, filo = null;
    await p.routeWebSocket(/\/api\/tavoli\//, (ws) => { filo = ws; ws.onMessage((m) => { if (m === 'ping') ws.send('pong'); else if (String(m).includes('"ciao"')) ws.send(adesso); }); });
    for (const c of casi){
      adesso = c.st; errori.length = 0;
      // la prima situazione apre la pagina, le altre arrivano come aggiornamenti del tavolo (molto più veloce)
      if (c === casi[0]){
        await p.goto(`${srv.url}/#/t/QAQAQ`);
        try { await p.waitForSelector('.tel-barra', { timeout: 15000 }); } catch { esiti.push({ id, n, w, h, caso: c.chiave, difetti: [{ tipo: 'errore', che: `la partita non si vede ${errori.join(' ')}` }] }); break; }
      } else { filo.send(adesso); await p.waitForTimeout(160); }
      await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(120);
      const difetti = (await p.evaluate(misuraTelefono)).concat(errori.map((e) => ({ tipo: 'errore', che: e })));
      // quanto si è dovuto rimpicciolire il tavolo (schermo.js): sta tutto, ma sotto .7 conviene guardare la foto
      const scala = await p.evaluate(() => Number(document.documentElement.style.getPropertyValue('--k-tavolo')) || 1);
      if (arg('misure')) console.log(`      ${w}x${h} ${c.chiave}: scala ${scala}, ${await p.evaluate(() => { const t = document.querySelector('.tel-tavolo'), m = document.querySelector('.tel-mano'); return `tavolo ${t?.scrollHeight}/${t?.clientHeight}, mano ${m?.scrollHeight}/${m?.clientHeight}, grado ${document.documentElement.dataset.stretto || 0}${[...document.querySelectorAll('.tel [data-entra]')].map((e) => `, ${e.className.split(' ')[0]} ${e.scrollHeight}/${e.clientHeight} ×${e.style.getPropertyValue('--entra') || 1}`).join('')}`; })}`);
      esiti.push({ id, n, w, h, caso: c.chiave, difetti, scala });
      if (foto && (tutte || difetti.length)) await p.screenshot({ path: `${foto}/${id}-${n}-${w}x${h}-${c.chiave.replace(/[^a-z0-9]+/gi, '_').slice(0, 60)}.png` });
    }
    await ctx.close();
  }));
  const miei = esiti.filter((e) => e.id === id && e.n === n), rotti = miei.filter((e) => e.difetti.length);
  console.log(`${rotti.length ? 'NO' : 'ok'} ${id} in ${n}: ${miei.length - rotti.length} su ${miei.length} a posto`);
  const visti = new Map();
  for (const e of rotti) for (const d of e.difetti){ const k = `${d.tipo}: ${d.che}`; if (!visti.has(k)) visti.set(k, { casi: new Set(), schermi: new Set(), max: 0, es: d.es }); const x = visti.get(k); x.casi.add(e.caso); x.schermi.add(`${e.w}x${e.h}`); x.max = Math.max(x.max, d.px || 0); }
  // quanto manca in altezza su ogni schermo (il difetto che pesa di più), in una riga
  const manca = schermi.map(([w, h]) => { const m = Math.max(0, ...rotti.filter((e) => e.w === w && e.h === h).flatMap((e) => e.difetti.filter((d) => d.tipo === 'scorre').map((d) => d.px))); return m ? `${w}x${h} ${m}px` : ''; }).filter(Boolean);
  const piccoli = schermi.map(([w, h]) => { const k = Math.min(1, ...miei.filter((e) => e.w === w && e.h === h).map((e) => e.scala ?? 1)); return k < .8 ? `${w}x${h} ${k}` : ''; }).filter(Boolean);
  if (piccoli.length) console.log(`   tavolo rimpicciolito: ${piccoli.join(' · ')}`);
  if (manca.length) console.log(`   manca in altezza: ${manca.join(' · ')}`);
  for (const [k, x] of visti) console.log(`   ${k}${x.max ? ` (fino a ${x.max})` : ''}  [${[...x.schermi].join(' ')}]  {${[...x.casi].slice(0, 3).join(' ; ')}}${x.es ? ` «${x.es}»` : ''}`);
}
await browser.close(); await srv.close?.();
const rotti = esiti.filter((e) => e.difetti.length);
console.log(`\nTotale: ${esiti.length - rotti.length} schermate a posto su ${esiti.length}`);
if (arg('rapporto')) writeFileSync(arg('rapporto'), JSON.stringify(esiti, null, 1));
process.exit(rotti.length ? 1 : 0);
