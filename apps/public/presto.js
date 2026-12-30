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
// Consenso (G28, apps/hub/src/consenso.js): la visita parte con /api/stato solo se sul telefono c'è «Accetta» (versione 2
// del riquadro «Cookie e statistiche»). Altrimenti resta nella memoria della pagina (window.__descoVisita) e la manda
// consenso.js se la persona accetta; con «Rifiuta» o senza scelta non parte mai.
//
// Le due lingue (29/12/2026, docs/gaming-hub/inglese.md): chi ha scelto «English» o «Italiano» (desco.lingua) trova la
// sua lingua su ogni pagina; il link di un tavolo, di una lega o della TV, senza una scelta, si apre in inglese se il
// browser non parla italiano. Le altre pagine non cambiano mai da sole: così ogni indirizzo mostra a tutti, e ai motori
// di ricerca, la sua lingua. La pagina gemella la dice la testata (link hreflang, pagine.js).
(function () {
  try {
    var qui = document.documentElement.lang === 'en' ? 'en' : 'it', altra = qui === 'en' ? 'it' : 'en', vuole = window.localStorage.getItem('desco.lingua');
    // la TV di un tavolo segue il capotavola (lingua.js) e il ricevitore il telefono che trasmette (cast.js)
    if (!/^#\/tv\//.test(location.hash) && !/[?&]ricevitore=/.test(location.search)) {
      if (vuole !== 'it' && vuole !== 'en' && /^#\/(t|abbina|collega|lega)(\/|$)/.test(location.hash)) {
        var parla = (navigator.languages || [navigator.language || 'it']).join(',').toLowerCase();
        if (qui === 'it' && !/(^|,)it/.test(parla)) vuole = 'en';
        if (qui === 'en' && /^it/.test(parla)) vuole = 'it';
      }
      // il ritorno da un accesso non riuscito con Google o Microsoft arriva sempre su /: si torna alla lingua da cui si è partiti
      if (/[?&]accesso=errore/.test(location.search) && window.sessionStorage.getItem('desco.accesso-lingua') === altra) vuole = altra;
      var gemella = vuole === altra && document.querySelector('link[hreflang="' + altra + '"]');
      if (gemella) { location.replace(gemella.getAttribute('href').replace(/^https?:\/\/[^/]+/, '') + location.search + location.hash); return; }
    }
  } catch (e) { /* senza localStorage o senza testata (le prove): resta questa pagina */ }
  var BREVE = { utm_source: 's', utm_medium: 'm', utm_campaign: 'c', utm_content: 'x' };
  function tipo() {
    try {
      var n = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      if (n && n.type) return n.type;
      if (performance.navigation) return ['navigate', 'reload', 'back_forward'][performance.navigation.type] || 'navigate';
    } catch (e) { /* browser senza Navigation Timing */ }
    return 'navigate';
  }
  function consenso() {
    try {
      var v = JSON.parse(window.localStorage.getItem('desco.consenso') || 'null');
      return !!v && v.v === 2 && v.scelta === 'si';
    } catch (e) { return false; }
  }
  // chi nella console ha detto di non contare questo dispositivo (apps/hub/src/presenza.js, CHIAVE_PROVA)
  function nonContare() { try { return window.localStorage.getItem('desco.prova') === '1'; } catch (e) { return false; } }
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
  // Le pagine hanno già la schermata disegnata dalla build (pagine.js): si vede subito, mentre main.js si scarica. La si
  // nasconde (classe attesa, hub.css) quando non è quella giusta: un altro indirizzo dopo #, il ricevitore della TV, il
  // computer (che ha il menu a sinistra), chi ha già giocato (vede i suoi giochi), l'inizio fuori dalle feste.
  var attesa = true;
  try {
    var oggi = new Date(), m = oggi.getMonth(), feste = m === 11 || (m === 0 && oggi.getDate() <= 6), casa = /^\/(index\.html|hub\/?|en\/?)?$/.test(location.pathname);
    attesa = !!location.hash && (location.hash !== '#/' || !casa) || /[?&]ricevitore=/.test(location.search) || window.matchMedia('(min-width: 1100px)').matches
      || (casa && (!feste || !!window.localStorage.getItem('desco.cammino')));
  } catch (e) { /* un browser senza queste cose: si aspetta il programma, come prima */ }
  // Una pubblicazione a metà (22/12/2026: una pagina rimasta senza grafica): per qualche secondo la pagina nuova può chiedere
  // uno stile o un programma che quel server di Cloudflare non ha ancora. Si vede «Desco si sta aggiornando» (index.html) e
  // la pagina si ripara: rilegge dalla rete sé stessa e i suoi file (cache: 'reload' cancella anche un «non c'è» ricordato
  // dal browser) e, quando ci sono tutti, si ricarica. Al massimo 4 ricariche in 10 minuti, mai un giro senza fine.
  try {
    var ATTESE = [1500, 3000, 5000, 8000, 13000, 20000, 30000, 60000], prova = 0, inRiparo = false;
    var ricariche = function () { var ora = Date.now(), v = []; try { v = JSON.parse(window.sessionStorage.getItem('desco.ripara') || '[]'); } catch (e) { /* */ } return v.filter(function (t) { return ora - t < 600000; }); };
    var ripara = function () {
      if (prova >= ATTESE.length || ricariche().length >= 4) return;
      setTimeout(function () {
        fetch(location.pathname, { cache: 'reload' }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (html) {
          var file = html.match(/\/assets\/[\w.-]+\.(?:js|css)/g) || [];
          return Promise.all(file.map(function (f) { return fetch(f, { cache: 'reload' }).then(function (r) { if (!r.ok) throw 0; return r.text(); }); }));
        }).then(function () {
          try { window.sessionStorage.setItem('desco.ripara', JSON.stringify(ricariche().concat(Date.now()))); } catch (e) { return; }
          location.reload();
        })['catch'](ripara);
      }, ATTESE[prova++]);
    };
    window.addEventListener('error', function (e) {
      var t = e && e.target, u = t && (t.src || t.href);
      if (!u || !/\/assets\/[^?]*\.(js|css)$/.test(u) || !/^(LINK|SCRIPT)$/.test(t.tagName)) return;
      document.documentElement.className += ' aggiorna';
      if (!inRiparo && window.fetch) { inRiparo = true; ripara(); }
    }, true);
  } catch (e) { /* senza finestra (le prove) o senza sessionStorage: resta l'avviso */ }
  try { if (attesa) document.documentElement.className += ' attesa'; } catch (e) { /* senza pagina (le prove) */ }
  try {
    if (/[?&]ricevitore=/.test(location.search)) return;
    var c = campagna();
    window.__descoCampagna = c;
    if (!window.fetch) return;
    var arrivo = /^#\/t\/[A-Za-z]{5}/.test(location.hash) ? 'invito' : c ? 'campagna' : 'diretto';
    var t = tipo(), q = t === 'reload' || t === 'back_forward' || nonContare() ? '' : '?v=1&a=' + arrivo + (c ? '&' + c : '');
    var si = consenso();
    window.__descoVisita = si ? '' : q;
    window.__descoContata = si && !!q && arrivo !== 'invito'; // il primo tavolo di questa visita (net.js)
    var o = { headers: { accept: 'application/json' }, credentials: 'same-origin' };
    var p = { stato: fetch('/api/stato' + (si ? q : ''), o), io: fetch('/api/io', o), quando: Date.now() };
    p.stato['catch'](function () {});
    p.io['catch'](function () {});
    window.__descoPresto = p;
  } catch (e) { /* si chiede dopo, come prima */ }
})();
