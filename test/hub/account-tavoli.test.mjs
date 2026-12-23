// G26 · account e tavoli (docs/piattaforma/10-account-e-tavoli.md), la parte delle pagine: l'apertura chiede
// { modo } e capisce il 401 'serve-account'; i tavoli da soli non mostrano «Invita» né il QR; la TV si abbina con un
// codice di 4 lettere (abbina.js) e il capotavola lo scrive nel foglio «Collega la TV».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameInfo } from '../../games/catalog.js';

globalThis.location ??= { host: 'desco.example', origin: 'https://desco.example', pathname: '/', hash: '', search: '' };
const { createTableOnline, tavoloSolo } = await import('../../apps/hub/src/net.js');
const { lobbyHTML } = await import('../../apps/hub/src/salotto.js');
const { menuTavoloHTML, collegaTvHTML } = await import('../../apps/hub/src/menu-tavolo.js');
const ab = await import('../../apps/hub/src/abbina.js');
const { _imposta, tavoliConAccount, accessoAcceso } = await import('../../apps/hub/src/premi.js');

const r = { code: 'ABCDE' };
const anna = { id: 'g1', name: 'Anna', capo: true, on: true, seat: null, bot: null };
const stato = (extra = {}) => ({ table: { code: r.code, game: 'briscola', phase: 'salotto', played: 0, tv: 0, options: {}, members: [anna], ...extra.table }, me: anna, ...extra.cima });

test('aprire un tavolo: POST /api/tavoli con { modo }; 401 serve-account e 429 hanno il loro codice', async () => {
  const chiamate = [];
  const risposte = [[201, { code: 'ABCDE' }], [401, { error: 'serve-account' }], [429, { error: 'troppe-richieste' }], [503, null]];
  globalThis.fetch = async (url, o) => { chiamate.push([url, o]); const [status, d] = risposte.shift(); return { ok: status < 300, status, json: async () => { if (!d) throw new Error('vuoto'); return d; } }; };
  assert.equal(await createTableOnline('computer'), 'ABCDE');
  assert.equal(chiamate[0][0], '/api/tavoli');
  assert.equal(chiamate[0][1].method, 'POST');
  const { primo, ...corpo } = JSON.parse(chiamate[0][1].body);
  assert.deepEqual(corpo, { modo: 'computer' });
  assert.ok(primo === true || primo === undefined, 'primo: true solo sul primo tavolo della pagina (statistiche)');
  await assert.rejects(createTableOnline(), (e) => e.codice === 'serve-account');
  assert.deepEqual(JSON.parse(chiamate[1][1].body), { modo: 'amici' }, 'di base con gli amici');
  await assert.rejects(createTableOnline('amici'), (e) => e.codice === 'troppe-richieste' && /Riprova tra un minuto/.test(e.message));
  await assert.rejects(createTableOnline('amici'), (e) => !e.codice && /Non siamo riusciti ad aprire il tavolo/.test(e.message));
});

test('tavolo da soli: niente «Invita» nel tavolo, nel menu «⋯» e sulla TV; il server lo dice con table.solo: true', async () => {
  assert.equal(tavoloSolo(stato()), false);
  assert.equal(tavoloSolo(stato({ table: { solo: true } })), true, 'nella parte del tavolo');
  assert.equal(tavoloSolo(stato({ cima: { solo: true } })), false, 'solo table.solo conta');
  const g = gameInfo('briscola');
  assert.match(lobbyHTML(r, stato(), g, { modo: 'telefoni' }), /data-act="invita"/, 'con gli amici si invita');
  const solo = lobbyHTML(r, stato({ table: { solo: true } }), g, { modo: 'telefoni', contro: 'amici' });
  assert.doesNotMatch(solo, /data-act="invita"/, 'da soli no, anche se la pagina credeva «amici»');
  assert.match(menuTavoloHTML({ code: r.code, st: stato(), modo: 'telefoni', vibra: false }), /data-act="invita"/);
  assert.doesNotMatch(menuTavoloHTML({ code: r.code, st: stato({ table: { solo: true } }), modo: 'telefoni', vibra: false }), /data-act="invita"/);
  globalThis.document ??= { documentElement: {} };
  const { tvSalottoHTML } = await import('../../apps/hub/src/tv-salotto.js');
  const tv = (st) => tvSalottoHTML(r, { ...st, me: null });
  assert.match(tv(stato()), /class="tv-codice"[\s\S]*class="tv-qr" role="img"/);
  const tvSolo = tv(stato({ table: { solo: true } }));
  assert.doesNotMatch(tvSolo, /class="tv-codice"|role="img" aria-label="Codice QR/, 'niente codice né QR per entrare');
  assert.match(tvSolo, /<h1>Contro il computer<\/h1>/);
});

test('/api/stato: l\'apertura per account vale solo con gli account accesi e tavoli: «account»', () => {
  _imposta({ account: 'spenti', tavoli: 'account' });
  assert.equal(tavoliConAccount(), false);
  _imposta({ account: 'accesi', tavoli: 'liberi' });
  assert.equal(tavoliConAccount(), false);
  _imposta({ account: 'accesi', tavoli: 'account' });
  assert.equal(tavoliConAccount(), true);
  _imposta({ account: 'accesi', accessi: ['password', 'google'] });
  assert.deepEqual(['codice', 'password', 'google', 'apple'].map(accessoAcceso), [false, true, true, false]);
  _imposta({ account: 'accesi' });
  assert.deepEqual(['codice', 'password', 'google', 'apple'].map(accessoAcceso), [false, true, false, false], 'senza elenco: solo la password (G27, niente codici)');
  _imposta({ account: 'spenti' });
});

test('telefono: «Collega la TV» con quattro caselle; il messaggio al tavolo e le parole degli errori', () => {
  const h = collegaTvHTML('ABCDE');
  assert.match(h, /<h2 id="foglio-collega-titolo"[\s\S]*Collega la TV/);
  assert.match(h, /data-form="collega-tv" data-code="ABCDE"/);
  assert.match(h, /Il codice della TV/);
  // 22/12: due strade, la trasmissione prima (dove il browser sa trasmettere: «Trasmetti») e la TV con il browser
  assert.match(collegaTvHTML('ABCDE', { trasmette: true }), /Chromecast o Google TV[\s\S]*data-act="cast" data-code="ABCDE"[\s\S]*Trasmetti[\s\S]*TV con il browser/);
  assert.match(collegaTvHTML('ABCDE', { iphone: true }), /AirPlay[\s\S]*Duplica schermo/);
  // AirPlay ben visibile su iPhone e Mac (Sergio, 22/12), con il pulsante che fa di questo schermo il tavolo
  assert.match(collegaTvHTML('ABCDE', { mac: true }), /AirPlay[\s\S]*Duplica schermo[\s\S]*data-act="specchio" data-code="ABCDE"[\s\S]*TV con il browser/);
  assert.doesNotMatch(collegaTvHTML('ABCDE', { trasmette: true }), /AirPlay/);
  assert.match(h, /href="#\/sulla-tv"/);
  assert.equal((h.match(/class="casella/g) || []).length, 4);
  assert.match(h, /maxlength="4"/);
  assert.match(h, /data-act="cast" data-code="ABCDE"/, 'la strada di prima resta (Chromecast, AirPlay)');
  const mandati = [];
  ab.collegaTv((m) => mandati.push(m), 'mrtv');
  assert.deepEqual(mandati, [{ t: 'collega-tv', schermo: 'MRTV' }]);
  // i codici del server (services/table/src/table.js, «collega-tv»): le sue parole prima, le nostre se mancano
  assert.deepEqual([...ab.CODICI_COLLEGA].sort(), ['capotavola', 'tv-assente', 'tv-codice', 'tv-non-risponde', 'tv-online', 'tv-tentativi']);
  assert.equal(ab.testoErroreCollega({ code: 'tv-codice', msg: 'Dal server.' }), 'Dal server.');
  assert.match(ab.testoErroreCollega({ code: 'tv-codice' }), /sbagliato o è scaduto/);
  assert.match(ab.testoErroreCollega({}), /Riprova/);
  for (const t of Object.values(ab.ERRORI_COLLEGA)) assert.doesNotMatch(t, /\u2014/, 'niente trattino lungo');
  assert.ok(ab.CODICE_TV_RE.test('MRTV') && !ab.CODICE_TV_RE.test('MRT') && !ab.CODICE_TV_RE.test('ABCDE'));
});

/** Un WebSocket finto: tiene gli ultimi aperti, la prova manda i messaggi e chiude. */
class WsFinto {
  static aperti = [];
  constructor(url){ this.url = url; WsFinto.aperti.push(this); }
  close(){ this.chiuso = true; }
}
const attendi = () => new Promise((ok) => setTimeout(ok, 0));

test('TV: il codice di 4 lettere, il QR verso #/collega, poi il tavolo al «vai»; scaduto o rifiutato, un codice nuovo', async () => {
  const vai = [], risposte = [[201, { codice: 'MRTV', scadeTra: 600 }], [201, { codice: 'QZBK', scadeTra: 600 }]];
  let adesso = 1000, disegni = 0;
  ab.avviaAbbina({ ridisegna: () => disegni++, vai: (h) => vai.push(h), WebSocket: WsFinto, adesso: () => adesso,
    fetch: async (url, o) => { assert.equal(url, '/api/schermi'); assert.equal(o.method, 'POST'); const [status, d] = risposte.shift(); return { ok: status < 300, status, json: async () => d }; } });
  assert.match(ab.abbinaHTML(), /tv-codice-abbina attesa/, 'prima del codice, l\'attesa');
  await attendi(); await attendi();
  assert.equal(ab._abbina().codice, 'MRTV');
  assert.ok(disegni > 0);
  const h = ab.abbinaHTML();
  assert.match(h, /<p class="tv-codice tv-codice-abbina" aria-hidden="true">MRTV<\/p>/);
  assert.match(h, /Codice della TV: M R T V/);
  assert.match(h, /Inquadra il QR con la fotocamera del telefono\./);
  assert.match(h, /Oppure, al tavolo sul telefono, tocca «Collega la TV» e scrivi questo codice\./);
  assert.match(h, /aria-label="Codice QR per collegare la TV"><svg/);
  assert.match(h, /data-form="codice-tv"[\s\S]*Hai il codice del tavolo\?/, 'il codice del tavolo resta, piccolo');
  assert.equal(ab._abbina().scade, adesso + 600_000, 'scadeTra della POST: secondi');
  const ws = WsFinto.aperti.at(-1);
  assert.match(ws.url, /^wss:\/\/desco\.example\/api\/schermi\/MRTV\/ws\?schermo=[0-9a-f]{16}$/, 'con il segno della pagina');
  ws.onmessage({ data: JSON.stringify({ t: 'attesa', codice: 'MRTV', scadeTra: 500_000 }) });
  assert.equal(ab._abbina().scade, adesso + 500_000, 'scadeTra dell\'attesa: millisecondi, vale il server');
  // un messaggio qualunque non fa niente; «vai» con un codice di tavolo sì
  ws.onmessage({ data: '{"t":"vai","tavolo":"io"}' });
  assert.deepEqual(vai, []);
  // il collegamento cade dopo la scadenza: un codice nuovo
  adesso += 600_000 + 1;
  ws.onclose();
  await attendi(); await attendi();
  assert.equal(ab._abbina().codice, 'QZBK');
  WsFinto.aperti.at(-1).onmessage({ data: JSON.stringify({ t: 'vai', tavolo: 'ABCDE' }) });
  assert.deepEqual(vai, ['#/tv/ABCDE']);
  assert.equal(ab._abbina().attivo, false, 'passata al tavolo, la pagina non chiede più codici');
});

test('TV: il codice non c\'è più (404, il collegamento si chiude senza «attesa»): dopo due riprove un codice nuovo', async () => {
  const risposte = [[201, { codice: 'MRTV', scadeTra: 600 }], [201, { codice: 'QZBK', scadeTra: 600 }]];
  WsFinto.aperti.length = 0;
  const timer = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms) => timer(fn, ms > 5000 ? ms : 0);   // le riprove subito, la scadenza no
  try {
    ab.avviaAbbina({ ridisegna: () => {}, vai: () => {}, WebSocket: WsFinto, fetch: async () => { const [status, d] = risposte.shift(); return { ok: true, status, json: async () => d }; } });
    await attendi(); await attendi();
    WsFinto.aperti.at(-1).onclose();
    await attendi();
    assert.equal(WsFinto.aperti.length, 2, 'una prova di nuovo con lo stesso codice');
    assert.equal(ab._abbina().codice, 'MRTV');
    WsFinto.aperti.at(-1).onclose();
    await attendi();
    assert.equal(WsFinto.aperti.length, 3);
    WsFinto.aperti.at(-1).onclose();   // la terza volta senza «attesa»: il codice è perso
    await attendi(); await attendi(); await attendi();
    assert.equal(ab._abbina().codice, 'QZBK');
  } finally { globalThis.setTimeout = timer; ab.fermaAbbina(); }
});

test('TV: l\'abbinamento spento sul server (503 schermi-spenti): la TV fa come prima', async () => {
  let ripiego = 0;
  ab.avviaAbbina({ ridisegna: () => {}, vai: () => {}, ripiego: () => ripiego++, WebSocket: WsFinto,
    fetch: async () => ({ ok: false, status: 503, json: async () => ({ error: 'schermi-spenti' }) }) });
  await attendi(); await attendi();
  assert.equal(ripiego, 1);
  assert.equal(ab._abbina().attivo, false);
});

test('TV: il server rifiuta (troppi codici) o non risponde: lo dice e riprova da sola', async () => {
  ab.avviaAbbina({ ridisegna: () => {}, vai: () => {}, WebSocket: WsFinto, fetch: async () => ({ ok: false, status: 429, json: async () => ({}) }) });
  await attendi(); await attendi();
  assert.match(ab.abbinaHTML(), /Hai chiesto troppi codici di fila\. Riproveremo tra un minuto\./);
  ab.avviaAbbina({ ridisegna: () => {}, vai: () => {}, WebSocket: WsFinto, fetch: async () => { throw new TypeError('rete'); } });
  await attendi(); await attendi();
  assert.match(ab.abbinaHTML(), /Non siamo riusciti a ottenere il codice\. Riproveremo tra poco\./);
  ab.fermaAbbina();
  assert.equal(ab._abbina().attivo, false);
});
