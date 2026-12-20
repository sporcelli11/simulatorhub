// «Ti avvisa quando tocca a te» (backlog 25, docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1; P24, P11):
// apps/hub/src/turno.js. Il turno è il nastro «Tocca a te» disegnato sulla mano (non «hai una mossa valida»: nel
// Mercante in fiera chi ha carte può sempre venderle). Una vibrazione breve solo sul passaggio del turno (mai a ogni
// disegno, mai sul primo stato, mai con «Silenzioso», mai dove il telefono non vibra, mai contro il solo computer), il
// titolo «Tocca a te · Desco» finché tocca a te, e «Silenzioso» nel menu «⋯» con la sua chiave (store.js).
// Che il titolo cambi anche con la pagina nascosta lo prova tools/e2e/hub-tavolo.mjs: turno.js non guarda la pagina.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTable, handle, stateFor, tick, wakeAt } from '../../services/table/src/table.js';
import { GAMES } from '../../games/index.js';
import briscolaUI from '../../games/briscola/ui.js';
import mercanteUI from '../../games/mercante-in-rete/ui.js';
import { momento } from '../../apps/hub/src/frasi.js';
import { avvisoTurno, toccaAMe, puoVibrare, soloComputer, NASTRO, TITOLO, TITOLO_TURNO, VIBRAZIONE } from '../../apps/hub/src/turno.js';
import { silenzioso, setSilenzioso, ricordo } from '../../apps/hub/src/store.js';

globalThis.location ??= { host: 'desco.example', origin: 'https://desco.example', pathname: '/' };
const { menuTavoloHTML } = await import('../../apps/hub/src/menu-tavolo.js');

/** Persone sedute: io al posto 0, gli altri persone vere (bot: il livello del computer per i posti dal secondo). */
const seduti = (bot = null) => [{ id: 'g1', seat: 0 }, { id: 'g2', seat: 1, ...(bot ? { bot } : {}) }];
/** Uno stato del telefono: seduto al posto 0, in partita. */
const stato = ({ phase = 'partita', seat = 0, bot = null } = {}) => ({ table: { phase, game: 'briscola', members: seduti(bot) }, me: { id: 'g1', seat } });
/** Un navigator finto che conta le vibrazioni (Android); senza vibrate è Safari su iPhone. */
const telefono = () => { const v = []; return { v, vibrate: (p) => { v.push(p); return true; } }; };
/** matchMedia finto: il dito (pointer: coarse) sul telefono, il mouse sul computer. */
const dito = () => ({ matches: true }), mouse = () => ({ matches: false });
const pagina = () => ({ title: TITOLO });
/** Il disegno ha il nastro «Tocca a te»? Come app.querySelector(NASTRO) in main.js, sull'html della mano. */
const nastroDi = (ui, st) => /class="momento tocca/.test(ui.hand(st, null));

test('il segnale è il nastro di momento(): la classe che main.js cerca con NASTRO', () => {
  assert.equal(NASTRO, '.tel-mano .momento.tocca');
  assert.match(momento('Tocca a te', { turno: true }), /^<p class="momento tocca"/);
  assert.doesNotMatch(momento('Tocca ad Anna'), /tocca"/);
  const main = readFileSync(new URL('../../apps/hub/src/main.js', import.meta.url), 'utf8');
  assert.match(main, /render\(\);\r?\n(?:\s*\/\/.*\r?\n)*\s*turno\.mostra\(shown, \{ telefono: route\(\)\.page === 'telefono', nastro: !!app\.querySelector\(NASTRO\) \}\);/,
    'step() chiede il turno dopo il disegno, al nastro appena disegnato');
});

test('tocca a te: telefono seduto, partita in corso, il nastro «Tocca a te» sulla mano', () => {
  assert.equal(toccaAMe(stato(), true), true);
  assert.equal(toccaAMe(stato(), false), false, 'senza nastro tocca a un altro');
  assert.equal(toccaAMe(stato({ phase: 'fine' }), true), false);
  assert.equal(toccaAMe(stato({ phase: 'salotto' }), true), false);
  assert.equal(toccaAMe(stato({ seat: null }), true), false, 'chi aspetta di sedersi non ha turni');
  assert.equal(toccaAMe({ table: { phase: 'partita' }, me: null }, true), false, 'la TV');
  assert.equal(toccaAMe(null, true), false);
});

test('sa vibrare solo il telefono con navigator.vibrate e il dito: non il computer, non Safari su iPhone', () => {
  assert.equal(puoVibrare(telefono(), dito), true, 'Android');
  // Chrome sul computer ha navigator.vibrate, ma (pointer: coarse) è falso (provato in Chromium a 1366×768)
  assert.equal(puoVibrare(telefono(), mouse), false, 'computer');
  assert.equal(puoVibrare({}, dito), false, 'iPhone: niente navigator.vibrate (DA VERIFICARE SU IPHONE)');
  assert.equal(puoVibrare(telefono(), undefined), false, 'senza matchMedia');
  assert.equal(puoVibrare(telefono(), () => { throw new Error('no'); }), false);
  assert.equal(puoVibrare(undefined, dito), false);
});

test('vibra una volta sul passaggio del turno, mai a ogni disegno e mai sul primo stato', () => {
  const doc = pagina(), nav = telefono();
  const a = avvisoTurno({ doc, nav, media: dito });
  a.mostra(stato(), { nastro: true });              // primo stato del collegamento: chi apre la pagina la sta guardando
  assert.deepEqual(nav.v, [], 'il primo stato non vibra, anche se tocca a te');
  assert.equal(doc.title, TITOLO_TURNO);
  a.mostra(stato());                                // hai giocato
  assert.equal(doc.title, TITOLO, 'quando hai giocato il titolo torna «Desco»');
  a.mostra(stato()); a.mostra(stato());             // altri stati, tocca agli altri
  a.mostra(stato(), { nastro: true });              // tocca a te
  assert.deepEqual(nav.v, [VIBRAZIONE]);
  for (let i = 0; i < 5; i++) a.mostra(stato(), { nastro: true });   // lo stesso turno ridisegnato (una TV entra…)
  assert.deepEqual(nav.v, [VIBRAZIONE], 'un turno, una vibrazione');
  a.mostra(stato()); a.mostra(stato(), { nastro: true });
  assert.deepEqual(nav.v, [VIBRAZIONE, VIBRAZIONE], 'il turno dopo vibra di nuovo');
  assert.ok(VIBRAZIONE > 15 && VIBRAZIONE <= 200, 'breve, e diversa dai 15 ms del tocco su una carta');
});

test('il titolo resta «Tocca a te · Desco» a ogni ridisegno del tuo turno, finché non giochi', () => {
  const doc = pagina(), nav = telefono();
  const a = avvisoTurno({ doc, nav, media: dito });
  a.mostra(stato());
  for (let i = 0; i < 4; i++){ a.mostra(stato(), { nastro: true }); assert.equal(doc.title, TITOLO_TURNO); }
  a.mostra(stato());                                // giochi
  assert.equal(doc.title, TITOLO);
  assert.equal(nav.v.length, 1, 'una vibrazione per tutto il turno');
});

test('«Silenzioso»: niente vibrazione, il titolo sì; dove non si vibra (iPhone, computer) solo il titolo', () => {
  let zitto = true;
  const doc = pagina(), nav = telefono();
  const a = avvisoTurno({ doc, nav, media: dito, silenzioso: () => zitto });
  a.mostra(stato()); a.mostra(stato(), { nastro: true });
  assert.deepEqual(nav.v, []);
  assert.equal(doc.title, TITOLO_TURNO);
  zitto = false;                                    // cambiato dal menu «⋯» a partita in corso: vale dal turno dopo
  a.mostra(stato()); a.mostra(stato(), { nastro: true });
  assert.deepEqual(nav.v, [VIBRAZIONE]);
  // Safari su iPhone non ha navigator.vibrate (DA VERIFICARE SU IPHONE): nessun errore, il titolo cambia
  const ios = pagina(), b = avvisoTurno({ doc: ios, nav: {}, media: dito });
  b.mostra(stato());
  assert.equal(b.mostra(stato(), { nastro: true }), false);
  assert.equal(ios.title, TITOLO_TURNO);
  // il computer: navigator.vibrate c'è, il dito no; il titolo cambia, la vibrazione non si chiede
  const pc = telefono(), c = avvisoTurno({ doc: pagina(), nav: pc, media: mouse });
  c.mostra(stato()); c.mostra(stato(), { nastro: true });
  assert.deepEqual(pc.v, []);
  // un browser che rifiuta la vibrazione (niente tocco sulla pagina) o lancia: nessun errore
  const rotto = avvisoTurno({ doc: pagina(), nav: { vibrate: () => { throw new Error('no'); } }, media: dito });
  rotto.mostra(stato());
  assert.equal(rotto.mostra(stato(), { nastro: true }), false);
});

test('contro il solo computer non vibra (non aspetti nessuno); con una persona vera sì', () => {
  assert.equal(soloComputer(stato({ bot: 'bravo' })), true);
  assert.equal(soloComputer(stato()), false);
  // Scopone: tu e il tuo compagno contro due computer; chi guarda senza posto non conta
  const misto = { table: { phase: 'partita', members: [{ id: 'g1', seat: 0 }, { id: 'c1', seat: 1, bot: 'facile' }, { id: 'g2', seat: 2 }, { id: 'c2', seat: 3, bot: 'facile' }] }, me: { id: 'g1', seat: 0 } };
  assert.equal(soloComputer(misto), false);
  const guarda = { table: { phase: 'partita', members: [{ id: 'g1', seat: 0 }, { id: 'c1', seat: 1, bot: 'facile' }, { id: 'g3', seat: null }] }, me: { id: 'g1', seat: 0 } };
  assert.equal(soloComputer(guarda), true, 'chi guarda senza posto non gioca: non lo aspetti');
  // da solo contro il computer, che gioca dopo un secondo: 20 turni, 20 titoli, nessuna vibrazione
  const doc = pagina(), nav = telefono(), titoli = [];
  const a = avvisoTurno({ doc: { get title(){ return doc.title; }, set title(t){ titoli.push(t); doc.title = t; } }, nav, media: dito });
  for (let i = 0; i < 20; i++){ a.mostra(stato({ bot: 'bravo' })); a.mostra(stato({ bot: 'bravo' }), { nastro: true }); }
  assert.deepEqual(nav.v, []);
  assert.equal(titoli.filter((t) => t === TITOLO_TURNO).length, 20, 'il titolo dice il turno lo stesso');
  // con una persona vera da aspettare vibra
  const n2 = telefono(), b = avvisoTurno({ doc: pagina(), nav: n2, media: dito });
  b.mostra(misto); b.mostra(misto, { nastro: true });
  assert.deepEqual(n2.v, [VIBRAZIONE]);
});

test('la TV non ha un turno; cambiando pagina (o se il tavolo sparisce) il titolo torna «Desco», il primo stato non vibra', () => {
  const doc = pagina(), nav = telefono();
  const a = avvisoTurno({ doc, nav, media: dito });
  a.mostra(stato(), { telefono: false }); a.mostra(stato(), { telefono: false, nastro: true });
  assert.equal(doc.title, TITOLO); assert.deepEqual(nav.v, []);
  a.mostra(stato()); a.mostra(stato(), { nastro: true });
  assert.equal(doc.title, TITOLO_TURNO);
  a.azzera();                                       // enter(): un altro tavolo, il menu; onLink('assente'): il 404
  assert.equal(doc.title, TITOLO);
  a.mostra(stato(), { nastro: true });              // primo stato del tavolo nuovo
  assert.deepEqual(nav.v, [VIBRAZIONE], 'nessuna vibrazione in più');
});

test('il tavolo che non c\'è più (404) rimette il titolo «Desco»: onLink(\'assente\') chiama azzera()', () => {
  const main = readFileSync(new URL('../../apps/hub/src/main.js', import.meta.url), 'utf8');
  const onLink = main.match(/onLink: \(s\) => \{([^\r\n]*)\},\r?\n/)?.[1] || '';
  assert.match(onLink, /if \(s === 'assente'\)\{ dimenticaTavolo\(r\.code\); turno\.azzera\(\); \}/, onLink);
});

test('con le scene della presa (finte lancette): la vibrazione arriva con il nastro «Tocca a te», non prima', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const doc = pagina(), nav = telefono();
  const a = avvisoTurno({ doc, nav, media: dito });
  // il giro di step() in main.js, in piccolo: i fotogrammi in fila, ognuno disegnato e poi letto (il nastro)
  const coda = []; let timer = null;
  const step = () => { timer = null; const f = coda.shift(); if (!f) return; a.mostra(f.state, { nastro: nastroDi(briscolaUI, f.state) }); if (f.ms > 0 || coda.length) timer = setTimeout(step, f.ms); };
  const arriva = (prima, dopo) => { coda.push(...briscolaUI.frames(prima, dopo)); if (!timer) step(); };
  const vista = (extra) => ({ seats: 2, trick: [], turn: 1, lastTrick: null, showWinner: null, handCounts: [3, 3], stockCount: 10, hand: ['B1', 'C2', 'D3'], briscola: 'S5', taken: [0, 0], ...extra });
  const mosse = (n) => ['B1', 'C2', 'D3'].slice(0, n).map((card) => ({ type: 'gioca', card }));
  // Anna ha giocato la prima carta (niente mosse); Bruno gioca la seconda e la presa è di Anna, che apre la prossima
  const attesa = { ...stato(), legal: [], view: vista({ trick: [{ seat: 0, card: 'B1' }], hand: ['C2', 'D3'], handCounts: [2, 3] }) };
  const presa = { ...stato(), legal: mosse(3), view: vista({ turn: 0, lastTrick: { cards: [{ seat: 0, card: 'B1' }, { seat: 1, card: 'C4' }], winner: 0 }, stockCount: 8 }) };
  assert.equal(nastroDi(briscolaUI, presa), true, 'lo stato dopo la presa ha il nastro');
  step(); arriva(null, attesa);
  assert.equal(doc.title, TITOLO);
  arriva(attesa, presa);                            // lo stato arriva: prima la scena della presa, 1500 ms, senza nastro
  assert.deepEqual(nav.v, [], 'durante la scena della presa non vibra');
  assert.equal(doc.title, TITOLO);
  t.mock.timers.tick(1499);
  assert.deepEqual(nav.v, []);
  t.mock.timers.tick(1);                            // il fotogramma con le mosse: il nastro «Tocca a te»
  assert.deepEqual(nav.v, [VIBRAZIONE]);
  assert.equal(doc.title, TITOLO_TURNO);
});

/** Un tavolo vero con n telefoni e il gioco già partito; ogni telefono ha il suo avviso. */
async function tavolo(game, n){
  const t = createTable('ABCDE');
  const giocatori = Array.from({ length: n }, () => ({ role: 'p' }));
  for (const [i, att] of giocatori.entries()) await handle(t, att, { t: 'ciao', name: `P${i}`, key: String(i).repeat(32) }, { games: GAMES });
  await handle(t, giocatori[0], { t: 'gioco', game }, { games: GAMES });
  const online = new Set(t.members.map((m) => m.id));
  const nav = giocatori.map(() => telefono()), doc = giocatori.map(() => pagina());
  const avvisi = giocatori.map((_, i) => avvisoTurno({ doc: doc[i], nav: nav[i], media: dito }));
  const stati = () => giocatori.map((att) => stateFor(t, att, { games: GAMES, online }));
  return { t, giocatori, online, nav, doc, avvisi, stati };
}

test('con il tavolo vero: in una briscola a due (al meglio di 3) ognuno vibra al più una volta per carta, e mai sui ridisegni', async () => {
  const { t, giocatori, online, nav, doc, avvisi, stati } = await tavolo('briscola', 2);
  const carte = [0, 0];
  // ogni stato disegnato due volte; il salotto è il primo stato
  const manda = () => stati().forEach((s, i) => { const nastro = s.view ? nastroDi(briscolaUI, s) : false; avvisi[i].mostra(s, { nastro }); avvisi[i].mostra(s, { nastro }); });
  manda();
  await handle(t, giocatori[0], { t: 'via' }, { games: GAMES });
  manda();
  for (let guard = 0; t.phase === 'partita'; guard++){
    const sts = stati(), i = sts.findIndex((s) => s.legal?.length);
    assert.equal(doc[i].title, TITOLO_TURNO, 'chi deve giocare ha il titolo');
    assert.equal(doc[1 - i].title, TITOLO, 'l\'altro no');
    await handle(t, giocatori[i], { t: 'mossa', action: sts[i].legal[0] }, { games: GAMES, online });
    carte[i]++;
    manda();
    assert.ok(guard < 400);
  }
  for (const i of [0, 1]){
    assert.ok(nav[i].v.length >= 1 && nav[i].v.length <= carte[i], `P${i}: ${nav[i].v.length} vibrazioni per ${carte[i]} carte`);
    assert.equal(doc[i].title, TITOLO, 'a partita finita il titolo torna «Desco»');
  }
});

test('Mercante in fiera: nell\'estrazione e nei premi tocca al mercante, anche se chi ha carte può sempre venderle', async () => {
  const { t, giocatori, online, nav, doc, avvisi, stati } = await tavolo('mercante-in-rete', 3);
  await handle(t, giocatori[0], { t: 'via' }, { games: GAMES });
  const visti = { vendeSenzaNastro: 0, stati: 0 };
  const entrate = [0, 0, 0], prima = [null, null, null];
  const manda = () => stati().forEach((s, i) => {
    const nastro = nastroDi(mercanteUI, s);
    avvisi[i].mostra(s, { nastro });
    // il titolo dice esattamente ciò che dice il nastro, per ogni posto e in ogni fase
    assert.equal(doc[i].title, nastro ? TITOLO_TURNO : TITOLO, `posto ${i}, fase ${s.view.phase}`);
    if (prima[i] === false && nastro) entrate[i]++;
    prima[i] = nastro;
    if (['estrazione', 'premi'].includes(s.view.phase) && i !== s.view.mercante){
      visti.stati++;
      assert.equal(doc[i].title, TITOLO, 'nell\'estrazione e nei premi non tocca a chi non è il mercante');
      if (s.legal.some((a) => ['vendi', 'togli', 'compra'].includes(a.type))) visti.vendeSenzaNastro++;
    }
  });
  manda();
  // il mercante guida l'asta (lotti, aggiudica o ritira); gli altri offrono una volta per lotto; dopo l'asta le carte e
  // i premi escono da soli (rules.automatica): li fa uscire la sveglia del tavolo
  let now = Date.now();
  for (let k = 0; k < 300 && t.phase === 'partita'; k++){
    const sts = stati(), v = sts[0].view;
    let mosso = false;
    for (const i of [...giocatori.keys()].sort((a, b) => (a === v.mercante) - (b === v.mercante))){
      const l = sts[i].legal; if (!l.length) continue;
      const scelta = l.find((a) => ['lotto', 'aggiudica', 'estrai', 'scopri'].includes(a.type))
        || (i !== v.mercante && v.phase === 'asta' && v.lot && v.lot.by == null ? l.find((a) => a.type === 'offri') : null)
        || (i === v.mercante ? l.find((a) => a.type === 'ritira') : null);
      if (scelta){ await handle(t, giocatori[i], { t: 'mossa', action: scelta }, { games: GAMES, online }); mosso = true; break; }
    }
    if (!mosso){
      const w = wakeAt(t, now);
      if (w == null) break;
      now = Math.max(now, w); tick(t, { games: GAMES, now });
    }
    manda();
  }
  assert.equal(t.phase, 'fine', 'la partita arriva alla fine');
  assert.ok(visti.vendeSenzaNastro > 10, `chi non è il mercante poteva vendere senza che fosse il suo turno (${visti.vendeSenzaNastro} di ${visti.stati})`);
  for (const i of giocatori.keys()) assert.ok(nav[i].v.length <= entrate[i], `posto ${i}: ${nav[i].v.length} vibrazioni per ${entrate[i]} nastri «Tocca a te»`);
});

test('«Silenzioso» è una chiave sola (desco.silenzioso), di base il telefono vibra', () => {
  assert.equal(silenzioso(), false);
  setSilenzioso(true);
  assert.equal(ricordo.get('desco.silenzioso'), '1');
  assert.equal(silenzioso(), true);
  setSilenzioso(false);
  assert.equal(ricordo.get('desco.silenzioso'), null, 'tornando a «Vibra» la chiave sparisce');
  assert.equal(silenzioso(), false);
});

test('menu «⋯»: «Quando tocca a te» con Vibra e Silenzioso, solo dove il telefono sa vibrare', () => {
  const st = { table: { code: 'ABCDE', game: 'briscola', phase: 'partita', members: [] }, me: { id: 'g1', capo: false, seat: 0 } };
  // un interruttore (redesign/17): acceso vibra; il tocco manda il valore opposto a com'è adesso
  const html = menuTavoloHTML({ code: 'ABCDE', st, modo: 'telefoni', vibra: true });
  assert.match(html, /<div class="riga-scelta voce-turno"><svg class="ico" data-ico="vibra"[\s\S]*?<span class="riga-nome">Vibra al tuo turno<\/span><button type="button" class="interruttore" role="switch" aria-checked="true" aria-label="Vibra al tuo turno" data-act="silenzioso" data-val="si">/, 'di base vibra: il tocco lo fa tacere');
  setSilenzioso(true);
  try { assert.match(menuTavoloHTML({ code: 'ABCDE', st, modo: 'telefoni', vibra: true }), /role="switch" aria-checked="false" aria-label="Vibra al tuo turno" data-act="silenzioso" data-val="no"/); }
  finally { setSilenzioso(false); }
  // Safari su iPhone e il computer non vibrano: la scelta non c'è (una scelta che non fa niente non si mostra)
  assert.ok(!/silenzioso|Vibra al tuo turno/.test(menuTavoloHTML({ code: 'ABCDE', st, modo: 'telefoni', vibra: false })));
  // senza vibra il menu chiede a puoVibrare(): navigator.vibrate e matchMedia del browser
  const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), mm = globalThis.matchMedia;
  try {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: telefono() });
    globalThis.matchMedia = mouse;
    assert.ok(!/Vibra al tuo turno/.test(menuTavoloHTML({ code: 'ABCDE', st, modo: 'computer' })), 'il computer (pointer: fine) non la mostra');
    globalThis.matchMedia = dito;
    assert.match(menuTavoloHTML({ code: 'ABCDE', st, modo: 'telefoni' }), /Vibra al tuo turno/, 'il telefono Android sì');
  } finally {
    if (nav) Object.defineProperty(globalThis, 'navigator', nav); else delete globalThis.navigator;
    if (mm) globalThis.matchMedia = mm; else delete globalThis.matchMedia;
  }
});

test('la carta giocata: il titolo torna «Desco» subito; con un rifiuto del tavolo torna «Tocca a te», senza vibrare', () => {
  const doc = pagina(), nav = telefono();
  const a = avvisoTurno({ doc, nav, media: dito });
  a.mostra(stato()); a.mostra(stato(), { nastro: true });
  assert.equal(doc.title, TITOLO_TURNO); assert.deepEqual(nav.v, [VIBRAZIONE]);
  a.giocata();                                      // inviaMossa(): la carta parte dalla mano verso il tavolo
  assert.equal(doc.title, TITOLO, 'hai giocato: non tocca più a te');
  a.giocata(false);                                 // il tavolo rifiuta la mossa: la carta torna in mano
  assert.equal(doc.title, TITOLO_TURNO);
  a.giocata(); a.mostra(stato(), { nastro: true }); // uno stato arrivato prima della mossa, poi giocata()
  a.giocata();
  assert.equal(doc.title, TITOLO);
  a.mostra(stato());                                // la mossa è arrivata: tocca a un altro
  assert.equal(doc.title, TITOLO);
  a.giocata(false);                                 // un rifiuto dopo: il titolo segue l'ultimo stato
  assert.equal(doc.title, TITOLO);
  assert.deepEqual(nav.v, [VIBRAZIONE], 'nessuna vibrazione in più');
  const main = readFileSync(new URL('../../apps/hub/src/main.js', import.meta.url), 'utf8');
  assert.match(main, /if \(action\?\.type === 'gioca'\)\{ suona\('carta', suoni\); turno\.giocata\(\); \}/, 'inviaMossa() lo dice appena la carta parte');
  assert.doesNotMatch(main, /annulla-mossa|ANNULLA_MS/, 'niente più «Annulla la carta» (tolto il 07/12)');
});

test('prima del primo tocco sulla pagina non si chiede la vibrazione (il browser la blocca con un errore)', () => {
  const doc = pagina(), nav = { ...telefono(), userActivation: { hasBeenActive: false } };
  const a = avvisoTurno({ doc, nav, media: dito });
  a.mostra(stato()); assert.equal(a.mostra(stato(), { nastro: true }), false);
  assert.deepEqual(nav.v, []); assert.equal(doc.title, TITOLO_TURNO, 'il titolo cambia lo stesso');
  nav.userActivation.hasBeenActive = true;
  a.mostra(stato()); a.mostra(stato(), { nastro: true });
  assert.deepEqual(nav.v, [VIBRAZIONE]);
});
