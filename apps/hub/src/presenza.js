// Quante persone sono sul sito adesso (Sergio, 30/12/2026, docs/backoffice/12-tempo-reale.md). Chi è a un tavolo lo conta
// il tavolo; questa pagina, quando è aperta su un'altra schermata, tiene un collegamento con la Sala (/api/presenza), che
// conta i collegamenti e basta: non manda e non salva niente di chi la apre. Solo dopo «Accetta» sul testo che lo dice
// (consenso.js, presenzaAccettata), a pagina visibile, mai sulla TV. Se non risponde non succede niente.
export const PRESENZA = Object.freeze({ battitoMs: 45_000, nascostaMs: 60_000, attese: [15_000, 60_000, 300_000] });

/** Questa pagina è una prova: un browser guidato da un programma, o un dispositivo che nella console ha detto di non
 *  contare le sue partite. I suoi tavoli non entrano nelle statistiche (services/sala/src/sala.js). */
export const CHIAVE_PROVA = 'desco.prova';
export function eProva({ nav = globalThis.navigator, memoria = () => globalThis.localStorage } = {}){
  if (nav?.webdriver) return true;
  try { return memoria()?.getItem(CHIAVE_PROVA) === '1'; } catch { return false; }
}

/** accettata(): si può contare? alTavolo(): lo conta già il tavolo. → { aggiorna() }: a ogni cambio di schermata. */
export function creaPresenza({ accettata, alTavolo, prova = eProva, doc = globalThis.document, Socket = globalThis.WebSocket, indirizzo = globalThis.location?.origin || '' }){
  let ws = null, battito = null, attesa = null, nascosta = null, cadute = 0;
  const serve = () => accettata() && !alTavolo() && doc?.visibilityState !== 'hidden';
  function chiudi(){ const s = ws; ws = null; clearInterval(battito); clearTimeout(attesa); battito = attesa = null; try { s?.close(1000); } catch { /* già chiuso */ } }
  function apri(){
    clearTimeout(attesa); attesa = null;
    if (ws || !serve() || typeof Socket !== 'function') return;
    let s; try { s = ws = new Socket(`${indirizzo.replace(/^http/, 'ws')}/api/presenza${prova() ? '?prova=1' : ''}`); } catch { return; }
    s.onopen = () => { if (s !== ws) return; battito = setInterval(() => { try { s.send('ping'); cadute = 0; } catch { /* onclose */ } }, PRESENZA.battitoMs); };
    s.onclose = () => { if (s !== ws) return; ws = null; clearInterval(battito); battito = null; if (cadute < PRESENZA.attese.length) attesa = setTimeout(apri, PRESENZA.attese[cadute++]); };
  }
  function aggiorna(){ if (accettata() && !alTavolo()){ if (!attesa) apri(); } else chiudi(); }
  // uno sguardo a un'altra app non è un'uscita: si chiude dopo un minuto di pagina nascosta
  doc?.addEventListener?.('visibilitychange', () => { clearTimeout(nascosta); if (doc.visibilityState === 'hidden') nascosta = setTimeout(chiudi, PRESENZA.nascostaMs); else { cadute = 0; aggiorna(); } });
  return { aggiorna, chiudi };
}
