// Le parole di «Nomi, cose, città» esistono? Gira SOLO dove gira il tavolo (Worker e server di sviluppo): gli elenchi pesano
// circa 1 MB compressi e i telefoni non li scaricano mai. Il telefono riceve il giudizio già fatto, dentro la mossa «controlla»
// del registro: così la partita si rifà uguale anche senza gli elenchi (mazzo sigillato, database).
//
// guarda(cat, testo, lingue) risponde in quattro modi:
//   'si'       è nell'elenco della sua categoria: passa, e nessuno la può contestare;
//   'forse'    somiglia a una parola dell'elenco (un errore di battitura), ne è una versione più precisa («Cane da caccia»), oppure
//              esiste ma non si sa se è della categoria (le cose astratte): vale, e il tavolo la può contestare;
//   'altrove'  esiste, ma è di un'altra categoria («Sedia» tra gli animali): decide il tavolo;
//   'no'       non è in nessun elenco: decide il tavolo.
// Una parola giusta rifiutata fa arrabbiare più di una sbagliata accettata: nel dubbio la risposta è 'forse'.
// Maiuscole, accenti, spazi e segni non contano (chiave()); valgono singolare e plurale, maschile e femminile.
import { chiave, quasi } from '../../../games/nomi-cose-citta/rules.js';
import comune from '../dati/comune.js';
import it from '../dati/it.js';
import en from '../dati/en.js';

const LINGUE = { it, en };

/** La parola k è nell'elenco «|abaco|abate|…|», in ordine alfabetico? A metà e a metà, senza dividere il testo. */
export function ha(elenco, k){
  let da = 0, a = elenco.length - 1;
  while (da < a){
    const mezzo = (da + a) >> 1, inizio = elenco.lastIndexOf('|', mezzo) + 1, fine = elenco.indexOf('|', inizio);
    if (fine < 0) return false;
    const w = elenco.slice(inizio, fine);
    if (w === k) return true;
    if (w < k) da = fine; else a = inizio - 1;
  }
  return false;
}
const dentro = (elenchi, k) => elenchi.some((e) => ha(e[k[0]] || '|', k));

// le finali che cambiano: dal plurale al singolare, dal femminile al maschile
const PLURALI = { it: [['chi', 'co'], ['chi', 'ca'], ['ghi', 'go'], ['ghi', 'ga'], ['che', 'ca'], ['ghe', 'ga'], ['ce', 'cia'], ['ge', 'gia'], ['i', 'o'], ['i', 'e'], ['i', 'io'], ['i', 'a'], ['e', 'a'], ['a', 'o']],
  en: [['ies', 'y'], ['ves', 'f'], ['ves', 'fe'], ['es', ''], ['s', '']] };
const FEMMINILI = { it: [['trice', 'tore'], ['trici', 'tore'], ['essa', 'e'], ['esse', 'e'], ['a', 'o'], ['a', 'e'], ['e', 'o'], ['ina', 'ino']], en: [['ess', ''], ['woman', 'man']] };
const cambia = (k, regole) => regole.filter(([da]) => k.endsWith(da)).map(([da, a]) => k.slice(0, k.length - da.length) + a).filter((x) => x.length > 2);

/** Gli elenchi di una categoria, in una lingua. */
function elenchiDi(cat, l){
  const x = LINGUE[l];
  if (cat === 'nomi') return [comune.nomi];
  if (cat === 'citta') return [comune.citta];
  if (cat === 'cose') return [x.cose, x.cibi, x.tavola];
  if (cat === 'tavola') return [x.tavola, x.cibi];
  if (cat === 'regali' || cat === 'indesiderato') return [x.cose, x.cibi, x.tavola, x.animali, x.astratte];
  return x[cat] ? [x[cat]] : [];
}
const PROPRI = new Set(['nomi', 'citta']);
const FLESSE = new Set(['animali', 'mestieri']);
const LIBERE = new Set(['regali', 'indesiderato']);

const forme = (k, cat, l) => (PROPRI.has(cat) ? [k] : [k, ...cambia(k, PLURALI[l]), ...(FLESSE.has(cat) ? cambia(k, FEMMINILI[l]) : [])]);
const trovata = (k, cat, l) => { const e = elenchiDi(cat, l); return k.length > 1 && forme(k, cat, l).some((f) => dentro(e, f)); };
/** Esiste come nome di qualcosa, in qualunque elenco. */
const esiste = (k, l) => k.length > 1 && forme(k, 'animali', l).some((f) => dentro([...Object.values(LINGUE[l]), comune.nomi, comune.citta], f));

// le parole di un elenco divise, per cercare gli errori di battitura: in una manche hanno tutte la stessa iniziale
const divise = new Map();
function parole(elenco){
  if (!divise.has(elenco)){ if (divise.size > 12) divise.clear(); divise.set(elenco, elenco.split('|')); }
  return divise.get(elenco);
}
/** Una lettera di differenza da una parola dell'elenco. Solo con le parole lunghe: con quelle corte somiglia tutto a tutto. Per le
 *  città si guardano i comuni italiani e le città grandi, per i nomi da 6 lettere in su. */
function somiglia(k, cat, l){
  if (k.length < (cat === 'nomi' ? 6 : 5)) return false;
  return (cat === 'citta' ? [comune.note] : elenchiDi(cat, l)).some((e) => parole(e[k[0]] || '|').some((w) => quasi(k, w)));
}

export function guarda(cat, testo, lingue = ['it']){
  const k = chiave(testo), pezzi = String(testo).split(/[\s'’.-]+/).map(chiave).filter(Boolean);
  if (k.length < 2) return 'no';
  if (lingue.some((l) => trovata(k, cat, l))) return 'si';
  if (cat === 'nomi' && pezzi.length > 1 && pezzi.every((p) => trovata(p, cat, 'it'))) return 'si';          // «Maria Grazia»
  const altro = lingue.some((l) => dentro(Object.values(LINGUE[l]), k));      // è già un'altra parola: non è un errore di battitura
  if (!altro && lingue.some((l) => somiglia(k, cat, l))) return 'forse';
  if (pezzi.length > 1){
    // «Cane da caccia», «Reggio nell'Emilia»: l'inizio è nell'elenco; in inglese conta anche la fine («Ice bear»)
    for (let n = pezzi.length - 1; n > 0; n--){
      const inizio = pezzi.slice(0, n).join(''), fine = pezzi.slice(-n).join('');
      if (inizio.length > 2 && lingue.some((l) => trovata(inizio, cat, l))) return 'forse';
      if (fine.length > 2 && lingue.includes('en') && !PROPRI.has(cat) && trovata(fine, cat, 'en')) return 'forse';
    }
    if (LIBERE.has(cat) && pezzi.some((p) => p.length > 3 && lingue.some((l) => esiste(p, l)))) return 'forse';   // «Un brutto maglione»
  }
  if (cat === 'cose' && lingue.some((l) => forme(k, cat, l).some((f) => dentro([LINGUE[l].astratte], f)) && !forme(k, 'animali', l).some((f) => dentro([LINGUE[l].vivi], f)))) return 'forse';
  return lingue.some((l) => esiste(k, l)) ? 'altrove' : 'no';
}

/** Le lingue delle persone sedute: l'italiano sempre, l'inglese se qualcuno ha la pagina in inglese. */
export const lingueDi = (membri) => (membri?.some((m) => m.lingua === 'en') ? ['it', 'en'] : ['it']);

/** La mossa che apre la lettura (il tempo del tavolo, o il tocco su «Avanti») porta il giudizio sulle parole di tutti. Le altre
 *  restano come sono. */
export function prepara(state, action, { membri } = {}){
  if (!state.daControllare || !(action?.type === 'tempo' || (action?.type === 'leggi' && action.k === state.k))) return action;
  const lingue = lingueDi(membri), esiti = [], visti = new Set();
  state.cats.forEach((cat, c) => state.parole.forEach((p) => {
    const k = chiave(p[c]), id = `${c}:${k}`;
    if (!k || k[0] !== state.lettere[state.manche].toLowerCase() || visti.has(id)) return;
    visti.add(id);
    esiti.push(`${id}:${guarda(cat, p[c], lingue)}`);
  }));
  return { type: 'controlla', esiti };
}

/** I giochi come li usa il tavolo sul server: gli stessi di games/index.js, con il controllo delle parole. */
export const conParole = (games) => Object.freeze({ ...games, 'nomi-cose-citta': Object.freeze({ ...games['nomi-cose-citta'], prepara }) });
