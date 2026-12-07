// Piccoli archivi del dispositivo, sempre protetti: in navigazione privata o con i dati bloccati non si rompe nulla.
// Chiavi in uso (docs/gaming-hub/redesign/00-direzione-creativa.md §9.1):
//   sessionStorage (memo): tavolata.tv.<CODICE> (trasmissione da riprendere), tavolata.modo.<CODICE> (tv · insieme · solo)
//     e tavolata.sigillo (mazzo sigillato: per ogni impronta del via il proprio numero e le carte avute; controlla.js)
//   localStorage (ricordo): tavolata.conferma ('uno' | 'due'), tavolata.silenzioso ('1': niente vibrazione quando tocca
//     a te, turno.js), tavolata.intro, tavolata.giocato.<id>, tavolata.aiuto.*,
//     tavolata.tavoli (ultimi tavoli aperti, per «Torna al tavolo»), tavolata.computer.<id> (posti, livello, regole)
//   (net.js e cards.js tengono le loro: tavolata.chiave, tavolata.nome, tavolata.seduto.<CODICE>, tavolata.mazzo, tavolata.indici)
// tavolata.mondo non c'è più: nessuna pagina si apre da sola su Natale.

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

/** I ricordi degli aiuti che si vedono una volta sola, come prefissi di chiave. Oggi l'unico aiuto che legge un
 *  ricordo è la mano disegnata, tavolata.aiuto.trascina (gesti.js, AIUTO); un aiuto nuovo usa tavolata.aiuto.<nome>.
 *  tavolata.intro e tavolata.giocato.<id> non sono aiuti: main.js li scrive alla fine della prima partita, ma nessun
 *  aiuto li legge (01-voce-degli-utenti.md P15), quindi qui non stanno. Prova: test/hub/aiuti.test.mjs. */
export const AIUTI = ['tavolata.aiuto.'];
/** «Rivedi i suggerimenti» (Come funziona): dimentica gli aiuti già visti. Nome, mazzo, tavoli, leghe e scelte restano. */
export function rivediAiuti(){ for (const p of AIUTI) ricordo.azzera(p); }

/** Questo dispositivo è seduto al tavolo CODE (ha un posto da giocatore)? */
export const seated = (code) => { try { return !!localStorage.getItem(`tavolata.seduto.${code}`); } catch { return false; } };
/** Dimentica il posto al tavolo CODE (dopo «Lascia il tavolo»): tornando al codice si chiede di nuovo il nome. */
export const forgetSeat = (code) => { try { localStorage.removeItem(`tavolata.seduto.${code}`); } catch { /* */ } };
/** Lo ricorda di nuovo quando l'uscita non c'è stata (main.js, restaSeduto). */
export const ricordaPosto = (code) => { try { localStorage.setItem(`tavolata.seduto.${code}`, '1'); } catch { /* */ } };

// ---- ultimi tavoli, per «Torna al tavolo ABCDE» nella pagina d'inizio (un tavolo vive 6 ore senza giocare) ----
const VITA_TAVOLO = 6 * 3600 * 1000;
/** Ricorda (o rinfresca) un tavolo aperto o in cui si è seduti. */
export function ricordaTavolo(code, game, now = Date.now()){
  const list = ricordo.json('tavolata.tavoli', []).filter((t) => t && t.codice !== code && now - t.quando < VITA_TAVOLO);
  ricordo.set('tavolata.tavoli', JSON.stringify([{ codice: code, gioco: game || null, quando: now }, ...list].slice(0, 3)));
}
export function dimenticaTavolo(code){
  ricordo.set('tavolata.tavoli', JSON.stringify(ricordo.json('tavolata.tavoli', []).filter((t) => t && t.codice !== code)));
}
/** Il tavolo più recente ancora vivo, oppure null. */
export function ultimoTavolo(now = Date.now()){
  const t = ricordo.json('tavolata.tavoli', []).find((x) => x && typeof x.codice === 'string' && now - x.quando < VITA_TAVOLO);
  return t || null;
}

/** Come si conferma la carta in partita: 'uno' (un tocco, di base) o 'due' (due tocchi). La legge frasi.js (PL-B). */
export const conferma = () => (ricordo.get('tavolata.conferma') === 'due' ? 'due' : 'uno');
export const setConferma = (v) => ricordo.set('tavolata.conferma', v === 'due' ? 'due' : 'uno');
/** «Silenzioso» (menu «⋯»): quando tocca a te il telefono non vibra (turno.js). Una scelta da tenere, non un aiuto:
 *  «Rivedi i suggerimenti» non la tocca (test/hub/aiuti.test.mjs, NON_AIUTI). Di base vibra: la chiave non c'è. */
/** «Annulla la carta» (scelta D13): un secondo per tornare indietro dopo aver giocato una carta. Di base sì; il browser pilotato
 *  da una prova automatica (navigator.webdriver) parte senza, salvo che la scelta sia scritta. */
export const annulla = () => { const v = ricordo.get('tavolata.annulla'); return v === 'si' ? true : v === 'no' ? false : !globalThis.navigator?.webdriver; };
export const setAnnulla = (v) => ricordo.set('tavolata.annulla', v ? 'si' : 'no');
/** I suoni (suoni.js): spenti di base, si accendono dal menu «⋯». */
export const suoni = () => ricordo.get('tavolata.suoni') === 'si';
export const setSuoni = (v) => ricordo.set('tavolata.suoni', v ? 'si' : 'no');
/** La voce dei numeri della Tombola sulla TV: accesa di base. */
export const voce = () => ricordo.get('tavolata.voce') !== 'no';
export const silenzioso = () => ricordo.get('tavolata.silenzioso') === '1';
export const setSilenzioso = (v) => ricordo.set('tavolata.silenzioso', v ? '1' : null);
