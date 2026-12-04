// Prove del tavolo sul telefono prima della partita (PL-A, 08 S10-S14): passi secondo il modo, «Collega la TV» che si
// chiude con table.tv, il secondo gioco senza passi, quanti mancano in parole, regole in una riga sopra «Dai il via».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../../games/index.js';
import { gameInfo } from '../../games/catalog.js';

globalThis.location ??= { host: 'tavolata.example', origin: 'https://tavolata.example', pathname: '/' };
const { lobbyHTML, mancano } = await import('../../apps/hub/src/salotto.js');

const r = { code: 'ABCDE' };
const persona = (id, name, capo = false) => ({ id, name, capo, on: true, seat: null, bot: null });
function stato({ game = 'briscola', tv = 0, played = 0, n = 2, me = 'g1' } = {}){
  const members = [persona('g1', 'Anna', true), persona('g2', 'Bruno'), persona('g3', 'Carla'), persona('g4', 'Dario')].slice(0, n);
  return { table: { code: r.code, game, phase: 'salotto', played, tv, options: {}, members }, me: members.find((m) => m.id === me) };
}
const salotto = (opts, modo) => lobbyHTML(r, stato(opts), gameInfo(opts.game || 'briscola'), { modo });
const conta = (html, re) => (html.match(re) || []).length;

test('con la TV (S10, S11): «Collega la TV» una volta, poi «TV collegata»; per invitare solo il link', () => {
  const html = salotto({ tv: 0 }, 'tv');
  assert.equal(conta(html, /data-act="cast"/g), 1, 'la TV compare una volta sola (R1)');
  assert.ok(!/tel-tv/.test(html), 'niente pulsante TV nella testata (R1)');
  assert.ok(!/invita-qr/.test(html), 'codice e QR stanno sulla TV');
  assert.match(html, /data-act="condividi"/);
  assert.equal(conta(html, /ABCDE/g), 2, 'il codice: piccolo nella testata e nel link da condividere (R4)');
  const dopo = salotto({ tv: 1 }, 'tv');
  assert.ok(!/data-act="cast"/.test(dopo), 'con la TV collegata il passo si chiude');
  assert.match(dopo, /class="passo fatto"[^>]*><h3>TV collegata</);
});

test('con i telefoni (S11): niente TV; codice grande, QR e link insieme', () => {
  const html = salotto({}, 'telefoni');
  assert.ok(!/data-act="cast"/.test(html));
  assert.match(html, /invita-qr/);
  assert.match(html, /class="invita-codice"><b>ABCDE<\/b>/);
  assert.match(html, /data-act="condividi"/);
});

test('il secondo gioco salta la preparazione (S14)', () => {
  const tv = salotto({ tv: 1, played: 1, n: 4 }, 'tv');
  assert.ok(!/<ol class="passi-tavolo">/.test(tv), 'niente passi');
  assert.match(tv, /✓ TV collegata · 4 al tavolo · <button[^>]*data-act="condividi"[^>]*>Invita</);
  const tel = salotto({ played: 2, n: 3 }, 'telefoni');
  assert.match(tel, /class="riassunto-tavolo"[^>]*>3 al tavolo · /);
  const senzaTv = salotto({ tv: 0, played: 1 }, 'tv');
  assert.match(senzaTv, /data-act="cast"/, 'se la TV non c\'è più, il passo torna');
});

test('chi manca in parole (S12) e regole in una riga sopra «Dai il via» (S13)', () => {
  const rb = GAMES.briscola.rules, rs = GAMES.scopone.rules;
  assert.equal(mancano(rb, 1), 'Serve ancora 1 giocatore');
  assert.equal(mancano(rb, 2), '');
  assert.equal(mancano(rs, 2), 'Servono ancora 2 giocatori');
  assert.match(mancano(rb, 5), /^Siete troppi: si gioca/);
  const solo = salotto({ n: 1 }, 'tv');
  assert.match(solo, /data-act="via" disabled aria-describedby="via-perche"/);
  assert.match(solo, /id="via-perche">Serve ancora 1 giocatore</);
  assert.match(solo, /data-act="bot"/, '«Aggiungi il computer» dove il gioco lo ha');
  const scopa = salotto({ game: 'scopa' }, 'telefoni');
  const iRegole = scopa.indexOf('Regole: classiche · Cambia'), iVia = scopa.indexOf('data-act="via"');
  assert.ok(iRegole > 0 && iRegole < iVia, '«Regole: classiche · Cambia» sopra «Dai il via»');
  assert.ok(!/data-act="bot"/.test(salotto({ game: 'tombola' }, 'telefoni')), 'Tombola: niente computer');
});

test('ospite: il gioco, chi c\'è, le regole in una riga; niente via, niente TV', () => {
  const html = salotto({ me: 'g2', tv: 0 }, 'tv');
  assert.ok(!/data-act="via"/.test(html));
  assert.ok(!/data-act="cast"/.test(html));
  assert.ok(!/data-act="bot"/.test(html));
  assert.match(html, /Pronti: il via lo dà Anna/);
  assert.match(html, /Regole: <b>classiche<\/b>/);
  assert.match(html, /data-act="menu-tavolo"/);
});

const { cambiaGiocoHTML } = await import('../../apps/hub/src/menu-tavolo.js');
const righe = (html) => [...html.matchAll(/<button type="button" class="gioco-riga" data-act="gioco" data-id="([^"]+)" (disabled)?><b>[^<]+<\/b><span>([^<]+)<\/span>/g)].map((m) => ({ id: m[1], off: !!m[2], testo: m[3] }));
test('cambia gioco (S27): il catalogo del modo, prima i giochi che vanno, gli altri spenti con il motivo', () => {
  const st = stato({ n: 3 });
  st.table.phase = 'fine';
  const tv = righe(cambiaGiocoHTML({ st, modo: 'tv' }));
  assert.ok(!tv.some((x) => x.id === 'briscola'), 'il gioco di adesso non c\'è');
  const primoSpento = tv.findIndex((x) => x.off);
  assert.ok(primoSpento < 0 || tv.slice(primoSpento).every((x) => x.off), 'gli spenti stanno in fondo');
  for (const gruppo of [tv.filter((x) => !x.off), tv.filter((x) => x.off)]){
    const cat = gruppo.map((x) => gameInfo(x.id).categoria);
    assert.ok(cat.indexOf('natale') < 0 || cat.slice(cat.indexOf('natale')).every((c) => c === 'natale'), 'Classici prima del Natale');
  }
  assert.equal(tv.find((x) => x.id === 'scopone').testo, 'Con il computer', 'in 3 a Scopone: il computer prende il posto');
  assert.ok(tv.find((x) => x.id === 'tombola' && !x.off), 'Tombola va in 3');
  const due = righe(cambiaGiocoHTML({ st: stato({ n: 1 }), modo: 'telefoni' }));
  assert.deepEqual(due.find((x) => x.id === 'tombola'), { id: 'tombola', off: true, testo: 'Servono 2 giocatori' }, 'da solo: Tombola spenta con il motivo');
  const pc = righe(cambiaGiocoHTML({ st: stato({ n: 1 }), modo: 'computer' }));
  assert.equal(pc.length, 8, 'contro il computer: gli altri 8 giochi con il computer');
  assert.ok(pc.every((x) => !x.off && gameInfo(x.id).computer));
  assert.match(salotto({ played: 1 }, 'telefoni'), /data-act="cambia-gioco"/, 'nel tavolo il pulsante apre il foglio');
});

const { menuTavoloHTML } = await import('../../apps/hub/src/menu-tavolo.js');
const { iniziataHTML } = await import('../../apps/hub/src/salotto.js');
const voci = (html) => [...html.matchAll(/data-act="([a-z-]+)"[^>]*>(?:<svg[\s\S]*?<\/svg>)?<span>([^<]*(?:<b>[^<]*<\/b>[^<]*)?)<\/span>|<legend>([^<]+)<\/legend>|<summary>[\s\S]*?<span>([^<]+)<\/span><\/summary>/g)]
  .map((m) => (m[1] ? `${m[1]}:${m[2].replace(/<\/?b>/g, '')}` : m[3] || m[4]));
test('menu «⋯» (S20): niente TV fissa; «Ricollega la TV» solo con la TV e solo se la TV manca', () => {
  const st = stato({ tv: 1 });
  st.table.phase = 'partita';
  assert.deepEqual(voci(menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv' })),
    ['regole:Regole di Briscola', 'condividi:Invita (ABCDE)', 'Conferma la carta', 'Il tuo mazzo', 'esci:Lascia il tavolo', 'interrompi:Interrompi la partita']);
  st.table.tv = 0;
  assert.match(menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv' }), /data-act="cast"[^>]*>[\s\S]*?<span>Ricollega la TV<\/span>/);
  assert.ok(!/data-act="(cast|ferma-tv)"/.test(menuTavoloHTML({ code: 'ABCDE', st, modo: 'telefoni' })), 'con i telefoni niente TV');
  st.table.phase = 'salotto';
  assert.ok(!/data-act="cast"/.test(menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv' })), 'nel salotto c\'è già il passo «Collega la TV»');
  st.table.phase = 'partita';
  const ospite = stato({ me: 'g2' }); ospite.table.phase = 'partita';
  assert.ok(!/interrompi/.test(menuTavoloHTML({ code: 'ABCDE', st: ospite, modo: 'tv' })), 'Interrompi solo per il capotavola');
});
test('arrivato a partita iniziata (S17, R11): una sola uscita, «Torna all\'inizio»', () => {
  const st = stato({ me: null }); st.table.phase = 'partita'; st.me = null;
  const html = iniziataHTML(r, st, gameInfo('briscola'), { nome: 'Pino' });
  assert.equal(conta(html, /href="#\/"/g), 1);
  assert.match(html, /<a class="btn testo" href="#\/">Torna all’inizio<\/a>/);
  assert.match(html, /Entrerai come <b>Pino<\/b> · <button[^>]*data-act="cambia-nome"/);
});
test('movimento dell\'hub (08 §7.3): niente animazioni infinite, «chiama» una volta sola con transform', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const f of ['menu.css', 'salotto.css', 'trasmissione.css']){
    const css = await readFile(new URL(`../../apps/hub/src/${f}`, import.meta.url), 'utf8');
    assert.ok(!/infinite/.test(css), `${f}: animazione infinita`);
    assert.ok(!/galleggia/.test(css), `${f}: galleggia`);
  }
  const tx = await readFile(new URL('../../apps/hub/src/trasmissione.css', import.meta.url), 'utf8');
  assert.match(tx, /\.btn-tv\.invito \{ animation: chiama [^;]* 1; \}/);
  assert.match(tx, /@keyframes chiama \{ 50% \{ transform: scale\(1\.04\); \} \}/);
});
