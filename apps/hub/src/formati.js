// Formati del tempo (docs/gaming-hub/redesign/14-informazioni-come-entita.md §4): date, ore, scadenze, mesi e durate,
// sempre all'ora di Roma e con Intl it-IT. Due forme per ogni dato: breve sullo schermo («ven 18 dic», «oggi, 21:30»),
// per esteso per il lettore di schermo («venerdì 18 dicembre», «oggi alle 21:30»). Funzioni pure, senza DOM: le usano
// pagine, prove e server. Nessun'altra parte dell'hub formatta date a mano (prova in test/hub/informazioni.test.mjs).
// Regole: ore a 24 ore («21:30»); mai «g», «h», «m»; una scadenza ha sempre la parola che ne dice il verso («fino a»,
// «ultimo giorno») e non dice mai «mezzanotte» (è il primo minuto del giorno, non l'ultimo: GOV.UK).

export const FUSO = 'Europe/Rome';
const formati = new Map();
/** Le parti di un istante all'ora di Roma, con le opzioni di Intl it-IT. Si ricompongono a mano: i browser delle TV
 *  (Chromium 94-108) non mettono sempre gli stessi separatori. */
function parti(ts, opzioni){
  const k = JSON.stringify(opzioni);
  if (!formati.has(k)) formati.set(k, new Intl.DateTimeFormat('it-IT', { timeZone: FUSO, ...opzioni }));
  const p = {};
  for (const x of formati.get(k).formatToParts(new Date(ts))) if (x.type !== 'literal') p[x.type] = x.value.replace(/\.$/, '');
  return p;
}
const due = (x) => String(x).padStart(2, '0');

/** Il giorno di Roma di un istante, '2026-12-18' (per confrontare «oggi», «ieri», «domani»). */
export function giornoRoma(ts){
  const p = parti(ts, { year: 'numeric', month: 'numeric', day: 'numeric' });
  return `${p.year}-${due(p.month)}-${due(p.day)}`;
}
/** Il giorno di calendario n giorni dopo (n < 0: prima) di un giorno '2026-12-18'. Giorni di calendario, non 24 ore:
 *  col cambio dell'ora un giorno ne dura 23 o 25. */
function spostaGiorno(g, n){
  const [y, m, d] = g.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** «ven 18 dic» */
export function giornoBreve(ts){ const p = parti(ts, { weekday: 'short', day: 'numeric', month: 'short' }); return `${p.weekday} ${p.day} ${p.month}`; }
/** «venerdì 18 dicembre» */
export function giornoLungo(ts){ const p = parti(ts, { weekday: 'long', day: 'numeric', month: 'long' }); return `${p.weekday} ${p.day} ${p.month}`; }
/** «18 dic»; con anno: «18 dic 2025» */
export function data(ts, { anno = false } = {}){ const p = parti(ts, { day: 'numeric', month: 'short', year: 'numeric' }); return `${p.day} ${p.month}${anno ? ` ${p.year}` : ''}`; }
/** «18 dicembre»; con anno: «18 dicembre 2025» */
export function dataLunga(ts, { anno = false } = {}){ const p = parti(ts, { day: 'numeric', month: 'long', year: 'numeric' }); return `${p.day} ${p.month}${anno ? ` ${p.year}` : ''}`; }
/** «21:30», a 24 ore */
export function ora(ts){ const p = parti(ts, { hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }); return `${due(Number(p.hour) % 24)}:${due(p.minute)}`; }

const annoDi = (ts) => giornoRoma(ts).slice(0, 4);
/**
 * Quando è successo (partite giocate, storico): «oggi, 21:30», «ieri, 21:30», «3 dic, 21:30»; di un altro anno
 * «3 dic 2025, 21:30». now: l'istante di adesso (le prove lo fissano).
 */
export function quando(ts, now = Date.now()){
  const g = giornoRoma(ts), oggi = giornoRoma(now);
  const giorno = g === oggi ? 'oggi' : g === spostaGiorno(oggi, -1) ? 'ieri' : data(ts, { anno: annoDi(ts) !== annoDi(now) });
  return `${giorno}, ${ora(ts)}`;
}
/** quando() per il lettore di schermo, con mesi interi: «oggi alle 21:30», «3 dicembre alle 21:30». */
export function quandoVoce(ts, now = Date.now()){
  const g = giornoRoma(ts), oggi = giornoRoma(now);
  const giorno = g === oggi ? 'oggi' : g === spostaGiorno(oggi, -1) ? 'ieri' : dataLunga(ts, { anno: annoDi(ts) !== annoDi(now) });
  return `${giorno} alle ${ora(ts)}`;
}

/** Un mese, da un istante o da '2026-12' (il mese dell'albo d'oro): breve «dic 2026». */
const istanteMese = (x) => (typeof x === 'string' ? Date.UTC(Number(x.slice(0, 4)), Number(x.slice(5, 7)) - 1, 15) : x);
export function mese(x){ const p = parti(istanteMese(x), { month: 'short', year: 'numeric' }); return `${p.month} ${p.year}`; }
/** «dicembre 2026» */
export function meseLungo(x){ const p = parti(istanteMese(x), { month: 'long', year: 'numeric' }); return `${p.month} ${p.year}`; }
/** «dicembre» */
export function nomeMese(x){ return parti(istanteMese(x), { month: 'long' }).month; }

/** I minuti di una partita, da durata [da, a] del catalogo: «10'», «15-25'». È una delle due coppie icona + numero
 *  ammesse (con l'orologio). */
export function minuti(durata){
  if (!Array.isArray(durata) || !durata[0]) return '';
  const [a, b] = durata;
  return `${a === b || !b ? a : `${a}-${b}`}'`;
}
/** minuti() per il lettore di schermo: «circa 10 minuti», «circa 15-25 minuti». */
export function minutiVoce(durata){
  if (!Array.isArray(durata) || !durata[0]) return '';
  const [a, b] = durata;
  return `circa ${a === b || !b ? a : `${a}-${b}`} minuti`;
}

/**
 * La scadenza di una lega, calcolata UNA volta qui da fine - 1: fine è il primo istante in cui la lega non conta più
 * (privata.js: per le settimane e per «sempre aperta» la mezzanotte di Roma che apre il giorno dopo; per «una serata»
 * 24 ore dalla creazione). Formattare fine direttamente darebbe il giorno dopo («sab 19 dic» invece di «ven 18 dic»).
 * Conta il momento in cui la partita finisce e il tavolo la consegna alla lega (registra() in privata.js).
 * l: { durata, fine, stato }. → null se la lega non è in corso (lo dice l'etichetta di stato «Finita»), altrimenti
 *   { breve, voce, esatta, ultimoGiorno, mese? }
 *   breve: sullo schermo, in testa alla pagina e negli elenchi: «fino a ven 18 dic», «ultimo giorno», «fino alle 23:30»
 *   voce: per il lettore di schermo, con giorni e mesi interi: «fino a venerdì 18 dicembre»
 *   esatta: la chiusura senza ambiguità, da scrivere una volta sola nella pagina della lega:
 *     «fino alle 23:59 di venerdì 18 dicembre»
 *   mese: per la lega sempre aperta, il mese della classifica in corso («dicembre»)
 */
export function scadenza(l, now = Date.now()){
  if (!l || l.stato !== 'in-corso' || !Number.isFinite(l.fine) || now >= l.fine) return null;
  const ultimo = l.fine - 1;
  const g = giornoRoma(ultimo), oggi = giornoRoma(now);
  const ultimoGiorno = g === oggi;
  const esatta = `fino alle ${ora(ultimo)} di ${giornoLungo(ultimo)}`;
  if (l.durata === 'serata'){
    const breve = ultimoGiorno ? `fino alle ${ora(ultimo)}` : g === spostaGiorno(oggi, 1) ? `fino a domani, ${ora(ultimo)}` : `fino a ${giornoBreve(ultimo)}, ${ora(ultimo)}`;
    return { breve, voce: esatta, esatta, ultimoGiorno };
  }
  const s = {
    breve: ultimoGiorno ? 'ultimo giorno' : `fino a ${giornoBreve(ultimo)}`,
    voce: ultimoGiorno ? `ultimo giorno: ${esatta}` : `fino a ${giornoLungo(ultimo)}`,
    esatta, ultimoGiorno,
  };
  if (l.durata === 'sempre') s.mese = nomeMese(ultimo);
  return s;
}
