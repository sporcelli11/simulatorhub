// Mimi · regole. Il gioco dei mimi (sciarade mimate): a due squadre, oppure ognuno per sé.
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
// - Ricerca del 22/12/2026 (docs/gaming-hub/rinnovo/giochi/mimi.md §2): letti solo gli ESTRATTI riportati dalla ricerca
//   web, le pagine non si aprivano. Da lì: «ognuno per sé» con un punto a chi indovina e uno a chi mima (più fonti; i
//   punti cambiano, 1 o 2 a testa) e il furto, un solo tentativo all'altra squadra (UNA fonte, come variante).
//
// DALLE FONTI:
// - Due squadre. A turno un giocatore mima senza parlare; solo la sua squadra indovina, a voce.
// - Il turno ha un tempo; ogni parola indovinata vale un punto. Le squadre si alternano finché hanno mimato tutti.
//   Vince la squadra con più punti.
// - Ognuno per sé (opzione «modo»): indovinano tutti. Chi mima tocca chi l'ha detta: 1 punto a lui e 1 a chi mima.
//
// DOVE LE FONTI DIVERGONO O TACCIONO (scelta fatta, la lettura più comune e semplice):
// - Che cosa si mima: nella pagina inglese le risposte le scrive la squadra avversaria; nella ricerca «un titolo o una
//   parola». Qui parole scritte da noi (parole.js), tirate a sorte: niente titoli, marchi o persone vere.
// - Più parole per turno: indovinata una parola il mimo ne riceve subito un'altra, finché dura il tempo (una fonte
//   italiana, letta solo in estratto).
// - «Passo»: il mimo può lasciare una parola e prenderne un'altra, senza punto e senza limite di passi. La parola
//   lasciata non torna.
// - La parola in mano quando scade il tempo non vale e non torna. Finito il turno si scopre a tutti («Che cos'era?»,
//   scelta nostra: non cambia le regole e non è più un segreto).
// - Il furto (opzione «furto», spenta): allo scadere, prima di scoprire la parola, l'altra squadra dice una sola
//   risposta a voce. Chi mima tocca «Sì» o «No»: se è giusta il punto è dell'altra squadra. Se nessuno risponde entro
//   RUBA_MS il tavolo va avanti. Al più 1 punto a turno, uguale per le due squadre.
// - Durata del turno (45, 60 o 90 secondi) e giri (1, 2 o 3) si scelgono prima: varianti di casa, in `options`.
//
// ADATTAMENTI PER IL DIGITALE (non sono regole tradizionali):
// - Le squadre sono i posti pari e i posti dispari (come le coppie di Briscola e Tressette: compagni alternati). In 4
//   il capotavola può cambiare le coppie nel salotto (services/table, coppie).
// - Quanti: a squadre da 4 a 20, ognuno per sé da 3 a 8. In 3 non si fanno due squadre e oltre 8 le pedine da toccare
//   sarebbero troppo piccole: lì il modo è deciso dal numero di giocatori (modoDi), qualunque cosa dica l'opzione.
// - In numero dispari una squadra ha una persona in più. I turni si alternano sempre tra le squadre e ogni squadra fa
//   lo stesso numero di turni: nella squadra più piccola qualcuno mima una volta in più per giro. Con le squadre pari,
//   e ognuno per sé, ognuno mima tante volte quanti sono i giri.
// - Il tempo lo tiene il TAVOLO (automatica: `fisso`, una `chiave` per turno): allo scadere fa lui la mossa «tempo», che
//   ai telefoni non arriva mai tra le mosse valide. Fino al 22/12/2026 la mandava il telefono del mimo, e il turno non
//   finiva. Dopo «tempo» la fase è cambiata: nessuna parola si può più segnare.
// - «avanti» (mossa di servizio del tavolo, services/table SERVICE): chiude il turno al posto del mimo, o lo salta prima
//   del «Via», se il suo telefono è sparito. Le regole la danno a tutti; il tavolo la lascia fare solo al capotavola.
// - Chi dice «indovinata» è il mimo stesso, dal suo telefono (nella ricerca anche «l'arbitro avversario»: non fatto).
// - «annulla» (solo ognuno per sé): il mimo ha toccato la pedina sbagliata. Vale finché non fa un'altra mossa: i due
//   punti tornano indietro e la parola torna in mano.
// - «indovinata», «passo» e le risposte del furto portano il numero della parola (l'indice in parole.js): le manda solo
//   il mimo, che la parola la vede già, e così il registro delle mosse dice quali parole sono uscite. Con un altro mazzo
//   il registro non si rigioca (mazzo sigillato, G13), e un secondo tocco arrivato in ritardo non brucia la parola dopo.
// - Le parole escono nell'ordine deciso alla mescolata (setup) e non si ripetono nella partita. Se in una partita
//   lunghissima finissero, il mazzo ricomincia dalla prima.
// - Uno stato salvato prima del 22/12/2026 non ha `modo`, `da` e `ultimo.era`: si legge come una partita a squadre.
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { PAROLE, nomeCategoria } from './parole.js';

export const TEMPI = Object.freeze([45, 60, 90]);
export const GIRI = Object.freeze([1, 2, 3]);
/** Quanto ha l'altra squadra per rubare: 10 secondi per dirla e il tempo che serve a chi mima per toccare «Sì». */
export const RUBA_MS = 15000;
const TUTTE = 'tutte', NATALE = 'natale', PICCOLI = 'piccoli';
const SQUADRE = 'squadre', SOLI = 'soli';
/** Ognuno per sé si gioca da 3 a 8, a squadre da 4 in su. */
const SOLI_MAX = 8, SQUADRE_MIN = 4;

/** Come si gioca davvero in n: la scelta del capotavola, dove il numero di giocatori la permette. */
export const modoDi = (n, scelta) => (n < SQUADRE_MIN ? SOLI : n > SOLI_MAX ? SQUADRE : scelta === SOLI ? SOLI : SQUADRE);
/** La squadra di un posto: 0 i posti pari, 1 i dispari. */
export const teamOf = (seat) => seat % 2;
/** I posti di una squadra, in ordine. */
export const membri = (n, team) => Array.from({ length: n }, (_, i) => i).filter((i) => teamOf(i) === team);
/** Quanti turni ha la partita: le squadre ne fanno lo stesso numero (in dispari conta la squadra più grande). */
export const turniTotali = (n, giri, modo = SQUADRE) => (modo === SOLI ? giri * n : giri * 2 * Math.ceil(n / 2));
/** Chi mima al turno k (da 0): le squadre si alternano, dentro la squadra si va in ordine di posto e si ricomincia. */
export function mimoDi(n, k, modo = SQUADRE){
  if (modo === SOLI) return k % n;
  const squadra = membri(n, k % 2);
  return squadra[Math.floor(k / 2) % squadra.length];
}
/** Gli indici (in PAROLE) delle parole di una scelta. */
export const paroleDi = (scelta) => PAROLE.map((p, i) => i).filter((i) => (scelta === PICCOLI ? PAROLE[i].livello === 1 : scelta === NATALE ? PAROLE[i].categoria === 'natale' : true));

/**
 * Il mazzo: le facili, le medie, le difficili e i proverbi si mescolano ognuno per conto suo e poi si alternano nella
 * proporzione che hanno nell'elenco. Così ogni turno ha lo stesso misto (nessuno trova cinque proverbi di fila) e
 * l'ordine resta a sorte.
 */
export function mescolaParole(indici, rng){
  const gruppo = (i) => (PAROLE[i].categoria === 'proverbi' ? 4 : PAROLE[i].livello);
  const mucchi = [1, 2, 3, 4].map((g) => shuffle(indici.filter((i) => gruppo(i) === g), rng));
  const presi = mucchi.map(() => 0), out = [];
  while (out.length < indici.length){
    // tocca al mucchio più indietro rispetto alla sua parte
    const indietro = mucchi.map((m, g) => (presi[g] < m.length ? (out.length + 1) * m.length / indici.length - presi[g] : -Infinity));
    const g = indietro.indexOf(Math.max(...indietro));
    out.push(mucchi[g][presi[g]++]);
  }
  return out;
}

const parolaOra = (s) => s.mazzo[s.pos % s.mazzo.length];
const testo = (i) => PAROLE[i].testo;
const modoOra = (s) => s.modo ?? SQUADRE;
const aSquadre = (s) => modoOra(s) === SQUADRE;

/** Il turno finisce: la parola in mano non vale e si scopre; tocca al prossimo, o la partita è finita.
 *  come: 'tempo' (scaduto), 'rubata', 'avanti' (l'ha chiuso il capotavola), 'saltato' (prima del «Via»). */
function chiudiTurno(s, come){
  const giocato = s.phase !== 'pronti';
  s.ultimo = { seat: s.mimo, team: aSquadre(s) ? teamOf(s.mimo) : null, parole: s.indovinate.slice(), da: (s.da || []).slice(), passi: s.passi, saltato: !giocato, come, era: giocato ? parolaOra(s) : null };
  if (giocato) s.pos++;                                            // la parola in mano non torna
  s.indovinate = []; s.da = []; s.passi = 0; s.correggi = false;
  s.turno++;
  if (s.turno >= s.turni){ s.phase = 'over'; return; }
  s.mimo = mimoDi(s.n, s.turno, modoOra(s));
  s.phase = 'pronti';
}

export default {
  id: 'mimi',
  name: 'Mimi',
  players: { min: 3, max: 20 },
  options: {
    modo: { default: SQUADRE, values: [SQUADRE, SOLI], advanced: false, when: { seats: [4, 5, 6, 7, 8] },
      label: 'Come si gioca?', names: { [SQUADRE]: 'A squadre', [SOLI]: 'Ognuno per sé' },
      help: 'Con «Ognuno per sé» indovinano tutti: per ogni parola prende 1 punto chi l’ha detta e 1 chi ha mimato. Vale da 3 a 8 giocatori, e in 3 si gioca sempre così.' },
    // varianti di casa (tradizione orale: vedi in testa)
    parole: { default: TUTTE, values: [TUTTE, NATALE, PICCOLI], advanced: false,
      label: 'Quali parole?', names: { [TUTTE]: 'Tutte', [NATALE]: 'Di Natale', [PICCOLI]: 'Per i più piccoli' },
      help: 'Con «Di Natale» escono solo parole delle feste, dall’albero al cenone. Con «Per i più piccoli» escono solo parole facili.' },
    tempo: { default: 60, values: TEMPI.slice(), advanced: false,
      label: 'Quanto dura un turno?', names: { 45: '45 secondi', 60: '60 secondi', 90: '90 secondi' },
      help: 'È il tempo che ha chi mima per far indovinare più parole possibile.' },
    giri: { default: 2, values: GIRI.slice(), advanced: false,
      label: 'Quanti giri?', names: { 1: '1 giro', 2: '2 giri', 3: '3 giri' },
      help: 'In ogni giro tutti mimano una volta. Se una squadra ha meno giocatori, qualcuno dei suoi mima una volta in più.' },
    furto: { default: false, values: [false, true], advanced: false, when: { seats: Array.from({ length: 17 }, (_, i) => i + 4), options: { modo: SQUADRE } },
      label: 'Si può rubare l’ultima parola?', names: { false: 'No', true: 'Sì' },
      help: 'Quando il tempo scade, l’altra squadra può dire una sola risposta. Se è giusta prende 1 punto.' },
  },

  setup({ seats, options, rng }){
    const modo = modoDi(seats, options.modo);
    return {
      n: seats, options, modo, phase: 'pronti',
      turno: 0, turni: turniTotali(seats, options.giri, modo), mimo: mimoDi(seats, 0, modo),
      mazzo: mescolaParole(paroleDi(options.parole), rng), pos: 0, // SEGRETO: l'ordine delle parole e quelle non uscite
      punti: modo === SOLI ? Array(seats).fill(0) : [0, 0],
      fatte: Array(seats).fill(0),                                 // parole fatte indovinare da ogni posto
      indovinate: [], da: [], passi: 0, correggi: false, ultimo: null,
    };
  },

  legal(s, seat){
    if (s.phase === 'over') return [];
    const out = [];
    if (seat === s.mimo){
      const parola = s.phase === 'pronti' ? null : parolaOra(s);
      if (s.phase === 'pronti') out.push({ type: 'via' });
      else if (s.phase === 'furto') out.push({ type: 'tempo' }, { type: 'rubata', parola }, { type: 'salva', parola });
      else {
        out.push({ type: 'tempo' });
        if (aSquadre(s)) out.push({ type: 'indovinata', parola });
        else for (let da = 0; da < s.n; da++) if (da !== seat) out.push({ type: 'indovinata', parola, da });
        out.push({ type: 'passo', parola });
        if (s.correggi) out.push({ type: 'annulla', parola: s.indovinate.at(-1) });
      }
    }
    out.push({ type: 'avanti' });
    return out;
  },

  apply(state, seat, action){
    const type = action?.type;
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    if (!Number.isInteger(seat) || seat < 0 || seat >= state.n) throw new RuleError('Questo posto non c’è al tavolo.', 'posto');
    const s = structuredClone(state);
    if (type === 'avanti'){ chiudiTurno(s, s.phase === 'pronti' ? 'saltato' : 'avanti'); return s; }
    if (seat !== s.mimo) throw new RuleError('Può farlo solo chi mima.', 'turno');
    if (type === 'via'){
      if (s.phase !== 'pronti') throw new RuleError('Il turno è già partito.', 'turno');
      s.phase = 'mima'; s.ultimo = null;
      return s;
    }
    if (s.phase === 'pronti') throw new RuleError(s.ultimo && type !== 'tempo' ? 'Il tempo è finito.' : 'Prima tocca «Via».', 'turno');
    if (['indovinata', 'passo', 'rubata', 'salva'].includes(type) && action.parola !== parolaOra(s)) throw new RuleError('Questa parola è già passata.');
    if (s.phase === 'furto'){
      if (type === 'rubata'){ s.punti[1 - teamOf(seat)]++; chiudiTurno(s, 'rubata'); return s; }
      if (type === 'salva' || type === 'tempo'){ chiudiTurno(s, 'tempo'); return s; }
      throw new RuleError('Il tempo è finito.', 'turno');
    }
    if (type === 'indovinata'){
      if (aSquadre(s)) s.punti[teamOf(seat)]++;
      else {
        const da = action.da;
        if (!Number.isInteger(da) || da < 0 || da >= s.n || da === seat) throw new RuleError('Tocca il nome di chi l’ha detta.');
        s.punti[da]++; s.punti[seat]++;
        s.da.push(da); s.correggi = true;
      }
      s.indovinate.push(parolaOra(s));
      s.fatte[seat]++; s.pos++;
      return s;
    }
    if (type === 'annulla'){
      if (!s.correggi || action.parola !== s.indovinate.at(-1)) throw new RuleError('Ora non si può più annullare.');
      s.indovinate.pop();
      s.punti[s.da.pop()]--; s.punti[seat]--; s.fatte[seat]--; s.pos--;
      s.correggi = false;
      return s;
    }
    if (type === 'passo'){ s.passi++; s.pos++; s.correggi = false; return s; }
    if (type === 'tempo'){
      if (aSquadre(s) && s.options.furto){ s.phase = 'furto'; return s; }
      chiudiTurno(s, 'tempo');
      return s;
    }
    throw new RuleError('Questa mossa non esiste nei Mimi.');
  },

  /** Il tempo del turno e quello del furto li tiene il tavolo (services/table, automaticaDi). La chiave cambia a ogni
   *  turno: le parole segnate non spostano la scadenza. Con tutti i telefoni scollegati il tavolo aspetta. */
  automatica(s){
    if (s.phase !== 'mima' && s.phase !== 'furto') return null;
    return { seat: s.mimo, action: { type: 'tempo' }, ms: s.phase === 'furto' ? RUBA_MS : s.options.tempo * 1000, chiave: `${s.phase}-${s.turno}`, fisso: true, conPersone: true };
  },

  /**
   * La parola da mimare (e la sua categoria) sta SOLO nella vista del mimo, mentre mima e mentre gli altri provano a
   * rubarla. Per tutti: le parole già indovinate in questo turno e, a turno finito, quella rimasta in mano (ultimo.era).
   * In NESSUNA vista: l'ordine del mazzo, le parole non ancora uscite, le parole passate.
   */
  view(s, seat){
    const u = s.ultimo, sq = aSquadre(s);
    const v = {
      phase: s.phase, seats: s.n, modo: modoOra(s), ...(sq ? { teams: Array.from({ length: s.n }, (_, i) => teamOf(i)) } : {}),
      tempo: s.options.tempo, giri: s.options.giri, ruba: sq && !!s.options.furto, turno: Math.min(s.turno + 1, s.turni), turni: s.turni,
      mimo: s.phase === 'over' ? null : s.mimo, squadra: s.phase === 'over' || !sq ? null : teamOf(s.mimo),
      punti: s.punti.slice(), fatte: s.fatte.slice(),
      indovinate: s.indovinate.map(testo), da: (s.da || []).slice(), passi: s.passi,
      ultimo: u ? { seat: u.seat, team: u.team, parole: u.parole.map(testo), da: (u.da || []).slice(), passi: u.passi, saltato: u.saltato, come: u.come ?? 'tempo', era: u.era == null ? null : testo(u.era) } : null,
    };
    if (seat != null){
      v.seat = seat;
      if (seat === s.mimo && (s.phase === 'mima' || s.phase === 'furto')){
        const p = PAROLE[parolaOra(s)];
        v.parola = { testo: p.testo, categoria: nomeCategoria(p.categoria) };
      }
    }
    return v;
  },

  /** turn: chi mima. winners: a squadre le squadre (0 pari, 1 dispari), come nei giochi a coppie, e pari = nessuna;
   *  ognuno per sé i posti con più punti (la vista non ha `teams`: serata e partite salvate leggono i posti). */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.mimo };
    const max = Math.max(...s.punti), primi = s.punti.map((_, i) => i).filter((i) => s.punti[i] === max);
    const draw = primi.length > 1;
    return { over: true, turn: null, result: { points: s.punti.slice(), winners: draw && aSquadre(s) ? [] : primi, draw, fatte: s.fatte.slice() } };
  },
};
