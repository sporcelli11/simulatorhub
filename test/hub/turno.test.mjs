// «Ti avvisa quando tocca a te» (backlog 25, docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1; P24, P11):
// apps/hub/src/turno.js. Una vibrazione breve solo sul passaggio del turno (mai a ogni disegno, mai sul primo stato,
// mai con «Silenzioso», mai dove il browser non vibra), il titolo «Tocca a te · Tavolata» finché tocca a te, anche con
// la pagina nascosta, e «Silenzioso» nel menu «⋯» con la sua chiave (store.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, stateFor } from '../../services/table/src/table.js';
import { GAMES } from '../../games/index.js';
import briscolaUI from '../../games/briscola/ui.js';
import { avvisoTurno, toccaAMe, TITOLO, TITOLO_TURNO, VIBRAZIONE } from '../../apps/hub/src/turno.js';
import { silenzioso, setSilenzioso, ricordo } from '../../apps/hub/src/store.js';

globalThis.location ??= { host: 'tavolata.example', origin: 'https://tavolata.example', pathname: '/' };
const { menuTavoloHTML } = await import('../../apps/hub/src/menu-tavolo.js');

/** Uno stato del telefono: seduto al posto 0, in partita; mosse: quante mosse valide ha. */
const stato = (mosse, { phase = 'partita', seat = 0 } = {}) => ({ table: { phase, game: 'briscola' }, me: { id: 'g1', seat }, legal: Array.from({ length: mosse }, (_, i) => ({ type: 'gioca', card: `c${i}` })) });
/** Un navigator finto che conta le vibrazioni (Android); senza vibrate è Safari su iPhone. */
const telefono = () => { const v = []; return { v, vibrate: (p) => { v.push(p); return true; } }; };
const pagina = () => ({ title: TITOLO, hidden: false });

test('tocca a te: telefono seduto, partita in corso, almeno una mossa valida', () => {
  assert.equal(toccaAMe(stato(1)), true);
  assert.equal(toccaAMe(stato(0)), false, 'nessuna mossa: tocca a un altro');
  assert.equal(toccaAMe(stato(2, { phase: 'fine' })), false);
  assert.equal(toccaAMe(stato(2, { phase: 'salotto' })), false);
  assert.equal(toccaAMe(stato(2, { seat: null })), false, 'chi aspetta di sedersi non ha turni');
  assert.equal(toccaAMe({ table: { phase: 'partita' }, me: null, legal: [] }), false, 'la TV');
  assert.equal(toccaAMe(null), false);
});

test('vibra una volta sul passaggio del turno, mai a ogni disegno e mai sul primo stato', () => {
  const doc = pagina(), nav = telefono();
  const a = avvisoTurno({ doc, nav });
  a.mostra(stato(3));                       // primo stato del collegamento: chi apre la pagina la sta guardando
  assert.deepEqual(nav.v, [], 'il primo stato non vibra, anche se tocca a te');
  assert.equal(doc.title, TITOLO_TURNO);
  a.mostra(stato(0));                       // hai giocato
  assert.equal(doc.title, TITOLO, 'quando hai giocato il titolo torna «Tavolata»');
  a.mostra(stato(0)); a.mostra(stato(0));   // altri stati, tocca agli altri
  a.mostra(stato(2));                       // tocca a te
  assert.deepEqual(nav.v, [VIBRAZIONE]);
  for (let i = 0; i < 5; i++) a.mostra(stato(2));   // lo stesso turno ridisegnato (una TV entra, un fotogramma…)
  a.mostra(stato(1));                       // ancora il tuo turno (Burraco: hai pescato, ora scarti)
  assert.deepEqual(nav.v, [VIBRAZIONE], 'un turno, una vibrazione');
  a.mostra(stato(0)); a.mostra(stato(1));
  assert.deepEqual(nav.v, [VIBRAZIONE, VIBRAZIONE], 'il turno dopo vibra di nuovo');
  assert.ok(VIBRAZIONE > 15 && VIBRAZIONE <= 200, 'breve, e diversa dai 15 ms del tocco su una carta');
});

test('il titolo resta «Tocca a te · Tavolata» con la pagina nascosta, finché non giochi', () => {
  const doc = pagina(), nav = telefono();
  const a = avvisoTurno({ doc, nav });
  a.mostra(stato(0));
  doc.hidden = true;                        // il telefono guarda un'altra scheda
  a.mostra(stato(1));
  assert.equal(doc.title, TITOLO_TURNO);
  a.mostra(stato(1)); a.mostra(stato(1));
  assert.equal(doc.title, TITOLO_TURNO, 'resta finché tocca a te');
  doc.hidden = false;                       // torni alla scheda: il turno è ancora tuo
  a.mostra(stato(1));
  assert.equal(doc.title, TITOLO_TURNO);
  a.mostra(stato(0));                       // giochi
  assert.equal(doc.title, TITOLO);
  assert.equal(nav.v.length, 1, 'una vibrazione per tutto il turno, anche tornando alla scheda');
});

test('«Silenzioso»: niente vibrazione, il titolo sì; senza navigator.vibrate (iPhone) solo il titolo', () => {
  let zitto = true;
  const doc = pagina(), nav = telefono();
  const a = avvisoTurno({ doc, nav, silenzioso: () => zitto });
  a.mostra(stato(0)); a.mostra(stato(1));
  assert.deepEqual(nav.v, []);
  assert.equal(doc.title, TITOLO_TURNO);
  zitto = false;                            // cambiato dal menu «⋯» a partita in corso: vale dal turno dopo
  a.mostra(stato(0)); a.mostra(stato(1));
  assert.deepEqual(nav.v, [VIBRAZIONE]);
  // Safari su iPhone non ha navigator.vibrate (DA VERIFICARE SU IPHONE): nessun errore, il titolo cambia
  const ios = pagina(), b = avvisoTurno({ doc: ios, nav: {} });
  b.mostra(stato(0));
  assert.equal(b.mostra(stato(1)), false);
  assert.equal(ios.title, TITOLO_TURNO);
  // un browser che rifiuta la vibrazione (niente tocco sulla pagina) o lancia: nessun errore
  const rotto = avvisoTurno({ doc: pagina(), nav: { vibrate: () => { throw new Error('no'); } } });
  rotto.mostra(stato(0));
  assert.equal(rotto.mostra(stato(1)), false);
});

test('la TV non ha un turno; cambiando pagina il titolo torna «Tavolata» e il primo stato non vibra', () => {
  const doc = pagina(), nav = telefono();
  const a = avvisoTurno({ doc, nav });
  a.mostra(stato(0), { telefono: false }); a.mostra(stato(2), { telefono: false });
  assert.equal(doc.title, TITOLO); assert.deepEqual(nav.v, []);
  a.mostra(stato(0)); a.mostra(stato(1));
  assert.equal(doc.title, TITOLO_TURNO);
  a.azzera();                               // enter(): un altro tavolo, il menu
  assert.equal(doc.title, TITOLO);
  a.mostra(stato(1));                       // primo stato del tavolo nuovo
  assert.deepEqual(nav.v, [VIBRAZIONE], 'nessuna vibrazione in più');
});

test('con le scene della presa (finte lancette): la vibrazione arriva con il nastro «Tocca a te», non prima', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const doc = { title: TITOLO, hidden: true }, nav = telefono();
  const a = avvisoTurno({ doc, nav });
  // il giro di step() in main.js, in piccolo: i fotogrammi in fila, ognuno dopo i ms del precedente
  const coda = []; let timer = null;
  const step = () => { timer = null; const f = coda.shift(); if (!f) return; a.mostra(f.state); if (f.ms > 0 || coda.length) timer = setTimeout(step, f.ms); };
  const arriva = (prima, dopo) => { coda.push(...briscolaUI.frames(prima, dopo)); if (!timer) step(); };
  const vista = (extra) => ({ seats: 2, trick: [], turn: 1, lastTrick: null, showWinner: null, handCounts: [2, 3], stockCount: 10, ...extra });
  // Anna ha giocato la prima carta (niente mosse); Bruno gioca la seconda e la presa è di Anna, che apre la prossima
  const attesa = { ...stato(0), view: vista({ trick: [{ seat: 0, card: 'B1' }] }) };
  const presa = { ...stato(3), view: vista({ turn: 0, lastTrick: { cards: [{ seat: 0, card: 'B1' }, { seat: 1, card: 'C4' }], winner: 0 }, handCounts: [3, 3], stockCount: 8 }) };
  step(); arriva(null, attesa);
  assert.equal(doc.title, TITOLO);
  arriva(attesa, presa);                    // lo stato arriva: prima la scena della presa, 1500 ms, senza mosse
  assert.deepEqual(nav.v, [], 'durante la scena della presa non vibra');
  assert.equal(doc.title, TITOLO);
  t.mock.timers.tick(1499);
  assert.deepEqual(nav.v, []);
  t.mock.timers.tick(1);                    // il fotogramma con le mosse: il nastro «Tocca a te»
  assert.deepEqual(nav.v, [VIBRAZIONE]);
  assert.equal(doc.title, TITOLO_TURNO, 'anche con la pagina nascosta');
});

test('con il tavolo vero: in una briscola a due ognuno vibra al più una volta per carta, e mai sui ridisegni', async () => {
  const t = createTable('ABCDE');
  const giocatori = [{ role: 'p' }, { role: 'p' }];
  await handle(t, giocatori[0], { t: 'ciao', name: 'Anna', key: 'a'.repeat(32) }, { games: GAMES });
  await handle(t, giocatori[1], { t: 'ciao', name: 'Bruno', key: 'b'.repeat(32) }, { games: GAMES });
  await handle(t, giocatori[0], { t: 'gioco', game: 'briscola' }, { games: GAMES });
  const nav = [telefono(), telefono()], doc = [pagina(), pagina()];
  const avvisi = nav.map((n, i) => avvisoTurno({ doc: doc[i], nav: n }));
  const carte = [0, 0];
  const manda = () => giocatori.forEach((att, i) => { const s = stateFor(t, att, { games: GAMES }); avvisi[i].mostra(s); avvisi[i].mostra(s); });   // ogni stato disegnato due volte
  manda();                                  // il salotto: il primo stato
  await handle(t, giocatori[0], { t: 'via' }, { games: GAMES });
  manda();
  for (let guard = 0; t.phase === 'partita'; guard++){
    const i = giocatori.findIndex((att) => stateFor(t, att, { games: GAMES }).legal?.length);
    assert.equal(doc[i].title, TITOLO_TURNO, 'chi deve giocare ha il titolo');
    assert.equal(doc[1 - i].title, TITOLO, 'l\'altro no');
    await handle(t, giocatori[i], { t: 'mossa', action: stateFor(t, giocatori[i], { games: GAMES }).legal[0] }, { games: GAMES });
    carte[i]++;
    manda();
    assert.ok(guard < 100);
  }
  for (const i of [0, 1]){
    assert.ok(nav[i].v.length >= 1 && nav[i].v.length <= carte[i], `${['Anna', 'Bruno'][i]}: ${nav[i].v.length} vibrazioni per ${carte[i]} carte`);
    assert.equal(doc[i].title, TITOLO, 'a partita finita il titolo torna «Tavolata»');
  }
});

test('«Silenzioso» è una chiave sola (tavolata.silenzioso), di base il telefono vibra', () => {
  assert.equal(silenzioso(), false);
  setSilenzioso(true);
  assert.equal(ricordo.get('tavolata.silenzioso'), '1');
  assert.equal(silenzioso(), true);
  setSilenzioso(false);
  assert.equal(ricordo.get('tavolata.silenzioso'), null, 'tornando a «Vibra» la chiave sparisce');
  assert.equal(silenzioso(), false);
});

test('menu «⋯»: «Quando tocca a te» con Vibra e Silenzioso, solo dove il browser sa vibrare', () => {
  const st = { table: { code: 'ABCDE', game: 'briscola', phase: 'partita', members: [] }, me: { id: 'g1', capo: false, seat: 0 } };
  const sceltaDi = (html) => [...html.matchAll(/data-act="silenzioso" data-val="(si|no)">([^<]+)</g)].map((m) => `${m[1]}:${m[2]}`);
  const html = menuTavoloHTML({ code: 'ABCDE', st, modo: 'telefoni', vibra: true });
  assert.match(html, /<fieldset class="voce-conferma voce-turno"><legend>Quando tocca a te<\/legend>\s*<div class="pillole" role="radiogroup" aria-label="Quando tocca a te">/);
  assert.deepEqual(sceltaDi(html), ['no:Vibra', 'si:Silenzioso']);
  assert.match(html, /aria-checked="true" data-act="silenzioso" data-val="no"/, 'di base vibra');
  setSilenzioso(true);
  try { assert.match(menuTavoloHTML({ code: 'ABCDE', st, modo: 'telefoni', vibra: true }), /aria-checked="true" data-act="silenzioso" data-val="si"/); }
  finally { setSilenzioso(false); }
  // Safari su iPhone non vibra: la scelta non c'è (una scelta che non fa niente non si mostra)
  assert.ok(!/silenzioso|Quando tocca a te/.test(menuTavoloHTML({ code: 'ABCDE', st, modo: 'telefoni', vibra: false })));
});
