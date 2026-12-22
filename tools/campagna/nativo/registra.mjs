// Registra una partita vera di Desco, TV e telefoni insieme, al rallentatore: nella pagina e nel server il tempo scorre
// LENTO volte più piano (orologi, attese, animazioni CSS), lo screencast di Chromium prende i fotogrammi e la data di
// ogni fotogramma si riporta al tempo della partita. Così su un computer senza scheda grafica le animazioni vere
// dell'app escono a 60 fotogrammi al secondo. Nessuna schermata è disegnata o ritoccata.
// Si usa dai copioni in questa cartella (copioni/*.mjs): const g = await apri({ gioco, nomi, ... }).
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const REPO = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
export const LENTO = Number(process.env.LENTO) || 5;
// GIORNO=2027-01-14: le pagine si vedono come in quel giorno (dal 7 gennaio i giochi di Natale non stanno più in cima)
const AVANTI = process.env.GIORNO ? Date.parse(process.env.GIORNO + 'T20:30:00') - Date.now() : 0;

/** Stesse carte e stesse mosse a ogni giro: il caso del server parte da un numero scelto. */
export function semina(seme){
  let x = Number(seme) >>> 0 || 1; const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x; };
  globalThis.crypto.getRandomValues = (b) => { const u = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); for (let i = 0; i < u.length; i++) u[i] = r() & 255; return b; };
  Math.random = () => r() / 4294967296;
}

const dentro = ({ seme, animale, avanti = 0 }) => {
  // tempo della pagina: K volte più lento, e K cambia a comando (window.__rallenta)
  let K = 1; const dn = Date.now.bind(Date), pn = performance.now.bind(performance);
  let dr = dn(), dg = dr + avanti, pr = pn(), pg = pr;
  const gd = () => dg + (dn() - dr) / K, gp = () => pg + (pn() - pr) / K;
  window.__rallenta = (k) => { const a = gd(), b = gp(); dr = dn(); pr = pn(); dg = a; pg = b; K = k; };
  const DV = Date; window.Date = class extends DV { constructor(...a){ if (a.length) super(...a); else super(gd()); } static now(){ return gd(); } };
  performance.now = gp;
  const st = window.setTimeout.bind(window), si = window.setInterval.bind(window), ra = window.requestAnimationFrame.bind(window);
  window.setTimeout = (f, ms = 0, ...a) => st(f, ms * K, ...a); window.setInterval = (f, ms = 0, ...a) => si(f, ms * K, ...a);
  window.requestAnimationFrame = (f) => ra(() => f(gp()));
  try { localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); localStorage.setItem('desco.voce', 'no'); if (animale) localStorage.setItem('desco.animale', animale); localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', il: new Date().toISOString() })); } catch { /* niente memoria */ }
  if (seme){ let x = seme >>> 0 || 7; const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x; };
    crypto.getRandomValues = (b) => { const u = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); for (let i = 0; i < u.length; i++) u[i] = r() & 255; return b; }; Math.random = () => r() / 4294967296; }
  const W = window.WebSocket; window.WebSocket = class extends W { constructor(...a){ super(...a); if (/\/api\/tavoli\//.test(String(a[0]))) window.__tavolo = this; } };
};

export async function apri({ out, gioco, opzioni = {}, nomi, seme = 1, filma = null, scegli = true, scalaTv = 2, scalaTel = 3, tovaglia = 'verde', animali = ['orso', 'gatto', 'volpe', 'coniglio', 'gufo', 'cane'] }){
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  semina(seme);
  const srv0 = await import(join(REPO, 'services/signal/src/dev-server.js'));
  const { GAMES } = await import(join(REPO, 'games/index.js'));
  const { createMatch } = await import(join(REPO, 'packages/engine/src/match.js'));
  const pw = createRequire(join(REPO, 'x.js'))('playwright');
  const srv = await srv0.startDevServer({ port: 0 });
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
  const brTel = await pw.chromium.launch({ env, args: [`--force-device-scale-factor=${scalaTel}`, '--window-size=400,860', '--hide-scrollbars'] });
  const brTv = await pw.chromium.launch({ env, args: [`--force-device-scale-factor=${scalaTv}`, '--window-size=1600,900', '--hide-scrollbars'] });
  // l'orologio vero, e quello del server: rallenta insieme alle pagine, perché il tavolo misura le scadenze (il tempo del
  // Quiz, la mossa da sola) con Date.now
  const vero = Date.now.bind(Date), T0 = vero(); let lento = 1; Date.now = () => Math.round(T0 + oraDi(vero()) * 1000);
  // ora della partita, in secondi: il tempo reale diviso per il rallentatore in vigore in quel momento
  const tratti = [[T0, 0, 1]];
  const oraDi = (reale) => { let i = tratti.length - 1; while (i > 0 && tratti[i][0] > reale) i--; const [r, g, k] = tratti[i]; return (g + (reale - r) / k) / 1000; };
  const ora = () => oraDi(vero());
  const meta = { gioco, seme, nomi, eventi: [], schermi: {} };
  const segna = (cosa, dati = {}) => { const e = { t: +ora().toFixed(3), cosa, ...dati }; meta.eventi.push(e); console.log(e.t.toFixed(2), cosa, JSON.stringify(dati).slice(0, 200)); return e; };
  const reale = (ms) => new Promise((r) => setTimeout0(r, ms));
  const setTimeout0 = globalThis.setTimeout;
  const att = (ms) => reale(ms * lento);
  const cdps = [];
  async function pagina(tel, nome, k){
    const ctx = await (tel ? brTel : brTv).newContext({ locale: 'it-IT', reducedMotion: 'no-preference', viewport: null, ...(tel ? { hasTouch: true, userAgent: pw.devices['Pixel 7'].userAgent } : {}) });
    await ctx.addInitScript(dentro, { seme: Number(seme) * 31 + k, animale: k ? animali[k - 1] : null, avanti: AVANTI }); // il salotto va a velocità normale; il rallentatore si accende con rallenta()
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERRORE', nome, e.message));
    return p;
  }
  async function filma1(p, nome){
    const dir = join(out, nome); mkdirSync(dir, { recursive: true });
    const cdp = await p.context().newCDPSession(p); const quadri = []; let n = 0;
    cdp.on('Page.screencastFrame', (f) => {
      const file = `${String(n++).padStart(6, '0')}.jpg`; writeFileSync(join(dir, file), Buffer.from(f.data, 'base64'));
      quadri.push({ file, t: +oraDi(f.metadata.timestamp * 1000).toFixed(4) }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, everyNthFrame: 1 }); meta.schermi[nome] = quadri; return cdp;
  }
  const tv = await pagina(false, 'tv', 0), tel = [];
  const t = (code) => srv.tables.get(code);
  // il tavolo si apre dal telefono del capotavola, come nell'app
  let code;
  for (const [i, n] of nomi.entries()){
    const p = await pagina(true, `tel${i}`, i + 1); tel.push(p);
    if (i === 0){ const r = await fetch(srv.url + '/api/tavoli', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); code = (await r.json()).code; }
    await p.goto(`${srv.url}/#/t/${code}`); await p.waitForSelector('input[name="name"]'); await p.fill('input[name="name"]', n);
    await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForSelector('.salotto');
  }
  await tv.goto(`${srv.url}/#/tv/${code}`); await tv.waitForSelector('.tv-salotto');
  const manda = (i, msg) => tel[i].evaluate((m) => window.__tavolo.send(JSON.stringify(m)), msg);
  if (scegli) await manda(0, { t: 'gioco', game: gioco, options: opzioni }); await reale(900); // scegli: false → il gioco si sceglie dallo schermo
  const T = () => t(code).table;
  const g = {
    srv, tv, tel, code, T, meta, segna, att, reale, manda, ora, out,
    stato: () => T().match?.state, partita: () => createMatch(GAMES[gioco].rules, { saved: T().match }), clona: (m) => createMatch(GAMES[gioco].rules, { saved: m.snapshot() }), bot: GAMES[gioco].bot,
    posto: (nome) => T().seats.findIndex((id) => T().members.find((m) => m.id === id)?.name === nome),
    nome: (seat) => T().members.find((m) => m.id === T().seats[seat])?.name,
    telDi: (seat) => nomi.indexOf(g.nome(seat)),
    /** Accende (o spegne) il rallentatore su pagine e server. */
    async rallenta(k = LENTO){
      const adesso = vero(); tratti.push([adesso, oraDi(adesso) * 1000, k]); lento = k;
      globalThis.setTimeout = (f, ms = 0, ...a) => setTimeout0(f, ms * k, ...a);
      for (const p of [tv, ...tel]){
        const cdp = await p.context().newCDPSession(p); await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / k }); cdps.push(cdp);
        await p.evaluate((K) => window.__rallenta?.(K), k);
      }
    },
    async filma(quali){ for (const n of quali) cdps.push(await filma1(n === 'tv' ? tv : tel[+n.slice(3)], n)); },
    /** Dà il via con una mano adatta al racconto: mescola con le regole vere finché buona(stato, partita) è vero. La mano è
     *  scelta tra tante, mai disegnata: qualunque tavolo può riceverla. */
    async cerca(buona, max = 200000){
      const rules = GAMES[gioco].rules; await manda(0, { t: 'via' }); await tv.waitForSelector('.tv-tavolo'); await reale(400);
      for (let k = 1; k <= max; k++){
        const m = createMatch(rules, { seats: nomi.length, options: T().options }); if (!buona(m.state(), m)) continue;
        T().match = m.snapshot(); T().botAt = null; segna('trovata', { tentativi: k });
        await manda(0, { t: 'tovaglia', tovaglia: 'natale' }); await reale(150); await manda(0, { t: 'tovaglia', tovaglia }); await reale(500); return k;
      }
      throw new Error('nessuna mano adatta');
    },
    /** Aspetta che spariscano le scritte d'avvio («Mazzo sigillato») e fa ripartire da capo il tempo della domanda o del turno. */
    async tempoDaCapo(ms = 4200){
      await reale(ms); const a = T().auto; if (a?.ms) T().auto = { ...a, at: Date.now() + a.ms };
      await manda(0, { t: 'tovaglia', tovaglia: 'natale' }); await reale(120); await manda(0, { t: 'tovaglia', tovaglia }); await reale(200);
    },
    /** Una mossa mandata dal telefono di chi tocca (senza dito). */
    async mossa(seat, action){ const i = g.telDi(seat); segna('mossa', { nome: g.nome(seat), action }); await manda(i, { t: 'mossa', action }); },
    /** Un tocco vero sul telefono: segna il punto, così nel video il dito cade lì. */
    async tocca(i, sel, cosa = 'tocco', prima = 260){
      const l = tel[i].locator(sel).first(); const b = await l.boundingBox(); if (!b) throw new Error('non si vede: ' + sel);
      segna(cosa, { tel: i, x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), w: Math.round(b.width), h: Math.round(b.height) });
      await att(prima); await l.click({ force: true, timeout: 5000 });
    },
    async chiudi(){ await reale(400); writeFileSync(join(out, 'meta.json'), JSON.stringify(meta, null, 1)); await brTel.close().catch(() => {}); await brTv.close().catch(() => {}); console.log('fotogrammi', Object.entries(meta.schermi).map(([k, v]) => `${k}:${v.length}`).join(' ')); process.exit(0); },
  };
  return g;
}
