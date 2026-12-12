// Nomi, cose, città · regole. Gioco di carta e penna della tradizione italiana, senza marchi.
// Fonte riletta il 10/12/2026: https://it.wikipedia.org/wiki/Nomi,_cose,_città (e docs/gaming-hub/ricerca/
// giochi-delle-feste.md §6, riga «Nomi, cose, città»).
//
// DALLA FONTE:
// - Lettera: «Di solito si escludono le lettere più difficili come H, J, K, Q, W, X, Y, Z». La lettera scelta si sbarra
//   e a ogni manche se ne sorteggia una nuova: qui le 18 lettere rimaste si mescolano al via (rng) e si usano in ordine.
// - Categorie: non c'è un elenco fisso; «abbastanza ampie da avere parole per quasi ogni lettera». Esempi della fonte:
//   nomi di persona, cose, città, stati, cibi e bevande, film, frutta, libri, animali, personaggi famosi, colori,
//   mestieri, parti del corpo. Variante `categorie`: 3 (quelle del nome del gioco), 5 (più animali e frutta), 7 (più
//   mestieri, cibi e bevande): tutte prese dagli esempi della fonte.
// - Chiusura: il primo che completa la griglia fa partire un conto di 20 o 30 secondi; poi tutti si fermano.
// - Punti: 20 parola valida e nessun altro ha trovato una parola per quella categoria; 10 parola valida che nessun altro
//   ha usato; 5 parola valida usata anche da un altro; 0 parola errata o categoria vuota.
// - Fine: «un certo numero di partite», senza numero. Variante `manche`: 3, 5 o 7. Vince chi ha più punti.
// - Parole dubbie: la fonte non dice come si giudicano (si decide al tavolo).
//
// ADATTAMENTI PER IL DIGITALE (non sono regole tradizionali):
// - Il motore non ha un orologio: al posto del conto di 20-30 secondi, quando il primo dice «Finito» gli altri
//   consegnano subito quello che hanno scritto (lo fa il telefono da solo, mossa «consegna»). Se qualcuno è sparito
//   il capotavola va avanti lo stesso (mossa di servizio «avanti», services/table); con «avanti» il capotavola può
//   anche fermare una manche che nessuno riesce a finire.
// - Validità: il motore controlla solo l'iniziale. Le parole dubbie le giudica il tavolo: nel confronto ognuno può
//   segnare «non vale» la parola di un altro; la parola è annullata quando la segna più della metà di chi non l'ha
//   scritta (in due basta l'altro giocatore; in tre servono tutti e due gli altri). Chi ha scritto la stessa parola
//   non vota su quella.
// - Due parole sono «uguali» senza guardare maiuscole, accenti, spazi e segni (chiave()).
// - Il confronto va una categoria alla volta («avanti» del capotavola); i punti della manche si sommano alla fine.
//
// MOSSE CON TESTO LIBERO (contratto `libere` di packages/engine/src/match.js): scrivi, finito, consegna portano
// `parole`, una parola per categoria. Il motore controlla la forma (testi di al più MAX caratteri); qui si puliscono
// (solo lettere, cifre, spazio, apostrofo, trattino, punto) e si controlla tutto il resto.
// Segreti: le lettere delle manche future (s.lettere oltre s.manche) e, finché la manche non è chiusa, le parole degli
// altri (s.parole). view() non li dà mai.
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

/** Le lettere che si sorteggiano: l'alfabeto senza H, J, K, Q, W, X, Y, Z (fonte). */
export const LETTERE = Object.freeze('ABCDEFGILMNOPRSTUV'.split(''));
/** Lunghezza massima di una parola. */
export const MAX = 24;
export const CATEGORIE = Object.freeze({ nomi: 'Nomi', cose: 'Cose', citta: 'Città', animali: 'Animali', frutta: 'Frutta', mestieri: 'Mestieri', cibi: 'Cibi e bevande' });
const ELENCO = Object.freeze({ 3: ['nomi', 'cose', 'citta'], 5: ['nomi', 'cose', 'citta', 'animali', 'frutta'], 7: ['nomi', 'cose', 'citta', 'animali', 'frutta', 'mestieri', 'cibi'] });
export const PUNTI = Object.freeze({ sola: 20, unica: 10, doppia: 5 });

/** Il testo come si tiene e si mostra: solo lettere, cifre, spazio, apostrofo, trattino e punto; spazi singoli. */
export function pulisci(t){
  return String(t ?? '').normalize('NFC').replace(/[^\p{L}\p{N} '’.-]/gu, '').replace(/ +/g, ' ').trim().slice(0, MAX).trim();
}
/** La chiave per il confronto: minuscole, senza accenti, senza spazi né segni. «Città», «citta» e «CIT-TÀ» sono uguali. */
export function chiave(t){
  return String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}
const comincia = (testo, lettera) => chiave(testo).startsWith(lettera.toLowerCase());
/** Chi ha segnato «non vale» la parola con questa chiave (hasOwn: una parola può chiamarsi «constructor»). */
const segni = (s, cat, key) => (s.no[cat] && Object.hasOwn(s.no[cat], key) ? s.no[cat][key] : []);

/** Il giudizio di una categoria: per ogni posto { testo, stato: 'vuota' | 'iniziale' | 'annullata' | 'vale', punti, no }.
 *  no: i posti che hanno segnato «non vale» quella parola. */
export function giudica(s, cat){
  const lettera = s.lettere[s.manche];
  const voci = s.parole.map((p) => {
    const testo = p[cat] || '';
    return { testo, key: chiave(testo), stato: !testo ? 'vuota' : comincia(testo, lettera) ? 'vale' : 'iniziale', punti: 0, no: [] };
  });
  const autori = (key) => voci.filter((v) => v.stato !== 'vuota' && v.stato !== 'iniziale' && v.key === key).length;
  for (const v of voci){
    if (v.stato !== 'vale') continue;
    v.no = segni(s, cat, v.key).slice();
    if (v.no.length * 2 > s.n - autori(v.key)) v.stato = 'annullata';
  }
  const valide = voci.filter((v) => v.stato === 'vale');
  for (const v of valide){
    v.punti = valide.length === 1 ? PUNTI.sola : valide.some((x) => x !== v && x.key === v.key) ? PUNTI.doppia : PUNTI.unica;
  }
  return voci.map(({ testo, stato, punti, no }) => ({ testo, stato, punti, no }));
}

/** Le parole di una mossa, pulite: una per categoria. */
function parole(s, action){
  const p = action?.parole;
  if (!Array.isArray(p) || p.length !== s.cats.length || p.some((x) => typeof x !== 'string' || x.length > MAX)) throw new RuleError('Serve una parola per ogni categoria.');
  return p.map(pulisci);
}
const completa = (s, p) => p.every((x) => x && comincia(x, s.lettere[s.manche]));

function apriConfronto(s){
  s.phase = 'confronto'; s.cat = 0;
  s.no = s.cats.map(() => ({}));
}
function chiudiManche(s){
  const punti = Array(s.n).fill(0);
  s.cats.forEach((_, c) => giudica(s, c).forEach((v, seat) => { punti[seat] += v.punti; }));
  punti.forEach((x, i) => { s.punti[i] += x; });
  s.storia.push({ lettera: s.lettere[s.manche], punti });
  if (s.manche + 1 >= s.options.manche){ s.phase = 'over'; return; }
  s.manche++;
  s.phase = 'scrivi'; s.primo = null; s.cat = 0; s.no = [];
  s.parole = Array.from({ length: s.n }, () => s.cats.map(() => ''));
  s.consegnato = Array(s.n).fill(false);
}

export default {
  id: 'nomi-cose-citta',
  name: 'Nomi, cose, città',
  players: { min: 2, max: 20 },
  /** Mosse con testo libero (match.js): una parola per categoria, al più MAX caratteri l'una. */
  libere: Object.freeze({
    scrivi: Object.freeze({ campo: 'parole', max: MAX, voci: 7 }),
    finito: Object.freeze({ campo: 'parole', max: MAX, voci: 7 }),
    consegna: Object.freeze({ campo: 'parole', max: MAX, voci: 7 }),
  }),
  options: {
    // La fonte non dà un numero di manche («un certo numero di partite»): lo sceglie il tavolo.
    manche: { default: 5, values: [3, 5, 7], advanced: false,
      label: 'Quante manche?', names: { 3: '3 manche', 5: '5 manche', 7: '7 manche' },
      help: 'A ogni manche si sorteggia una lettera nuova.' },
    // La fonte non ha un elenco fisso di categorie: queste sono tra i suoi esempi.
    categorie: { default: 5, values: [3, 5, 7], advanced: false,
      label: 'Quante categorie?', names: { 3: '3: nomi, cose, città', 5: '5: anche animali e frutta', 7: '7: anche mestieri, cibi e bevande' },
      help: 'Con più categorie ogni manche dura di più.' },
  },

  setup({ seats, options, rng }){
    const cats = ELENCO[options.categorie].slice();
    return {
      n: seats, options, cats, phase: 'scrivi',
      lettere: shuffle(LETTERE, rng),                            // SEGRETO oltre la manche in corso
      manche: 0, primo: null, cat: 0, no: [],
      parole: Array.from({ length: seats }, () => cats.map(() => '')),   // SEGRETO fino al confronto
      consegnato: Array(seats).fill(false),
      punti: Array(seats).fill(0), storia: [],
    };
  },

  /** Le mosse con le parole sono d'esempio (le parole già scritte): dicono che ora si può scrivere, e valgono così.
   *  «avanti» è una mossa di servizio: le regole la danno a tutti, al tavolo la fa il capotavola (services/table). È la
   *  prima dell'elenco: chi gioca sempre la prima mossa valida (le prove comuni) porta la partita alla fine. */
  legal(s, seat){
    if (!Number.isInteger(seat) || seat < 0 || seat >= s.n) return [];
    if (s.phase === 'scrivi'){
      const p = s.parole[seat].slice();
      return [{ type: 'avanti' }, { type: 'scrivi', parole: p }, ...(completa(s, p) ? [{ type: 'finito', parole: p }] : [])];
    }
    if (s.phase === 'consegna') return [{ type: 'avanti' }, ...(s.consegnato[seat] ? [] : [{ type: 'consegna', parole: s.parole[seat].slice() }])];
    if (s.phase === 'confronto'){
      const voci = giudica(s, s.cat), mia = chiave(s.parole[seat][s.cat]);
      const out = [{ type: 'avanti' }];
      voci.forEach((v, altro) => {
        if (altro !== seat && (v.stato === 'vale' || v.stato === 'annullata') && chiave(v.testo) !== mia) out.push({ type: 'segna', cat: s.cat, seat: altro });
      });
      return out;
    }
    return [];
  },

  apply(state, seat, action){
    const type = action?.type;
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    if (!Number.isInteger(seat) || seat < 0 || seat >= state.n) throw new RuleError('Questo posto non c’è al tavolo.', 'posto');
    const s = structuredClone(state);

    if (type === 'scrivi' || type === 'finito'){
      if (s.phase !== 'scrivi') throw new RuleError('La manche è chiusa: ora non si scrive.', 'turno');
      const p = parole(s, action);
      if (type === 'finito'){
        if (p.some((x) => !x)) throw new RuleError('Prima scrivi una parola per ogni categoria.');
        if (!completa(s, p)) throw new RuleError(`Ogni parola deve cominciare con la lettera ${s.lettere[s.manche]}.`);
      }
      s.parole[seat] = p;
      if (type === 'finito'){
        s.primo = seat; s.consegnato[seat] = true; s.phase = 'consegna';
        if (s.consegnato.every(Boolean)) apriConfronto(s);
      }
      return s;
    }
    if (type === 'consegna'){
      if (s.phase !== 'consegna') throw new RuleError('Ora non si consegna.', 'turno');
      if (s.consegnato[seat]) throw new RuleError('Hai già consegnato.', 'turno');
      s.parole[seat] = parole(s, action);
      s.consegnato[seat] = true;
      if (s.consegnato.every(Boolean)) apriConfronto(s);
      return s;
    }
    if (type === 'avanti'){
      if (s.phase === 'scrivi'){ s.phase = 'consegna'; return s; }           // manche fermata: tutti consegnano
      if (s.phase === 'consegna'){ apriConfronto(s); return s; }             // qualcuno è sparito: vale ciò che c'è
      if (s.cat + 1 < s.cats.length){ s.cat++; return s; }
      chiudiManche(s);
      return s;
    }
    if (type === 'segna'){
      if (s.phase !== 'confronto') throw new RuleError('Le parole si giudicano nel confronto.', 'turno');
      if (action.cat !== s.cat) throw new RuleError('Ora si guarda un’altra categoria.');
      const altro = action.seat;
      if (!Number.isInteger(altro) || altro < 0 || altro >= s.n || altro === seat) throw new RuleError('Puoi segnare solo le parole degli altri.');
      const testo = s.parole[altro][s.cat], key = chiave(testo);
      if (!testo || !comincia(testo, s.lettere[s.manche])) throw new RuleError('Questa parola non vale già.');
      if (key === chiave(s.parole[seat][s.cat])) throw new RuleError('Hai scritto la stessa parola.');
      const chi = segni(s, s.cat, key);
      s.no[s.cat][key] = chi.includes(seat) ? chi.filter((x) => x !== seat) : [...chi, seat].sort((a, b) => a - b);
      if (!s.no[s.cat][key].length) delete s.no[s.cat][key];
      return s;
    }
    throw new RuleError('Questa mossa non esiste in Nomi, cose, città.');
  },

  /**
   * Per tutti: fase, lettera della manche, categorie, quante parole ha scritto ognuno (come al tavolo: si vede chi
   * scrive), chi ha finito, chi ha consegnato, i punti. Nel confronto: le parole delle categorie già aperte (fino a
   * quella in esame), con il giudizio e i punti. Solo al proprio posto: le proprie parole (mie) e quali
   * non cominciano con la lettera (sbagliate).
   * In NESSUNA vista: le lettere delle manche future; le parole degli altri prima del confronto; nel confronto le
   * parole delle categorie non ancora aperte.
   */
  view(s, seat){
    const v = {
      phase: s.phase, seats: s.n, manche: s.manche + 1, manches: s.options.manche,
      lettera: s.lettere[s.manche], categorie: s.cats.slice(),
      scritte: s.parole.map((p) => p.filter(Boolean).length),
      primo: s.primo, consegnato: s.consegnato.slice(),
      punti: s.punti.slice(), storia: s.storia.map((m) => ({ lettera: m.lettera, punti: m.punti.slice() })),
    };
    if (s.phase === 'confronto'){
      v.cat = s.cat;
      v.confronto = s.cats.slice(0, s.cat + 1).map((_, c) => giudica(s, c));
      v.parziali = Array.from({ length: s.n }, (_, i) => v.confronto.reduce((t, voci) => t + voci[i].punti, 0));
    }
    if (seat != null){
      v.seat = seat; v.mie = s.parole[seat].slice();
      v.sbagliate = v.mie.map((x) => !!x && !comincia(x, v.lettera));        // l'iniziale non è la lettera: il campo si segna
    }
    return v;
  },

  /** turn null: scrivono (e giudicano) tutti insieme. */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: null };
    const ranking = s.punti.map((_, i) => i).sort((a, b) => s.punti[b] - s.punti[a] || a - b);
    const winners = ranking.filter((i) => s.punti[i] === s.punti[ranking[0]]);
    return { over: true, turn: null, result: { punti: s.punti.slice(), ranking, winners, draw: winners.length > 1, manche: s.storia.map((m) => ({ lettera: m.lettera, punti: m.punti.slice() })) } };
  },
};
