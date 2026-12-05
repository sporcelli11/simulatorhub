// Schermo acceso (Screen Wake Lock): la TV e il telefono seduto in partita non si spengono da soli mentre si gioca
// (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1, voce 1). Il browser toglie il blocco quando la pagina si
// nasconde: lo si chiede di nuovo quando torna visibile. Dove l'API non c'è (Safari prima della 16.4, browser vecchi
// delle TV) o il browser dice di no (batteria scarica), non succede niente: lo schermo si spegne come sempre.
// Prove: test/hub/sveglia.test.mjs. Sui telefoni veri: DA VERIFICARE SU IPHONE.

/** nav, doc: navigator e document (le prove li passano finti). → { vuoi(sì), attivo } */
export function creaSveglia({ nav = globalThis.navigator, doc = globalThis.document } = {}){
  let voglio = false, blocco = null, chiedo = false, rifiutato = false;
  const nascosta = () => doc?.visibilityState === 'hidden';
  function chiedi(){
    if (!voglio || blocco || chiedo || rifiutato || nascosta() || typeof nav?.wakeLock?.request !== 'function') return;
    chiedo = true;
    Promise.resolve().then(() => nav.wakeLock.request('screen')).then((b) => {
      chiedo = false;
      if (!voglio){ lascia(b); return; }
      blocco = b;
      b?.addEventListener?.('release', () => { if (blocco === b) blocco = null; });
    }, () => { chiedo = false; rifiutato = true; });   // si riprova al prossimo ritorno della pagina
  }
  function lascia(b){ try { b?.release?.()?.catch?.(() => {}); } catch { /* già tolto */ } }
  doc?.addEventListener?.('visibilitychange', () => {
    if (nascosta()) return;
    rifiutato = false;
    if (blocco?.released) blocco = null;
    chiedi();
  });
  return {
    /** Lo schermo deve restare acceso? Si può chiamare a ogni disegno: chiede o toglie solo quando serve. */
    vuoi(si){
      if (!si){ voglio = false; rifiutato = false; const b = blocco; blocco = null; lascia(b); return; }
      if (!voglio) rifiutato = false;
      voglio = true; chiedi();
    },
    get attivo(){ return !!blocco; },
  };
}

export const sveglia = creaSveglia();
