// Desco · le due prime domande al server partono subito, mentre il programma della pagina (main.js, più di 1 MB) si
// scarica e si avvia: GET /api/stato (account accesi o spenti) e GET /api/io (chi è entrato). Prima partivano una dopo
// l'altra e solo a programma avviato, e il profilo aspettava fino a 3 secondi (Sergio, 19/12/2026). Le risposte le
// prende chi le chiede per primo (apps/hub/src/presto.js), una volta sola; se qui non parte niente, si chiede come prima.
// Script classico in ES5 (gira anche sui browser vecchi, prima dell'avviso di browser-vecchio.js), file e non script
// nella pagina per la Content-Security-Policy. Non sul ricevitore della TV (?ricevitore=): lì non serve.
//
// Statistiche (docs/piattaforma/11-statistiche.md): se la pagina è stata aperta da un link o da sé, e non ricaricata,
// /api/stato porta v=1, come è arrivata (a: invito, campagna, diretto) e la campagna del link (utm_* → s, m, c, x).
// La campagna resta solo nella memoria della pagina (window.__descoCampagna, la manda net.js quando si apre un tavolo):
// niente cookie, niente sul telefono. I parametri utm_* si tolgono dalla barra, così un link copiato non li porta con sé.
(function () {
  var BREVE = { utm_source: 's', utm_medium: 'm', utm_campaign: 'c', utm_content: 'x' };
  function tipo() {
    try {
      var n = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      if (n && n.type) return n.type;
      if (performance.navigation) return ['navigate', 'reload', 'back_forward'][performance.navigation.type] || 'navigate';
    } catch (e) { /* browser senza Navigation Timing */ }
    return 'navigate';
  }
  function campagna() {
    var cerca = location.search.slice(1), presi = [], resto = [], coppie = cerca ? cerca.split('&') : [];
    for (var i = 0; i < coppie.length; i++) {
      var k = coppie[i].split('=')[0], v = coppie[i].slice(k.length + 1), b = BREVE[k];
      if (!b) { resto.push(coppie[i]); continue; }
      try { v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) { v = ''; }
      if (v) presi.push(b + '=' + encodeURIComponent(v.slice(0, 40)));
    }
    if (presi.length < 1 && resto.length === coppie.length) return '';
    try { history.replaceState(history.state, '', location.pathname + (resto.length ? '?' + resto.join('&') : '') + location.hash); }
    catch (e) { /* resta nella barra */ }
    return presi.join('&');
  }
  try {
    if (/[?&]ricevitore=/.test(location.search)) return;
    var c = campagna();
    window.__descoCampagna = c;
    if (!window.fetch) return;
    var arrivo = /^#\/t\/[A-Za-z]{5}/.test(location.hash) ? 'invito' : c ? 'campagna' : 'diretto';
    var t = tipo(), q = t === 'reload' || t === 'back_forward' ? '' : '?v=1&a=' + arrivo + (c ? '&' + c : '');
    var o = { headers: { accept: 'application/json' }, credentials: 'same-origin' };
    var p = { stato: fetch('/api/stato' + q, o), io: fetch('/api/io', o), quando: Date.now() };
    p.stato['catch'](function () {});
    p.io['catch'](function () {});
    window.__descoPresto = p;
  } catch (e) { /* si chiede dopo, come prima */ }
})();
