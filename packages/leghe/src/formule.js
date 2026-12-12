// Leghe tra amici · i formati della gara (scelta dell'utente del 06/12/2026, docs/DECISIONI.md G13: «aggiungi formati»).
// Logica pura, senza tempo né rete: la usano privata.js (nel Durable Object «Lega») e le prove. Progetto:
// docs/gaming-hub/leghe/01-progetto.md §4.5; da dove vengono: 00-ricerca.md §2.3 (arene di Lichess), §2.12 (leghe
// «head-to-head» della Fantasy Premier League, calendario e tabellone del Fantacalcio).
//
//   punti         la classifica a punti di sempre: ogni partita tra persone della lega dà punti (Vittorie o Posizione)
//   scontri       scontri diretti: un calendario all'italiana (ognuno contro ognuno, una volta), una giornata alla
//                 volta; 3 punti a chi vince, 1 a testa se finisce pari, 0 a chi perde (come la FPL head-to-head)
//   eliminazione  un tabellone sorteggiato: chi perde esce, fino alla finale; se finisce pari si rigioca
//   arena         a tempo, al massimo 12 ore: chi finisce una partita ne inizia subito un'altra, contro chi gli è
//                 vicino in classifica; 2 punti a chi vince, 1 se finisce pari, 0 a chi perde (come le arene di
//                 Lichess, senza i punti doppi e senza il «berserk»: 00-ricerca.md §2.3 li sconsiglia)

export const FORMULE = Object.freeze({
  punti: { nome: 'Classifica a punti', spiega: 'Ogni partita dà punti: vince chi ne ha di più alla fine.' },
  scontri: { nome: 'Scontri diretti', spiega: 'Ogni giocatore affronta tutti gli altri una volta. Vittoria: 3 punti; pareggio: 1 punto a testa.' },
  eliminazione: { nome: 'Eliminazione', spiega: 'Chi perde viene eliminato e si procede fino alla finale. Gli abbinamenti sono sorteggiati; in caso di pareggio, la partita si rigioca.' },
  arena: { nome: 'Arena a tempo', spiega: 'Dopo ogni partita, giochi subito un’altra sfida contro il giocatore che ti è più vicino in classifica. Chi vince ottiene 2 punti; in caso di pareggio, ogni giocatore ne ottiene 1.' },
});

export const FORMULA_LIMITI = Object.freeze({
  scontriMax: 12,          // persone in un calendario: 66 partite in 11 giornate
  eliminazioneMax: 32,     // persone in un tabellone: 5 turni
  minimo: 2,               // persone per fare un calendario o un tabellone
});

/** I formati che vogliono un calendario o un tabellone preparato da chi organizza (e una partita a due). */
export const CON_GARA = Object.freeze(['scontri', 'eliminazione']);

/** Il segno del posto vuoto nel tabellone: chi lo incontra passa il turno senza giocare. */
export const BYE = '-';

// ---------- scontri diretti ----------
/**
 * Il calendario all'italiana con il metodo del cerchio (tabelle di Berger): con n persone n - 1 giornate (n pari) o
 * n giornate (n dispari, ognuno riposa una volta); ogni coppia si incontra una volta sola e in ogni giornata ognuno
 * gioca al massimo una partita. ids: le persone nell'ordine in cui sono entrate. → [[{ g, a, b, esito, partita }]];
 * chi riposa ha b = null. esito: null (da giocare), 'a', 'b' oppure 'pari'.
 */
export function calendarioScontri(ids){
  const p = ids.slice();
  if (p.length % 2) p.push(null);
  const n = p.length, giornate = [];
  for (let g = 0; g < n - 1; g++){
    const giro = [];
    for (let i = 0; i < n / 2; i++){
      // si alterna chi sta a sinistra, così nessuno è sempre il primo nome
      const [x, y] = g % 2 ? [p[n - 1 - i], p[i]] : [p[i], p[n - 1 - i]];
      if (x == null || y == null) giro.push({ g, a: x ?? y, b: null });
      else giro.push({ g, a: x, b: y, esito: null, partita: null });
    }
    giornate.push(giro);
    p.splice(1, 0, p.pop());                      // il primo resta fermo, gli altri girano
  }
  return giornate;
}

/** Tutti gli incontri del calendario (ognuno sa la sua giornata, g da 0). Chi riposa non c'è. */
export const incontri = (giornate) => giornate.flat().filter((x) => x.b);

/** L'incontro da giocare tra due persone (in qualsiasi ordine), oppure null. */
export const daGiocare = (giornate, x, y) => incontri(giornate).find((i) => i.esito == null && ((i.a === x && i.b === y) || (i.a === y && i.b === x))) || null;

/** La prima giornata con incontri da giocare (da 0), oppure null se il calendario è finito. attivo(id): la persona è
 *  ancora nella lega; un incontro con chi è uscito o è stato tolto non si gioca più e non tiene ferma la giornata. */
export function giornataCorrente(giornate, attivo = () => true){
  const g = giornate.findIndex((giro) => giro.some((x) => x.b && x.esito == null && attivo(x.a) && attivo(x.b)));
  return g < 0 ? null : g;
}

/** I punti di un incontro per una persona: 3 vinta, 1 pari, 0 persa. */
export function puntiIncontro(i, id){
  if (i.esito == null) return 0;
  if (i.esito === 'pari') return 1;
  return (i.esito === 'a' ? i.a : i.b) === id ? 3 : 0;
}

/**
 * Classifica degli scontri diretti. righe: [{ id, nome, punti, vinte, partite }] (i punti li tiene la lega, partita per
 * partita). Criteri fissati prima, uguali per tutti: punti; a pari punti, i punti negli incontri tra chi è pari (la
 * «classifica avulsa» del calcio); poi più vittorie; poi il nome. pos: chi è pari in tutto ha lo stesso numero.
 */
export function classificaScontri(righe, giornate){
  const tutti = incontri(giornate).filter((i) => i.esito != null);
  const avulsa = new Map();
  for (const r of righe){
    const pari = new Set(righe.filter((x) => x.punti === r.punti).map((x) => x.id));
    avulsa.set(r.id, tutti.filter((i) => pari.has(i.a) && pari.has(i.b) && (i.a === r.id || i.b === r.id)).reduce((s, i) => s + puntiIncontro(i, r.id), 0));
  }
  const ord = righe.slice().sort((a, b) => b.punti - a.punti || avulsa.get(b.id) - avulsa.get(a.id) || b.vinte - a.vinte || a.nome.localeCompare(b.nome, 'it'));
  let pos = 0, prima = null;
  return ord.map((r, i) => {
    if (!prima || r.punti !== prima.punti || avulsa.get(r.id) !== avulsa.get(prima.id) || r.vinte !== prima.vinte) pos = i + 1;
    prima = r;
    return { ...r, pos };
  });
}

// ---------- eliminazione ----------
const potenza = (n) => { let p = 1; while (p < n) p *= 2; return p; };

/** Il nome di un turno dal numero di partite che ha: 1 la finale, 2 le semifinali, 4 i quarti… */
export function nomeTurno(partite){
  return { 1: 'Finale', 2: 'Semifinali', 4: 'Quarti di finale', 8: 'Ottavi di finale', 16: 'Sedicesimi di finale' }[partite] || 'Primo turno';
}

/**
 * Il tabellone a eliminazione diretta. Le persone si sorteggiano (randomInt(n): un intero da 0 a n-1, nel Durable
 * Object da crypto); i posti vuoti (BYE), quando le persone non sono 2, 4, 8, 16 o 32, si spargono nel primo turno, uno
 * per partita: chi li incontra passa senza giocare, e due posti vuoti non si incontrano mai.
 * → [turno][partita] = { a, b, vince, partita, pari }; a e b: id, BYE, oppure null (ancora da sapere).
 */
export function tabellone(ids, randomInt){
  const s = ids.slice();
  for (let i = s.length - 1; i > 0; i--){ const j = randomInt(i + 1); [s[i], s[j]] = [s[j], s[i]]; }
  const P = potenza(Math.max(2, s.length)), m = P / 2, vuoti = P - s.length;
  const conVuoto = new Set(Array.from({ length: vuoti }, (_, j) => Math.floor(j * m / vuoti)));
  const nuova = (a, b) => ({ a, b, vince: null, partita: null, pari: 0 });
  let k = 0;
  const turni = [Array.from({ length: m }, (_, x) => (conVuoto.has(x) ? nuova(s[k++], BYE) : nuova(s[k++], s[k++])))];
  for (let n = m / 2; n >= 1; n /= 2) turni.push(Array.from({ length: n }, () => nuova(null, null)));
  return propaga(turni);
}

/**
 * Fa avanzare il tabellone: chi incontra un posto vuoto passa; chi incontra una persona che non è più nella lega
 * (attivo(id) falso: è uscita o è stata tolta) passa senza giocare (ritiro); il vincitore va nella partita del turno
 * dopo. Si chiama dopo ogni cambiamento. Restituisce turni.
 */
export function propaga(turni, attivo = () => true){
  for (let t = 0; t < turni.length; t++){
    turni[t].forEach((x, i) => {
      if (x.vince == null && x.a != null && x.b != null){
        const va = x.a !== BYE && attivo(x.a), vb = x.b !== BYE && attivo(x.b);
        if (x.a === BYE || x.b === BYE || !va || !vb){
          x.vince = va ? x.a : vb ? x.b : BYE;
          if (!va && x.a !== BYE) x.ritiro = x.a;
          if (!vb && x.b !== BYE) x.ritiro = x.b;
        }
      }
      if (x.vince != null && t + 1 < turni.length) turni[t + 1][i >> 1][i % 2 ? 'b' : 'a'] = x.vince;
    });
  }
  return turni;
}

/** La partita del tabellone da giocare tra due persone, oppure null. → { t, i, x } */
export function daGiocareTabellone(turni, a, b){
  for (let t = 0; t < turni.length; t++){
    const i = turni[t].findIndex((x) => x.vince == null && ((x.a === a && x.b === b) || (x.a === b && x.b === a)));
    if (i >= 0) return { t, i, x: turni[t][i] };
  }
  return null;
}

/** Chi ha vinto il tabellone (la finale), oppure null. */
export const campione = (turni) => { const f = turni.at(-1)?.[0]?.vince; return f && f !== BYE ? f : null; };

/** Il turno in corso (il primo con partite da giocare tra due persone), oppure null. */
export function turnoCorrente(turni){
  const t = turni.findIndex((turno) => turno.some((x) => x.vince == null));
  return t < 0 ? null : t;
}

/**
 * Toglie il risultato di una partita del tabellone (chi organizza la annulla): si può solo se il vincitore non ha già
 * giocato la partita dopo. → true se l'ha tolto; false se la partita dopo è già decisa.
 */
export function togliRisultato(turni, t, i){
  const x = turni[t][i];
  const dopo = t + 1 < turni.length ? turni[t + 1][i >> 1] : null;
  if (dopo && dopo.vince != null) return false;
  x.vince = null; x.partita = null;
  if (dopo) dopo[i % 2 ? 'b' : 'a'] = null;
  return true;
}

// ---------- arena ----------
/** Punti dell'arena (Lichess): 2 a chi vince, 1 a testa a chi finisce pari al primo posto, 0 agli altri. */
export function puntiArena(rank, ranksLati){
  if (rank !== 1) return 0;
  return ranksLati.filter((r) => r === 1).length > 1 ? 1 : 2;
}

/**
 * Le prossime sfide dell'arena: chi è vicino in classifica gioca insieme, a due a due dall'alto; se possibile non con
 * chi ha appena incontrato (come Lichess, che non abbina di nuovo subito gli stessi). ordine: gli id in classifica;
 * ultimi: Map id → Set degli avversari dell'ultima partita. → { coppie: [[a, b]], aspetta: id | null }
 */
export function sfideArena(ordine, ultimi = new Map()){
  const liberi = ordine.slice(), coppie = [];
  const appena = (a, b) => ultimi.get(a)?.has(b) || ultimi.get(b)?.has(a);
  while (liberi.length > 1){
    const a = liberi.shift();
    const j = liberi.findIndex((b) => !appena(a, b));
    const [b] = liberi.splice(j < 0 ? 0 : j, 1);
    coppie.push([a, b]);
  }
  return { coppie, aspetta: liberi[0] ?? null };
}
