// Prove della ripresa del collegamento al tavolo (apps/hub/src/net.js) con orologio, WebSocket, fetch, finestra e
// documento finti. Voce 1 del backlog (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1): un buco di rete
// non chiude mai il tavolo; «Tavolo non trovato» solo dopo un 404 vero di GET /api/tavoli/CODICE.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const CODE = 'ABCDE';
const made = [];                  // ogni WebSocket aperto da net.js
let rete = true;                  // la rete c'è (per fetch)
let risposta = { status: 200, body: { code: CODE } };   // che cosa risponde GET /api/tavoli/CODICE quando la rete c'è
const chieste = [];               // gli indirizzi chiesti con fetch

class FakeWS {
  constructor(url){ this.url = url; this.readyState = 0; this.sent = []; made.push(this); }
  // eco: il tavolo risponde «pong» a ogni battito (risposta automatica del Durable Object)
  send(t){ this.sent.push(t); if (t === 'ping' && this.eco) queueMicrotask(() => this.readyState === 1 && this.riceve('pong')); }
  close(code){ if (this.readyState === 3) return; this.readyState = 3; this.chiusoCon = code; queueMicrotask(() => this.onclose?.({ code: code ?? 1005 })); }
  apri(){ this.readyState = 1; this.onopen?.(); }
  cade(){ this.readyState = 3; this.onclose?.({ code: 1006 }); }
  riceve(m){ this.onmessage?.({ data: typeof m === 'string' ? m : JSON.stringify(m) }); }
}
const ultimo = () => made[made.length - 1];

// finestra e documento: quanto basta per gli eventi online, offline, pageshow, pagehide, visibilitychange e resume;
// navigator.connection come Chrome su Android: il tipo di rete e le stime che cambiano di continuo
const finestra = new EventTarget(), documento = new EventTarget();
documento.visibilityState = 'visible';
const tipoRete = Object.assign(new EventTarget(), { type: 'wifi', rtt: 50 });
const salvati = {};
for (const [k, v] of Object.entries({
  WebSocket: FakeWS, location: { origin: 'https://desco.test' },
  addEventListener: finestra.addEventListener.bind(finestra), removeEventListener: finestra.removeEventListener.bind(finestra),
  document: documento, navigator: { connection: tipoRete },
  localStorage: { m: new Map(), getItem(k){ return this.m.get(k) ?? null; }, setItem(k, v){ this.m.set(k, String(v)); }, removeItem(k){ this.m.delete(k); } },
  fetch: async (url) => {
    chieste.push(url);
    if (!rete) throw new TypeError('Failed to fetch');
    const { status, body } = risposta;
    return { status, ok: status < 400, json: async () => (typeof body === 'string' ? JSON.parse(body) : body) };
  },
})){ salvati[k] = Object.getOwnPropertyDescriptor(globalThis, k); Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); }

const { connectTable, AVVISI_RETE } = await import('../../apps/hub/src/net.js');
const { TABLE_LIMITS } = await import('../../services/table/src/table.js');

/** Un tavolo collegato con l'orologio finto: lo stato del collegamento (onLink) finisce in links. */
function collega(t, extra = {}){
  made.length = 0; chieste.length = 0; rete = true; risposta = { status: 200, body: { code: CODE } };
  documento.visibilityState = 'visible'; tipoRete.type = 'wifi'; tipoRete.rtt = 50;
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  const links = [], stati = [];
  const conn = connectTable({ code: CODE, role: 'p', name: 'Anna', onState: (s) => stati.push(s), onError(){}, onLink: (s) => links.push(s), ...extra });
  t.after(() => conn.close());
  return { conn, links, stati };
}
/** Lascia correre l'orologio finto un passo alla volta, con le promesse (fetch) che si risolvono in mezzo. */
async function corri(t, ms, passo = 50){
  for (let fatto = 0; fatto < ms; fatto += passo){ t.mock.timers.tick(Math.min(passo, ms - fatto)); await giro(); }
}
const giro = async () => { for (let i = 0; i < 5; i++) await new Promise((ok) => setImmediate(ok)); };
/** Lascia correre l'orologio con ogni nuovo WebSocket che fallisce subito (il tavolo non si raggiunge). */
async function cadono(t, ms){
  const prima = made.length;
  for (let fatto = 0; fatto < ms; fatto += 50){
    for (const ws of made.slice(prima)) if (ws.readyState === 0) ws.cade();
    t.mock.timers.tick(50); await giro();
  }
  for (const ws of made.slice(prima)) if (ws.readyState === 0) ws.cade();
  await giro();
}
/** Senza rete per ms: anche fetch fallisce. */
const senzaRete = (t, ms) => { rete = false; return cadono(t, ms); };

test('rete: dopo un collegamento riuscito, un buco di 60 s non dice mai «assente»; si riprova con attese fino a 8 s', async (t) => {
  const { links } = collega(t);
  ultimo().apri();
  assert.equal(links.at(-1), 'ok');
  assert.ok(ultimo().sent.some((m) => m.includes('"t":"ciao"')), 'al collegamento ci si presenta');
  // la galleria: il collegamento cade e la rete non c'è per 60 s
  const inizio = made.length;
  ultimo().cade();
  assert.equal(links.at(-1), 'attesa', 'la barra della rete compare subito');
  const tempi = [];
  const t0 = Date.now(); let visti = made.length;
  rete = false;
  for (let fatto = 0; fatto < 60000; fatto += 50){
    t.mock.timers.tick(50); await giro();
    if (made.length > visti){ tempi.push(Date.now() - t0); visti = made.length; ultimo().cade(); await giro(); }
  }
  assert.ok(!links.includes('assente'), `mai «assente» per un buco di rete: ${links.join(' ')}`);
  assert.ok(made.length - inizio >= 10, `si riprova senza fine: ${made.length - inizio} tentativi in 60 s`);
  const attese = tempi.map((x, i) => x - (tempi[i - 1] ?? 0));
  assert.deepEqual(attese.slice(0, 5), [800, 1600, 3200, 6400, 8000], 'attesa che cresce');
  assert.ok(attese.every((a) => a <= 8000), `mai più di 8 s tra due tentativi: ${attese.join(' ')}`);
  // la rete torna: il tentativo dopo riesce, la barra sparisce e ci si ripresenta con la stessa chiave
  rete = true;
  await corri(t, 8000);
  const ws = ultimo();
  assert.equal(ws.readyState, 0, 'un tentativo nuovo è partito');
  ws.apri();
  assert.equal(links.at(-1), 'ok');
  const ciao = ws.sent.map((m) => JSON.parse(m)).find((m) => m.t === 'ciao');
  assert.equal(ciao.name, 'Anna');
  assert.equal(ciao.key, JSON.parse(made[0].sent[0]).key, 'la stessa chiave: lo stesso posto');
});

test('rete: quando torna la rete («online») si riprova subito, senza aspettare gli 8 s', async (t) => {
  const { links } = collega(t);
  ultimo().apri();
  ultimo().cade();
  await senzaRete(t, 30000);                  // ormai l'attesa è di 8 s
  const prima = made.length;
  t.mock.timers.tick(100); await giro();
  assert.equal(made.length, prima, 'nessun tentativo nei primi 100 ms dell’attesa');
  rete = true;
  finestra.dispatchEvent(new Event('online'));
  assert.equal(made.length, prima + 1, 'tentativo subito');
  ultimo().apri();
  assert.equal(links.at(-1), 'ok');
  assert.ok(!links.includes('assente'));
});

test('rete: un tentativo che resta appeso (rete ferma) si lascia dopo 10 s; con «online» se ne fa subito uno nuovo', async (t) => {
  const { links } = collega(t);
  ultimo().apri();
  rete = false;                               // rete ferma: nemmeno la GET riceve risposta
  ultimo().cade();
  await corri(t, 800);
  const appeso = ultimo();
  assert.equal(appeso.readyState, 0, 'secondo tentativo in apertura');
  await corri(t, 9900, 100);
  assert.equal(made.length, 2, 'per 10 s si aspetta il tentativo in apertura');
  await corri(t, 200, 100);
  assert.equal(appeso.readyState, 3, 'dopo 10 s il tentativo appeso si lascia');
  assert.equal(links.at(-1), 'attesa');
  await corri(t, 1600);
  assert.equal(made.length, 3, 'e se ne fa un altro');
  // la rete torna mentre un tentativo è ancora in apertura sulla rete di prima: si riparte subito
  finestra.dispatchEvent(new Event('online'));
  assert.equal(made.length, 4);
  assert.equal(made[2].readyState, 3);
  ultimo().apri();
  assert.equal(links.at(-1), 'ok');
});

test('rete: la pagina ripresa dalla cache del browser (pageshow) riprova subito; il primo pageshow no', async (t) => {
  collega(t);
  ultimo().apri();
  const ev = (persisted) => Object.assign(new Event('pageshow'), { persisted });
  finestra.dispatchEvent(ev(false));
  assert.equal(made.length, 1, 'il pageshow del caricamento non apre un altro collegamento');
  ultimo().cade();
  finestra.dispatchEvent(ev(true));
  assert.equal(made.length, 2, 'ripresa dalla cache: tentativo subito');
});

test('rete: al ritorno della pagina (visibilitychange) si riprova subito; a pagina nascosta no', async (t) => {
  collega(t);
  ultimo().apri();
  documento.visibilityState = 'hidden';
  ultimo().cade();                            // il telefono si spegne: il sistema chiude il collegamento
  await senzaRete(t, 20000);
  rete = true;
  const prima = made.length;
  documento.dispatchEvent(new Event('visibilitychange'));
  assert.equal(made.length, prima, 'pagina ancora nascosta: niente tentativo in più');
  documento.visibilityState = 'visible';
  documento.dispatchEvent(new Event('visibilitychange'));
  assert.equal(made.length, prima + 1, 'pagina di nuovo visibile: tentativo subito');
});

const STATO = { t: 'stato', table: { phase: 'partita' }, me: { id: 'g1', seat: 0 } };
/** Fa correre l'orologio finché la barra resta «ok» (al più entro ms): quanto ci ha messo. */
async function finoAllaBarra(t, links, ms = 60000){
  const t0 = Date.now();
  while (links.at(-1) === 'ok' && Date.now() - t0 < ms){ t.mock.timers.tick(100); await giro(); }
  return Date.now() - t0;
}

test('rete: un collegamento che non risponde più al battito si chiude e si riprende', async (t) => {
  const { links } = collega(t);
  const ws = ultimo(); ws.apri(); ws.riceve(STATO);
  await corri(t, 5000, 1000);
  assert.deepEqual(ws.sent.filter((m) => m === 'ping'), ['ping'], 'a pagina visibile un battito ogni 5 s');
  ws.riceve('pong');
  await corri(t, 4000, 1000);
  assert.equal(made.length, 1, 'ha risposto: resta lo stesso collegamento');
  // la galleria senza che il telefono se ne accorga: il socket sembra aperto ma nessuno risponde più
  rete = false;
  await corri(t, 1000, 1000);                // secondo battito a 5 s dalla risposta, nessuna risposta
  await corri(t, 5000, 1000);
  assert.equal(links.at(-1), 'attesa', 'collegamento muto: la barra compare');
  assert.equal(ws.readyState, 3, 'il socket muto si chiude');
  await corri(t, 1000, 100);
  assert.equal(made.length, 2, 'e si riprova');
});

// Super Shot (link-life.js, LIFE): ogni messaggio vale come segno di vita. Qui: un battito ogni 5 s e 5 s per la
// risposta, solo a pagina visibile. Prima: un battito ogni 20 s e 6 s di finestra, anche a pagina nascosta.
test('rete: a pagina visibile un collegamento muto (Wi-Fi → 4G, galleria) si nota entro 10 s; a pagina nascosta nessun battito', async (t) => {
  const { links } = collega(t);
  const ws = ultimo(); ws.apri(); ws.eco = true; ws.riceve(STATO);
  await corri(t, 30000, 100);
  assert.equal(links.at(-1), 'ok');
  const battiti = ws.sent.filter((m) => m === 'ping').length;
  assert.ok(battiti >= 5 && battiti <= 6, `un battito ogni 5 s a pagina visibile: ${battiti} in 30 s`);
  // la strada muore (il telefono passa dal Wi-Fi ai dati): il socket resta aperto, nessuna risposta, nessun evento
  ws.eco = false;
  const dt = await finoAllaBarra(t, links);
  assert.ok(dt <= 10000, `collegamento muto notato in ${dt} ms, al più 10 s (prima fino a 26 s)`);
  assert.equal(ws.readyState, 3);
  // il tentativo dopo riesce; la pagina si nasconde (schermo spento): nessun battito finché non torna
  await corri(t, 1000, 100);
  const ws2 = ultimo(); ws2.apri(); ws2.eco = true; ws2.riceve(STATO);
  documento.visibilityState = 'hidden'; documento.dispatchEvent(new Event('visibilitychange'));
  const prima = ws2.sent.length;
  await corri(t, 60000, 1000);
  assert.equal(ws2.sent.length, prima, 'a pagina nascosta nessun battito');
  assert.equal(links.at(-1), 'ok');
  documento.visibilityState = 'visible'; documento.dispatchEvent(new Event('visibilitychange'));
  assert.equal(ws2.sent.at(-1), 'ping', 'pagina di nuovo visibile: subito un battito');
});

// Super Shot (link-life.js, lateMs): un controllo che scatta con più di 2,5 s di ritardo vuol dire che la pagina stessa
// era ferma (timer sospesi dal sistema): quel giro non giudica, si manda un battito nuovo con una finestra breve.
test('rete: un controllo in ritardo (pagina ferma) non dichiara caduto il collegamento: battito nuovo e finestra breve', async (t) => {
  const { links } = collega(t);
  const ws = ultimo(); ws.apri(); ws.riceve(STATO);
  await corri(t, 5000, 100);
  assert.equal(ws.sent.at(-1), 'ping', 'battito a 5 s');
  let n = ws.sent.length;
  // la pagina resta ferma 9 s: la finestra della risposta scade con 4 s di ritardo
  t.mock.timers.tick(9000); await giro();
  assert.equal(links.at(-1), 'ok', 'un controllo in ritardo non giudica');
  assert.equal(ws.readyState, 1);
  assert.equal(ws.sent.length, n + 1, 'un battito nuovo'); assert.equal(ws.sent.at(-1), 'ping');
  ws.riceve('pong');                          // la risposta era in coda: il collegamento è vivo
  await corri(t, 4000, 100);
  assert.equal(made.length, 1); assert.equal(links.at(-1), 'ok');
  // un'altra pausa, e stavolta nessuna risposta (la strada è morta): 3 s dopo il battito nuovo il collegamento si lascia
  await corri(t, 1000, 100);
  n = ws.sent.length; rete = false;
  t.mock.timers.tick(9000); await giro();
  assert.equal(ws.sent.length, n + 1, 'battito nuovo dopo la pausa');
  await corri(t, 2900, 100);
  assert.equal(links.at(-1), 'ok');
  await corri(t, 200, 100);
  assert.equal(links.at(-1), 'attesa', 'nessuna risposta nella finestra breve: collegamento muto');
});

// Super Shot (link-life.js, netTypeChanged e SUSPECT_MS; racchetta.js, onVisible): quando cambia davvero il tipo di
// rete si controlla subito, con 4 s per la risposta; al ritorno della pagina (visibilitychange, resume) con 3 s.
test('rete: tipo di rete cambiato (Wi-Fi ↔ dati) → battito subito e 4 s; ritorno della pagina e «resume» → 3 s', async (t) => {
  const { links } = collega(t);
  const ws = ultimo(); ws.apri(); ws.riceve(STATO);
  await corri(t, 1000, 100);
  tipoRete.rtt = 300; tipoRete.dispatchEvent(new Event('change'));
  assert.equal(ws.sent.filter((m) => m === 'ping').length, 0, 'cambiano solo le stime: niente');
  rete = false;                               // la strada di prima è morta, anche per la GET
  tipoRete.type = 'cellular'; tipoRete.dispatchEvent(new Event('change'));
  assert.equal(ws.sent.at(-1), 'ping', 'tipo di rete cambiato: subito un battito');
  await corri(t, 3900, 100);
  assert.equal(links.at(-1), 'ok');
  await corri(t, 200, 100);
  assert.equal(links.at(-1), 'attesa', 'nessuna risposta in 4 s: la strada di prima è morta');
  // il collegamento nuovo; il telefono si spegne e si riaccende con la strada morta
  await corri(t, 1000, 100);
  const ws2 = ultimo(); ws2.apri(); ws2.riceve(STATO);
  documento.visibilityState = 'hidden'; documento.dispatchEvent(new Event('visibilitychange'));
  await corri(t, 30000, 1000);
  documento.visibilityState = 'visible'; documento.dispatchEvent(new Event('visibilitychange'));
  assert.equal(made.length, 2, 'a pagina nascosta nessun battito, quindi nessun giudizio');
  assert.equal(ws2.sent.at(-1), 'ping');
  await corri(t, 2900, 100);
  assert.equal(links.at(-1), 'ok');
  await corri(t, 200, 100);
  assert.equal(links.at(-1), 'attesa', 'al ritorno della pagina 3 s per la risposta (prima 6 s)');
  // pagina sospesa e ripresa da Chrome su Android («resume»): come il ritorno della pagina
  await corri(t, 1000, 100);
  const ws3 = ultimo(); ws3.apri(); ws3.riceve(STATO);
  documento.dispatchEvent(new Event('resume'));
  assert.equal(ws3.sent.at(-1), 'ping', '«resume»: subito un battito');
  ws3.riceve('pong');
  await corri(t, 4000, 100);
  assert.equal(made.length, 3, 'ha risposto: resta lo stesso collegamento');
});

// Super Shot (racchetta.js, pageGoing): la pagina che se ne va lo dice subito. Qui: il collegamento si chiude pulito
// (il tavolo vede l'uscita adesso, e l'orologio dei 60 s del capotavola parte da adesso) ma non per sempre, e la
// pagina può entrare nella cache del browser; ripresa dalla cache (pageshow persisted) si ricollega subito.
test('rete: pagehide chiude il collegamento pulito senza chiuderlo per sempre; pageshow dalla cache lo riapre', async (t) => {
  const { links } = collega(t);
  const ws = ultimo(); ws.apri(); ws.riceve(STATO);
  finestra.dispatchEvent(Object.assign(new Event('pagehide'), { persisted: true }));
  assert.equal(ws.readyState, 3, 'collegamento chiuso subito: il tavolo vede l’uscita');
  assert.equal(ws.chiusoCon, 1000, 'chiusura pulita');
  await corri(t, 30000, 1000);
  assert.equal(made.length, 1, 'pagina andata via: nessun tentativo');
  assert.ok(!links.includes('assente'));
  finestra.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  assert.equal(made.length, 2, 'ripresa dalla cache: tentativo subito');
  ultimo().apri();
  assert.equal(links.at(-1), 'ok');
  assert.equal(JSON.parse(ultimo().sent[0]).key, JSON.parse(ws.sent[0]).key, 'la stessa chiave: lo stesso posto');
  // pagehide senza cache: la pagina che torna (pageshow non dalla cache, o di nuovo visibile) riapre comunque
  finestra.dispatchEvent(Object.assign(new Event('pagehide'), { persisted: false }));
  assert.equal(ultimo().readyState, 3);
  finestra.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: false }));
  assert.equal(made.length, 3, 'pageshow dopo pagehide, anche senza cache: tentativo subito');
  ultimo().apri();
  finestra.dispatchEvent(Object.assign(new Event('pagehide'), { persisted: false }));
  documento.dispatchEvent(new Event('visibilitychange'));
  assert.equal(made.length, 4, 'pagina di nuovo visibile: tentativo subito');
  finestra.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: false }));
  assert.equal(made.length, 4, 'tentativo già in corso: il pageshow non ne apre un altro');
});

test('rete: send() a collegamento chiuso → false e un tentativo subito (al più uno al secondo); aperto → true', async (t) => {
  const { conn, links } = collega(t);
  const mossa = { t: 'mossa', action: { type: 'gioca', carta: 'B1' } };
  ultimo().apri(); ultimo().riceve(STATO);
  assert.equal(conn.send(mossa), true, 'collegamento aperto: la mossa parte');
  ultimo().riceve(STATO);
  ultimo().cade();
  await senzaRete(t, 30000);                  // ormai l'attesa è di 8 s
  // il prossimo tentativo fallisce: da qui 8 s di attesa
  const visti = made.length;
  while (made.length === visti){ t.mock.timers.tick(50); await giro(); }
  ultimo().cade(); await giro();
  rete = true;
  const n = made.length;
  t.mock.timers.tick(1000); await giro();
  assert.equal(made.length, n, 'nessun tentativo nel primo secondo dell’attesa');
  assert.equal(conn.send(mossa), false, 'collegamento chiuso: la mossa non parte');
  assert.equal(made.length, n + 1, 'un tocco vuol dire che la persona c’è: tentativo subito');
  assert.equal(conn.send(mossa), false);
  assert.equal(made.length, n + 1, 'tentativo in corso: nessun altro');
  ultimo().cade(); await giro();
  conn.send(mossa);
  assert.equal(made.length, n + 1, 'tocchi di fila: al più un tentativo al secondo');
  t.mock.timers.tick(1000); await giro();
  conn.send(mossa);
  assert.equal(made.length, n + 2);
  ultimo().apri();
  assert.equal(links.at(-1), 'ok');
});

// Il tavolo risponde sempre a un messaggio, a quel collegamento: uno stato (broadcast di durable.js e del server di
// sviluppo dopo handle() riuscito: changed è sempre vero) o un errore (handle() non riuscito). Se dopo una mossa non
// arriva niente in 4 s, il collegamento è muto.
test('rete: dopo una mossa senza nessuna risposta in 4 s il collegamento si lascia; con uno stato o un errore no', async (t) => {
  const { conn, links } = collega(t);
  const ws = ultimo(); ws.apri(); ws.riceve(STATO);
  const mossa = { t: 'mossa', action: { type: 'gioca', carta: 'B1' } };
  conn.send(mossa);
  await corri(t, 1000, 100);
  ws.riceve({ t: 'errore', code: 'turno', msg: 'Non è il tuo turno.' });
  await corri(t, 4000, 100);
  assert.equal(made.length, 1); assert.equal(links.at(-1), 'ok', 'un errore è una risposta');
  rete = false;                               // la strada muore senza che il telefono se ne accorga
  conn.send(mossa);
  await corri(t, 3900, 100);
  assert.equal(links.at(-1), 'ok');
  await corri(t, 200, 100);
  assert.equal(links.at(-1), 'attesa', 'nessuna risposta alla mossa in 4 s: collegamento muto');
  assert.equal(ws.readyState, 3);
});

test('rete: «offline» chiude il collegamento che sembra aperto e mostra subito la barra; il ritorno della pagina lo controlla', async (t) => {
  const { links } = collega(t);
  ultimo().apri();
  finestra.dispatchEvent(new Event('offline'));
  assert.equal(links.at(-1), 'attesa');
  assert.equal(made[0].readyState, 3);
  // pagina che torna visibile con un collegamento aperto: un battito subito, e senza risposta si riprende
  rete = true;
  await corri(t, 1000);
  ultimo().apri();
  assert.equal(links.at(-1), 'ok');
  const ws = ultimo();
  documento.dispatchEvent(new Event('visibilitychange'));
  assert.equal(ws.sent.at(-1), 'ping', 'al ritorno della pagina si controlla che il tavolo risponda');
  ws.riceve({ t: 'stato', table: { phase: 'partita' }, me: { id: 1 } });
  await corri(t, 7000, 1000);
  assert.equal(made.length, 2, 'ha risposto: nessun collegamento nuovo');
  assert.equal(links.at(-1), 'ok');
});

test('rete: «Tavolo non trovato» solo dopo un 404 vero di GET /api/tavoli/CODICE', async (t) => {
  // codice sbagliato: il primo collegamento non si apre, la GET risponde 404 «non-trovato» → assente, e basta tentativi
  const a = collega(t);
  risposta = { status: 404, body: { error: 'non-trovato' } };
  ultimo().cade();
  await giro();
  assert.deepEqual(chieste, [`/api/tavoli/${CODE}?role=p`], 'una GET nuova sul tavolo');
  assert.equal(a.links.at(-1), 'assente');
  const n = made.length;
  await corri(t, 30000, 1000);
  assert.equal(made.length, n, 'tavolo che non c’è: niente altri tentativi');
  a.conn.close();
});

test('rete: un 404 che non viene dal tavolo, una GET senza rete o un tavolo che c’è non dicono «assente»', async (t) => {
  for (const r of [{ status: 404, body: '"pagina non trovata"' }, { status: 503, body: {} }, { status: 200, body: { code: CODE } }, null]){
    const a = collega(t);
    if (r) risposta = r; else rete = false;
    ultimo().cade();
    await cadono(t, 40000);
    assert.ok(!a.links.includes('assente'), `${JSON.stringify(r)}: ${a.links.join(' ')}`);
    assert.ok(made.length >= 4, 'si continua a riprovare');
    a.conn.close();
    t.mock.timers.reset();
  }
});

test('rete: al rientro lo stato senza «me» aspetta la risposta al saluto (niente «Partita in corso» per un attimo)', async (t) => {
  const ordine = [];
  const { stati } = collega(t, { onError: (e) => ordine.push(`errore ${e.code}`), onState: (s) => { stati.push(s); ordine.push(s.me ? 'stato con me' : 'stato senza me'); } });
  const partita = { table: { phase: 'partita' } };
  ultimo().apri();
  ultimo().riceve({ t: 'stato', ...partita, me: null });       // il tavolo non sa ancora chi è
  assert.deepEqual(ordine, [], 'tenuto da parte');
  ultimo().riceve({ t: 'stato', ...partita, me: { id: 'g1', seat: 0 } });
  assert.deepEqual(ordine, ['stato con me'], 'arriva solo lo stato con il posto');
  ultimo().cade();
  await corri(t, 800);
  ultimo().apri();
  ultimo().riceve({ t: 'stato', ...partita, me: null });
  await corri(t, 2900, 100);
  assert.deepEqual(ordine, ['stato con me'], 'anche al rientro');
  await corri(t, 200, 100);
  assert.deepEqual(ordine, ['stato con me', 'stato senza me'], 'senza risposta in 3 s lo stato passa comunque');
  // chi arriva a partita iniziata: lo stato passa prima dell'errore, perché la pagina lo sappia già
  ordine.length = 0;
  ultimo().cade(); await corri(t, 1600);
  ultimo().apri();
  ultimo().riceve({ t: 'stato', ...partita, me: null });
  ultimo().riceve({ t: 'errore', code: 'iniziata', msg: 'La partita è già iniziata.' });
  assert.deepEqual(ordine, ['stato senza me', 'errore iniziata']);
});

test('rete: dopo close() nessun tentativo, nemmeno con «online» o il ritorno della pagina', async (t) => {
  const { conn } = collega(t);
  ultimo().apri();
  conn.close();
  await giro();
  finestra.dispatchEvent(new Event('online'));
  documento.dispatchEvent(new Event('visibilitychange'));
  await corri(t, 30000, 1000);
  assert.equal(made.length, 1);
});

// Una barra dice solo ciò che net.js sa (revisione del 05/12/2026): con la rete che funziona e il tavolo che rifiuta
// il collegamento (429 'troppe-tv' o 'troppi' del Durable Object) «Sei senza rete» sarebbe falso.
test('rete: il sito risponde e il tavolo c’è, ma il collegamento non si apre: «Connessione persa», non «senza rete»', async (t) => {
  const { links } = collega(t);
  ultimo().apri();
  ultimo().cade();
  assert.equal(links.at(-1), 'attesa', 'appena cade, prima della risposta: senza rete');
  await giro();
  assert.equal(links.at(-1), 'non-risponde', 'la GET risponde 200: la rete c’è');
  await cadono(t, 30000);
  assert.deepEqual(links, ['ok', 'attesa', 'non-risponde'], 'la barra non torna a «senza rete» a ogni tentativo');
  assert.ok(made.length >= 5, 'si continua a riprovare');
  // «offline» tra un tentativo e l'altro: subito senza rete
  finestra.dispatchEvent(new Event('offline'));
  assert.equal(links.at(-1), 'attesa');
  // la rete torna, ma la GET non riceve risposta (portale del Wi-Fi che risponde con la sua pagina): resta senza rete
  risposta = { status: 200, body: '"<html>"' };
  await cadono(t, 9000);
  assert.equal(links.at(-1), 'attesa', 'una risposta che non viene dal tavolo non dice che la rete c’è');
  assert.ok(!links.includes('assente'));
});

test('rete: la quinta TV legge «Ci sono già 4 TV», mai «Sei senza rete»; riprova ed entra quando una TV si spegne', async (t) => {
  const { links } = collega(t, { role: 'tv', name: '' });
  risposta = { status: 200, body: { code: CODE, pieno: 'troppe-tv' } };
  ultimo().cade();                            // il tavolo rifiuta il collegamento (429 'troppe-tv')
  assert.deepEqual(links, [], 'mai collegata: resta «Collegamento…» finché la GET non risponde');
  await giro();
  assert.deepEqual(links, ['troppe-tv']);
  await cadono(t, 40000);
  assert.deepEqual(links, ['troppe-tv'], 'la barra resta quella a ogni tentativo');
  assert.ok(made.length >= 6, `si continua a riprovare, un posto si può liberare: ${made.length} tentativi`);
  // una TV si spegne: al tentativo dopo si entra
  risposta = { status: 200, body: { code: CODE } };
  await corri(t, 8000);
  assert.equal(ultimo().readyState, 0);
  ultimo().apri();
  assert.equal(links.at(-1), 'ok');
  // il segno della pagina: lo stesso a ogni tentativo e nella GET, così il tavolo sostituisce il collegamento di prima
  const segni = new Set(made.map((w) => new URL(w.url).searchParams.get('schermo')));
  assert.equal(segni.size, 1, 'un solo segno per la pagina');
  const [segno] = segni;
  assert.match(segno, /^[0-9a-f]{16}$/);
  assert.ok(chieste.length >= 1 && chieste.every((u) => u === `/api/tavoli/${CODE}?role=tv&schermo=${segno}`), chieste.join(' '));
});

test('rete: il telefono in più su un tavolo pieno di collegamenti legge «Il tavolo è pieno»; dopo un collegamento riuscito la barra parte da «senza rete»', async (t) => {
  const { links } = collega(t);
  ultimo().apri();
  risposta = { status: 200, body: { code: CODE, pieno: 'troppi' } };
  ultimo().cade();
  await giro();
  assert.deepEqual(links, ['ok', 'attesa', 'troppi']);
  assert.equal(new URL(made[0].url).searchParams.get('schermo'), null, 'il telefono non manda il segno della TV');
  await cadono(t, 20000);
  assert.equal(links.at(-1), 'troppi');
});

test('rete: i testi delle barre sono brevi e dicono il limite vero delle TV', () => {
  assert.deepEqual(Object.keys(AVVISI_RETE).sort(), ['attesa', 'non-risponde', 'troppe-tv', 'troppi']);
  assert.equal(AVVISI_RETE.attesa, 'Non c’è connessione. Ci ricollegheremo appena torna.');
  assert.ok(AVVISI_RETE['troppe-tv'].includes(` ${TABLE_LIMITS.tvs} TV`), `il numero è TABLE_LIMITS.tvs: ${AVVISI_RETE['troppe-tv']}`);
  for (const testo of Object.values(AVVISI_RETE)){
    assert.ok(testo.split(/\s+/).length <= 12, `una riga breve: ${testo}`);
    assert.doesNotMatch(testo, /[!—–]|soldi|scommess|vincit/i);
  }
});

test('rete: il nome dato con nome() (un posto ripreso da un telefono prestato, backlog 11) è quello dei saluti dopo', async (t) => {
  // il telefono ricordava «Anna» (il nome di chi lo presta); ripreso il posto di Papà, ogni ricollegamento si ripresenta
  // come Papà: con il nome di prima il tavolo rinominava il posto a metà partita
  const { conn } = collega(t);
  const prima = ultimo(); prima.apri();
  const ciao = (ws) => ws.sent.filter((m) => m.includes('"t":"ciao"')).map((m) => JSON.parse(m));
  assert.equal(ciao(prima)[0].name, 'Anna');
  conn.nome('Papà');
  assert.equal(ciao(prima).length, 1, 'nome() non manda niente al tavolo');
  assert.equal(localStorage.getItem('desco.nome'), 'Papà');
  // il collegamento cade e si riprende; poi la rete va e torna
  prima.cade();
  await corri(t, 1000);
  const dopo = ultimo(); dopo.apri();
  assert.notEqual(dopo, prima);
  assert.deepEqual(ciao(dopo).map((m) => m.name), ['Papà'], 'il ricollegamento si presenta con il nome del posto');
  finestra.dispatchEvent(new Event('offline')); finestra.dispatchEvent(new Event('online'));
  ultimo().apri();
  assert.deepEqual(ciao(ultimo()).map((m) => m.name), ['Papà']);
  assert.equal(ciao(dopo)[0].key, ciao(prima)[0].key, 'la stessa chiave');
});

test.after(() => { for (const [k, d] of Object.entries(salvati)){ if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } });

// Ordine vero degli eventi al ritorno dalla cache del browser (specifica HTML): prima visibilitychange (visibile), poi
// pageshow con persisted. Il secondo non deve buttare via il collegamento aperto dal primo.
test('rete: ritorno dalla cache con visibilitychange e poi pageshow: un solo tentativo', async (t) => {
  collega(t);
  const ws = ultimo(); ws.apri(); ws.riceve(STATO);
  documento.visibilityState = 'hidden';
  documento.dispatchEvent(new Event('visibilitychange'));
  finestra.dispatchEvent(Object.assign(new Event('pagehide'), { persisted: true }));
  assert.equal(made.length, 1);
  documento.visibilityState = 'visible';
  documento.dispatchEvent(new Event('visibilitychange'));
  finestra.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  assert.equal(made.length, 2, 'un solo collegamento nuovo');
  assert.equal(ultimo().readyState, 0, 'il tentativo è ancora quello in apertura');
});

// Il tavolo che chiede alla lega (o consegna il rapporto di fine partita) può rispondere dopo mossaMs: «lega», «via» e
// «ancora» non aprono la finestra breve.
test('rete: i messaggi che aspettano una lega non contano il collegamento come morto dopo 4 s', async (t) => {
  const { links, conn } = collega(t);
  const ws = ultimo(); ws.apri(); ws.riceve(STATO);
  assert.ok(conn.send({ t: 'lega', code: 'ABCDEF' }));
  await corri(t, 4500, 500);
  assert.notEqual(links.at(-1), 'non-risponde');
  assert.equal(made.length, 1, 'nessun nuovo tentativo');
});
