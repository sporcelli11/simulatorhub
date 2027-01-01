// Nomi, cose, città · regole. Gioco di carta e penna della tradizione italiana, senza marchi.
// Fonte riletta il 10/12/2026: https://it.wikipedia.org/wiki/Nomi,_cose,_città (e docs/gaming-hub/ricerca/
// giochi-delle-feste.md §6, riga «Nomi, cose, città»).
//
// DALLA FONTE:
// - Lettera: «Di solito si escludono le lettere più difficili come H, J, K, Q, W, X, Y, Z». La lettera scelta si sbarra
//   e a ogni manche se ne sorteggia una nuova: qui le 18 lettere rimaste si mescolano al via (rng) e si usano in ordine.
// - Categorie: non c'è un elenco fisso; «abbastanza ampie da avere parole per quasi ogni lettera». Esempi della fonte:
//   nomi di persona, cose, città, stati, cibi e bevande, film, frutta, libri, animali, personaggi famosi, colori,
//   mestieri, parti del corpo. Variante `categorie`: 3 (quelle del nome del gioco), 5 (più animali, frutta e verdura), 7 (più
//   mestieri, cibi e bevande): prese dagli esempi della fonte. «Frutta e verdura» insieme (nostrofiglio.it): con la E o la I
//   la sola frutta bloccava la manche. `natale` è una scelta nostra, sul modello di versioni tedesche: non è una
//   tradizione italiana e nei testi non si dice che lo sia.
// - Chiusura: il primo che completa la griglia fa partire un conto di 20 o 30 secondi; poi tutti si fermano. Variante
//   `conto`: 20 secondi (di base), 10, 30, oppure subito (un'altra fonte: docs/gaming-hub/rinnovo/giochi/nomi-cose-citta.md).
// - Punti: 20 parola valida e nessun altro ha trovato una parola per quella categoria; 10 parola valida che nessun altro
//   ha usato; 5 parola valida usata anche da un altro; 0 parola errata o categoria vuota.
// - Fine: «un certo numero di partite», senza numero. Variante `manche`: 3, 5 o 7. Vince chi ha più punti.
// - Parole dubbie: la fonte non dice come si giudicano (si decide al tavolo).
//
// ADATTAMENTI PER IL DIGITALE (non sono regole tradizionali):
// - Il tempo lo tiene il tavolo (rules.automatica, services/table): l'estrazione della lettera, il conto finale, la lettura
//   e le votazioni vanno avanti da soli. La mossa che fa il tavolo si chiama «tempo» (legale solo per il posto 0, che sul
//   telefono non la riceve).
// - «Non so altro» (mossa «basta»): chi non trova altre parole lo dice e può ancora cambiare idea scrivendo. Quando sono a
//   posto tutti si va al confronto. Non tocca i punti.
// - Una parola vale solo con almeno 2 lettere: prima bastava scrivere l'iniziale per dire «Finito» e vincere la manche.
// - La lettura: le parole si aprono poche alla volta, in ordine di posto, quelle uguali insieme; i punti escono dopo
//   l'ultima parola della categoria. Tutto il confronto di una manche dura al più TETTO: se le parole sono tante se ne
//   aprono due o più insieme.
// - Parole dubbie: chiunque può contestare la parola di un altro («non vale», oppure «è la stessa» di una quasi uguale,
//   come mela e mele). Vota chi non l'ha scritta e decide la maggioranza di chi ha votato entro il tempo: chi è scollegato
//   non blocca niente. In parità la parola resta. Se il voto è uno solo ed è contrario (sempre così in due) decide chi l'ha
//   scritta: senza il suo accordo la parola resta. Ogni parola si contesta una volta sola.
// - Le parole esistono? (1/1/2027) Quando si apre la lettura il tavolo guarda ogni parola negli elenchi di
//   services/parole (solo sul server) e mette il giudizio nel registro con la mossa «controlla». Una parola dell'elenco passa e
//   non si può più contestare. Una che non c'è (o è di un'altra categoria) si vota da sola, dopo la lettura della categoria, tutte
//   insieme (atto «dubbi»): resta se la accetta almeno metà di chi vota; se non vota nessuno non vale. Se l'hanno scritta tutti
//   non c'è chi può votare, e resta. Nel dubbio (un errore di battitura, una parola più precisa) vale come prima: la si può
//   contestare. Senza elenchi (giro di prova, prove) si gioca come prima: decide solo il tavolo.
// - Due parole sono «uguali» senza guardare maiuscole, accenti, spazi e segni (chiave()).
//
// MOSSE CON TESTO LIBERO (contratto `libere` di packages/engine/src/match.js): scrivi, finito, basta, consegna portano
// `parole`, una parola per categoria. Il motore controlla la forma (testi di al più MAX caratteri); qui si puliscono
// (solo lettere, cifre, spazio, apostrofo, trattino, punto) e si controlla tutto il resto.
// Segreti: le lettere non ancora uscite (s.lettere) e, finché la lettura non le apre, le parole degli altri (s.parole).
// view() non li dà mai: nemmeno quante parole diverse mancano da leggere.
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

/** Le lettere che si sorteggiano: l'alfabeto senza H, J, K, Q, W, X, Y, Z (fonte). */
export const LETTERE = Object.freeze('ABCDEFGILMNOPRSTUV'.split(''));
/** Lunghezza massima di una parola. */
export const MAX = 24;
export const CATEGORIE = Object.freeze({ nomi: 'Nomi', cose: 'Cose', citta: 'Città', animali: 'Animali', frutta: 'Frutta e verdura', mestieri: 'Mestieri', cibi: 'Cibi e bevande',
  tavola: 'In tavola a Natale', regali: 'Regali', indesiderato: 'Il regalo che nessuno vuole' });
const ELENCO = Object.freeze({ 3: ['nomi', 'cose', 'citta'], 5: ['nomi', 'cose', 'citta', 'animali', 'frutta'], 7: ['nomi', 'cose', 'citta', 'animali', 'frutta', 'mestieri', 'cibi'],
  natale: ['nomi', 'citta', 'tavola', 'regali', 'indesiderato'] });
export const PUNTI = Object.freeze({ sola: 20, unica: 10, doppia: 5 });

/** I tempi (ms). lettera: l'alfabeto che corre; prima: alla prima manche, quando la TV mostra ancora il nome del gioco e chi
 *  si siede (apps/hub/src/intro.js, 2,5 secondi), e l'estrazione comincia dopo. consegna: con «Stop subito», quanto si aspettano i telefoni. titolo: la
 *  prima categoria prima delle parole (la targa «Stop!» se ne va). passo: una lettura. contesta: le parole tutte aperte, con i
 *  punti. voto: la votazione (dubbioInPiu: per ogni parola da votare dopo la prima, fino a dubbiMax), e la risposta di chi l'ha scritta. verdetto, classifica: quanto restano in vista. */
export const TEMPI = Object.freeze({ lettera: 3000, prima: 5500, consegna: 6000, titolo: 1500, passoMin: 2500, passo: 2900, contesta: 4200, vuota: 2500, voto: 12000, dubbioInPiu: 3000, dubbiMax: 24000, verdetto: 2800, classifica: 5000 });
/** Quanto dura al più il confronto di una manche, se nessuno contesta. */
export const TETTO = 90000;

/** Il testo come si tiene e si mostra: solo lettere, cifre, spazio, apostrofo, trattino e punto; spazi singoli. */
export function pulisci(t){
  return String(t ?? '').normalize('NFC').replace(/[^\p{L}\p{N} '’.-]/gu, '').replace(/ +/g, ' ').trim().slice(0, MAX).trim();
}
/** La chiave per il confronto: minuscole, senza accenti, senza spazi né segni. «Città», «citta» e «CIT-TÀ» sono uguali. */
export function chiave(t){
  return String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}
const comincia = (testo, lettera) => !!lettera && chiave(testo).startsWith(lettera.toLowerCase());
const lunga = (testo) => chiave(testo).replace(/[^a-z]/g, '').length >= 2;
/** La forma di una parola: 'vuota', 'iniziale' (comincia con un'altra lettera), 'corta' (una lettera sola) o 'vale'. */
const forma = (testo, lettera) => (!testo ? 'vuota' : !comincia(testo, lettera) ? 'iniziale' : !lunga(testo) ? 'corta' : 'vale');
/** Quasi la stessa parola (mela e mele, un errore di battitura): una lettera cambiata, in più o in meno. Dice solo quali
 *  coppie si possono proporre al tavolo come «la stessa»: decide il voto. */
export function quasi(a, b){
  if (a === b || Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 3) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let j = 0; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}

// Object.hasOwn: una parola può chiamarsi «constructor»
const di = (elenco, cat, key) => (elenco?.[cat] && Object.hasOwn(elenco[cat], key) ? elenco[cat][key] : null);
/** La chiave dopo le unioni decise dal tavolo («è la stessa»). */
function unita(s, cat, key){
  let k = key;
  for (let g = 0; g < s.n; g++){ const x = di(s.stesse, cat, k); if (x == null) break; k = x; }
  return k;
}

/** I giudizi degli elenchi (services/parole/src/guarda.js). 'si' è nell'elenco; 'forse' vale e si può contestare; 'altrove' (è di
 *  un'altra categoria) e 'no' (non c'è) si votano. */
export const ESITI = Object.freeze(['si', 'forse', 'altrove', 'no']);
const ESITO = new RegExp(`^([0-9]):([a-z0-9]{1,${MAX}}):(${ESITI.join('|')})$`);
const DUBBI = new Set(['altrove', 'no']);
/** Il giudizio di una scheda: il più severo tra le sue parole («è la stessa» ne mette insieme due); null se non c'è. */
function esitoDi(s, cat, chiavi){
  const e = chiavi.map((k) => di(s.esiti, cat, k)).filter(Boolean);
  return e.length ? e.reduce((a, b) => (ESITI.indexOf(b) > ESITI.indexOf(a) ? b : a)) : null;
}

/** Il giudizio di una categoria: per ogni posto { testo, stato: 'vuota' | 'iniziale' | 'corta' | 'annullata' | 'vale', punti }. */
export function giudica(s, cat){
  const lettera = s.lettere[s.manche];
  const voci = s.parole.map((p) => {
    const testo = p[cat] || '', key = unita(s, cat, chiave(testo));
    const f = forma(testo, lettera);
    return { testo, key, stato: f === 'vale' && di(s.decise, cat, key) === 'no' ? 'annullata' : f, punti: 0 };
  });
  const valide = voci.filter((v) => v.stato === 'vale');
  for (const v of valide){
    v.punti = valide.length === 1 ? PUNTI.sola : valide.some((x) => x !== v && x.key === v.key) ? PUNTI.doppia : PUNTI.unica;
  }
  return voci.map(({ testo, stato, punti }) => ({ testo, stato, punti }));
}
/** Le schede di una categoria: le parole uguali insieme, in ordine di posto. → [{ key, chiavi, testi, posti, stato, punti }] */
function schede(s, cat){
  const out = [];
  giudica(s, cat).forEach((v, seat) => {
    if (v.stato === 'vuota') return;
    const mia = chiave(v.testo), key = unita(s, cat, mia);
    let g = out.find((x) => x.key === key);
    if (!g) out.push(g = { key, chiavi: [], testi: [], posti: [], stato: v.stato, punti: v.punti });
    if (!g.chiavi.includes(mia)){ g.chiavi.push(mia); g.testi.push(v.testo); }
    g.posti.push(seat);
  });
  return out;
}

/** Le schede della categoria aperta da votare perché gli elenchi non le hanno. Chi l'ha scritta non vota: se l'hanno scritta
 *  tutti, resta. */
const dubbie = (s) => schede(s, s.cat).filter((g) => g.stato === 'vale' && g.posti.length < s.n && di(s.decise, s.cat, g.key) == null && DUBBI.has(esitoDi(s, s.cat, g.chiavi)));
const votiDi = (s, g) => s.dubbi?.[g.key] || {};

/** Quante letture per n parole diverse, e quanto dura ognuna, con cats categorie: così il confronto sta nel TETTO. */
export function passoLettura(n, cats){
  const spazio = (TETTO - TEMPI.titolo - TEMPI.classifica) / cats - TEMPI.contesta;
  const al = Math.max(1, Math.floor(spazio / TEMPI.passoMin));
  const insieme = Math.max(1, Math.ceil(n / al)), quante = Math.ceil(n / insieme);
  return { insieme, quante, ms: quante ? Math.min(TEMPI.passo, Math.floor(spazio / quante)) : 0 };
}

/** Le parole di una mossa, pulite: una per categoria. */
function parole(s, action){
  const p = action?.parole;
  if (!Array.isArray(p) || p.length !== s.cats.length || p.some((x) => typeof x !== 'string' || x.length > MAX)) throw new RuleError('Serve una parola per ogni categoria.');
  return p.map(pulisci);
}
const completa = (s, p) => p.every((x) => forma(x, s.lettere[s.manche]) === 'vale');
/** I secondi del conto finale; 0 «stop subito» (e le partite cominciate quando il conto non c'era). */
const contoDi = (s) => s.options?.conto ?? 0;

/** Un cambio nel confronto: ogni passo ha il suo numero (k), così un tocco su «Avanti» arrivato tardi non salta il passo dopo. */
function va(s, atto){ s.atto = atto; s.k = (s.k ?? 0) + 1; }
function apriCategoria(s){
  const g = schede(s, s.cat).map((x) => x.key), { insieme, quante } = passoLettura(g.length, s.cats.length);
  // quali parole a ogni lettura si decide adesso: due parole unite dal voto a metà lettura non spostano le altre
  s.letture = Array.from({ length: quante }, (_, i) => g.slice(i * insieme, (i + 1) * insieme));
  s.passo = s.cat ? 0 : -1;                       // prima della prima parola della manche c'è il titolo da solo
  va(s, s.cat && !quante ? 'contesta' : 'lettura');
}
function apriConfronto(s){
  s.phase = 'confronto'; s.cat = 0;
  s.decise = s.cats.map(() => ({})); s.stesse = s.cats.map(() => ({})); s.caso = null;
  s.esiti = null; s.daControllare = true; s.dubbi = null;
  delete s.no;
  apriCategoria(s);
}
function chiudiManche(s){
  const punti = Array(s.n).fill(0);
  s.cats.forEach((_, c) => giudica(s, c).forEach((v, seat) => { punti[seat] += v.punti; }));
  punti.forEach((x, i) => { s.punti[i] += x; });
  s.storia.push({ lettera: s.lettere[s.manche], punti });
  if (s.manche + 1 >= s.options.manche){ s.phase = 'over'; return; }
  s.manche++;
  s.phase = 'lettera'; s.primo = null; s.cat = 0; s.atto = null; s.letture = []; s.caso = null;
  s.parole = Array.from({ length: s.n }, () => s.cats.map(() => ''));
  s.consegnato = Array(s.n).fill(false);
}
/** Il passo dopo del confronto. */
function prosegui(s){
  s.daControllare = false;
  if (s.atto === 'lettura'){
    if (s.passo + 1 < s.letture.length){ s.passo++; va(s, 'lettura'); }
    else if (dubbie(s).length){ s.dubbi = {}; va(s, 'dubbi'); }
    else va(s, 'contesta');
  } else if (s.atto === 'contesta'){
    if (s.cat + 1 < s.cats.length){ s.cat++; apriCategoria(s); }
    else if (s.manche + 1 >= s.options.manche) chiudiManche(s);       // dopo l'ultima manche c'è la classifica finale
    else va(s, 'classifica');
  } else if (s.atto === 'verdetto'){
    const da = s.caso.da; s.caso = null; va(s, da);
  } else if (s.atto === 'classifica') chiudiManche(s);
}

/** Gli atti in cui si vota: non si va avanti con «leggi». */
const VOTI = new Set(['voto', 'autore', 'dubbi']);
/** Chi vota sulla parola contestata: chi non l'ha scritta. */
const votanti = (s) => Array.from({ length: s.n }, (_, i) => i).filter((i) => !s.caso.posti.includes(i));
function decidi(s, esito){
  const { cat, key, con } = s.caso;
  s.caso.esito = esito;
  if (esito === 'tieni') s.decise[cat][key] = 'si';
  else if (con == null) s.decise[cat][key] = 'no';
  else { s.decise[cat][key] = 'si'; s.stesse[cat][key] = con; }
  va(s, 'verdetto');
}
/** Il voto è finito (hanno votato tutti, o il tempo): la maggioranza di chi ha votato; con un solo «no» si chiede a chi
 *  l'ha scritta. */
function chiudiVoto(s){
  const v = Object.values(s.caso.voti), togli = v.filter((x) => x === 'togli').length;
  if (v.length === 1 && togli === 1){ s.caso.risposte = {}; va(s, 'autore'); return; }
  decidi(s, togli * 2 > v.length ? 'togli' : 'tieni');
}
/** Chi l'ha scritta: la parola si toglie solo se sono d'accordo tutti quelli che l'hanno scritta. Chi non risponde la tiene. */
function chiudiAutore(s){
  decidi(s, s.caso.posti.every((i) => s.caso.risposte[i] === 'togli') ? 'togli' : 'tieni');
}

/** Il voto sulle parole che gli elenchi non hanno è finito: resta quella che ha almeno metà dei voti (e almeno uno). */
function chiudiDubbi(s){
  for (const g of dubbie(s)){
    const v = Object.values(votiDi(s, g)), si = v.filter((x) => x === 'tieni').length;
    s.decise[s.cat][g.key] = si && si * 2 >= v.length ? 'si' : 'no';
  }
  s.dubbi = null;
  va(s, 'contesta');
}

/** Le parole già lette della categoria aperta, e quelle di questa lettura. */
function lette(s){
  const tutte = schede(s, s.cat);
  const inLettura = s.atto === 'lettura' || s.caso?.da === 'lettura';
  if (!inLettura) return { viste: tutte, ora: [] };
  const fino = s.letture.slice(0, s.passo + 1).flat(), adesso = s.letture[s.passo] || [];
  const ha = (g, l) => g.chiavi.some((k) => l.includes(k)) || l.includes(g.key);
  return { viste: tutte.filter((g) => ha(g, fino)), ora: tutte.filter((g) => ha(g, adesso)) };
}
/** Le contestazioni che questo posto può fare adesso. */
function contestabili(s, seat){
  if (s.atto !== 'lettura' && s.atto !== 'contesta') return [];
  const { viste } = lette(s), out = [];
  for (const g of viste){
    if (g.stato !== 'vale' || g.posti.includes(seat) || di(s.decise, s.cat, g.key) != null) continue;
    const esito = esitoDi(s, s.cat, g.chiavi);
    if (DUBBI.has(esito)) continue;                                          // la voteranno tutti tra poco
    if (esito !== 'si') out.push({ type: 'contesta', cat: s.cat, seat: g.posti[0] });
    for (const x of viste){
      if (x !== g && x.stato === 'vale' && g.chiavi.some((a) => x.chiavi.some((b) => quasi(a, b)))) out.push({ type: 'contesta', cat: s.cat, seat: g.posti[0], con: x.posti[0] });
    }
  }
  return out;
}

/** Una partita cominciata prima del 22/12/2026, ferma a metà di un confronto (tutte le parole aperte, voti «no» in s.no):
 *  diventa la stessa categoria con le parole aperte, e le parole già annullate restano annullate. */
function aggiorna(s){
  if (s.phase !== 'confronto' || s.atto) return s;
  const x = structuredClone(s);
  x.stesse = x.cats.map(() => ({})); x.letture = []; x.passo = 0; x.caso = null;
  x.decise = x.cats.map((_, c) => Object.fromEntries(Object.entries(x.no?.[c] || {}).filter(([k, chi]) => {
    const autori = x.parole.filter((p) => chiave(p[c]) === k).length;
    return chi.length * 2 > x.n - autori;
  }).map(([k]) => [k, 'no'])));
  x.atto = 'contesta'; x.k = 1;
  delete x.no;
  return x;
}

export default {
  id: 'nomi-cose-citta',
  name: 'Nomi, cose, città',
  players: { min: 2, max: 20 },
  /** Mosse con testo libero (match.js): una parola per categoria, al più MAX caratteri l'una. */
  libere: Object.freeze({
    scrivi: Object.freeze({ campo: 'parole', max: MAX, voci: 7 }),
    finito: Object.freeze({ campo: 'parole', max: MAX, voci: 7 }),
    basta: Object.freeze({ campo: 'parole', max: MAX, voci: 7 }),
    consegna: Object.freeze({ campo: 'parole', max: MAX, voci: 7 }),
    controlla: Object.freeze({ campo: 'esiti', max: MAX + 12, voci: 140 }),   // il tavolo: una parola per ognuno dei 20 posti e delle 7 categorie
  }),
  /** Le mosse che può fare solo il tavolo: da un telefono si rifiutano (services/table). */
  soloTavolo: Object.freeze(['controlla']),
  options: {
    // La fonte non dà un numero di manche («un certo numero di partite»): lo sceglie il tavolo.
    manche: { default: 5, values: [3, 5, 7], advanced: false,
      label: 'Quante manche?', names: { 3: '3 manche', 5: '5 manche', 7: '7 manche' },
      help: 'A ogni manche si sorteggia una lettera nuova.' },
    // La fonte non ha un elenco fisso di categorie: queste sono tra i suoi esempi. Quelle di Natale sono nostre.
    categorie: { default: 5, values: [3, 5, 7, 'natale'], advanced: false,
      label: 'Quali categorie?', names: { 3: '3: nomi, cose, città', 5: '5: anche animali, frutta e verdura', 7: '7: anche mestieri, cibi e bevande', natale: 'Di Natale: anche tavola e regali' },
      help: 'Con più categorie ogni manche dura di più. Quelle di Natale sono nomi, città, che cosa c’è in tavola, i regali e il regalo che nessuno vuole.' },
    conto: { default: 20, values: [20, 10, 30, 0], advanced: false,
      label: 'Che cosa succede quando uno finisce?', names: { 20: 'Gli altri hanno 20 secondi', 10: 'Gli altri hanno 10 secondi', 30: 'Gli altri hanno 30 secondi', 0: 'Stop subito' },
      help: 'Chi ha scritto tutto dice «Finito» e parte il conto alla rovescia. Con «Stop subito» gli altri si fermano dove sono.' },
  },

  setup({ seats, options, rng }){
    const cats = ELENCO[options.categorie].slice();
    return {
      n: seats, options, cats, phase: 'lettera',
      lettere: shuffle(LETTERE, rng),                            // SEGRETO oltre la manche in corso
      manche: 0, primo: null, cat: 0, atto: null, k: 0, letture: [], passo: 0, decise: [], stesse: [], caso: null, esiti: null, daControllare: false, dubbi: null,
      parole: Array.from({ length: seats }, () => cats.map(() => '')),   // SEGRETO finché la lettura non le apre
      consegnato: Array(seats).fill(false),
      punti: Array(seats).fill(0), storia: [],
    };
  },

  /** Le mosse con le parole sono d'esempio (le parole già scritte): dicono che ora si può scrivere, e valgono così.
   *  «avanti» e «leggi» sono mosse di servizio: le regole le danno a tutti, al tavolo le fa il capotavola, o se non è collegato il
   *  primo giocatore collegato (services/table; dall'1/1/2027: prima «leggi» l'aveva chiunque). «leggi» manda
   *  avanti il confronto un passo alla volta: il secondo «leggi» è il tocco arrivato tardi, che non fa niente. «tempo» la fa il tavolo (automatica). */
  legal(stato, seat){
    const s = aggiorna(stato);
    if (!Number.isInteger(seat) || seat < 0 || seat >= s.n || s.phase === 'over') return [];
    const tempo = seat === 0 ? [{ type: 'tempo' }] : [];
    if (s.phase === 'lettera') return tempo;
    const p = s.parole[seat]?.slice();
    const scritte = [{ type: 'scrivi', parole: p }, ...(completa(s, p) ? [{ type: 'finito', parole: p }] : []), ...(s.consegnato[seat] ? [] : [{ type: 'basta', parole: p }])];
    if (s.phase === 'scrivi') return [{ type: 'avanti' }, ...scritte];
    if (s.phase === 'consegna'){
      if (!contoDi(s)) return [{ type: 'avanti' }, ...(s.consegnato[seat] ? [] : [{ type: 'consegna', parole: p }]), ...tempo];
      return [{ type: 'avanti' }, ...(seat === s.primo ? [] : scritte), ...tempo];
    }
    const out = [];
    const vota = s.atto === 'voto' ? votanti(s).includes(seat) && s.caso.voti[seat] == null : s.atto === 'autore' && s.caso.posti.includes(seat) && s.caso.risposte[seat] == null;
    if (vota) out.push({ type: 'vota', voto: 'tieni' }, { type: 'vota', voto: 'togli' });
    if (s.atto === 'dubbi') for (const g of dubbie(s)){
      if (!g.posti.includes(seat) && votiDi(s, g)[seat] == null) out.push({ type: 'giudica', seat: g.posti[0], voto: 'tieni' }, { type: 'giudica', seat: g.posti[0], voto: 'togli' });
    }
    if (!VOTI.has(s.atto)) out.push({ type: 'leggi', k: s.k });
    if (s.k > 1) out.push({ type: 'leggi', k: s.k - 1 });
    return [...out, ...contestabili(s, seat), ...tempo];
  },

  apply(state, seat, action){
    const type = action?.type;
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    if (!Number.isInteger(seat) || seat < 0 || seat >= state.n) throw new RuleError('Questo posto non c’è al tavolo.', 'posto');
    const s = structuredClone(aggiorna(state)), conto = contoDi(s);

    if (type === 'tempo'){
      if (s.phase === 'lettera'){ s.phase = 'scrivi'; return s; }
      if (s.phase === 'consegna'){ apriConfronto(s); return s; }              // vale ciò che il tavolo ha già
      if (s.phase !== 'confronto') throw new RuleError('In questo momento non c’è un conto alla rovescia.', 'turno');
      if (s.atto === 'voto') chiudiVoto(s); else if (s.atto === 'autore') chiudiAutore(s); else if (s.atto === 'dubbi') chiudiDubbi(s); else prosegui(s);
      return s;
    }
    if (type === 'controlla'){
      if (s.phase !== 'confronto' || !s.daControllare) throw new RuleError('Le parole sono già state controllate.', 'turno');
      const esiti = s.cats.map(() => ({}));
      for (const x of Array.isArray(action.esiti) ? action.esiti : [null]){
        const [, c, k, esito] = ESITO.exec(x) || [];
        if (!esiti[c]) throw new RuleError('Questo controllo non è valido.');
        esiti[c][k] = esito;
      }
      s.esiti = esiti;
      prosegui(s);
      return s;
    }
    if (type === 'giudica'){
      if (s.atto !== 'dubbi') throw new RuleError('Ora non si vota.', 'turno');
      if (action.voto !== 'tieni' && action.voto !== 'togli') throw new RuleError('Questo voto non è valido.');
      const tutte = dubbie(s), g = tutte.find((x) => x.posti[0] === action.seat);
      if (!g) throw new RuleError('Questa parola non si vota.');
      if (g.posti.includes(seat)) throw new RuleError('Chi ha scritto la parola non vota.', 'turno');
      if (votiDi(s, g)[seat] != null) throw new RuleError('Hai già votato.', 'turno');
      (s.dubbi[g.key] ||= {})[seat] = action.voto;
      if (tutte.every((x) => Object.keys(votiDi(s, x)).length === s.n - x.posti.length)) chiudiDubbi(s);
      return s;
    }
    if (type === 'scrivi' || type === 'finito' || type === 'basta'){
      if (s.phase === 'lettera') throw new RuleError('La lettera non è ancora uscita.', 'turno');
      if (s.phase !== 'scrivi' && !(s.phase === 'consegna' && conto)) throw new RuleError('La manche è chiusa: ora non si scrive.', 'turno');
      if (seat === s.primo) throw new RuleError('Hai già finito.', 'turno');
      const p = parole(s, action);
      if (type === 'finito'){
        if (p.some((x) => !x)) throw new RuleError('Prima scrivi una parola per ogni categoria.');
        if (!completa(s, p)) throw new RuleError(`Ogni parola deve cominciare con la lettera ${s.lettere[s.manche]} e avere almeno 2 lettere.`);
      }
      // chi aveva detto «Non so altro» e scrive una parola nuova torna in gioco
      if (type === 'scrivi'){ if (p.some((x, c) => x !== s.parole[seat][c])) s.consegnato[seat] = false; }
      else s.consegnato[seat] = true;
      s.parole[seat] = p;
      if (type === 'finito' && s.phase === 'scrivi'){ s.primo = seat; s.phase = 'consegna'; if (!conto) s.consegnato = s.consegnato.map((_, i) => i === seat); }
      if (type !== 'scrivi' && s.consegnato.every(Boolean)) apriConfronto(s);
      return s;
    }
    if (type === 'consegna'){
      if (s.phase !== 'consegna' || conto) throw new RuleError('Ora non puoi consegnare le parole.', 'turno');
      if (s.consegnato[seat]) throw new RuleError('Hai già consegnato.', 'turno');
      s.parole[seat] = parole(s, action);
      s.consegnato[seat] = true;
      if (s.consegnato.every(Boolean)) apriConfronto(s);
      return s;
    }
    if (type === 'avanti'){
      if (s.phase === 'scrivi'){ s.phase = 'consegna'; if (!conto) s.consegnato = Array(s.n).fill(false); return s; }   // manche fermata: parte il conto (o si consegna)
      if (s.phase === 'consegna'){ apriConfronto(s); return s; }
      throw new RuleError('Ora non c’è niente da fermare.', 'turno');
    }
    if (type === 'leggi'){
      if (s.phase !== 'confronto') throw new RuleError('Ora non si leggono le parole.', 'turno');
      if (action.k !== s.k) return s;                                         // un tocco arrivato tardi: il passo è già andato
      if (VOTI.has(s.atto)) throw new RuleError('Prima si vota.', 'turno');
      prosegui(s);
      return s;
    }
    if (type === 'contesta'){
      if (s.phase !== 'confronto') throw new RuleError('Le parole si contestano quando si leggono.', 'turno');
      if (s.caso) throw new RuleError('C’è già una parola contestata.', 'turno');
      if (action.cat !== s.cat) throw new RuleError('Ora si guarda un’altra categoria.');
      if (!contestabili(s, seat).some((a) => a.seat === action.seat && a.con === action.con)) throw new RuleError('Questa parola non si può contestare.');
      const g = schede(s, s.cat).find((x) => x.posti.includes(action.seat));
      const con = action.con == null ? null : schede(s, s.cat).find((x) => x.posti.includes(action.con));
      s.caso = { cat: s.cat, key: g.key, posti: g.posti, testo: g.testi.join(' / '), con: con?.key ?? null, conTesto: con ? con.testi.join(' / ') : null, conPosti: con ? con.posti : null,
        chi: seat, voti: { [seat]: 'togli' }, risposte: null, esito: null, da: s.atto };
      va(s, 'voto');
      if (votanti(s).length === 1) chiudiVoto(s);
      return s;
    }
    if (type === 'vota'){
      if (action.voto !== 'tieni' && action.voto !== 'togli') throw new RuleError('Questo voto non è valido.');
      if (s.atto === 'voto'){
        if (!votanti(s).includes(seat)) throw new RuleError('Chi ha scritto la parola non vota.', 'turno');
        if (s.caso.voti[seat] != null) throw new RuleError('Hai già votato.', 'turno');
        s.caso.voti[seat] = action.voto;
        if (votanti(s).every((i) => s.caso.voti[i] != null)) chiudiVoto(s);
        return s;
      }
      if (s.atto === 'autore'){
        if (!s.caso.posti.includes(seat)) throw new RuleError('Decide chi ha scritto la parola.', 'turno');
        if (s.caso.risposte[seat] != null) throw new RuleError('Hai già risposto.', 'turno');
        s.caso.risposte[seat] = action.voto;
        if (action.voto === 'tieni' || s.caso.posti.every((i) => s.caso.risposte[i] != null)) chiudiAutore(s);
        return s;
      }
      throw new RuleError('Ora non si vota.', 'turno');
    }
    throw new RuleError('Questa mossa non esiste in Nomi, cose, città.');
  },

  /** Le mosse che il tavolo fa da solo a tempo scaduto (services/table, automatica). `chiave` cambia a ogni passo, così il
   *  tempo riparte; `fisso` dove si gioca contro il tempo (il conto e i voti): lo schermo lo mostra e «calmo» non lo
   *  allunga; sempre `conPersone`: con tutti i telefoni scollegati si aspetta. */
  automatica(stato){
    const s = aggiorna(stato);
    const fra = (ms, nome, fisso = false) => ({ seat: 0, action: { type: 'tempo' }, ms, chiave: `${nome}-${s.manche}`, fisso, conPersone: true });
    if (s.phase === 'lettera') return fra(s.manche ? TEMPI.lettera : TEMPI.prima, 'lettera');
    if (s.phase === 'consegna') return contoDi(s) ? fra(contoDi(s) * 1000, 'conto', true) : fra(TEMPI.consegna, 'consegna');
    if (s.phase !== 'confronto') return null;
    const nome = `${s.atto}-${s.k}`;
    if (s.atto === 'voto' || s.atto === 'autore') return fra(TEMPI.voto, nome, true);
    if (s.atto === 'dubbi') return fra(Math.min(TEMPI.dubbiMax, TEMPI.voto + TEMPI.dubbioInPiu * (dubbie(s).length - 1)), nome, true);
    if (s.atto === 'verdetto' || s.atto === 'classifica') return fra(TEMPI[s.atto], nome);
    if (s.atto === 'lettura') return fra(s.passo < 0 ? TEMPI.titolo : passoLettura(s.letture.flat().length, s.cats.length).ms, nome);
    return fra(schede(s, s.cat).length ? TEMPI.contesta : TEMPI.vuota, nome);
  },

  /**
   * Per tutti: fase, lettera della manche (mai prima che sia uscita), categorie, quante parole buone ha scritto ognuno (come
   * al tavolo: si vede chi scrive), chi ha finito, chi è a posto, i punti. Nel confronto: le parole della categoria aperta
   * già lette, quelle di questa lettura (ora) e, quando si sono viste tutte, i punti e chi non ha scritto niente; la parola
   * contestata con i voti. Solo al proprio posto: le proprie parole (mie) e quali non cominciano con la lettera (sbagliate).
   * In NESSUNA vista: le lettere non ancora uscite; le parole degli altri non ancora lette, né quante sono.
   */
  view(stato, seat){
    const s = aggiorna(stato), lettera = s.phase === 'lettera' ? null : s.lettere[s.manche];
    const v = {
      phase: s.phase, seats: s.n, manche: s.manche + 1, manches: s.options.manche,
      lettera, categorie: s.cats.slice(), conto: contoDi(s),
      scritte: s.parole.map((p) => p.filter((x) => forma(x, lettera) === 'vale').length),
      primo: s.primo, consegnato: s.consegnato.slice(),
      punti: s.punti.slice(), storia: s.storia.map((m) => ({ lettera: m.lettera, punti: m.punti.slice() })),
    };
    if (s.phase === 'confronto'){
      const { viste, ora } = lette(s), aperti = s.atto !== 'lettura' && s.atto !== 'dubbi' && s.caso?.da !== 'lettura', daVotare = s.atto === 'dubbi' ? dubbie(s) : [];
      v.cat = s.cat; v.atto = s.atto; v.k = s.k;
      v.titolo = s.atto === 'lettura' && s.passo < 0;
      v.schede = viste.map((g) => ({ testi: g.testi.slice(), posti: g.posti.slice(), stato: g.stato, punti: aperti ? g.punti : null, decisa: di(s.decise, s.cat, g.key) != null, esito: g.stato === 'vale' || g.stato === 'annullata' ? esitoDi(s, s.cat, g.chiavi) : null }));
      // le parole da votare perché gli elenchi non le hanno: quale scheda è, e chi ha votato che cosa
      if (s.atto === 'dubbi') v.dubbi = daVotare.map((g) => ({ k: viste.findIndex((x) => x.key === g.key), voti: { ...votiDi(s, g) } }));
      v.ora = ora.map((g) => viste.indexOf(g));
      v.vuoti = aperti ? s.parole.map((p, i) => (p[s.cat] ? -1 : i)).filter((i) => i >= 0) : null;
      // i punti della manche fin qui: la categoria aperta conta solo quando si sono viste tutte le parole
      v.parziali = Array(s.n).fill(0);
      for (let c = 0; c < s.cat + (aperti ? 1 : 0); c++) giudica(s, c).forEach((x, i) => { v.parziali[i] += x.punti; });
      if (s.caso){
        const { testo, posti, conTesto, conPosti, chi, voti, risposte, esito } = s.caso;
        v.caso = { testo, posti: posti.slice(), con: conTesto, conPosti: conPosti?.slice() ?? null, chi, voti: { ...voti }, risposte: risposte && { ...risposte }, esito };
      }
    }
    if (seat != null){
      v.seat = seat; v.mie = s.parole[seat].slice();
      v.sbagliate = v.mie.map((x) => forma(x, lettera) === 'iniziale');     // l'iniziale non è la lettera: il campo si segna
    }
    return v;
  },

  /** turn null: scrivono (e votano) tutti insieme. Se nessuno ha fatto punti è una patta e non vince
   *  nessuno: nelle statistiche nessuno ha perso. */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: null };
    const ranking = s.punti.map((_, i) => i).sort((a, b) => s.punti[b] - s.punti[a] || a - b);
    const winners = s.punti[ranking[0]] > 0 ? ranking.filter((i) => s.punti[i] === s.punti[ranking[0]]) : [];
    return { over: true, turn: null, result: { punti: s.punti.slice(), ranking, winners, draw: winners.length !== 1, manche: s.storia.map((m) => ({ lettera: m.lettera, punti: m.punti.slice() })) } };
  },
};
