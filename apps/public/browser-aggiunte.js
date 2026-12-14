/* Aggiunte per i browser un po' vecchi (14/12/2026): il Chromecast di seconda e terza generazione, con l'ultimo
   software, ha un Chromium 90 (firma «Chrome/90.0.4430.225 … CrKey/1.56.500000») e mostrava «Browser troppo vecchio»
   al posto del tavolo. Gli manca poco: qui si aggiunge solo quello che il codice di Desco usa e che arriva dopo
   Chromium 90, e solo se non c'è già. Script classico in ES5, caricato per primo (apps/hub/index.html):
     at              Array, String e array tipizzati (Chromium 92): menu.js, salotto.js, packages/engine/src/match.js
     Object.hasOwn   (Chromium 93): partita.js, leghe.js, packages/engine/src/match.js
     structuredClone (Chromium 98): i motori dei giochi, quando il tavolo gira nel browser (tavolo di casa, giro di
                     prova); copia dati semplici: oggetti, array, Date, Map, Set
   Quello che aggiunge lo scrive in window.descoAggiunte: browser-vecchio.js deve sapere se «at» è del browser.
   Non si aggiunge la sintassi nuova (?. ?? ||= &&=, Chromium 85): quella la prova browser-sintassi.js. */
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
  w.descoAggiunte = aggiunte;
})(window);
