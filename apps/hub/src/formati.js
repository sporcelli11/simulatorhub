// Formati del tempo (docs/gaming-hub/redesign/14-informazioni-come-entita.md §4): date, ore, scadenze, mesi e durate,
// con Intl it-IT, all'ora di Roma se non si dice altro. Le date scelte di una lega (inizio e fine, istanti) si mostrano
// invece all'ora di chi guarda (fuso: fusoLocale(), l'ora del telefono): ogni funzione ha come ultimo argomento il
// fuso, facoltativo. Due forme per ogni dato: breve sullo schermo («ven 18 dic», «oggi, 21:30»), per esteso per il
// lettore di schermo («venerdì 18 dicembre», «oggi alle 21:30»). Funzioni pure, senza DOM: le usano pagine, prove e
// server. Nessun'altra parte dell'hub formatta date a mano (prova in test/hub/informazioni.test.mjs).
// Regole: ore a 24 ore («21:30»); mai «g», «h», «m»; una scadenza ha sempre la parola che ne dice il verso («fino a»,
// «ultimo giorno») e non dice mai «mezzanotte» (è il primo minuto del giorno, non l'ultimo: GOV.UK).

export const FUSO = 'Europe/Rome';
/** Il fuso di chi guarda (quello del telefono o della TV); Roma se il browser non lo dice. */
export function fusoLocale(){
  try { return new Intl.DateTimeFormat().resolvedOptions().timeZone || FUSO; } catch { return FUSO; }
}
const formati = new Map();
/** Le parti di un istante nel fuso (Roma, se non si dice), con le opzioni di Intl it-IT. Si ricompongono a mano: i
 *  browser delle TV (Chromium 94-108) non mettono sempre gli stessi separatori. */
function parti(ts, opzioni, fuso = FUSO){
  const k = `${fuso}|${JSON.stringify(opzioni)}`;
  if (!formati.has(k)) formati.set(k, new Intl.DateTimeFormat('it-IT', { timeZone: fuso, ...opzioni }));
  const p = {};
  for (const x of formati.get(k).formatToParts(new Date(ts))) if (x.type !== 'literal') p[x.type] = x.value.replace(/\.$/, '');
  return p;
}
const due = (x) => String(x).padStart(2, '0');

/** Il giorno di un istante, '2026-12-18', all'ora di Roma o nel fuso (per confrontare «oggi», «ieri», «domani»). */
export function giornoRoma(ts, fuso = FUSO){
  const p = parti(ts, { year: 'numeric', month: 'numeric', day: 'numeric' }, fuso);
  return `${p.year}-${due(p.month)}-${due(p.day)}`;
}
/** Il giorno di calendario n giorni dopo (n < 0: prima) di un giorno '2026-12-18'. Giorni di calendario, non 24 ore:
 *  col cambio dell'ora un giorno ne dura 23 o 25. */
function spostaGiorno(g, n){
  const [y, m, d] = g.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** «ven 18 dic» */
export function giornoBreve(ts, fuso = FUSO){ const p = parti(ts, { weekday: 'short', day: 'numeric', month: 'short' }, fuso); return `${p.weekday} ${p.day} ${p.month}`; }
/** «venerdì 18 dicembre» */
export function giornoLungo(ts, fuso = FUSO){ const p = parti(ts, { weekday: 'long', day: 'numeric', month: 'long' }, fuso); return `${p.weekday} ${p.day} ${p.month}`; }
/** «18 dic»; con anno: «18 dic 2025» */
export function data(ts, { anno = false } = {}){ const p = parti(ts, { day: 'numeric', month: 'short', year: 'numeric' }); return `${p.day} ${p.month}${anno ? ` ${p.year}` : ''}`; }
/** «18 dicembre»; con anno: «18 dicembre 2025» */
export function dataLunga(ts, { anno = false } = {}){ const p = parti(ts, { day: 'numeric', month: 'long', year: 'numeric' }); return `${p.day} ${p.month}${anno ? ` ${p.year}` : ''}`; }
/** «21:30», a 24 ore */
export function ora(ts, fuso = FUSO){ const p = parti(ts, { hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }, fuso); return `${due(Number(p.hour) % 24)}:${due(p.minute)}`; }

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

// ---------- le date di una lega (scelte nel modulo, mostrate all'ora di chi guarda) ----------
const GIORNO_MS = 24 * 3600e3;
/** Lo scarto del fuso rispetto a UTC in quell'istante, in millisecondi (Roma: +1 h d'inverno, +2 h d'estate). */
function scarto(ts, fuso){
  const p = parti(ts, { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }, fuso);
  return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute), Number(p.second)) - Math.floor(ts / 1000) * 1000;
}
/**
 * L'istante di un giorno ('2026-12-12') e di un'ora ('21:15') nel fuso: i valori dei campi data e ora del modulo, che il
 * browser dà nell'ora del telefono. NaN se i valori non vanno. Si prova lo scarto del giorno prima e quello del giorno
 * dopo (il cambio dell'ora non capita due volte in due giorni) e si tiene quello che ridà lo stesso giorno e la stessa
 * ora. Nel giorno in cui l'ora salta avanti un'ora che non esiste (02:30 a Roma l'ultima domenica di marzo) diventa
 * quella dopo il salto (03:30); in quello in cui torna indietro un'ora che c'è due volte vale la prima.
 */
export function istanteDa(giorno, oraTesto, fuso = FUSO){
  const g = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(giorno || '')), o = /^(\d{2}):(\d{2})/.exec(String(oraTesto || ''));
  if (!g || !o || Number(o[1]) > 23 || Number(o[2]) > 59) return NaN;
  const muro = Date.UTC(Number(g[1]), Number(g[2]) - 1, Number(g[3]), Number(o[1]), Number(o[2]));
  const prima = muro - scarto(muro - GIORNO_MS, fuso), dopo = muro - scarto(muro + GIORNO_MS, fuso);
  const vale = (t) => t + scarto(t, fuso) === muro;
  if (vale(prima) && vale(dopo)) return Math.min(prima, dopo);
  return vale(dopo) && !vale(prima) ? dopo : prima;   // nessuna delle due: l'ora salta, prima è quella dopo il salto
}
/** I valori per i campi del modulo di un istante nel fuso: { giorno: '2026-12-12', ora: '21:15' }. */
export function campiDa(ts, fuso = FUSO){
  return { giorno: giornoRoma(ts, fuso), ora: ora(ts, fuso) };
}
/** Il quarto d'ora in corso (21:07 → 21:00; 21:15 → 21:15): l'inizio proposto nel modulo, così la lega conta da subito
 *  (il server accetta un inizio passato da un'ora al massimo: CALENDARIO.ritardoMax in privata.js). Tutti i fusi hanno
 *  scarti di quarti d'ora interi, quindi il quarto è lo stesso dappertutto. */
export const quartoInCorso = (now = Date.now()) => Math.floor(now / 900e3) * 900e3;

/** Quale istante si scrive come fine: la fine stessa, se non cade alle 00:00; altrimenti le 23:59 del giorno prima (mai
 *  «mezzanotte», e il giorno resta quello in cui si gioca: 14 §1 regola 4). Le settimane e la lega sempre aperta
 *  finiscono sempre alle 00:00 di Roma; una lega a date può finire a qualsiasi ora. */
function fineScritta(fine, fuso){
  return ora(fine, fuso) === '00:00' ? fine - 60e3 : fine;
}
/** Giorno e ora in breve: «oggi, 21:15», «domani, 21:15», «sab 12 dic, 21:15»; e per esteso. */
function giornoOra(ts, now, fuso){
  const g = giornoRoma(ts, fuso), oggi = giornoRoma(now, fuso);
  if (g === oggi) return { breve: `oggi, ${ora(ts, fuso)}`, voce: `oggi alle ${ora(ts, fuso)}` };
  if (g === spostaGiorno(oggi, 1)) return { breve: `domani, ${ora(ts, fuso)}`, voce: `domani alle ${ora(ts, fuso)}` };
  return { breve: `${giornoBreve(ts, fuso)}, ${ora(ts, fuso)}`, voce: `${giornoLungo(ts, fuso)} alle ${ora(ts, fuso)}` };
}

/**
 * Quando comincia una lega che non è ancora cominciata (le date scelte nel modulo): «inizia oggi, 21:15», «inizia
 * domani, 21:15», «inizia sab 12 dic, 21:15». l: { inizio, stato }. → null se è già cominciata o non è in corso,
 * altrimenti { breve, voce, esatta } (esatta: «alle 21:15 di sabato 12 dicembre»).
 */
export function inizioLega(l, now = Date.now(), fuso = FUSO){
  if (!l || l.stato !== 'in-corso' || !Number.isFinite(l.inizio) || now >= l.inizio) return null;
  const q = giornoOra(l.inizio, now, fuso);
  return { breve: `inizia ${q.breve}`, voce: `inizia ${q.voce}`, esatta: `alle ${ora(l.inizio, fuso)} di ${giornoLungo(l.inizio, fuso)}` };
}

/**
 * La scadenza di una lega, calcolata UNA volta qui. fine è il primo istante in cui la lega non conta più (privata.js:
 * le date scelte; per le settimane e per «sempre aperta» la mezzanotte di Roma che apre il giorno dopo; per «una
 * serata» 24 ore dalla creazione). Una fine alle 00:00 si scrive 23:59 del giorno prima (fineScritta): formattarla
 * com'è darebbe il giorno dopo («sab 19 dic» invece di «ven 18 dic»). Conta il momento in cui la partita finisce e il
 * tavolo la consegna alla lega (registra() in privata.js).
 * l: { durata, fine, stato }. fuso: l'ora di chi guarda (le pagine passano fusoLocale()).
 * → null se la lega non è in corso (lo dice l'etichetta di stato «Finita»), altrimenti
 *   { breve, voce, esatta, ultimoGiorno, mese? }
 *   breve: sullo schermo, in testa alla pagina e negli elenchi: «fino a ven 18 dic», «ultimo giorno», «fino alle 23:30»;
 *     con le date scelte e nella serata sempre con l'ora: «fino a domani, 23:00», «fino a sab 19 dic, 23:00»
 *   voce: per il lettore di schermo, con giorni e mesi interi: «fino a venerdì 18 dicembre»
 *   esatta: la chiusura senza ambiguità, da scrivere una volta sola nella pagina della lega:
 *     «fino alle 23:59 di venerdì 18 dicembre»
 *   mese: per la lega sempre aperta, il mese della classifica in corso («dicembre»)
 */
export function scadenza(l, now = Date.now(), fuso = FUSO){
  if (!l || l.stato !== 'in-corso' || !Number.isFinite(l.fine) || now >= l.fine) return null;
  const ultimo = fineScritta(l.fine, fuso);
  const g = giornoRoma(ultimo, fuso), oggi = giornoRoma(now, fuso);
  const ultimoGiorno = g === oggi;
  const esatta = `fino alle ${ora(ultimo, fuso)} di ${giornoLungo(ultimo, fuso)}`;
  if (l.durata === 'serata' || l.durata === 'calendario'){
    const breve = ultimoGiorno ? `fino alle ${ora(ultimo, fuso)}` : g === spostaGiorno(oggi, 1) ? `fino a domani, ${ora(ultimo, fuso)}` : `fino a ${giornoBreve(ultimo, fuso)}, ${ora(ultimo, fuso)}`;
    return { breve, voce: esatta, esatta, ultimoGiorno };
  }
  const s = {
    breve: ultimoGiorno ? 'ultimo giorno' : `fino a ${giornoBreve(ultimo, fuso)}`,
    voce: ultimoGiorno ? `ultimo giorno: ${esatta}` : `fino a ${giornoLungo(ultimo, fuso)}`,
    esatta, ultimoGiorno,
  };
  if (l.durata === 'sempre') s.mese = nomeMese(ultimo);
  return s;
}

/**
 * Quanto dura una lega a date, per il modulo: «3 ore», «2 ore e 30 minuti», «5 giorni e 2 ore», «45 minuti». Solo
 * parole, mai «h» e «m». ms ≤ 0: ''.
 */
export function quantoDura(ms){
  if (!(ms > 0)) return '';
  const min = Math.round(ms / 60e3), giorni = Math.floor(min / 1440), ore = Math.floor((min % 1440) / 60), minuti = min % 60;
  const p = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
  const pezzi = [giorni && p(giorni, 'giorno', 'giorni'), ore && p(ore, 'ora', 'ore'), !giorni && minuti && p(minuti, 'minuto', 'minuti')].filter(Boolean);
  return pezzi.length > 1 ? `${pezzi.slice(0, -1).join(', ')} e ${pezzi.at(-1)}` : pezzi[0] || '';
}
