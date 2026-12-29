/* Aggiunte per i browser un po' vecchi (14/12/2026): il Chromecast di seconda e terza generazione, con l'ultimo
   software, ha un Chromium 90 (firma «Chrome/90.0.4430.225 … CrKey/1.56.500000») e mostrava «Browser troppo vecchio»
   al posto del tavolo. Gli manca poco: qui si aggiunge solo quello che il codice di Desco usa e che arriva dopo
   Chromium 90, e solo se non c'è già. Script classico in ES5, caricato per primo (apps/hub/index.html):
     at              Array, String e array tipizzati (Chromium 92): menu.js, salotto.js, packages/engine/src/match.js
     Object.hasOwn   (Chromium 93): partita.js, leghe.js, packages/engine/src/match.js
     structuredClone (Chromium 98): i motori dei giochi, quando il tavolo gira nel browser (tavolo di casa, giro di
                     prova); copia dati semplici: oggetti, array, Date, Map, Set
   Quello che aggiunge lo scrive in window.descoAggiunte: browser-vecchio.js deve sapere se «at» è del browser.
     replaceChildren (Chromium 86): il menu «⋯» del tavolo (menu-tavolo.js)
     gap nei flex    (Chromium 84): le TV del 2021 (Samsung Tizen 6, Chromium 76; LG webOS 6, Chromium 79) capiscono
                     «gap» solo nelle griglie. Se un flex con gap non distanzia i figli, la pagina riceve la classe
                     senza-gap-flex e qui si mettono i margini al posto del gap (22/12/2026, richiesta di Sergio)
     Element.animate con i fotogrammi a metà (Chromium 84): prima dà un errore se il primo o l'ultimo fotogramma non dice
                     tutte le proprietà; sulla TV del 2021 il cartello di una scena restava per sempre sul tavolo
     min(), max(), clamp() nel CSS (Chromium 79): solo dove mancano si carica /browser-misure.js, che li calcola
   La sintassi nuova (?. ?? ||= &&=) la riscrive il build per Chromium 76 (vite.config.js); browser-sintassi.js prova
   quella che resta. */
(function (w) {
  var aggiunte = [];
  function metti(oggetto, nome, valore, segno) {
    if (!oggetto || typeof oggetto[nome] === 'function') return;
    Object.defineProperty(oggetto, nome, { value: valore, writable: true, configurable: true, enumerable: false });
    if (segno && aggiunte.indexOf(segno) < 0) aggiunte.push(segno);
  }
  function at(i) {
    var n = this.length >>> 0, k = Math.trunc ? Math.trunc(Number(i)) || 0 : (Number(i) | 0);
    if (k < 0) k += n;
    if (k < 0 || k >= n) return undefined;
    return typeof this === 'string' || this instanceof String ? String(this).charAt(k) : this[k];
  }
  metti(w.Array && w.Array.prototype, 'at', at, 'at');
  metti(w.String && w.String.prototype, 'at', at, 'at');
  if (w.Int8Array && Object.getPrototypeOf) metti(Object.getPrototypeOf(w.Int8Array.prototype), 'at', at, 'at');
  metti(w.Object, 'hasOwn', function (o, k) {
    if (o === null || o === undefined) throw new TypeError('Object.hasOwn: oggetto mancante');
    return Object.prototype.hasOwnProperty.call(Object(o), k);
  }, 'hasOwn');
  function copia(v, viste) {
    if (v === null || typeof v !== 'object') {
      if (typeof v === 'function') throw new TypeError('structuredClone: una funzione non si copia');
      return v;
    }
    for (var i = 0; i < viste.length; i += 2) if (viste[i] === v) return viste[i + 1];
    var c;
    if (v instanceof Date) return new Date(v.getTime());
    if (w.Map && v instanceof w.Map) {
      c = new w.Map(); viste.push(v, c);
      v.forEach(function (x, k) { c.set(copia(k, viste), copia(x, viste)); });
      return c;
    }
    if (w.Set && v instanceof w.Set) {
      c = new w.Set(); viste.push(v, c);
      v.forEach(function (x) { c.add(copia(x, viste)); });
      return c;
    }
    if (Array.isArray(v)) {
      c = new Array(v.length); viste.push(v, c);
      for (var j = 0; j < v.length; j++) c[j] = copia(v[j], viste);
      return c;
    }
    c = {}; viste.push(v, c);
    for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) c[k] = copia(v[k], viste);
    return c;
  }
  metti(w, 'structuredClone', function (v) { return copia(v, []); }, 'structuredClone');
  if (w.Element) metti(w.Element.prototype, 'replaceChildren', function () {
    while (this.firstChild) this.removeChild(this.firstChild);
    this.append.apply(this, arguments);
  }, 'replaceChildren');
  fotogrammiInteri(w, aggiunte);
  // le aggiunte che si rifanno a ogni disegno, tutte adesso e non al prossimo quadro
  w.descoPassi = [];
  w.descoAdesso = function () { for (var i = 0; i < w.descoPassi.length; i++) w.descoPassi[i](); };
  gapNeiFlex(w, aggiunte);
  if (w.CSS && w.CSS.supports && w.document && w.document.head && !w.CSS.supports('width', 'max(1px, 2px)')) {
    var misure = w.document.createElement('script');
    misure.src = '/browser-misure.js'; w.document.head.appendChild(misure); aggiunte.push('misure');
  }
  // Chromium prima del 79 (Samsung del 2021, Tizen 6 con Chromium 76): i caratteri variabili nei pesi diversi dal
  // normale escono con le lettere sovrapposte; carattere.css usa allora i caratteri del sistema. La firma delle TV
  // Samsung scrive la versione senza «Chrome/» («… like Gecko) 76.0.3809.146/6.0 TV Safari»).
  var v = /(?:Chrome\/|Gecko\) )(\d+)\.\d+\.\d+/.exec(w.navigator && w.navigator.userAgent || '');
  if (v && +v[1] < 79 && w.document && w.document.documentElement) {
    w.document.documentElement.className += ' carattere-semplice'; aggiunte.push('carattere');
  }
  w.descoAggiunte = aggiunte;
})(window);

/* Element.animate per i browser prima di Chromium 84: al primo e all'ultimo fotogramma si aggiunge quello che manca, con
   lo stile che l'elemento ha adesso (è quello che fanno da soli i browser di oggi), e l'animazione ha «finished». */
function fotogrammiInteri(w, aggiunte) {
  var E = w.Element && w.Element.prototype, vera = E && E.animate;
  if (!vera || !w.Animation || 'finished' in w.Animation.prototype) return;
  aggiunte.push('animate');
  var altro = { offset: 1, easing: 1, composite: 1 };
  E.animate = function (kf, opz) {
    if (Array.isArray(kf) && kf.length) {
      var el = this, stile = w.getComputedStyle(el), nomi = {}, k, i;
      kf = kf.map(function (f) { var c = {}; for (var n in f) { c[n] = f[n]; if (!altro[n]) nomi[n] = 1; } return c; });
      if (kf.length === 1 || kf[0].offset) kf.unshift({ offset: 0 });
      if (kf[kf.length - 1].offset != null && kf[kf.length - 1].offset < 1) kf.push({ offset: 1 });
      for (i = 0; i < kf.length; i += kf.length - 1) for (k in nomi) if (!(k in kf[i])) kf[i][k] = stile[k];
    }
    var a = vera.call(this, kf, opz);
    if (!a.finished) a.finished = new w.Promise(function (si, no) {
      a.addEventListener('finish', function () { si(a); }); a.addEventListener('cancel', function () { no(new Error('animazione tolta')); });
    });
    a.finished.catch(function () { /* chi vuole sapere dell'arresto lo chiede da sé */ });
    return a;
  };
}

/* Il gap dei flex per i browser che non lo hanno (Chromium 84). La prova: un flex in colonna con row-gap di 1 px e due
   figli vuoti è alto 1 px solo se il gap c'è. Senza: a ogni cambio della pagina, per i flex con gap (il valore si legge
   lo stesso dallo stile calcolato), il gap diventa margine sui figli dopo il primo, a sinistra nelle righe e in alto
   nelle colonne; nelle righe che vanno a capo anche in alto, per tutti. Una scritta senza elemento suo (il nome dopo il
   pallino della coppia) non può avere un margine: lo prende, dall'altro lato, l'elemento che le sta prima. Un margine
   scritto nel CSS resta. */
function gapNeiFlex(w, aggiunte) {
  var d = w.document;
  if (!d || !d.documentElement || !w.getComputedStyle || !w.MutationObserver) return;
  var p = d.createElement('div'), ok = true;
  p.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';
  p.appendChild(d.createElement('div')); p.appendChild(d.createElement('div'));
  d.documentElement.appendChild(p); ok = p.scrollHeight === 1; d.documentElement.removeChild(p);
  if (ok) return;
  aggiunte.push('gap');
  d.documentElement.className += ' senza-gap-flex';
  /** I figli che occupano posto: gli elementi e, al posto delle scritte sciolte, null. Un display: contents
      (gli involucri delle animazioni) non fa scatola: contano i figli suoi. */
  function figli(el, r) {
    var c = el.childNodes, davanti = w.getComputedStyle(el, '::before');
    r = r || [];
    // il numero di una lista (::before) occupa posto come una scritta sciolta
    if (!/^(?:none|normal|)$/.test(davanti.content) && davanti.display !== 'none' && davanti.position !== 'absolute' && davanti.position !== 'fixed') r.push(null);
    for (var i = 0; i < c.length; i++) {
      if (c[i].nodeType === 3 && /\S/.test(c[i].data)) r.push(null);
      if (c[i].nodeType !== 1) continue;
      var cs = w.getComputedStyle(c[i]);
      if (cs.display === 'contents') figli(c[i], r);
      else if (cs.display !== 'none' && cs.position !== 'absolute' && cs.position !== 'fixed') r.push(c[i]);
    }
    return r;
  }
  function metti(el, k, v) {
    var nostro = el.__gap && el.__gap[k];
    if (nostro) { el.style[k] = ''; el.__gap[k] = false; }
    if (!v) return;
    if (parseFloat(w.getComputedStyle(el)[k]) !== 0) return;   // un margine del CSS resta
    el.style[k] = v + 'px'; el.__gap = el.__gap || {}; el.__gap[k] = true;
  }
  function sistema(el) {
    if (!el || el.nodeType !== 1) return;
    var cs = w.getComputedStyle(el);
    if (cs.display === 'contents') { sistema(el.parentNode); return; }
    if (cs.display !== 'flex' && cs.display !== 'inline-flex') return;
    var cg = parseFloat(cs.columnGap) || 0, rg = parseFloat(cs.rowGap) || 0;
    if (!cg && !rg && !el.__flexGap) return;
    el.__flexGap = true;
    var dir = cs.flexDirection, riga = dir.indexOf('row') === 0, a = cs.flexWrap !== 'nowrap', f = figli(el);
    var lato = riga ? (dir === 'row-reverse' ? 'marginRight' : 'marginLeft') : (dir === 'column-reverse' ? 'marginBottom' : 'marginTop');
    var opposto = { marginRight: 'marginLeft', marginLeft: 'marginRight', marginBottom: 'marginTop', marginTop: 'marginBottom' }[lato];
    for (var i = 0; i < f.length; i++) {
      if (!f[i]) continue;
      metti(f[i], lato, i ? (riga ? cg : rg) : 0);
      metti(f[i], opposto, i + 1 < f.length && !f[i + 1] ? (riga ? cg : rg) : 0);
      if (riga && a) metti(f[i], 'marginTop', 0);
    }
    if (riga && a) righe(f, lato, cg, rg);
  }
  /** Una fila che va a capo: lo spazio in alto solo dalla seconda riga, e niente spazio a lato per chi comincia la riga. */
  function righe(f, lato, cg, rg) {
    var prima = null, seconda = false;
    function posto(el) {   // senza le animazioni in corso (offset); il disegno SVG non lo ha
      var t = el.offsetTop, b = t === undefined ? el.getBoundingClientRect() : null;
      return b || { top: t, bottom: t + el.offsetHeight };
    }
    for (var i = 0; i < f.length; i++) {
      if (!f[i]) continue;
      var x = posto(f[i]);
      if (prima && x.top >= prima.bottom - 1) {
        seconda = true; metti(f[i], lato, 0);
        if (posto(f[i]).top < prima.bottom - 1) metti(f[i], lato, cg);   // senza, tornerebbe su
      }
      prima = x;
      if (seconda) metti(f[i], 'marginTop', rg);
    }
  }
  function tutto(radice) {
    sistema(radice);
    if (!radice.querySelectorAll) return;
    var l = radice.querySelectorAll('*');
    for (var i = 0; i < l.length; i++) sistema(l[i]);
  }
  var coda = [], attesa = 0;
  function scorri() {
    attesa = 0; var c = coda; coda = [];
    for (var i = 0; i < c.length; i++) tutto(c[i]);
  }
  function metti_in_coda(n) {
    if (!n || n.nodeType !== 1) return;
    coda.push(n);
    if (!attesa) attesa = (w.requestAnimationFrame || w.setTimeout)(scorri);
  }
  /** Un nostro margine non c'è più: la pagina, ridisegnandosi, ha riscritto lo stile dell'elemento. Si dimentica qui: se
      intanto la fila ha cambiato verso, nessuno lo rimetterebbe e la pagina ricomincerebbe da capo per sempre. */
  function perso(el) {
    var si = false;
    for (var k in el.__gap) if (el.__gap[k] && !el.style[k]) { el.__gap[k] = false; si = true; }
    return si;
  }
  function parti() {
    metti_in_coda(d.body);
    function lavora(lista) {
      for (var i = 0; i < lista.length; i++) {
        var m = lista[i];
        if (m.type === 'childList') { sistema(m.target); for (var j = 0; j < m.addedNodes.length; j++) metti_in_coda(m.addedNodes[j]); }
        else if (m.attributeName === 'style') { if (m.target.__gap && perso(m.target)) sistema(m.target.parentNode); }
        else { metti_in_coda(m.target); sistema(m.target.parentNode); }
      }
    }
    var osserva = new w.MutationObserver(lavora);
    osserva.observe(d.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
    // chi misura la pagina subito dopo averla disegnata (descoAdesso, main.js e festa.js) vuole gli spazi già a posto
    w.descoPassi.push(function () { lavora(osserva.takeRecords()); if (attesa) { (w.cancelAnimationFrame || w.clearTimeout)(attesa); scorri(); } });
    // gli stili ricalcolati (browser-misure.js) cambiano anche i gap
    new w.MutationObserver(function () { metti_in_coda(d.body); }).observe(d.documentElement, { attributes: true, attributeFilter: ['class', 'data-schermo'] });
  }
  if (d.body) parti(); else d.addEventListener('DOMContentLoaded', parti);
}
