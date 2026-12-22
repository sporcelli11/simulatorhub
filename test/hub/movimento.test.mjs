// Movimento (08-storie-e-percorso §7): tempi dai token, solo transform e opacity, niente animazioni infinite, e con
// prefers-reduced-motion niente movimento ma la presa ancora in vista almeno 400 ms. Le misure nel browser sono in
// tools/e2e/hub-partita.mjs (passo M); qui le regole che si controllano senza browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { GAMES } from '../../games/index.js';
import { createMatch, resolveOptions } from '../../packages/engine/src/match.js';

const ROOT = new URL('../../', import.meta.url);
const css = (f) => readFileSync(new URL(f, ROOT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const { durata, snapshot, play, leggiMano, carteAppena, manoNuova, APPENA } = await import('../../apps/hub/src/motion.js');

/** Finge il browser: i token che il CSS darebbe e la preferenza «meno movimento». */
function finto({ tokens = {}, meno = false } = {}){
  globalThis.document = { documentElement: {} };
  globalThis.getComputedStyle = () => ({ getPropertyValue: (n) => tokens[n] ?? '' });
  globalThis.matchMedia = (q) => ({ matches: meno && /reduce/.test(q) });
  globalThis.Element = { prototype: { animate(){} } };
}
function via(){ for (const k of ['document', 'getComputedStyle', 'matchMedia', 'Element']) delete globalThis[k]; }

test('movimento: i tempi si leggono dai token, in ms o in s (la build scrive .32s)', () => {
  finto({ tokens: { '--dur-1': '100ms', '--dur-3': '.32s', '--dur-4': '0ms' } });
  try {
    assert.equal(durata('--dur-1'), 100);
    assert.equal(durata('--dur-3'), 320);
    assert.equal(durata('--dur-4'), 0);
    assert.equal(durata('--dur-2'), 0, 'token assente: niente movimento');
  } finally { via(); }
});

test('meno movimento: snapshot e play non toccano la pagina (nessuna animazione)', () => {
  // si leggono solo i nomi delle carte della mano (M6, l'evidenza della carta appena presa resta ferma), senza misure
  const pagina = { querySelectorAll(sel){ if (sel === '.tel-mano [data-card]') return []; throw new Error('con meno movimento la pagina non si misura'); }, querySelector(){ return null; } };
  finto({ tokens: { '--dur-3': '0ms' }, meno: true });
  try {
    const prima = snapshot(pagina);
    assert.equal(prima.size, 0);
    assert.doesNotThrow(() => play(pagina, prima));
  } finally { via(); }
  // anche senza la preferenza: token a 0 vuol dire niente movimento
  finto({ tokens: { '--dur-3': '0ms' } });
  try { assert.equal(snapshot(pagina).size, 0); } finally { via(); }
});

test('movimento: le carte che il gioco gira sul posto (data-gira, il Cucù) non volano e non entrano dal mazzo', () => {
  const carta = (k, gira) => ({ animate(){ this.mosse = (this.mosse || 0) + 1; return {}; }, getAttribute: (a) => (a === 'data-card' ? k : null),
    closest: (sel) => (sel === '[data-gira]' && gira ? {} : null), getBoundingClientRect: () => ({ left: 10, top: 10, width: 50, height: 80 }) });
  const girata = carta('B5', true), nuova = carta('C7', false);
  const pagina = { querySelectorAll: (sel) => (sel === '[data-card]' ? [girata, nuova] : []), querySelector: () => null };
  finto({ tokens: { '--dur-2': '200ms', '--dur-3': '320ms', '--dur-4': '480ms' } });
  try {
    const prima = new Map(); prima.fatto = true;   // annotato con il movimento acceso, senza carte (la girata comincia)
    play(pagina, prima);
    assert.equal(nuova.mosse, 1, 'una carta nuova entra dal mazzo (M3)');
    assert.equal(girata.mosse, undefined, 'quella che si gira sul posto no: il giro è suo (games/cucu/style.css)');
  } finally { via(); }
});

test('meno movimento: i token valgono 0 anche sulla TV; sulla TV con il movimento ×1,25 (13 §3)', () => {
  const t = css('apps/hub/src/tokens.css');
  // le quattro durate e i due tempi delle scene; i nomi di prima restano come alias
  for (const [n, v] of [['rapido', 100], ['base', 200], ['ampio', 320], ['lungo', 480], ['etichetta', 1200], ['scena', 1800]]) assert.match(t, new RegExp(`--dur-${n}: ${v}ms;`), `tokens.css: --dur-${n}`);
  for (const [vecchio, nuovo] of [[1, 'rapido'], [2, 'base'], [3, 'ampio'], [4, 'lungo']]) assert.ok(t.includes(`--dur-${vecchio}: var(--dur-${nuovo});`), `alias --dur-${vecchio}`);
  for (const a of ['--dur-pressione: var(--dur-rapido)', '--dur-scelta: var(--dur-base)', '--dur-pioggia: var(--dur-lungo)', '--curva: var(--curva-arrivo)', '--curva-entra: var(--curva-uscita)']) assert.ok(t.includes(a), `alias ${a}`);
  const ridotto = t.match(/@media \(prefers-reduced-motion: reduce\) \{\s*:root \{([^}]*)\}/);
  assert.ok(ridotto, 'tokens.css: manca la regola di meno movimento');
  for (const n of ['rapido', 'base', 'ampio', 'lungo']) assert.match(ridotto[1], new RegExp(`--dur-${n}: 0ms;`), `tokens.css: --dur-${n} non va a 0`);
  // le scene restano (ferme) anche con meno movimento: l'informazione non si perde
  for (const n of ['etichetta', 'scena']) assert.match(ridotto[1], new RegExp(`--dur-${n}: [1-9]\\d{2,3}ms;`), `tokens.css: --dur-${n} con meno movimento`);
  const tv = css('apps/hub/src/tv.css');
  assert.match(tv, /html\[data-schermo="tv"\] \{ --dur-rapido: 125ms; --dur-base: 250ms; --dur-ampio: 400ms; --dur-lungo: 600ms; --dur-etichetta: 1500ms; --dur-scena: 2250ms; \}/);
  assert.match(tv, /@media \(prefers-reduced-motion: reduce\) \{ html\[data-schermo="tv"\] \{ --dur-rapido: 0ms; --dur-base: 0ms; --dur-ampio: 0ms; --dur-lungo: 0ms; --dur-etichetta: 1250ms; --dur-scena: 1750ms; \} \}/,
    'la regola della TV è più forte di :root: con meno movimento va rimessa a 0');
});

test('movimento: nessun tempo scritto a mano nei CSS (solo token), nessuna curva «ease» generica', () => {
  const files = ['apps/hub/src/partita.css', 'apps/hub/src/cards.css', 'apps/hub/src/tv.css', 'apps/hub/src/arene.css', 'apps/hub/src/componenti.css', 'apps/hub/src/menu.css', 'apps/hub/src/scena.css', 'apps/hub/src/trasmissione.css',
    ...Object.keys(GAMES).map((id) => `games/${id}/style.css`).filter((f) => existsSync(new URL(f, ROOT)))];
  for (const f of files){
    const c = css(f);
    for (const [, v] of c.matchAll(/(?:transition|animation)\s*:\s*([^;}]+)/g)){
      if (/^none\b/.test(v.trim())) continue;
      // il ciclo dei puntini di attesa (componenti.css) è l'unico tempo fisso: dice «aspetta», non è un movimento di gioco
      if (/\bpuntini\b/.test(v)) continue;
      assert.doesNotMatch(v, /(^|[\s,])\d*\.?\d+m?s\b/, `${f}: tempo scritto a mano in «${v.trim()}»`);
      assert.doesNotMatch(v, /\bease(-in|-out|-in-out)?\b/, `${f}: curva generica in «${v.trim()}»`);
    }
  }
});

test('movimento: niente animazioni infinite, «batte» tolta, keyframes solo con transform e opacity', () => {
  const files = ['apps/hub/src/partita.css', 'apps/hub/src/cards.css', 'apps/hub/src/tv.css', 'apps/hub/src/arene.css', ...Object.keys(GAMES).map((id) => `games/${id}/style.css`).filter((f) => existsSync(new URL(f, ROOT)))];
  for (const f of files){
    const c = css(f);
    assert.doesNotMatch(c, /\binfinite\b/, `${f}: animazione infinita`);
    assert.doesNotMatch(c, /\bbatte\b/, `${f}: «batte»`);
    for (const [, corpo] of c.matchAll(/@keyframes [\w-]+ \{([\s\S]*?\})\s*\}/g)){
      // visibility è un salto alla fine (l'etichetta di M9 sparisce del tutto), non un movimento
      for (const [, prop] of corpo.matchAll(/([\w-]+)\s*:/g)) assert.ok(['transform', 'opacity', 'visibility'].includes(prop), `${f}: keyframes con ${prop}`);
    }
    for (const [, valore] of c.matchAll(/transition\s*:\s*([^;}]+)/g)){
      const piatto = valore.replace(/\([^()]*\)/g, '').replace(/\([^()]*\)/g, '');   // via le parentesi (anche annidate)
      for (const parte of piatto.split(',')) assert.match(parte.trim(), /^(transform|opacity|none)\b/, `${f}: transizione di ${parte.trim()}`);
    }
  }
});

// M2: la presa resta in vista almeno 400 ms. È un fotogramma del gioco (ui.frames, un tempo di JavaScript), non un
// token: resta uguale con meno movimento.
const SEATS = { briscola: 2, scopa: 2, scopone: 4, rubamazzo: 2, tressette: 2, 'scopa-15': 2, cirulla: 2, traversone: 3 };
for (const [id, n] of Object.entries(SEATS)){
  test(`${id}: la presa resta in vista almeno 400 ms, anche con meno movimento (M2)`, async () => {
    const ui = (await import(`../../games/${id}/ui.js`)).default;
    const g = GAMES[id];
    const m = createMatch(g.rules, { seats: n, options: resolveOptions(g.rules, id === 'tressette' ? { punti: 21 } : {}) });
    const members = Array.from({ length: n }, (_, i) => ({ id: `g${i}`, name: `G${i}`, seat: i, bot: null, capo: !i, on: true }));
    const st = () => ({ table: { code: 'ABCDE', phase: 'partita', game: id, options: m.options, members }, me: { id: 'g0', seat: 0, capo: true }, view: m.view(0), legal: m.legal(0), status: m.status() });
    let visti = 0;
    for (let k = 0; k < 400 && !m.status().over && visti < 3; k++){
      const prima = st();
      const who = Array.from({ length: n }, (_, s) => s).find((s) => m.legal(s).length);
      if (who == null) break;
      const legal = m.legal(who);
      m.act(who, legal.find((a) => a.take?.length) || legal[0]);
      const fr = ui.frames(prima, st());
      if (fr.length > 1){ visti++; assert.ok(fr[0].ms >= 400, `${id}: presa in vista ${fr[0].ms} ms`); }
    }
    assert.ok(visti > 0, 'almeno una presa vista');
  });
}

// M6 · la carta appena presa (segnalazione di Sergio del 18/12/2026: «quando uno prende o pesca una carta e questa va in
// mano, si deve rendere più evidente tra le altre»). La logica è in carteAppena; leggiMano legge la pagina; play mette la
// classe. Le partite vere nel browser (Burraco, Scala 40, Ramino, Briscola e gli altri) sono state guardate a parte.
const mano = (carte, { mie = [], tocca = true } = {}) => ({ mano: new Set(carte), mie: new Set([...carte, ...mie]), tocca });
const lista = (s) => [...s].sort();

test('M6: la carta pescata o presa si evidenzia, sola, finché non fai la tua mossa', () => {
  const pesca = carteAppena(mano(['H5#1', 'Q9#1', 'F4#1']), mano(['H5#1', 'Q9#1', 'F4#1', 'P7#2']));
  assert.deepEqual(lista(pesca), ['P7#2'], 'la carta pescata');
  assert.deepEqual(lista(carteAppena(mano(['H13#1', 'Q5#1']), mano(['H13#1', 'H13#2', 'Q5#1']))), ['H13#2'], 'con due mazzi: solo la copia arrivata, non la gemella');
  assert.deepEqual(lista(carteAppena(mano(['H5#1', 'Q9#1']), mano(['H5#1', 'Q9#1', 'F2#1', 'P8#2', 'J1']))), ['F2#1', 'J1', 'P8#2'], 'gli scarti presi tutti insieme');
  assert.deepEqual(lista(carteAppena(mano(['B1', 'C3', 'D7']), mano(['C3', 'D7', 'S5']))), ['S5'], 'Briscola: giocata e pescata nello stesso disegno');
  const ora = mano(['H5#1', 'Q9#1', 'F4#1', 'P7#2']);
  assert.deepEqual(lista(carteAppena(ora, ora, new Set(['P7#2']))), ['P7#2'], 'resta a ogni disegno (scegli una carta, riordini la mano)');
  assert.deepEqual(lista(carteAppena(ora, mano(['P7#2', 'F4#1', 'Q9#1', 'H5#1']), new Set(['P7#2']))), ['P7#2'], 'riordinare non la spegne');
  assert.equal(carteAppena(ora, mano(['H5#1', 'Q9#1', 'P7#2']), new Set(['P7#2'])).size, 0, 'scarti, giochi o cali una carta: si spegne');
  assert.equal(carteAppena(ora, mano(['H5#1', 'Q9#1', 'F4#1', 'P7#2'], { tocca: false }), new Set(['P7#2'])).size, 0, 'il tuo turno finisce: si spegne');
  assert.deepEqual(lista(carteAppena(mano(['P7#2'], { tocca: false }), mano(['P7#2']), new Set(['P7#2']))), ['P7#2'], 'non è il tuo turno e non cambia niente: resta (Briscola)');
});

test('M6: niente evidenza sulla distribuzione, su una mano tutta nuova e sulle carte tue che tornano in mano', () => {
  assert.equal(carteAppena(null, mano(['B1', 'C3', 'D7'])).size, 0, 'schermata nuova, partita che comincia');
  assert.equal(carteAppena(mano([]), mano(['B1', 'C3', 'D7'])).size, 0, 'Scopa, Rubamazzo: tre carte nuove a mano vuota');
  assert.equal(carteAppena(mano(['F3#1']), mano(['H1#1', 'H2#1', 'Q4#2', 'Q7#1', 'F8#1', 'F9#2', 'P1#1', 'P5#2', 'P6#1', 'P12#2', 'J3'])).size, 0, 'Burraco: il pozzetto al volo');
  const vecchia = ['H13#1', 'H2#1', 'Q4#2', 'Q7#1', 'F8#1', 'F9#2', 'P1#1', 'P5#2', 'P6#1', 'P12#2', 'J3'];
  const nuova = ['H13#1', 'H3#2', 'Q5#2', 'Q8#1', 'F10#1', 'F11#2', 'P2#1', 'P7#2', 'P9#1', 'P13#2', 'J1'];
  assert.equal(carteAppena(mano(vecchia), mano(nuova)).size, 0, 'una smazzata nuova con una carta uguale alla vecchia (due mazzi)');
  assert.equal(carteAppena(mano(['C5']), mano(['S4'])).size, 0, 'Cucù: lo scambio della carta sola');
  // Scala 40: i giochi preparati per l'apertura tornano in mano; la carta del pozzo, nella zona della mano, sì che è presa
  const preparati = mano(['H5#1', 'F9#1'], { mie: ['Q2#1', 'Q3#1', 'Q4#1'] });
  assert.equal(carteAppena(preparati, mano(['H5#1', 'F9#1', 'Q2#1', 'Q3#1', 'Q4#1'])).size, 0, 'riprendere i giochi preparati non è prendere');
  assert.deepEqual(lista(carteAppena(mano(['H5#1', 'F9#1']), mano(['H5#1', 'F9#1', 'F12#2']))), ['F12#2'], 'la carta presa dal pozzo');
});

/** Un elemento finto: dentro = i selettori dei contenitori in cui sta (closest), classi vere. */
function cartaFinta(k, dentro = []){
  const cls = new Set(['carta']);
  return { k, getAttribute: (a) => (a === 'data-card' ? k : null), closest: (sel) => (sel.split(',').some((s) => dentro.includes(s.trim())) ? {} : null),
    classList: { contains: (c) => cls.has(c), toggle: (c, si) => (si ? cls.add(c) : cls.delete(c)), add: (c) => cls.add(c), remove: (c) => cls.delete(c) }, cls };
}

test('M6: leggiMano tiene fuori le pile (mazzo, pozzo) e le carte preparate, e sa se tocca a te', () => {
  const carte = [cartaFinta('H5#1'), cartaFinta('F9#1'), cartaFinta('F12#2', ['[data-trascina="pozzo"]', '[data-trascina]']), cartaFinta('Q2#1', ['[data-trascina]']), cartaFinta('P1#1', ['[data-play="pozzo"]'])];
  const pagina = { querySelectorAll: (sel) => (sel === '.tel-mano [data-card]' ? carte : []), querySelector: (sel) => (sel === '.tel-mano .momento.tocca' ? {} : null) };
  const m = leggiMano(pagina);
  assert.deepEqual(lista(m.mano), ['F9#1', 'H5#1']);
  assert.deepEqual(lista(m.mie), ['F9#1', 'H5#1', 'Q2#1'], 'le carte preparate sono tue, le pile no');
  assert.equal(m.tocca, true);
});

test('M6: play mette la classe alla carta arrivata e la toglie alla tua mossa, anche con meno movimento', () => {
  let carte = ['H5#1', 'Q9#1', 'F4#1'].map((k) => cartaFinta(k));
  const pagina = { querySelectorAll: (sel) => (sel === '.tel-mano [data-card]' ? carte : []), querySelector: (sel) => (sel === '.tel-mano .momento.tocca' ? {} : null) };
  finto({ tokens: { '--dur-3': '0ms' }, meno: true });
  try {
    play(pagina, null, { deal: true });
    let prima = snapshot(pagina);
    carte = [...carte, cartaFinta('P7#2')];                // hai pescato
    play(pagina, prima);
    assert.deepEqual(carte.filter((c) => c.cls.has(APPENA)).map((c) => c.k), ['P7#2']);
    prima = snapshot(pagina);
    carte = carte.map((c) => cartaFinta(c.k));             // il disegno nuovo (morph) non ha la classe
    play(pagina, prima);
    assert.deepEqual(carte.filter((c) => c.cls.has(APPENA)).map((c) => c.k), ['P7#2'], 'rimessa dopo il disegno');
    prima = snapshot(pagina);
    carte = carte.filter((c) => c.k !== 'Q9#1');           // hai scartato
    play(pagina, prima);
    assert.deepEqual(carte.filter((c) => c.cls.has(APPENA)).map((c) => c.k), [], 'la tua mossa la spegne');
    play(pagina, null, { deal: true });
  } finally { via(); }
});

test('M6: lo stile della carta appena presa usa i token, non si anima e regge i browser delle TV', () => {
  const c = css('apps/hub/src/cards.css');
  const regole = [...c.matchAll(/([^{}]*\.appena-presa[^{}]*)\{([^}]*)\}/g)];
  assert.ok(regole.length >= 2, 'la carta appena presa e la carta appena presa scelta');
  for (const [, sel, corpo] of regole){
    assert.match(sel, /\.tel-mano /, 'solo nella mano del telefono');
    assert.doesNotMatch(corpo, /animation|transition|transform/, 'ferma: niente animazione, niente transform (la carta scelta ha il suo)');
    assert.match(corpo, /var\(--oro-|var\(--attenzione\)/, 'l’oro dei token');
  }
  assert.match(regole[0][2], /top\s*:/, 'più alta di qualche pixel');
  assert.doesNotMatch(c, /:has\(|color-mix\(/);
  assert.doesNotMatch(readFileSync(new URL('games/burraco/ui.js', ROOT), 'utf8'), /bu-nuova/, 'il Burraco non ha più l’anello azzurro: vale l’evidenza di tutti');
});

test('mano nuova sul tavolo: le carte vecchie svaniscono prima solo se nessuno prende', () => {
  const prima = (extra = {}) => Object.assign(new Map([['A', { el: {} }], ['B', { el: {} }], ['M', { el: {}, mano: true }]]), extra);
  const tavolo = [{ mano: false }];
  assert.equal(manoNuova(prima(), new Set(), tavolo), true);
  assert.equal(manoNuova(prima({ prende: { left: 0 } }), new Set(), tavolo), false, 'qualcuno prende: le carte vanno da lui');
  assert.equal(manoNuova(prima(), new Set(['A']), tavolo), false, 'una carta sola sparita: una mossa, non una mano');
  assert.equal(manoNuova(prima(), new Set(), [{ mano: true }]), false, 'niente di nuovo sul tavolo');
  assert.equal(manoNuova(null, new Set(), tavolo), false);
});
