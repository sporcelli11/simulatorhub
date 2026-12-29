// I motori delle prove nel browser. Di base tutto gira nel Chromium di Playwright. Con due variabili le stesse prove
// simulano gli apparecchi veri (come procurarsi i motori: docs/qa/prova-su-telefoni-e-tv.md, «Simulare iPhone e TV»):
// - WEBKIT=<percorso di pw_run.sh>: i telefoni girano in WebKit, il motore di Safari (su iPhone ogni browser usa
//   WebKit), con lo schermo, la densità, il tocco e la firma di un iPhone 13. Un contesto è «di un telefono» se ha
//   isMobile o hasTouch, oppure è largo meno di 700 px. Un contesto con `android: true` (le prove che vogliono Chrome su
//   Android: il Cast, l'app per Android) resta nel Chromium di base.
// - TV_CHROMIUM=<percorso di chrome>: la TV (un contesto largo almeno 1600 px, non di un telefono) gira in un Chromium
//   vecchio, per esempio il 94, il più vecchio delle TV Samsung che disegnano Desco da sole (CLAUDE.md: 94-108).
// - TV_SCHERMO=1280x720: la TV è grande 1280×720 invece di 1920×1080 (le TV HD, e l'immagine che il telefono disegna per
//   le Samsung del 2015-2017, G17).
// Uso nelle prove: `const browser = await avvia(pw)` al posto di `chromium.launch()`; poi newContext e close come prima.
// Il riquadro «Cookie e statistiche» (G28, apps/hub/src/consenso.js) starebbe in basso sopra i pulsanti: ogni contesto
// parte con la scelta già fatta («Rifiuta», così le prove non contano visite). Una prova che vuole il riquadro passa
// `consenso: 'chiedi'` a newContext (o 'si' per partire con «Accetta»).

const IPHONE = 'iPhone 13';

/** Le opzioni di un contesto per WebKit: quelle dell'iPhone 13 (firma, densità, tocco) con lo schermo chiesto dalla prova. */
function comeIphone(pw, opts = {}){
  const { defaultBrowserType, ...resto } = opts;
  const ip = pw.devices[IPHONE];
  return { ...resto, userAgent: ip.userAgent, deviceScaleFactor: ip.deviceScaleFactor, isMobile: true, hasTouch: true,
    viewport: resto.viewport || ip.viewport, screen: resto.screen || resto.viewport || ip.screen };
}

const diTelefono = (o = {}) => !!(o.isMobile || o.hasTouch || (o.viewport && o.viewport.width < 700));

/** La scelta del riquadro dei cookie già fatta, se la prova non chiede il riquadro (vedi sopra). → il contesto. */
export async function conScelta(ctx, consenso = 'no'){
  if (consenso === 'chiedi') return ctx;
  const valore = JSON.stringify({ v: 2, scelta: consenso === 'si' ? 'si' : 'no', giorno: '2026-12-19' });
  await ctx.addInitScript((v) => { try { if (!localStorage.getItem('desco.consenso')) localStorage.setItem('desco.consenso', v); } catch { /* pagina senza memoria */ } }, valore);
  return ctx;
}
const diTv = (o = {}) => !diTelefono(o) && !!(o.viewport && o.viewport.width >= 1600);

/**
 * Apre i browser delle prove. launch: le opzioni del Chromium di base (anche env, args). → un oggetto con newContext e
 * close, come un browser di Playwright, e descrizione (una riga per il registro della prova).
 */
export async function avvia(pw, launch = {}){
  const base = await pw.chromium.launch(launch);
  const web = process.env.WEBKIT ? await pw.webkit.launch({ executablePath: process.env.WEBKIT, ...(launch.env ? { env: launch.env } : {}) }) : null;
  const tv = process.env.TV_CHROMIUM ? await pw.chromium.launch({ ...launch, executablePath: process.env.TV_CHROMIUM, args: [...(launch.args || []), '--no-sandbox'] }) : null;
  const [w, h] = (process.env.TV_SCHERMO || '').split('x').map(Number);
  const aperti = [base, web, tv].filter(Boolean);
  const browser = {
    async newContext({ android = false, consenso = 'no', ...altre } = {}){
      const opts = { locale: 'it-IT', ...altre };   // un browser inglese apre i link di un tavolo in inglese (inglese.md §1)
      // android: un telefono che è Android per forza (Chrome con il Cast, l'app Desco per Android, Samsung Internet):
      // resta nel Chromium di base con la sua firma anche con WEBKIT
      if (android) return conScelta(await base.newContext(opts), consenso);
      if (web && diTelefono(opts)) return conScelta(await web.newContext(comeIphone(pw, opts)), consenso);
      if (diTv(opts)){
        const o = w && h ? { ...opts, viewport: { width: w, height: h } } : opts;
        return conScelta(await (tv || base).newContext(o), consenso);
      }
      return conScelta(await base.newContext(opts), consenso);
    },
    async close(){ for (const b of aperti) await b.close().catch(() => {}); },
    descrizione: [`telefoni: ${web ? `WebKit ${web.version()} come ${IPHONE}` : `Chromium ${base.version()}`}`,
      `TV: Chromium ${(tv || base).version()}${w && h ? ` a ${w}×${h}` : ''}`].join(' · '),
  };
  if (web || tv || (w && h)) console.log(`motori: ${browser.descrizione}`);
  return browser;
}

/**
 * Toglie la rete a un telefono nelle prove «senza rete» (dopo la prima visita, con il service worker). In Chromium si
 * spegne la rete del contesto (setOffline). In WebKit lo spegnimento di Playwright ferma anche la pagina che darebbe il
 * service worker («WebKit encountered an internal error»), mentre con il server spento davvero la pagina si riapre
 * (provato il 13/12/2026): lì si spegne il server (srv di startDevServer). Solo quando il server non serve più.
 */
export async function senzaRete(ctx, srv){
  if (ctx.browser()?.browserType().name() === 'webkit') await Promise.race([srv.close(), new Promise((r) => setTimeout(r, 3000))]);
  else await ctx.setOffline(true);
}
