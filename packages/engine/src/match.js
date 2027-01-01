// Motore · una partita. Tiene insieme le regole di un gioco (funzioni pure) e il registro delle mosse.
// Lo stesso codice gira dovunque viva lo stato autorevole: sul server (partite online), sul dispositivo che fa da
// tavolo (partite nella stessa stanza) o nel browser di chi gioca da solo. L'interfaccia non applica regole: chiede
// le mosse valide, ne manda una, riceve la propria vista.
//
// Contratto di un gioco (games/<id>/rules.js, export default):
//   id                     nome tecnico
//   name                   (facoltativo) il nome del gioco come si scrive nelle frasi: «Scala 40», «Cucù»
//   players                { min, max } oppure { allowed: [2, 4] }
//   options                { chiave: { default, values: [...], label, names, help, advanced, regola, when } } varianti
//                          riconosciute, scelte prima di iniziare. Il motore legge solo default e values; gli altri
//                          campi sono i testi per chi sceglie (label = la domanda, names = il nome di ogni valore,
//                          help = che cosa cambia, advanced = secondo livello, regola: false = una scelta del tavolo che
//                          non cambia le regole, when = { seats?, options? } quando vale)
//   setup({ seats, options, rng }) → stato (solo dati JSON)
//   legal(stato, posto)    → elenco di mosse valide per quel posto (vuoto se non tocca a lui)
//   apply(stato, posto, mossa) → nuovo stato; lancia RuleError se la mossa non è valida. Non modifica lo stato dato.
//   view(stato, posto)     → ciò che quel posto può vedere; posto null = il tavolo comune (TV): mai carte private
//   status(stato)          → { over, turn: posto | null, result? }
//   libere                 (facoltativo) { tipo: { campo, max, voci? } } mosse con un testo libero (le parole di «Nomi,
//                          cose, città»): `legal` non le può elencare tutte. Per questi tipi act() non cerca la mossa
//                          in `legal`: controlla la forma (solo `type` e `campo`; `campo` è un testo lungo al più `max`
//                          senza caratteri di controllo, oppure, con `voci`, una lista di al più `voci` testi così) e
//                          poi decide `apply`, che DEVE controllare tutto il resto (turno, fase, contenuto). `legal`
//                          può elencare una mossa d'esempio di quel tipo, valida così com'è (dice all'interfaccia che
//                          ora si può scrivere). Il testo resta nel registro: il rigioco lo rifà uguale.
//   pausa(stato)           (facoltativo) per quanti ms telefoni e TV mostrano ancora l'ultima mossa (i fotogrammi
//                          dell'interfaccia, ui.frames): il computer aspetta che finisca, più mezzo secondo (table.js)
//   pensa(stato)           (facoltativo) quanti ms il computer «pensa» prima di una mossa di gioco (table.js), dove
//                          conta chi arriva prima (il Quiz con la velocità)
import { createRng, isSeed, newSeed } from './rng.js';

export class RuleError extends Error {
  constructor(message, code = 'mossa-non-valida'){ super(message); this.name = 'RuleError'; this.code = code; }
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// caratteri di controllo e separatori di riga: mai in un testo libero
const CONTROLLO = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/;
const testoLibero = (x, max) => typeof x === 'string' && x.length <= max && !CONTROLLO.test(x);
/** La forma di una mossa con testo libero (contratto: `libere`). Non dice se la mossa è valida: lo dice apply. */
export function formaLibera(action, spec){
  if (!action || typeof action !== 'object' || Array.isArray(action) || !spec || typeof spec.campo !== 'string' || !(spec.max > 0)) return false;
  const chiavi = Object.keys(action);
  if (chiavi.length !== 2 || !chiavi.includes('type') || !chiavi.includes(spec.campo)) return false;
  const v = action[spec.campo];
  if (spec.voci == null) return testoLibero(v, spec.max);
  return Array.isArray(v) && v.length <= spec.voci && v.every((x) => testoLibero(x, spec.max));
}

export function seatsAllowed(game, n){
  const p = game.players || {};
  if (Array.isArray(p.allowed)) return p.allowed.includes(n);
  return Number.isInteger(n) && n >= (p.min ?? 1) && n <= (p.max ?? p.min ?? 1);
}

/** Quanti giocatori, in parole: «in 4», «in 2 o 4», «in 2, 3 o 4», «da 3 a 20». */
export function seatsPhrase(game){
  const p = game.players || {};
  if (Array.isArray(p.allowed)){
    const list = p.allowed.map(String);
    return `in ${list.length > 1 ? `${list.slice(0, -1).join(', ')} o ${list.at(-1)}` : list[0]}`;
  }
  const min = p.min ?? 1, max = p.max ?? min;
  return min === max ? `in ${min}` : `da ${min} a ${max}`;
}

/** La frase per chi prova a cominciare in troppi o in pochi: «A Scopone si gioca in 4: ora siete 2.» */
export function seatsMessage(game, n){
  return `A ${game.name || game.id} si gioca ${seatsPhrase(game)}: ${n === 1 ? 'ora ci sei solo tu' : `ora siete ${n}`}.`;
}

/** Varianti: valori dati + predefiniti; rifiuta chiavi o valori che il gioco non prevede. */
export function resolveOptions(game, given = {}){
  const spec = game.options || {};
  const out = {};
  for (const [k, def] of Object.entries(spec)) out[k] = def.default;
  for (const [k, dato] of Object.entries(given)){
    // `prima`: valori di una versione passata, che un tavolo rimasto aperto può avere ancora → quello di adesso
    const v = typeof dato === 'string' && Object.hasOwn(spec[k]?.prima || {}, dato) ? spec[k].prima[dato] : dato;
    if (!(k in spec)) throw new RuleError(`Questa scelta non è disponibile nel gioco: ${k}.`, 'variante');
    if (spec[k].values && !spec[k].values.some((x) => same(x, v))) throw new RuleError(`Valore non previsto per «${spec[k].label || k}».`, 'variante');
    out[k] = v;
  }
  return out;
}

export function validateGame(game){
  const miss = ['id', 'players', 'setup', 'legal', 'apply', 'view', 'status'].filter((k) => game?.[k] == null);
  if (miss.length) throw new TypeError(`gioco incompleto: manca ${miss.join(', ')}`);
  return game;
}

/**
 * Crea (o riprende) una partita. saved = risultato di snapshot() per riprendere dopo un'interruzione.
 * Restituisce: seats, options, state(), view(posto), legal(posto), act(posto, mossa), status(), log(), snapshot().
 */
export function createMatch(game, { seats, options, seed, saved } = {}){
  validateGame(game);
  let state, log, opts, n, sd;
  if (saved){
    ({ seats: n, options: opts, seed: sd } = saved);
    if (saved.game !== game.id) throw new TypeError('partita salvata di un altro gioco');
    state = saved.state; log = saved.log.slice();
  } else {
    n = seats; sd = seed || newSeed();
    if (!isSeed(sd)) throw new TypeError('seme non valido');
    if (!seatsAllowed(game, n)) throw new RuleError(seatsMessage(game, n), 'giocatori');
    opts = resolveOptions(game, options);
    state = game.setup({ seats: n, options: opts, rng: createRng(sd) });
    log = [];
  }
  const checkSeat = (seat) => { if (!Number.isInteger(seat) || seat < 0 || seat >= n) throw new RuleError('Questo posto non c’è al tavolo.', 'posto'); };
  return {
    game: game.id, seats: n, options: opts,
    state: () => state,
    status: () => game.status(state),
    view(seat){ if (seat != null) checkSeat(seat); return game.view(state, seat ?? null); },
    legal(seat){ checkSeat(seat); return game.legal(state, seat); },
    /** Applica una mossa solo se è tra quelle valide (o, per i tipi in `libere`, se ha la forma giusta e apply la accetta). Restituisce lo stato della partita dopo la mossa. */
    act(seat, action){
      checkSeat(seat);
      if (game.status(state).over) throw new RuleError('La partita è finita.', 'finita');
      const libera = action && typeof action === 'object' && typeof action.type === 'string' && game.libere && Object.hasOwn(game.libere, action.type) ? game.libere[action.type] : null;
      if (libera){
        // testo libero: la forma la controlla il motore, il resto apply
        if (!formaLibera(action, libera)) throw new RuleError('Questo testo non si può inviare.', 'testo');
      } else {
        const legal = game.legal(state, seat);
        if (!legal.some((a) => same(a, action))) throw whyNot(game, state, seat, action, legal);
      }
      state = game.apply(state, seat, action);
      log.push([seat, action]);
      return game.status(state);
    },
    log: () => log.slice(),
    /** Tutto ciò che serve per riprendere o rigiocare la partita. Contiene carte coperte: non va mai ai giocatori durante
     *  la partita. A partita finita il tavolo manda la prova (seme, numeri, regole e mosse: sigillo.js), mai lo stato. */
    snapshot: () => ({ game: game.id, seats: n, options: opts, seed: sd, state, log: log.slice() }),
  };
}

/**
 * Perché una mossa non va, in una frase per chi l'ha fatta. Le regole del gioco lo sanno dire meglio del motore: si
 * chiede ad apply (che non modifica lo stato dato) e si usa il suo RuleError. Se apply non dà un motivo, la frase
 * generica: «Non è il tuo turno.» quando quel posto non ha mosse, altrimenti «Questa mossa ora non si può fare.».
 */
function whyNot(game, state, seat, action, legal){
  try { game.apply(state, seat, action); } catch (e){ if (e instanceof RuleError) return e; }
  return legal.length ? new RuleError('Non puoi fare questa mossa in questo momento.') : new RuleError('Non è il tuo turno.', 'turno');
}

/** Rigioca una partita dal seme e dal registro: serve a verificare che il risultato dichiarato sia quello vero. */
export function replay(game, { seats, options, seed, log }){
  const m = createMatch(game, { seats, options, seed });
  for (const [seat, action] of log) m.act(seat, action);
  return m;
}
