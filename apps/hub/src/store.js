// Piccoli archivi del dispositivo, sempre protetti: in navigazione privata o con i dati bloccati non si rompe nulla.
// Chiavi in uso (docs/gaming-hub/redesign/00-direzione-creativa.md §9.1):
//   sessionStorage (memo): desco.tv.<CODICE> (trasmissione da riprendere), desco.modo.<CODICE> (dove si vede il tavolo: tv · telefoni), desco.contro.<CODICE> (amici · computer)
//     desco.aperto.<CODICE> ('elenco' | 'mio': come ci si è seduti a un tavolo aperto a tutti; aperti.js) e desco.aperto.visto.<CODICE>
//     e desco.sigillo (mazzo sigillato: per ogni impronta del via il proprio numero e le carte avute; controlla.js)
//   localStorage (ricordo): desco.conferma ('uno' | 'due'), desco.silenzioso ('1': niente vibrazione quando tocca
//     a te, turno.js), desco.intro, desco.giocato.<id>, desco.aiuto.*,
//     desco.audio, desco.passo.<gioco> (voce, volumi e secondi scelti dal capotavola: voce-tavolo.js), desco.voce-qui,
//     desco.tavoli (ultimi tavoli aperti, per «Torna al tavolo»), desco.computer.<id> (posti, livello, regole)
//     desco.lingua ('it' | 'en': la lingua scelta con «English» o «Italiano», lingua.js; la legge anche presto.js)
//   (net.js e cards.js tengono le loro: desco.chiave, desco.nome, desco.animale e desco.colore (G14), desco.seduto.<CODICE>, desco.mazzo, desco.indici)
//   (conto.js, G26: desco.dopo-accesso in localStorage, il tavolo da aprire dopo l'entrata, 30 minuti; desco.oauth in
//     sessionStorage, il giro da Google o Apple in corso)
// desco.mondo non c'è più: nessuna pagina si apre da sola su Natale.

/** Memoria della scheda del browser (sessionStorage): finisce quando si chiude la scheda. */
export const memo = {
  get(k){ try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v){ try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* */ } },
};

const mem = new Map();
/** Ricordi del dispositivo (localStorage), solo comodità: se localStorage non c'è, restano in memoria finché la pagina è aperta. */
export const ricordo = {
  get(k){ try { const v = localStorage.getItem(k); if (v != null) return v; } catch { /* */ } return mem.has(k) ? mem.get(k) : null; },
  set(k, v){
    if (v == null) mem.delete(k); else mem.set(k, String(v));
    try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, String(v)); } catch { /* privata o piena */ }
  },
  /** Conta fino a max: true finché non l'ha già contato max volte (aiuti che si spengono da soli). */
  conta(k, max = 2){ const n = Number(this.get(k)) || 0; if (n >= max) return false; this.set(k, n + 1); return true; },
  json(k, fallback = null){ try { const v = this.get(k); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
  azzera(prefisso){
    try { for (const k of Object.keys(localStorage)) if (k.startsWith(prefisso)) localStorage.removeItem(k); } catch { /* */ }
    for (const k of [...mem.keys()]) if (k.startsWith(prefisso)) mem.delete(k);
  },
};

/** I ricordi degli aiuti che si vedono una volta sola, come prefissi di chiave. Oggi gli aiuti che leggono un
 *  ricordo sono la mano disegnata, desco.aiuto.trascina (gesti.js, AIUTO), e l'avviso dei posti compatti,
 *  desco.aiuto.posti (posti.js); un aiuto nuovo usa desco.aiuto.<nome>.
 *  desco.intro e desco.giocato.<id> non sono aiuti: main.js li scrive alla fine della prima partita, ma nessun
 *  aiuto li legge (01-voce-degli-utenti.md P15), quindi qui non stanno. Prova: test/hub/aiuti.test.mjs. */
export const AIUTI = ['desco.aiuto.'];
/** «Rivedi i suggerimenti» (Come funziona): dimentica gli aiuti già visti. Nome, mazzo, tavoli, leghe e scelte restano. */
export function rivediAiuti(){ for (const p of AIUTI) ricordo.azzera(p); }

/** Questo dispositivo è seduto al tavolo CODE (ha un posto da giocatore)? */
export const seated = (code) => { try { return !!localStorage.getItem(`desco.seduto.${code}`); } catch { return false; } };
/** Dimentica il posto al tavolo CODE (dopo «Lascia il tavolo»): tornando al codice si chiede di nuovo il nome. */
export const forgetSeat = (code) => { try { localStorage.removeItem(`desco.seduto.${code}`); } catch { /* */ } };
/** Lo ricorda di nuovo quando l'uscita non c'è stata (main.js, restaSeduto). */
export const ricordaPosto = (code) => { try { localStorage.setItem(`desco.seduto.${code}`, '1'); } catch { /* */ } };

// ---- ultimi tavoli, per «Torna al tavolo ABCDE» nella pagina d'inizio ----
// Un tavolo si chiude da solo quando nessuno è collegato da 5 minuti (services/table/src/table.js, chiusuraDi), e con
// altre persone al tavolo il posto di chi manca si libera dopo 10: oltre questi tempi non si propone più di tornarci.
export const VITA_TAVOLO = 15 * 60 * 1000;
/** Ricorda (o rinfresca) un tavolo aperto o in cui si è seduti. solo: non c'è un'altra persona;
 *  tiene: a pagina chiusa il posto resta 5 minuti (da soli, o in una partita dove intanto gioca il computer). */
export function ricordaTavolo(code, game, now = Date.now(), { solo = false, tiene = solo } = {}){
  const list = ricordo.json('desco.tavoli', []).filter((t) => t && t.codice !== code && now - t.quando < VITA_TAVOLO);
  ricordo.set('desco.tavoli', JSON.stringify([{ codice: code, gioco: game || null, quando: now, ...(solo ? { solo: true } : {}), ...(tiene ? { tiene: true } : {}) }, ...list].slice(0, 3)));
}
export function dimenticaTavolo(code){
  ricordo.set('desco.tavoli', JSON.stringify(ricordo.json('desco.tavoli', []).filter((t) => t && t.codice !== code)));
}
/** Chiusa la pagina il posto resta un minuto (services/table/src/table.js, chiusaMs), 5 se nessuno aspetta
 *  (partenze): qui un po' meno, così «Torna al tavolo» non porta mai a un posto già libero. */
export const RITORNO_MS = 45_000, RITORNO_LUNGO_MS = 285_000;
const chiuso = (t, now) => t.chiuso != null && now - t.chiuso >= (t.tiene ? RITORNO_LUNGO_MS : RITORNO_MS);
/** I tavoli ricordati ancora vivi, dal più recente. */
export const tavoliVivi = (now = Date.now()) => ricordo.json('desco.tavoli', []).filter((x) => x && typeof x.codice === 'string' && now - x.quando < VITA_TAVOLO && !chiuso(x, now));
/** Il tavolo più recente ancora vivo, oppure null. */
export const ultimoTavolo = (now = Date.now()) => tavoliVivi(now)[0] || null;
/** La pagina si chiude (o si ricarica): da adesso il posto resta per RITORNO_MS; ricordaTavolo toglie il segno. */
export function segnaChiusi(now = Date.now()){
  ricordo.set('desco.tavoli', JSON.stringify(ricordo.json('desco.tavoli', []).map((t) => (t && t.chiuso == null && now - t.quando < VITA_TAVOLO ? { ...t, chiuso: now, quando: now } : t))));
}
/** All'apertura: i tavoli lasciati chiudendo la pagina si dimenticano. */
export function scordaChiusi(now = Date.now()){
  for (const t of ricordo.json('desco.tavoli', [])) if (t && chiuso(t, now)){ forgetSeat(t.codice); dimenticaTavolo(t.codice); }
}

/** Come si conferma la carta in partita: 'uno' (un tocco, di base) o 'due' (due tocchi). La legge frasi.js (PL-B). */
export const conferma = () => (ricordo.get('desco.conferma') === 'due' ? 'due' : 'uno');
export const setConferma = (v) => ricordo.set('desco.conferma', v === 'due' ? 'due' : 'uno');
/** «Silenzioso» (menu «⋯»): quando tocca a te il telefono non vibra (turno.js). Una scelta da tenere, non un aiuto:
 *  «Rivedi i suggerimenti» non la tocca (test/hub/aiuti.test.mjs, NON_AIUTI). Di base vibra: la chiave non c'è. */
/** I suoni (suoni.js): spenti di base, si accendono dal menu «⋯». */
export const suoni = () => ricordo.get('desco.suoni') === 'si';
export const setSuoni = (v) => ricordo.set('desco.suoni', v ? 'si' : 'no');
/** La voce narrante su questo schermo quando è la TV: accesa di base ('no' la spegne solo qui; al tavolo la sceglie il
 *  capotavola, voce-tavolo.js). */
export const voce = () => ricordo.get('desco.voce') !== 'no';
/** La voce narrante da questo telefono, quando il tavolo non è su una TV (menu «⋯»): spenta di base. */
export const voceQui = () => ricordo.get('desco.voce-qui') === 'si';
export const setVoceQui = (v) => ricordo.set('desco.voce-qui', v ? 'si' : 'no');
export const silenzioso = () => ricordo.get('desco.silenzioso') === '1';
export const setSilenzioso = (v) => ricordo.set('desco.silenzioso', v ? '1' : null);
