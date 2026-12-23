// Solitario · il solitario a sette colonne (nel mondo «Klondike»), per una persona. Ricerca: docs/gaming-hub/ricerca/
// internazionali-e-tavolo.md §B1. Le pagine qui sotto non si aprono da questo ambiente: le regole sono state rilette
// l'11/12/2026 dai riassunti della ricerca sul web, che le citano; quello che non è confermato è scritto in fondo.
//
// CONFERMATO DALLE FONTI
// - Un mazzo da 52 carte. Sette colonne da 1 a 7 carte, l'ultima di ogni colonna scoperta: 28 carte sul tavolo, 24 nel
//   tallone (Wikipedia, https://en.wikipedia.org/wiki/Klondike_(solitaire)).
// - Nelle colonne si scende di un valore alla volta alternando rosso e nero; una fila scoperta si sposta intera o in
//   parte; in una colonna vuota va solo un re, o una fila che comincia con un re (Wikipedia; GNOME Aisleriot,
//   https://help.gnome.org/users/aisleriot/stable/Klondike.html.en).
// - Le quattro basi salgono dall'asso al re, una per seme; si vince quando ci sono tutte le 52 carte (Wikipedia).
// - Dal tallone si gira una carta alla volta oppure tre: delle tre si usa solo quella sopra (Wikipedia; PySol FC,
//   https://pysolfc.sourceforge.io/doc/rules/klondikedraw3.html). Opzione `gira`.
// - Finito il tallone, il pozzo si rigira senza mescolare. Quante volte cambia da fonte a fonte: senza limite per
//   PySol FC e Aisleriot; due volte sole, cioè tre passaggi in tutto, girando tre carte, per BVS
//   (https://www.bvssolitaire.com/rules/klondike.htm). Opzione `passaggi`.
// - La carta in cima a una base può tornare su una colonna (Aisleriot).
// - La carta coperta che resta in cima a una colonna si scopre (tutte le fonti): qui si scopre da sola, perché non
//   c'è scelta.
// NON CONFERMATO, E PER QUESTO NON C'È
// - Un punteggio: le fonti ne danno diversi e nessuno è stato riletto per intero. Si vince o non si vince; `points`
//   dice solo quante carte sono arrivate alle basi.
// - Il passaggio unico girando una carta (lo si legge in molti manuali, ma non in una fonte riletta qui).
// SCELTE DEL MOTORE, NON REGOLE
// - «chiudi»: chi non vede più mosse chiude la partita, che resta non riuscita. Se non c'è più nessuna mossa la
//   partita si chiude da sola.
// - Le carte si danno una riga alla volta (la prima carta di ogni riga scoperta), come si fa a mano.
import { deck52, rankOf, suitOf, FR_SUITS } from '../../packages/engine/src/cards.js';
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

export const COLONNE = 7;
const ROSSO = { H: true, Q: true, F: false, P: false };
export const rossa = (card) => ROSSO[suitOf(card)];

/** La carta può andare in cima alla colonna? Colonna vuota: solo un re. */
export function vaSuColonna(card, col){
  if (!col.su.length) return !col.giu.length && rankOf(card) === 13;
  const cima = col.su[col.su.length - 1];
  return rossa(card) !== rossa(cima) && rankOf(card) === rankOf(cima) - 1;
}
/** La carta può andare sulla base del suo seme? basi: quante carte ha ogni base. */
export const vaSuBase = (card, basi) => rankOf(card) === basi[suitOf(card)] + 1;
/** Quante carte ha ogni base. Nello stato le basi tengono le carte (nessuna carta sparisce dallo stato). */
const contiBasi = (s) => Object.fromEntries(FR_SUITS.map((x) => [x, s.basi[x].length]));
const inBase = (s) => FR_SUITS.reduce((t, x) => t + s.basi[x].length, 0);
const puoRigirare = (s) => !s.tallone.length && s.pozzo.length > 0 && (!s.options.passaggi || s.passaggio < s.options.passaggi);

/** Le carte che si muovono da un posto: [] se da lì non si può. da: 'pozzo', 'c0'…'c6', 'bH' 'bQ' 'bF' 'bP'. */
function presa(s, da, n = 1){
  if (da === 'pozzo') return n === 1 && s.pozzo.length ? [s.pozzo[s.pozzo.length - 1]] : [];
  if (da?.[0] === 'c'){
    const col = s.cols[Number(da.slice(1))];
    return col && Number.isInteger(n) && n >= 1 && n <= col.su.length ? col.su.slice(-n) : [];
  }
  if (da?.[0] === 'b' && s.basi[da[1]]?.length && n === 1) return [s.basi[da[1]][s.basi[da[1]].length - 1]];
  return [];
}

function mosse(s){
  const out = [], basi = contiBasi(s);
  if (s.tallone.length || puoRigirare(s)) out.push({ type: 'gira' });
  const verso = (da, n, card, base) => {
    if (base && vaSuBase(card, basi)) out.push({ type: 'sposta', da, a: 'base', n: 1 });
    s.cols.forEach((col, j) => { if (da !== `c${j}` && vaSuColonna(card, col)) out.push({ type: 'sposta', da, a: `c${j}`, n }); });
  };
  if (s.pozzo.length) verso('pozzo', 1, s.pozzo[s.pozzo.length - 1], true);
  s.cols.forEach((col, i) => {
    for (let n = 1; n <= col.su.length; n++){
      // un re che è già il fondo della sua colonna non si sposta su un'altra colonna vuota: non cambia niente
      if (n === col.su.length && !col.giu.length && rankOf(col.su[0]) === 13){
        if (n === 1 && vaSuBase(col.su[0], basi)) out.push({ type: 'sposta', da: `c${i}`, a: 'base', n: 1 });
        continue;
      }
      verso(`c${i}`, n, col.su[col.su.length - n], n === 1);
    }
  });
  for (const x of FR_SUITS) if (s.basi[x].length){
    const card = s.basi[x][s.basi[x].length - 1];
    s.cols.forEach((col, j) => { if (vaSuColonna(card, col)) out.push({ type: 'sposta', da: `b${x}`, a: `c${j}`, n: 1 }); });
  }
  return out;
}

function chiudiSeFinita(s){
  if (inBase(s) === 52){ s.phase = 'over'; s.vinta = true; return; }
  if (!mosse(s).length){ s.phase = 'over'; s.vinta = false; }
}

export default {
  id: 'solitario',
  name: 'Solitario',
  players: { allowed: [1] },
  options: {
    gira: { default: 1, values: [1, 3], advanced: false,
      label: 'Quante carte giri dal tallone?', names: { 1: 'Una carta', 3: 'Tre carte' },
      help: 'Se ne giri tre, giochi solo quella in cima: è più difficile.' },
    passaggi: { default: 0, values: [0, 3], advanced: true,
      label: 'Quante volte puoi scorrere il tallone?', names: { 0: 'Quante vuoi', 3: 'Tre volte' },
      help: 'Quando il tallone finisce, rigiri il pozzo e ricominci. Con «Tre volte», dopo il terzo passaggio non lo rigiri più.' },
  },

  setup({ options, rng }){
    const mazzo = shuffle(deck52(), rng);
    const cols = Array.from({ length: COLONNE }, () => ({ giu: [], su: [] }));
    for (let r = 0; r < COLONNE; r++) for (let c = r; c < COLONNE; c++) (c === r ? cols[c].su : cols[c].giu).push(mazzo.shift());
    return { n: 1, options, phase: 'play', cols, tallone: mazzo, pozzo: [], basi: { H: [], Q: [], F: [], P: [] },
      passaggio: 1, mosse: 0, vinta: false, chiusa: false, last: null };
  },

  legal(s, seat){
    if (s.phase !== 'play' || seat !== 0) return [];
    // «chiudi» c'è sempre, per prima: con il tallone che si rigira senza limite una partita potrebbe non finire mai
    return [{ type: 'chiudi' }, ...mosse(s)];
  },

  apply(state, seat, action){
    if (state.phase !== 'play') throw new RuleError('La partita è finita.');
    if (seat !== 0) throw new RuleError('Non è il tuo turno.', 'turno');
    const s = structuredClone(state);
    if (action?.type === 'chiudi'){ s.phase = 'over'; s.vinta = false; s.chiusa = true; return s; }
    if (action?.type === 'gira'){
      if (s.tallone.length){
        // le carte girate vanno sul pozzo una sopra l'altra: l'ultima girata è quella che si gioca
        const girate = [];
        for (let k = 0; k < s.options.gira && s.tallone.length; k++){ girate.push(s.tallone.shift()); s.pozzo.push(girate[girate.length - 1]); }
        s.mosse++;
        s.last = { n: s.mosse, type: 'gira', da: 'tallone', a: 'pozzo', carte: girate, scoperta: null };
      } else if (puoRigirare(s)){
        s.tallone = s.pozzo; s.pozzo = []; s.passaggio++;      // rigirato senza mescolare: stesso ordine di prima
        // le carte tornate nel tallone sono coperte: nell'ultima mossa non ci sono
        s.mosse++;
        s.last = { n: s.mosse, type: 'rigira', da: 'pozzo', a: 'tallone', carte: [], scoperta: null };
      } else throw new RuleError(s.pozzo.length ? 'Hai finito i passaggi del tallone.' : 'Il tallone è finito.');
      chiudiSeFinita(s);
      return s;
    }
    if (action?.type !== 'sposta') throw new RuleError('Mossa non valida.');
    const { da, a } = action, n = action.n ?? 1;
    const carte = presa(s, da, n);
    if (!carte.length) throw new RuleError('Da lì non puoi prendere queste carte.');
    if (a === 'base'){
      if (da?.[0] === 'b' || carte.length !== 1 || !vaSuBase(carte[0], contiBasi(s))) throw new RuleError('Questa carta non va sulla base: si sale dall’asso al re, seme per seme.');
    } else {
      const col = a?.[0] === 'c' ? s.cols[Number(a.slice(1))] : null;
      if (!col || a === da) throw new RuleError('Mossa non valida.');
      if (!vaSuColonna(carte[0], col)) throw new RuleError(col.su.length || col.giu.length
        ? 'Questa carta non può andare qui: si scende di uno alternando rosso e nero.' : 'In una colonna vuota va solo un re.');
    }
    // toglie
    let scoperta = null;
    if (da === 'pozzo') s.pozzo.pop();
    else if (da[0] === 'b') s.basi[da[1]].pop();
    else {
      const col = s.cols[Number(da.slice(1))];
      col.su.splice(-n, n);
      if (!col.su.length && col.giu.length){ scoperta = col.giu.pop(); col.su.push(scoperta); }      // la carta coperta in cima si scopre
    }
    // mette
    if (a === 'base') s.basi[suitOf(carte[0])].push(carte[0]);
    else s.cols[Number(a.slice(1))].su.push(...carte);
    s.mosse++;
    s.last = { n: s.mosse, type: 'sposta', da, a, carte: carte.slice(), scoperta };
    chiudiSeFinita(s);
    return s;
  },

  /**
   * Il tavolo e il giocatore vedono le stesse cose: le carte scoperte. Mai le carte coperte delle colonne (solo quante
   * sono) né quelle del tallone (solo quante sono), neanche dopo il primo passaggio. Del pozzo si vedono le ultime tre,
   * come sul tavolo quando si gira a tre; si gioca solo l'ultima.
   */
  view(s, seat){
    const v = {
      phase: s.phase, turn: s.phase === 'play' ? 0 : null, seats: 1,
      cols: s.cols.map((c) => ({ giu: c.giu.length, su: c.su })),
      nelTallone: s.tallone.length, pozzo: s.pozzo.slice(-3), pozzoCount: s.pozzo.length,
      basi: contiBasi(s), inBase: inBase(s), gira: s.options.gira, passaggi: s.options.passaggi, passaggio: s.passaggio,
      rigira: puoRigirare(s), mosse: s.mosse, vinta: s.vinta, chiusa: s.chiusa,
      // l'ultima mossa, copiata dallo stato: solo carte scoperte (quelle girate, spostate o appena scoperte)
      last: s.last ? { ...s.last, carte: s.last.carte.slice() } : null,
    };
    if (seat != null) v.seat = seat;
    return v;
  },

  /** Riuscito: tutte le 52 carte sulle basi. points: le carte arrivate alle basi. */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: 0 };
    return { over: true, turn: null, result: { points: [inBase(s)], winners: s.vinta ? [0] : [], draw: false, riuscito: s.vinta, mosse: s.mosse } };
  },
};
