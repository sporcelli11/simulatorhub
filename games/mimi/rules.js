// Mimi · regole. Il gioco dei mimi (sciarade mimate) a due squadre.
// FONTI: tradizione orale, senza un regolamento unico.
// - docs/gaming-hub/ricerca/giochi-delle-feste.md §6, riga «Mimi / Sciarade»: «Uno mima un titolo o una parola senza
//   parlare; la sua squadra indovina entro il tempo; punto a parola», stato PARZIALE («tradizione, nessuna fonte riletta»).
// - Riletta il 10/12/2026: https://en.wikipedia.org/wiki/Charades, sezione «Rules» (letta attraverso un riassunto
//   automatico con citazioni, non parola per parola): «Players divided into two or more exclusive teams»; «A silent
//   performance by the player to his or her teammates»; «A clock, timer, hourglass, etc. to limit the teams' guesses»;
//   un punto «for every correctly guessed answer»; «Alternation of teams until every player has acted at least once»;
//   le regole «can vary widely»: ci si accorda prima. Vietati di solito: muovere le labbra, sillabare, indicare.
// - NON trovata una pagina italiana: it.wikipedia «Gioco dei mimi» non esiste (404), «Sciarada» parla del gioco
//   enigmistico. Nessuna fonte italiana scritta è stata riletta.
// Nome libero (proprieta-intellettuale.md: «Mimi … liberi»); le parole sono nostre (parole.js).
//
// DALLE FONTI:
// - Due squadre. A turno un giocatore mima senza parlare; solo la sua squadra indovina, a voce.
// - Il turno ha un tempo; ogni parola indovinata vale un punto. Le squadre si alternano finché hanno mimato tutti.
//   Vince la squadra con più punti.
//
// DOVE LE FONTI DIVERGONO O TACCIONO (scelta fatta, la lettura più comune e semplice):
// - Che cosa si mima: nella pagina inglese le risposte le scrive la squadra avversaria; nella ricerca «un titolo o una
//   parola». Qui parole scritte da noi (parole.js), tirate a sorte: niente titoli, marchi o persone vere.
// - Più parole per turno: indovinata una parola il mimo ne riceve subito un'altra, finché dura il tempo (la pagina
//   inglese descrive una risposta per turno; la ricerca «punto a parola»). Uso di casa, non riletto su una fonte.
// - NON realizzato: il punto agli avversari per la parola non indovinata (nella pagina inglese, come uso possibile).
// - «Passo»: il mimo può lasciare una parola e prenderne un'altra, senza punto e senza limite di passi. La parola
//   lasciata non torna.
// - La parola in mano quando scade il tempo non vale e non torna.
// - Durata del turno (45, 60 o 90 secondi) e giri (1, 2 o 3) si scelgono prima: varianti di casa, in `options`.
//
// ADATTAMENTI PER IL DIGITALE (non sono regole tradizionali):
// - Le squadre sono i posti pari e i posti dispari (come le coppie di Briscola e Tressette: compagni alternati). In 4
//   il capotavola può cambiare le coppie nel salotto (services/table, coppie). Da 4 a 20 giocatori.
// - In numero dispari una squadra ha una persona in più. I turni si alternano sempre tra le squadre e ogni squadra fa
//   lo stesso numero di turni: nella squadra più piccola qualcuno mima una volta in più per giro. Con le squadre pari
//   ognuno mima tante volte quanti sono i giri.
// - Il motore non ha un orologio (lo stato è deterministico): il tempo lo conta l'interfaccia (orologio.js) da quando
//   il mimo tocca «Via», e allo scadere il telefono del mimo manda la mossa «tempo», che chiude il turno. Il motore non
//   controlla quanto è durato il turno.
// - «avanti» (mossa di servizio del tavolo, services/table SERVICE): chiude il turno al posto del mimo, o lo salta prima
//   del «Via», se il suo telefono è sparito. Le regole la danno a tutti; il tavolo la lascia fare solo al capotavola.
// - Chi dice «indovinata» è il mimo stesso, dal suo telefono (nella ricerca anche «l'arbitro avversario»: non fatto).
// - «indovinata» e «passo» portano il numero della parola (l'indice in parole.js): le manda solo il mimo, che la parola
//   la vede già, e così il registro delle mosse dice quali parole sono uscite. Con un altro mazzo il registro non si
//   rigioca (mazzo sigillato, G13), e un secondo tocco arrivato in ritardo non brucia la parola dopo.
// - Le parole escono nell'ordine deciso alla mescolata (setup) e non si ripetono nella partita. Se in una partita
//   lunghissima finissero, il mazzo ricomincia dalla prima (mai successo nelle prove: 300 parole).
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { PAROLE, PER_PICCOLI, nomeCategoria } from './parole.js';

export const TEMPI = Object.freeze([45, 60, 90]);
export const GIRI = Object.freeze([1, 2, 3]);
const TUTTE = 'tutte', PICCOLI = 'piccoli';

/** La squadra di un posto: 0 i posti pari, 1 i dispari. */
export const teamOf = (seat) => seat % 2;
/** I posti di una squadra, in ordine. */
export const membri = (n, team) => Array.from({ length: n }, (_, i) => i).filter((i) => teamOf(i) === team);
/** Quanti turni ha la partita: le squadre ne fanno lo stesso numero (in dispari conta la squadra più grande). */
export const turniTotali = (n, giri) => giri * 2 * Math.ceil(n / 2);
/** Chi mima al turno k (da 0): le squadre si alternano, dentro la squadra si va in ordine di posto e si ricomincia. */
export function mimoDi(n, k){
  const squadra = membri(n, k % 2);
  return squadra[Math.floor(k / 2) % squadra.length];
}
/** Gli indici (in PAROLE) delle parole di una scelta. */
export const paroleDi = (scelta) => PAROLE.map((p, i) => i).filter((i) => scelta !== PICCOLI || PER_PICCOLI.includes(PAROLE[i].categoria));

const parolaOra = (s) => s.mazzo[s.pos % s.mazzo.length];
const testo = (i) => PAROLE[i].testo;

/** Il turno finisce: la parola in mano non vale; tocca al prossimo, o la partita è finita. */
function chiudiTurno(s, saltato = false){
  if (s.phase === 'mima') s.pos++;                                 // la parola in mano non torna
  s.ultimo = { seat: s.mimo, team: teamOf(s.mimo), parole: s.indovinate.slice(), passi: s.passi, saltato };
  s.indovinate = []; s.passi = 0;
  s.turno++;
  if (s.turno >= s.turni){ s.phase = 'over'; return; }
  s.mimo = mimoDi(s.n, s.turno);
  s.phase = 'pronti';
}

export default {
  id: 'mimi',
  name: 'Mimi',
  players: { min: 4, max: 20 },
  options: {
    // varianti di casa (tradizione orale, nessuna fonte scritta: vedi in testa)
    tempo: { default: 60, values: TEMPI.slice(), advanced: false,
      label: 'Quanto dura un turno?', names: { 45: '45 secondi', 60: '60 secondi', 90: '90 secondi' },
      help: 'Il tempo che ha il mimo per far indovinare più parole che può.' },
    giri: { default: 2, values: GIRI.slice(), advanced: false,
      label: 'Quanti giri?', names: { 1: '1 giro', 2: '2 giri', 3: '3 giri' },
      help: 'In ogni giro tutti mimano una volta. Se le squadre hanno numeri diversi, qualcuno della squadra più piccola mima una volta in più.' },
    parole: { default: TUTTE, values: [TUTTE, PICCOLI], advanced: true,
      label: 'Quali parole?', names: { [TUTTE]: 'Tutte', [PICCOLI]: 'Per i più piccoli' },
      help: 'Per i più piccoli: solo animali, azioni e cose di casa.' },
  },

  setup({ seats, options, rng }){
    return {
      n: seats, options, phase: 'pronti',
      turno: 0, turni: turniTotali(seats, options.giri), mimo: mimoDi(seats, 0),
      mazzo: shuffle(paroleDi(options.parole), rng), pos: 0,       // SEGRETO: l'ordine delle parole e quelle non uscite
      punti: [0, 0], fatte: Array(seats).fill(0),                  // fatte: parole fatte indovinare da ogni posto
      indovinate: [], passi: 0, ultimo: null,
    };
  },

  legal(s, seat){
    if (s.phase === 'over') return [];
    const out = [];
    if (seat === s.mimo) out.push(...(s.phase === 'pronti' ? [{ type: 'via' }] : [{ type: 'tempo' }, { type: 'indovinata', parola: parolaOra(s) }, { type: 'passo', parola: parolaOra(s) }]));
    out.push({ type: 'avanti' });
    return out;
  },

  apply(state, seat, action){
    const type = action?.type;
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    if (!Number.isInteger(seat) || seat < 0 || seat >= state.n) throw new RuleError('Questo posto non c’è al tavolo.', 'posto');
    const s = structuredClone(state);
    if (type === 'avanti'){ chiudiTurno(s, s.phase === 'pronti'); return s; }
    if (seat !== s.mimo) throw new RuleError('Lo fa solo chi mima.', 'turno');
    if (type === 'via'){
      if (s.phase !== 'pronti') throw new RuleError('Il turno è già partito.', 'turno');
      s.phase = 'mima'; s.ultimo = null;
      return s;
    }
    if (s.phase !== 'mima') throw new RuleError('Prima tocca «Via».', 'turno');
    if ((type === 'indovinata' || type === 'passo') && action.parola !== parolaOra(s)) throw new RuleError('Questa parola è già passata.');
    if (type === 'indovinata'){
      s.indovinate.push(parolaOra(s));
      s.punti[teamOf(seat)]++; s.fatte[seat]++;
      s.pos++;
      return s;
    }
    if (type === 'passo'){ s.passi++; s.pos++; return s; }
    if (type === 'tempo'){ chiudiTurno(s); return s; }
    throw new RuleError('Questa mossa non esiste nei Mimi.');
  },

  /**
   * La parola da mimare (e la sua categoria) sta SOLO nella vista del mimo, e solo mentre mima. Per tutti: le parole
   * già indovinate in questo turno e quelle dell'ultimo turno finito. In NESSUNA vista: l'ordine del mazzo, le parole
   * non ancora uscite, le parole passate o rimaste in mano allo scadere.
   */
  view(s, seat){
    const v = {
      phase: s.phase, seats: s.n, teams: Array.from({ length: s.n }, (_, i) => teamOf(i)),
      tempo: s.options.tempo, giri: s.options.giri, turno: Math.min(s.turno + 1, s.turni), turni: s.turni,
      mimo: s.phase === 'over' ? null : s.mimo, squadra: s.phase === 'over' ? null : teamOf(s.mimo),
      punti: s.punti.slice(), fatte: s.fatte.slice(),
      indovinate: s.indovinate.map(testo), passi: s.passi,
      ultimo: s.ultimo ? { seat: s.ultimo.seat, team: s.ultimo.team, parole: s.ultimo.parole.map(testo), passi: s.ultimo.passi, saltato: s.ultimo.saltato } : null,
    };
    if (seat != null){
      v.seat = seat;
      if (seat === s.mimo && s.phase === 'mima'){
        const p = PAROLE[parolaOra(s)];
        v.parola = { testo: p.testo, categoria: nomeCategoria(p.categoria) };
      }
    }
    return v;
  },

  /** turn: chi mima. winners: le squadre (0 pari, 1 dispari), come nei giochi a coppie; pari = nessuna. */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.mimo };
    const [a, b] = s.punti;
    return { over: true, turn: null, result: { points: [a, b], winners: a === b ? [] : [a > b ? 0 : 1], draw: a === b, fatte: s.fatte.slice() } };
  },
};
