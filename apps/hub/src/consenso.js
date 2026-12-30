// Cookie e statistiche: il consenso (G28, 19/12/2026). Il legale, riportato da Sergio, chiede il consenso per gli
// strumenti che contano le visite e un banner sempre, che dica con quali strumenti e come. Il riquadro è di Desco, senza
// script di altri (gira anche sui browser delle TV). Con «Accetta» parte anche Cloudflare Web Analytics (vedi sotto).
//
// - Senza una scelta, o con «Rifiuta», la pagina non manda la visita né il link da cui arriva (apps/public/presto.js
//   tiene la visita solo nella memoria della pagina, window.__descoVisita) e net.js non manda la campagna quando si apre
//   un tavolo. I conteggi dei tavoli e delle partite li fa il server, senza leggere niente dal telefono.
// - Con «Accetta» la visita in attesa parte subito (GET /api/stato?v=1…) e dalla volta dopo la manda presto.js.
// - La scelta resta sul telefono (CHIAVE_CONSENSO) con la versione del testo e il giorno: se il testo cambia in modo che
//   conta, si alza VERSIONE_CONSENSO e il riquadro torna. Si cambia dall'informativa («Cambia la scelta»).
// - Niente riquadro sulla TV e sul ricevitore Cast: lì la visita non si manda mai (presto.js non legge la scelta sulla
//   TV del ricevitore; sulle smart TV la scelta non c'è e quindi niente visita).
// esc qui e non da cards.js: net.js importa questo file e cards.js tocca la pagina appena si carica
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const CHIAVE_CONSENSO = 'desco.consenso';
export const VERSIONE_CONSENSO = 2;
// Cloudflare Web Analytics (Sergio, 19/12/2026 sera: «li avevamo spenti ma ho cambiato idea»). Parte solo dopo
// «Accetta», mai sulla TV: lo script lo aggiunge Desco (avviaWebAnalytics) e non Cloudflare, quindi nel pannello di
// Cloudflare il sito deve stare su «Enable with JS Snippet installation» e il token del sito va qui. Senza token non
// parte niente. Il token si vede nella pagina di chi accetta: non è un segreto.
export const WEB_ANALYTICS_TOKEN = 'd440c9221d26480596c2f63917f4cc35';
export const WEB_ANALYTICS_SCRIPT = 'https://static.cloudflareinsights.com/beacon.min.js';
export const COOKIE_POLICY = 'https://www.iubenda.com/privacy-policy/88262218/cookie-policy';

export const TESTI_CONSENSO = Object.freeze({
  titolo: 'Cookie e statistiche',
  servono: 'Il cookie dell’account e i dati che restano sul telefono (nome, animale, preferenze) servono solo per giocare.',
  conta: 'Se accetti, Desco conta anche la tua visita, il tipo di dispositivo e il link da cui arrivi, per esempio un post su Instagram, e quante persone sono sul sito in quel momento. Lo fa con due strumenti di Cloudflare, Workers Analytics Engine e Web Analytics, senza cookie, senza il tuo nome e senza un codice che ti riconosce. I dati di Web Analytics possono andare negli Stati Uniti.',
  informativa: 'Informativa sui cookie',
  accetta: 'Accetta',
  rifiuta: 'Rifiuta',
  accettato: 'Hai accettato le statistiche delle visite.',
  rifiutato: 'Hai rifiutato le statistiche delle visite.',
  nessuna: 'Non hai ancora scelto per le statistiche delle visite.',
  cambia: 'Cambia la scelta',
});

const memoria = () => { try { return globalThis.localStorage; } catch { return undefined; } };

/** La scelta salvata sul telefono: 'si', 'no' o null (nessuna scelta, o una scelta su un testo di prima). */
export function consenso(st = memoria()){
  try {
    const v = JSON.parse(st?.getItem(CHIAVE_CONSENSO) || 'null');
    return v && v.v === VERSIONE_CONSENSO && (v.scelta === 'si' || v.scelta === 'no') ? v.scelta : null;
  } catch { return null; }
}

/** «Accetta» sul testo che parla anche di quante persone sono sul sito (30/12/2026, presenza.js). Chi aveva accettato
 *  prima resta com'era: le visite sì, questo no, finché non riapre il riquadro. Così il riquadro non torna a tutti. */
export function presenzaAccettata(st = memoria()){
  try { return consenso(st) === 'si' && JSON.parse(st.getItem(CHIAVE_CONSENSO)).p === 1; } catch { return false; }
}

/** Lo script di Cloudflare Web Analytics, una volta per pagina, solo con un token. Chi lo chiama ha già controllato
 * «Accetta» e che non è la TV. Se poi la persona rifiuta, lo script resta fino alla prossima apertura della pagina. */
export function avviaWebAnalytics(doc = globalThis.document, token = WEB_ANALYTICS_TOKEN){
  if (!doc?.head || !token || doc.getElementById('cf-web-analytics')) return false;
  const s = doc.createElement('script');
  s.id = 'cf-web-analytics';
  s.type = 'module'; // come nello snippet di Cloudflare
  s.src = WEB_ANALYTICS_SCRIPT;
  s.setAttribute('data-cf-beacon', JSON.stringify({ token, spa: true }));
  doc.head.appendChild(s);
  return true;
}

/** Salva la scelta. Con 'si' parte la visita che presto.js teneva in attesa; con 'no' la visita in attesa si butta. */
export function scegli(scelta, { st = memoria(), rete = globalThis.fetch, oggi = new Date() } = {}){
  if (scelta !== 'si' && scelta !== 'no') return;
  try { st?.setItem(CHIAVE_CONSENSO, JSON.stringify({ v: VERSIONE_CONSENSO, p: 1, scelta, giorno: oggi.toISOString().slice(0, 10) })); }
  catch { /* memoria piena o vietata: vale per questa pagina */ }
  const q = typeof globalThis.__descoVisita === 'string' ? globalThis.__descoVisita : '';
  globalThis.__descoVisita = '';
  globalThis.__descoContata = scelta === 'si' && !!q && !/[?&]a=invito/.test(q);
  if (scelta === 'si' && q && typeof rete === 'function'){
    try { Promise.resolve(rete(`/api/stato${q}`, { headers: { accept: 'application/json' }, credentials: 'same-origin' })).catch(() => {}); }
    catch { /* una statistica persa non ferma niente */ }
  }
}

/** Il riquadro in basso: due pulsanti uguali (rifiutare è facile come accettare) e il link all'informativa. */
export function bannerHTML(){
  const t = TESTI_CONSENSO;
  return `<div class="consenso" id="consenso" role="dialog" aria-modal="false" aria-labelledby="consenso-titolo">
  <p class="consenso-titolo" id="consenso-titolo"><b>${esc(t.titolo)}</b></p>
  <p>${esc(t.servono)}</p>
  <p>${esc(t.conta)}</p>
  <p class="consenso-link"><a class="link" href="${COOKIE_POLICY}" target="_blank" rel="noopener">${esc(t.informativa)}</a></p>
  <div class="consenso-scelta"><button class="btn" type="button" data-consenso="no">${esc(t.rifiuta)}</button><button class="btn" type="button" data-consenso="si">${esc(t.accetta)}</button></div>
</div>`;
}

/** La riga dell'informativa: che cosa hai scelto e il pulsante per cambiarlo. */
export function sceltaHTML(st = memoria()){
  const c = consenso(st), t = TESTI_CONSENSO;
  return `<div class="consenso-stato"><h2 class="conto-sezione">${esc(t.titolo)}</h2>
  <p>${esc(c === 'si' ? t.accettato : c === 'no' ? t.rifiutato : t.nessuna)}</p>
  <p><button class="btn secondario" type="button" data-consenso="rivedi">${esc(t.cambia)}</button></p></div>`;
}

let tvAttiva = false;
function mostra(doc){
  if (tvAttiva || !doc?.body || doc.getElementById('consenso')) return;
  const box = doc.createElement('div');
  box.innerHTML = bannerHTML();
  doc.body.appendChild(box.firstElementChild);
}
function togli(doc){ doc?.getElementById('consenso')?.remove(); }

/** Da main.js, una volta: il riquadro se manca la scelta (non sulla TV), e i pulsanti [data-consenso] di ogni pagina. */
export function avviaConsenso({ tv = false, doc = globalThis.document, st = memoria(), dopo = () => {} } = {}){
  tvAttiva = !!tv;
  if (!doc) return;
  if (!tvAttiva && consenso(st) === null) mostra(doc);
  if (!tvAttiva && consenso(st) === 'si') avviaWebAnalytics(doc);
  doc.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-consenso]');
    if (!b) return;
    const v = b.getAttribute('data-consenso');
    if (v === 'rivedi'){ try { st?.removeItem(CHIAVE_CONSENSO); } catch { /* niente */ } mostra(doc); dopo(); return; }
    scegli(v, { st });
    if (v === 'si' && !tvAttiva) avviaWebAnalytics(doc);
    togli(doc);
    dopo();
  });
}
