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
  gapNeiFlex(w, aggiunte);
  // Chromium prima del 79 (Samsung del 2021, Tizen 6 con Chromium 76): i caratteri variabili nei pesi diversi dal
  // normale escono con le lettere sovrapposte; carattere.css usa allora i caratteri del sistema. La firma delle TV
  // Samsung scrive la versione senza «Chrome/» («… like Gecko) 76.0.3809.146/6.0 TV Safari»).
  var v = /(?:Chrome\/|Gecko\) )(\d+)\.\d+\.\d+/.exec(w.navigator && w.navigator.userAgent || '');
  if (v && +v[1] < 79 && w.document && w.document.documentElement) {
    w.document.documentElement.className += ' carattere-semplice'; aggiunte.push('carattere');
  }
  w.descoAggiunte = aggiunte;
})(window);

/* Il gap dei flex per i browser che non lo hanno (Chromium 84). La prova: un flex in colonna con row-gap di 1 px e due
   figli vuoti è alto 1 px solo se il gap c'è. Senza: a ogni cambio della pagina, per i flex con gap (il valore si legge
   lo stesso dallo stile calcolato), il gap diventa margine sui figli dopo il primo, a sinistra nelle righe e in alto
   nelle colonne; nelle righe che vanno a capo anche in alto, per tutti. Un margine scritto nel CSS resta. */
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
  function figli(el) {
    var r = [], c = el.children;
    for (var i = 0; i < c.length; i++) {
      var cs = w.getComputedStyle(c[i]);
      if (cs.display !== 'none' && cs.position !== 'absolute' && cs.position !== 'fixed') r.push(c[i]);
    }
    return r;
  }
  function metti(el, k, v) {
    var nostro = el.__gap && el.__gap[k];
    if (nostro) el.style[k] = '';
    if (!v) return;
    if (parseFloat(w.getComputedStyle(el)[k]) !== 0) return;   // un margine del CSS resta
    el.style[k] = v + 'px'; el.__gap = el.__gap || {}; el.__gap[k] = true;
  }
  function sistema(el) {
    if (!el || el.nodeType !== 1) return;
    var cs = w.getComputedStyle(el);
    if (cs.display !== 'flex' && cs.display !== 'inline-flex') return;
    var cg = parseFloat(cs.columnGap) || 0, rg = parseFloat(cs.rowGap) || 0;
    if (!cg && !rg && !el.__flexGap) return;
    el.__flexGap = true;
    var dir = cs.flexDirection, riga = dir.indexOf('row') === 0, a = cs.flexWrap !== 'nowrap', f = figli(el);
    var lato = riga ? (dir === 'row-reverse' ? 'marginRight' : 'marginLeft') : (dir === 'column-reverse' ? 'marginBottom' : 'marginTop');
    for (var i = 0; i < f.length; i++) {
      metti(f[i], lato, i ? (riga ? cg : rg) : 0);
      if (riga && a) metti(f[i], 'marginTop', rg);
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
  function parti() {
    metti_in_coda(d.body);
    new w.MutationObserver(function (lista) {
      for (var i = 0; i < lista.length; i++) {
        var m = lista[i];
        if (m.type === 'childList') { sistema(m.target); for (var j = 0; j < m.addedNodes.length; j++) metti_in_coda(m.addedNodes[j]); }
        else { metti_in_coda(m.target); sistema(m.target.parentNode); }
      }
    }).observe(d.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  }
  if (d.body) parti(); else d.addEventListener('DOMContentLoaded', parti);
}
