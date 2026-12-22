// La voce narrante: il copione (games/voce-copione.js), che cosa si dice e quando (games/voce-racconto.js, games/tombola/
// voce.js) e il foglio «Voce e ritmo». La coda è in test/narratore, i messaggi del tavolo in test/table/voce.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { BATTUTE, chiamataNumero, cifre } from '../../games/voce-copione.js';
import { DURATE, STILE_REGISTRATO } from '../../games/voce-durate.js';
import { SCENE, SENZA_VOCE, racconta, raccontaScene, chiamata, battuteDi, haVoce } from '../../games/voce-racconto.js';
import { GAMES } from '../../games/index.js';
import { ANIMALI } from '../../packages/giocatore/src/avatar.js';
import { foglioVoceHTML, passoDopo, passoDelGioco } from '../../apps/hub/src/foglio-voce.js';
import { audioDelTavolo } from '../../packages/narratore/src/impostazioni.js';

const radice = new URL('../../', import.meta.url);

test('i 90 numeri: il numero intero e poi le due cifre, come li ha chiesti Sergio', () => {
  assert.equal(chiamataNumero(68), 'Sessantotto! Sei, otto!');
  assert.equal(chiamataNumero(24), 'Ventiquattro! Due, quattro!');
  assert.equal(chiamataNumero(90), 'Novanta! Nove, zero!');
  assert.equal(chiamataNumero(7), 'Sette! Zero, sette!');
  // il numero in lettere rifatto qui da zero, con le elisioni e l'accento di -tré
  const U = ['', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove'];
  const D = ['', '', 'venti', 'trenta', 'quaranta', 'cinquanta', 'sessanta', 'settanta', 'ottanta', 'novanta'];
  const S = ['dieci', 'undici', 'dodici', 'tredici', 'quattordici', 'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove'];
  const lettere = (n) => { if (n < 10) return U[n]; if (n < 20) return S[n - 10]; const u = n % 10, d = D[Math.floor(n / 10)]; return (u === 1 || u === 8 ? d.slice(0, -1) : d) + (u === 3 ? 'tré' : U[u]); };
  const C = ['zero', ...U.slice(1)];
  const visti = new Set();
  for (let n = 1; n <= 90; n++){
    const t = BATTUTE[`n-${n}`].testo;
    assert.equal(t.toLowerCase(), `${lettere(n)}! ${C[Math.floor(n / 10)]}, ${C[n % 10]}!`, String(n));
    visti.add(t);
  }
  assert.equal(visti.size, 90); assert.equal(cifre(5), 'Zero, cinque');
});

test('il copione: frasi corte, senza parole di denaro, e un file per ogni battuta registrata', () => {
  for (const [id, { testo }] of Object.entries(BATTUTE)){
    assert.match(id, /^[a-zA-Z0-9-]+$/); assert.ok(testo.length <= 60, testo); assert.match(testo, /[!.]$/);
    assert.ok(!/\b(sold[io]\b|scommess|vincit|euro\b|denaro)/i.test(testo), testo);
  }
  for (const { id } of ANIMALI) assert.ok(BATTUTE[`tocca-${id}`] && BATTUTE[`vince-${id}`], id);
  assert.equal(BATTUTE['vince-volpe'].testo, 'Vince la volpe!'); assert.equal(BATTUTE['vince-orso'].testo, 'Vince l’orso!'); assert.equal(BATTUTE['vince-gatto'].testo, 'Vince il gatto!');
  for (const id of Object.keys(DURATE)) assert.ok(BATTUTE[id], `${id}: registrata ma non è nel copione`);
  if (STILE_REGISTRATO) for (const id of Object.keys(BATTUTE)){
    assert.ok(DURATE[id] > 200 && DURATE[id] < 6000, `${id}: ${DURATE[id]}`);
    assert.ok(existsSync(new URL(`apps/public/voce/${STILE_REGISTRATO}/${id}.mp3`, radice)), id);
  }
});

test('le targhe che parlano: ogni gioco e ogni titolo esistono, e ogni battuta è nel copione', () => {
  const PARENTE = { 'scopa-15': 'scopa', cirulla: 'scopa', ramino: 'scala-40', scopone: 'scopa' };
  for (const [gioco, titoli] of Object.entries(SCENE)){
    assert.ok(GAMES[gioco] && haVoce(gioco), gioco);
    const ui = [gioco, PARENTE[gioco]].filter(Boolean).map((g) => readFileSync(new URL(`games/${g}/ui.js`, radice), 'utf8')).join('\n');
    for (const [titolo, id] of Object.entries(titoli)){
      assert.ok(BATTUTE[id], `${gioco}: ${id}`);
      assert.ok(ui.includes(`'${titolo}'`), `${gioco}: la scena «${titolo}» non c’è più`);
    }
  }
  assert.deepEqual(raccontaScene('scopa', [{ titolo: 'Scopa!', chiave: 'k' }, { titolo: 'Carte nuove', chiave: 'z' }]).map((a) => [a.dice, a.classe]), [['scopa', 'segue']]);
  assert.equal(raccontaScene('tressette', [{ titolo: 'Busso', chiave: 'k' }])[0].classe, 'serve');
  assert.deepEqual(raccontaScene('solitario', [{ titolo: 'Scopa!', chiave: 'k' }]), []);
});

test('ogni gioco del catalogo ha una scelta: la voce, o il silenzio detto apposta', () => {
  for (const id of Object.keys(GAMES)){
    const b = battuteDi(id, { smorfia: 'napoletana' });
    assert.equal(b.length > 0, !SENZA_VOCE.includes(id), id);
    for (const x of b) assert.ok(BATTUTE[x] || /^s-/.test(x), `${id}: ${x}`);
    assert.equal(new Set(b).size, b.length, `${id}: battute doppie`);
  }
});

const membri = [{ id: 'a', name: 'Anna', seat: 0, animale: 'volpe' }, { id: 'b', name: 'Bruno', seat: 1, animale: 'orso' }];
const stato = (game, view, altro = {}) => ({ table: { code: 'ABCDE', phase: 'partita', game, played: 0, impronta: 'x', members: membri, options: {}, ...altro }, view, status: altro.status });

test('inizio e fine: si dice una volta chi ha vinto, con il suo animale; mai un nome', () => {
  const v = { turn: 0 }, dice = (p, n, o) => racconta(p, n, o).map((a) => a.dice);
  assert.deepEqual(racconta(null, stato('briscola', v)), [], 'chi apre la pagina adesso non sente niente');
  assert.deepEqual(dice(stato('briscola', null, { phase: 'salotto' }), stato('briscola', v)), ['inizio']);
  const fine = (o = {}) => stato('briscola', v, { phase: 'fine', played: 1, ...o });
  assert.deepEqual(dice(stato('briscola', v), fine(), { vincono: [0] }), ['vince-volpe']);
  assert.deepEqual(dice(stato('briscola', v), fine(), { vincono: [0, 1] }), ['fine']);
  assert.deepEqual(dice(stato('briscola', v), fine({ status: { result: { draw: true } } }), { vincono: [] }), ['pari']);
  assert.deepEqual(dice(stato('briscola', v), fine({ members: [membri[0], { id: 'c', seat: 1, bot: 'normale', animale: 'orso' }] }), { vincono: [1] }), ['vince-computer']);
  assert.deepEqual(dice(stato('briscola', v), fine({ members: [membri[0], { ...membri[1], animale: 'volpe' }] }), { vincono: [0] }), ['fine'], 'due volpi: non si sa quale');
  assert.deepEqual(dice(stato('solitario', v), stato('solitario', v, { phase: 'fine' })), []);
});

test('la chiamata di chi ci mette tanto: solo una persona fra persone, mai negli scacchi', () => {
  assert.equal(chiamata(stato('scopa', { turn: 1 })).annuncio.dice, 'tocca-orso');
  assert.equal(chiamata(stato('scacchi', { turn: 1 })), null);
  assert.equal(chiamata(stato('scopa', { turn: null })), null);
  assert.equal(chiamata(stato('scopa', { turn: 0 }, { members: [membri[0], { id: 'c', seat: 1, bot: 'normale' }] })), null, 'da soli contro il computer');
});

test('i giochi delle feste: l’asta, la carta estratta, la casella dell’oca, la risposta giusta, la lettera', () => {
  const dice = (g, p, v) => racconta(stato(g, p), stato(g, v)).map((a) => a.dice);
  const mr = (o) => ({ lot: null, drawn: [], auctionLeft: 3, last: null, ...o });
  assert.deepEqual(dice('mercante-in-rete', mr({ lot: { bid: 5, conto: 0 } }), mr({ lot: { bid: 5, conto: 1 } })), ['mr-uno']);
  assert.deepEqual(dice('mercante-in-rete', mr({ lot: { bid: 5, conto: 2 } }), mr({ last: { type: 'venduta', cards: ['x'] } })), ['mr-tre']);
  const f = battuteDi('mercante-in-rete').at(3).slice(3);
  assert.deepEqual(dice('mercante-in-rete', mr({}), mr({ drawn: [f] })), [`mr-${f}`]);
  const oca = (n, o = {}) => ({ last: { n, effetto: null, tratti: [1] }, ...o });
  assert.deepEqual(dice('oca', oca(1), oca(2, { cammina: 0, last: { n: 2, effetto: 'pozzo' } })), [], 'mentre cammina non si anticipa');
  assert.deepEqual(dice('oca', oca(2, { cammina: 0 }), oca(2, { last: { n: 2, effetto: 'pozzo' } })), ['oca-pozzo']);
  const qz = (o) => ({ q: 3, tot: 10, phase: 'domanda', giusta: null, ...o });
  assert.deepEqual(dice('quiz', qz(), qz({ phase: 'scoperta', giusta: 2 })), ['risposta-c']);
  assert.deepEqual(dice('nomi-cose-citta', { lettera: null, manche: 1 }, { lettera: 'M', manche: 1 }), ['lettera-M']);
  assert.deepEqual(dice('mimi', { phase: 'mima', turno: 2 }, { phase: 'pronti', turno: 3, ultimo: { come: 'tempo' } }), ['tempo-scaduto']);
});

test('il foglio «Voce e ritmo»: i secondi e la pausa solo alla Tombola; con la voce spenta restano gli effetti', () => {
  const st = (game, o = {}) => ({ me: { capo: true }, table: { game, phase: 'partita', passo: 8, audio: audioDelTavolo(null, game), ...o } });
  const t = foglioVoceHTML(st('tombola'));
  for (const s of [3, 5, 8, 10, 15, 20]) assert.match(t, new RegExp(`data-act="voce-passo" data-val="${s}"`));
  assert.match(t, /aria-checked="true" aria-label="8 secondi" data-act="voce-passo" data-val="8"/); assert.match(t, /data-val="7" aria-label="Un secondo in meno"/); assert.match(t, />Pausa</); assert.match(t, />Ascolta</);
  assert.match(foglioVoceHTML(st('tombola', { fermo: true })), />Riprendi</);
  assert.match(foglioVoceHTML(st('tombola', { passo: 3 })), /Un secondo in meno" disabled/);
  assert.ok(!/voce-passo|voce-pausa/.test(foglioVoceHTML(st('scopa'))));
  const spenta = foglioVoceHTML(st('scopa', { audio: { ...audioDelTavolo(null, 'scopa'), voce: false } }));
  assert.ok(!/Ascolta|data-volume="volume"/.test(spenta)); assert.match(spenta, /data-volume="effetti"/);
  const p = passoDelGioco('tombola');
  assert.deepEqual([3, 5, 8, 10, 15, 20, 12, 60].map((x) => passoDopo(p, x)), [5, 8, 10, 15, 20, 3, 15, 3]);
});
