// Quiz · regole (fino all'1/1/2027 «Quiz delle feste»). Un quiz di casa a scelta multipla, ognuno per sé (ricerca:
// docs/gaming-hub/ricerca/giochi-delle-feste.md §6, riga «Quizzone di casa»). Il quiz non ha un regolamento di
// tradizione: la voce https://it.wikipedia.org/wiki/Quiz (letta il 10/12/2026) dice solo che è «una serie di domande» e
// non dà regole. Qui valgono quelle più semplici, scelte con l'utente:
// - N domande, ognuna con 4 risposte, una sola giusta. La TV mostra domanda e risposte, ognuno risponde dal telefono.
// - Si risponde una volta sola e non si cambia. Quando hanno risposto tutti la risposta giusta si scopre da sola.
// - Chi non ha risposto quando la domanda si chiude non prende punti. Con un tempo la chiude il tavolo; senza fretta il
//   capotavola («chiudi»).
// Dal 20/12/2026, su richiesta dell'utente (spunto di meccaniche, non di contenuti, dai quiz da salotto con il telefono):
// - Argomento (opzione «categoria»): uno solo (CATEGORIE di domande.js) o «Argomenti misti». Dall'1/1/2027, su richiesta di
//   Sergio («domande banali, andrebbero messe per categorie»), gli argomenti sono dieci e si scelgono in vista al tavolo
//   (`vetrina`). Con gli argomenti misti le domande girano: prima una per argomento, poi si ricomincia, così nessun
//   argomento riempie la partita. Le feste restano fuori dai misti: si scelgono da sole.
// - Difficoltà (opzione «difficolta», dall'1/1/2027 sera, chiesta da Sergio): «Facile», «Media», «Difficile» o «Crescente»,
//   che parte dalle facili e finisce con le difficili (`livelloDi`). Se un argomento finisce le domande di un livello si
//   passa al livello più vicino. I punti non cambiano con il livello.
// - Tempo (opzione «tempo», secondi; 0 = senza fretta). Dal 22/12/2026 lo tiene il tavolo (`automatica`, con lo stato
//   deterministico come prima): allo scadere chiude lui la domanda, e dopo la scoperta passa da solo alla domanda dopo
//   (LETTURA ms; anche senza fretta). Prima il tempo lo contava il telefono del capotavola: se si bloccava il quiz si
//   fermava, e appena aveva risposto poteva chiudere e lasciare fuori gli altri.
// - Velocità (opzione «velocita»): conta l'ORDINE in cui le risposte arrivano al tavolo, che il motore conosce (l'ordine
//   delle mosse nel registro), non i millisecondi. La prima risposta giusta vale VELOCI[0] punti, la seconda VELOCI[1],
//   le altre giuste 1. Con «no», 1 punto a ogni risposta giusta. LIMITE: tra due telefoni che toccano quasi insieme
//   decide la rete (qualche decimo).
// - Spareggio (opzione «spareggio»): dopo l'ultima domanda, se i primi sono pari, una domanda in più a cui rispondono
//   solo loro; vince (1 punto in più) chi dà per primo la risposta giusta. Se nessuno la indovina, un'altra, fino a
//   SPAREGGI domande; poi vincono insieme. Le domande dello spareggio si scelgono in setup (riserva, segreta). Anche gli
//   altri possono rispondere, per gioco: non prendono punti e nessuno li aspetta.
// - Vince chi ha più punti; se i primi sono pari (spareggio spento o finito senza risposte giuste), vincono insieme.
//   Se nessuno ha fatto punti non vince nessuno: è un pari, come il 60 a 60 della Briscola.
// Nome e domande sono nostri (games/quiz/domande.js); nessun marchio (proprieta-intellettuale.md §2 e tabella dei quiz).
// La ricerca prevede anche le squadre, la prenotazione e le domande scritte dalla famiglia: NON realizzate.
//
// Mosse: { type: 'rispondi', r: 0..3 } (r = il posto della risposta come si vede al tavolo), 'chiudi' (solo senza fretta)
// e 'avanti'. «chiudi» e «avanti» sono mosse di servizio: le regole le danno a tutti, il tavolo le lascia al capotavola
// (SERVICE in services/table/src/table.js), come «avanti» negli altri giochi.
// { type: 'chiudi' | 'avanti', tavolo: true } sono le stesse mosse fatte dal tavolo quando il tempo è finito
// (`automatica`). Il campo in più serve perché il tavolo toglie dal telefono la mossa identica a quella che farà da solo:
// così il capotavola tiene il suo «Avanti» e può andare avanti prima.
//
// Segreti dello stato: quali domande verranno, in che ordine, dove sta la risposta giusta (ordine), e fino alla
// scoperta che cosa ha risposto ognuno. Il caso entra solo in setup: scelta e ordine delle domande, ordine delle
// risposte. Lo stato tiene i numeri delle domande, non i testi (li mette view da domande.js).
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { DOMANDE, CATEGORIA, CATEGORIE, LIVELLO } from './domande.js';
import { durataScoperta } from './scoperta.js';

/** Un numero tra 0 e 1 da un testo, sempre lo stesso (FNV-1a, come sorte() di bot.js). */
function sorteDi(testo){
  let h = 0x811c9dc5;
  for (let i = 0; i < testo.length; i++){ h ^= testo.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13;
  return (h >>> 0) / 0x100000000;
}

export const RISPOSTE = 4;
/** I punti della prima e della seconda risposta giusta quando conta la velocità; le altre giuste valgono 1. */
export const VELOCI = Object.freeze([3, 2]);
/** Quante domande di spareggio al più. */
export const SPAREGGI = 3;
/** Quanto resta in vista la risposta giusta prima della domanda dopo (ms), finita la scoperta. */
export const LETTURA = 6000;
/** Le scelte del tempo per rispondere, in secondi (0 = senza fretta). */
export const TEMPI = Object.freeze([0, 10, 20, 30]);
const NOMI_CATEGORIE = Object.freeze({ tutte: 'Argomenti misti', storia: 'Storia', geografia: 'Geografia', scienza: 'Scienza e natura', cinema: 'Cinema e TV', musica: 'Musica',
  sport: 'Sport', libri: 'Arte e libri', cucina: 'Cucina', giochi: 'Carte e giochi', feste: 'Feste e tradizioni' });
/** Gli argomenti che entrano negli «Argomenti misti». */
export const MISTI = Object.freeze(CATEGORIE.filter((c) => c !== 'feste'));
/** Il livello della domanda numero i (da 0) di una partita di n: un livello solo, o «Crescente»: i primi tre decimi facili,
 *  fino a sette decimi medie, poi difficili (anche lo spareggio). */
export const livelloDi = (difficolta, i, n) => ({ facile: 1, media: 2, difficile: 3 })[difficolta] ?? (i < Math.round(n * .3) ? 1 : i < Math.round(n * .7) ? 2 : 3);
/** Dove si cerca quando un livello è finito: prima il più vicino. */
const VICINI = Object.freeze({ 1: [1, 2, 3], 2: [2, 3, 1], 3: [3, 2, 1] });
/** I numeri delle domande di una partita, in ordine, più quelle dello spareggio. Con gli argomenti misti gli argomenti
 *  girano, in un ordine a caso: una domanda per argomento e poi da capo. Le domande a riposo non hanno argomento e non escono. */
function scegli({ categoria, difficolta, n, rng }){
  const argomenti = categoria === 'tutte' ? shuffle(MISTI, rng) : [categoria], out = [];
  const pile = new Map(argomenti.map((c) => [c, [1, 2, 3].map((l) => shuffle(DOMANDE.map((_, i) => i).filter((i) => CATEGORIA[i] === c && LIVELLO[i] === l), rng))]));
  for (let i = 0; i < n + SPAREGGI; i++){
    const p = pile.get(argomenti[i % argomenti.length]), l = VICINI[livelloDi(difficolta, i, n)].find((x) => p[x - 1].length);
    if (l) out.push(p[l - 1].pop());
  }
  return out;
}

/** Il posto di servizio a cui le regole danno le mosse del tavolo (una vale l'altra: le fa il tavolo). */
const TAVOLO = 0;
const tempoDi = (s) => s.options.tempo ?? 0;
/** I computer rispondono tutti entro questa parte del tempo; tra uno e l'altro il tavolo aspetta almeno un secondo. */
const ENTRO = .95, FRA_DUE = 1100;
/** Quante risposte sono arrivate a questa domanda. */
const quante = (s) => s.risposte.filter((r) => r != null).length;
/** Il testo da cui nasce il caso di una domanda: quale, con che ordine di risposte (viene dal seme) e a che punto è. */
const casoDi = (s) => { const d = s.domande[s.q]; return `${d.id}|${d.ordine.join('')}|${s.q}|${quante(s)}`; };

/** Il posto, tra le risposte mostrate, di quella giusta (in domande.js è sempre la prima). */
const giustaDi = (d) => d.ordine.indexOf(0);

/** Chi risponde alla domanda aperta: tutti, o allo spareggio solo i primi pari. */
const rispondono = (s) => (s.spareggio ? s.spareggio.chi : Array.from({ length: s.n }, (_, i) => i));

/** Si scopre la risposta giusta: i punti in ordine di arrivo (s.ordine), o allo spareggio chi vince. */
function scopri(s){
  const g = giustaDi(s.domande[s.q]);
  const giusti = s.ordine.filter((seat) => s.risposte[seat] === g);
  s.guadagni = Array(s.n).fill(0);
  if (s.spareggio){
    if (giusti.length){ s.spareggio.vince = giusti[0]; s.guadagni[giusti[0]] = 1; s.punti[giusti[0]]++; }
  } else {
    giusti.forEach((seat, k) => { const p = s.options.velocita === 'si' ? (VELOCI[k] ?? 1) : 1; s.guadagni[seat] = p; s.punti[seat] += p; });
  }
  s.phase = 'scoperta';
}

/** I posti con più punti. */
const primi = (punti) => { const max = Math.max(...punti); return punti.map((_, i) => i).filter((i) => punti[i] === max); };

/** Apre la domanda dopo (o la prima dello spareggio): risposte e ordine vuoti. */
function apri(s){
  s.q++;
  s.risposte = Array(s.n).fill(null);
  s.ordine = [];
  s.guadagni = null;
  s.phase = 'domanda';
}

export default {
  id: 'quiz',
  name: 'Quiz',
  players: { min: 2, max: 30 },
  rotateDeal: false,
  options: {
    // vetrina: l'app la mostra per prima e in grande al tavolo, con un disegno per valore (salotto.js, argomentiHTML)
    // prima: i valori di una volta, che un tavolo già aperto può avere ancora (match.js, resolveOptions)
    categoria: { default: 'tutte', values: ['tutte', ...CATEGORIE], advanced: false, vetrina: true, prima: { storie: 'feste', casa: 'feste' },
      label: 'Argomento', names: NOMI_CATEGORIE,
      help: 'Con gli argomenti misti le domande cambiano argomento ogni volta. Le domande sulle feste escono solo se si sceglie «Feste e tradizioni».' },
    difficolta: { default: 'crescente', values: ['crescente', 'facile', 'media', 'difficile'], advanced: false, vetrina: 'riga',
      label: 'Difficoltà', names: { crescente: 'Crescente', facile: 'Facile', media: 'Media', difficile: 'Difficile' },
      help: 'Con «Crescente» si comincia dalle domande facili e si finisce con quelle difficili.' },
    domande: { default: 10, values: [10, 15, 20], advanced: false,
      label: 'Quante domande?', names: { 10: '10 domande', 15: '15 domande', 20: '20 domande' },
      help: 'Ogni domanda dura meno di un minuto.' },
    tempo: { default: 20, values: TEMPI.slice(), advanced: false,
      label: 'Quanto tempo c’è per rispondere?', names: { 0: 'Nessun limite di tempo', 10: '10 secondi', 20: '20 secondi', 30: '30 secondi' },
      help: 'Quando il tempo finisce, la domanda si chiude da sola. Se non c’è un limite di tempo, la chiude il capotavola.' },
    velocita: { default: 'si', values: ['si', 'no'], advanced: true,
      label: 'Chi risponde prima prende più punti?', names: { si: 'Sì', no: 'No, 1 punto a tutti' },
      help: 'La prima risposta giusta vale 3 punti, la seconda 2, le altre 1.' },
    spareggio: { default: 'si', values: ['si', 'no'], advanced: true,
      label: 'Si fa lo spareggio se i primi sono a pari punti?', names: { si: 'Sì, una domanda in più', no: 'No, vincono insieme' },
      help: 'Contano solo le risposte dei primi a pari punti. Vince chi dà per primo la risposta giusta.' },
  },

  setup({ seats, options, rng }){
    const mix = scegli({ categoria: options.categoria ?? 'tutte', difficolta: options.difficolta ?? 'crescente', n: options.domande, rng });
    const n = Math.min(options.domande, mix.length);
    const conOrdine = (id) => ({ id, ordine: shuffle([0, 1, 2, 3], rng) });
    const domande = mix.slice(0, n).map(conOrdine);
    const riserva = options.spareggio === 'si' ? mix.slice(n, n + SPAREGGI).map(conOrdine) : [];
    return { n: seats, options, phase: 'domanda', q: 0, tot: n, domande, riserva, risposte: Array(seats).fill(null), ordine: [], guadagni: null,
      punti: Array(seats).fill(0), spareggio: null };
  },

  legal(s, seat){
    const tavolo = (type) => (seat === TAVOLO ? [{ type, tavolo: true }] : []);
    if (s.phase === 'domanda'){
      const out = s.risposte[seat] == null ? Array.from({ length: RISPOSTE }, (_, r) => ({ type: 'rispondi', r })) : [];
      return [...out, ...(tempoDi(s) ? tavolo('chiudi') : [{ type: 'chiudi' }])];
    }
    return s.phase === 'scoperta' ? [{ type: 'avanti' }, ...tavolo('avanti')] : [];
  },

  apply(state, seat, action){
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    if (!Number.isInteger(seat) || seat < 0 || seat >= state.n) throw new RuleError('Questo posto non c’è al tavolo.', 'posto');
    const s = structuredClone(state);
    const type = action?.type;
    if (type === 'rispondi'){
      if (s.phase !== 'domanda') throw new RuleError('La domanda è chiusa.', 'turno');
      if (s.risposte[seat] != null) throw new RuleError('Hai già risposto.', 'turno');
      if (!Number.isInteger(action.r) || action.r < 0 || action.r >= RISPOSTE) throw new RuleError('Scegli una delle quattro risposte.');
      s.risposte[seat] = action.r;
      // allo spareggio chi non è tra i primi pari risponde per gioco: la sua risposta si vede alla scoperta e non conta
      if (rispondono(s).includes(seat)) s.ordine.push(seat);
      if (rispondono(s).every((p) => s.risposte[p] != null)) scopri(s);
      return s;
    }
    if (type === 'chiudi'){
      if (s.phase !== 'domanda') throw new RuleError('La domanda è già chiusa.', 'turno');
      scopri(s);
      return s;
    }
    if (type === 'avanti'){
      if (s.phase !== 'scoperta') throw new RuleError('Prima si scopre la risposta giusta.', 'turno');
      if (s.spareggio){
        // spareggio: finisce con chi ha indovinato, o quando non restano domande
        if (s.spareggio.vince != null || !s.riserva.length){ s.phase = 'over'; return s; }
        s.domande.push(s.riserva.shift());
        s.spareggio.n++;
        apri(s);
        return s;
      }
      if (s.q + 1 < s.tot){ apri(s); return s; }
      const pari = primi(s.punti);
      if (pari.length > 1 && s.riserva.length){
        s.spareggio = { chi: pari, n: 1, vince: null };
        s.domande.push(s.riserva.shift());
        apri(s);
        return s;
      }
      s.phase = 'over';
      return s;
    }
    throw new RuleError('Questa mossa non esiste nel Quiz.');
  },

  /**
   * Uguale per tutti, TV compresa, tranne `seat` e `mia` (la propria risposta). Finché la domanda è aperta: chi ha
   * risposto (risposto), mai che cosa (scelte: null) né dove sta la giusta (giusta: null). Mai le domande che verranno
   * né quelle dello spareggio (riserva). `q` conta anche le domande dello spareggio (la chiave dell'orologio);
   * `numero` e `tot` sono quelli della partita. A domanda chiusa: `guadagni` (i punti presi da ognuno con questa
   * domanda) e `primo` (chi ha dato per primo la risposta giusta).
   */
  view(s, seat){
    const d = s.domande[s.q];
    const [testo, ...risposte] = DOMANDE[d.id];
    const aperta = s.phase === 'domanda';
    const g = giustaDi(d);
    const v = {
      phase: s.phase, seats: s.n, q: s.q + 1, numero: Math.min(s.q + 1, s.tot), tot: s.tot,
      categoria: CATEGORIA[d.id], livello: LIVELLO[d.id], tempo: s.options.tempo ?? 0, velocita: s.options.velocita === 'si',
      domanda: testo, risposte: d.ordine.map((i) => risposte[i]),
      risposto: s.risposte.map((r) => r != null),
      punti: s.punti.slice(),
      giusta: aperta ? null : g,
      scelte: aperta ? null : s.risposte.slice(),
      guadagni: aperta || !s.guadagni ? null : s.guadagni.slice(),
      primo: aperta ? null : s.ordine.find((p) => s.risposte[p] === g) ?? null,
      spareggio: s.spareggio ? { chi: s.spareggio.chi.slice(), n: s.spareggio.n, vince: s.spareggio.vince } : null,
    };
    if (seat != null){ v.seat = seat; v.mia = s.risposte[seat]; }
    return v;
  },

  /** Il tavolo fa da solo due mosse (services/table/src/table.js): chiude la domanda quando il tempo è finito e, dopo la
   *  scoperta, passa alla domanda dopo. Con tutti i telefoni scollegati aspetta. */
  automatica(s){
    if (s.phase === 'domanda' && tempoDi(s)) return { seat: TAVOLO, action: { type: 'chiudi', tavolo: true }, ms: tempoDi(s) * 1000, chiave: `domanda ${s.q}`, fisso: true, conPersone: true };
    if (s.phase === 'scoperta') return { seat: TAVOLO, action: { type: 'avanti', tavolo: true }, ms: LETTURA, chiave: `scoperta ${s.q}`, fisso: true, conPersone: true };
    return null;
  },

  /** La scoperta sulla TV (ui.js, frames): i secondi per la domanda dopo si contano da quando è finita. */
  pausa(s){ return s.phase === 'scoperta' ? durataScoperta({ scelte: s.risposte, giusta: giustaDi(s.domande[s.q]) }) : 0; },

  /** Chi risponde non è in un turno: la sua risposta non rimanda i computer, che altrimenti con tante persone svelte
   *  resterebbero muti fino alla fine del tempo. */
  aParte(action, s){ return action?.type === 'rispondi' && s.phase === 'domanda'; },

  /** Quale dei computer che devono ancora rispondere risponde adesso: a caso (dal seme), diverso a ogni domanda e a ogni
   *  risposta (il tavolo prende il resto della divisione). Prima rispondeva sempre per primo il posto più basso e con la
   *  velocità vinceva quasi sempre lui. */
  giroComputer(s){ return Math.floor(sorteDi(`giro|${casoDi(s)}`) * 27720); },

  /** Quanto «pensa» il computer prima di rispondere (ms; services/table/src/table.js lo aspetta): la prima risposta
   *  della domanda dopo 3,5-7 secondi, le altre dopo 1-2,5 secondi l'una dall'altra. Senza, il computer risponderebbe
   *  in un secondo e con la velocità prenderebbe sempre i punti in più. Con un tempo si stringe: tutti i posti devono
   *  starci (il tavolo non raddoppia queste attese con il ritmo «calmo»: il tempo della domanda è fisso).
   *  Sempre lo stesso per la stessa partita. */
  pensa(s){
    if (s.phase !== 'domanda') return 0;
    const k = sorteDi(casoDi(s)), tutto = tempoDi(s) ? tempoDi(s) * 1000 * ENTRO : Infinity;
    const fra = (min, max) => Math.round(min + k * (max - min));
    const ultimo = Math.max(1000, Math.min(7000, tutto * .5, tutto - (s.n - 1) * FRA_DUE));   // la prima risposta, al più tardi
    if (!quante(s)) return fra(Math.min(3500, tutto * .4, ultimo), ultimo);
    const tetto = (tutto - ultimo) / (s.n - 1);
    return fra(Math.min(1000, tetto * .6), Math.min(2500, tetto));
  },

  /** turn: null, tutti rispondono insieme. Fine: points per posto (le leghe ne fanno i piazzamenti, pari compresi). Se
   *  nessuno ha fatto punti non vince nessuno: winners vuoto e pari, come il 60 a 60 della Briscola. */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: null };
    const max = Math.max(...s.punti);
    const winners = max > 0 ? primi(s.punti) : [];
    return { over: true, turn: null, result: { points: s.punti.slice(), winners, draw: winners.length !== 1 } };
  },
};
