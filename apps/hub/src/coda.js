// La coda degli stati da mostrare (01-voce-degli-utenti.md §6.1, voci 19 e 28; schemi P09 e P12). Il tavolo manda uno
// stato dopo ogni mossa; il gioco può chiedere di mostrare prima qualche fotogramma (ui.frames: la presa intera resta
// in tavola un attimo, poi va a chi l'ha fatta). Fotogrammi e stati aspettano in coda e si mostrano uno alla volta.
// Tre regole perché lo schermo non resti indietro:
//   1. i fotogrammi di uno stato nuovo si calcolano dall'ultimo stato in coda, non da quello sullo schermo: sullo
//      schermo può esserci il fotogramma di una presa (uno stato finto, con la tavola di prima), e da lì la presa dopo
//      si perdeva o mostrava carte già prese (prima del 06/12/2026, main.js);
//   2. quando dietro a una scena (un fotogramma con una pausa) ne aspetta un'altra, quella sullo schermo si accorcia
//      a CORTA ms, anche se era già cominciata: si vede ogni presa, ma il tuo turno non arriva secondi dopo;
//   3. il ritmo del tavolo (table.ritmo, scelto dal capotavola prima della partita) moltiplica le pause: «calmo» le
//      raddoppia (fattoreRitmo). I movimenti delle carte no: restano ai token di tokens.css (13 §3, oltre 400 ms un
//      movimento sembra lento).
// Logica senza DOM: main.js le dà come mostrare uno stato, l'orologio è sostituibile (le prove usano un orologio finto).

/** I ritmi del tavolo (table.js li accetta solo dal capotavola, prima della partita). */
export const RITMI = Object.freeze(['normale', 'calmo']);
/** Quanto si moltiplicano le attese con il ritmo del tavolo: «calmo» le raddoppia. */
export const FATTORE_RITMO = Object.freeze({ normale: 1, calmo: 2 });
/** Il fattore del ritmo di uno stato (o di un tavolo): 2 con «calmo», altrimenti 1 (anche per i tavoli di prima). */
export const fattoreRitmo = (x) => FATTORE_RITMO[x?.table?.ritmo ?? x?.ritmo] || 1;
/** ms: quanto resta una scena che ne ha un'altra dietro (almeno 400 ms per vedere la presa, motion.js M2). */
export const CORTA = 400;

/**
 * I fotogrammi da mettere in coda per lo stato st, calcolati da ultimo (l'ultimo stato in coda, o quello sullo
 * schermo se la coda è vuota). Senza vista, senza gioco o con un gioco diverso: lo stato e basta. → [{ state, ms }]
 */
export function fotogrammi(ui, ultimo, st){
  if (!ui?.frames || !st?.view || !ultimo?.view || ultimo.table?.game !== st.table?.game) return [{ state: st, ms: 0 }];
  return ui.frames(ultimo, st);
}

/**
 * Quanto resta sullo schermo il fotogramma f, con resto i fotogrammi che aspettano dietro: la sua pausa per il fattore
 * del ritmo; se dietro aspetta un'altra scena, al più CORTA per il fattore. → ms
 */
export function attesaDi(f, resto = [], fattore = 1){
  const ms = Math.max(0, f?.ms || 0) * fattore;
  return ms > 0 && resto.some((x) => x.ms > 0) ? Math.min(ms, CORTA * fattore) : ms;
}

const orologioVero = { adesso: () => Date.now(), dopo: (fn, ms) => setTimeout(fn, ms), ferma: (t) => clearTimeout(t) };

/**
 * La coda di una pagina (main.js; la pagina di prova dei gesti fa lo stesso a mano).
 *   uiDi(st): l'interfaccia del gioco di st · mostra(st): disegna lo stato (dopo averlo fatto diventare quello sullo
 *   schermo) · fermo(): true quando non si può disegnare (un trascinamento in corso: gli stati aspettano) ·
 *   orologio: { adesso, dopo, ferma }.
 * → { accoda(st), riprendi(), svuota(), ultimo(), mostrato(), lunghezza(), attiva() }
 */
export function creaCoda({ uiDi = () => null, mostra = () => {}, fermo = () => false, orologio = orologioVero } = {}){
  let coda = [], timer = null, corrente = null, sullo = null;
  function step(){
    timer = null; corrente = null;
    if (fermo()) return;
    const f = coda.shift(); if (!f) return;
    sullo = f.state;
    mostra(f.state);
    const ms = attesaDi(f, coda, fattoreRitmo(f.state));
    if (ms > 0 || coda.length){ corrente = { inizio: orologio.adesso(), ms, fattore: fattoreRitmo(f.state) }; timer = orologio.dopo(step, ms); }
  }
  return {
    /** Uno stato nuovo dal tavolo: i suoi fotogrammi in coda; se sullo schermo c'è una scena e ne arriva un'altra, quella
     *  di adesso si accorcia (al più CORTA dal suo inizio). */
    accoda(st){
      const nuovi = fotogrammi(uiDi(st), coda.length ? coda[coda.length - 1].state : sullo, st);
      coda.push(...nuovi);
      if (!timer) return step();
      if (corrente && corrente.ms > CORTA * corrente.fattore && nuovi.some((x) => x.ms > 0)){
        const resta = Math.max(0, CORTA * corrente.fattore - (orologio.adesso() - corrente.inizio));
        orologio.ferma(timer);
        corrente.ms = CORTA * corrente.fattore;
        timer = orologio.dopo(step, resta);
      }
    },
    /** Dopo un trascinamento: se ci sono stati in coda e nessuno li sta mostrando, si riparte. → true se è ripartita */
    riprendi(){ if (coda.length && !timer){ step(); return true; } return false; },
    /** Cambio di pagina o di tavolo: niente in coda, niente sullo schermo. */
    svuota(){ coda = []; if (timer) orologio.ferma(timer); timer = null; corrente = null; sullo = null; },
    /** Lo stato più recente arrivato, anche se non ancora disegnato (gesti.js: una mossa vale sullo stato più nuovo). */
    ultimo: () => (coda.length ? coda[coda.length - 1].state : sullo),
    mostrato: () => sullo,
    lunghezza: () => coda.length,
    attiva: () => !!timer,
  };
}
