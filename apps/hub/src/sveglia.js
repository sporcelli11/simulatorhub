// Schermo acceso (Screen Wake Lock): la TV e il telefono seduto in partita non si spengono da soli mentre si gioca
// (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1, voce 1). Il browser toglie il blocco quando la pagina si
// nasconde, e può toglierlo o negarlo anche a pagina visibile (risparmio energetico, batteria scarica). Lo si chiede di
// nuovo: subito al ritorno della pagina (visibilitychange, «resume» di Chrome su Android) e a ogni tocco sullo schermo
// (pointerup e click: iPhone, dopo lo schermo spento, lo ridà solo con un gesto); da soli dopo un rilascio o un rifiuto a pagina visibile,
// con attese che crescono (RIPROVA_MS). Idea presa da Super Shot (site/js/tennis/phone-keep.js), codice nostro.
// Dove l'API non c'è (Safari prima della 16.4, browser vecchi delle TV) non succede niente: lo schermo si spegne come
// sempre. Prove: test/hub/sveglia.test.mjs, tools/e2e/hub-rete.mjs. Sui telefoni veri: DA VERIFICARE SU IPHONE.

/** Attese prima di chiedere di nuovo dopo un rilascio o un rifiuto a pagina visibile: 1, 2, 4, 8 s, poi sempre 8 s. */
export const RIPROVA_MS = Object.freeze([1000, 2000, 4000, 8000]);

/** nav, doc: navigator e document (le prove li passano finti). → { vuoi(sì), attivo } */
export function creaSveglia({ nav = globalThis.navigator, doc = globalThis.document } = {}){
  let voglio = false, blocco = null, chiedo = false, prove = 0, attesa = null;
  const nascosta = () => doc?.visibilityState === 'hidden';
  const tenuto = () => !!blocco && !blocco.released;
  const puoi = () => typeof nav?.wakeLock?.request === 'function';
  const smetti = () => { clearTimeout(attesa); attesa = null; };
  /** Chiede il blocco se serve e non c'è. Mentre corre un'attesa (dopo un rifiuto) i disegni non chiedono: decide lei. */
  function chiedi(){
    if (!voglio || tenuto() || chiedo || attesa || nascosta() || !puoi()) return;
    chiedo = true;
    Promise.resolve().then(() => nav.wakeLock.request('screen')).then((b) => {
      chiedo = false;
      if (!voglio){ lascia(b); return; }
      blocco = b; prove = 0;
      b?.addEventListener?.('release', () => { if (blocco !== b) return; blocco = null; riprova(); });
    }, () => { chiedo = false; riprova(); });
  }
  /** Rilasciato o negato: a pagina visibile e se serve, si richiede dopo la prossima attesa di RIPROVA_MS. */
  function riprova(){
    smetti();
    if (!voglio || nascosta() || !puoi()) return;
    const ms = RIPROVA_MS[Math.min(prove++, RIPROVA_MS.length - 1)];
    attesa = setTimeout(() => { attesa = null; chiedi(); }, ms);
  }
  function lascia(b){ try { b?.release?.()?.catch?.(() => {}); } catch { /* già tolto */ } }
  /** La pagina è tornata o la persona ha toccato lo schermo: subito, e le attese ripartono da quella breve. */
  function subito(){
    if (nascosta() || !voglio || tenuto()) return;
    smetti(); prove = 0;
    if (blocco?.released) blocco = null;
    chiedi();
  }
  doc?.addEventListener?.('visibilitychange', () => { if (nascosta()) smetti(); else subito(); });
  doc?.addEventListener?.('resume', subito);                          // pagina sospesa e ripresa (Chrome su Android)
  // con il blocco tenuto non fa niente. pointerup e non pointerdown: con il dito l'attivazione dell'utente (che iPhone
  // vuole) arriva al sollevamento; una richiesta fatta a pointerdown senza attivazione sarebbe rifiutata e il tocco
  // andrebbe perso. click per i casi senza eventi pointer; chiedi() non parte due volte mentre una richiesta è in corso
  for (const ev of ['pointerup', 'click']) doc?.addEventListener?.(ev, subito, { passive: true });
  return {
    /** Lo schermo deve restare acceso? Si può chiamare a ogni disegno: chiede o toglie solo quando serve. */
    vuoi(si){
      if (!si){ voglio = false; smetti(); prove = 0; const b = blocco; blocco = null; lascia(b); return; }
      voglio = true; chiedi();
    },
    get attivo(){ return tenuto(); },
  };
}

export const sveglia = creaSveglia();
