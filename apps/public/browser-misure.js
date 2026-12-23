/* min(), max() e clamp() per i browser che non li hanno (Chromium prima del 79: le TV Samsung del 2021, Tizen 6 con
   Chromium 76). Senza, ogni misura scritta così si butta: la radice della TV restava a 16 px invece di 30 e tutte le
   scritte erano circa la metà; anche carte e tavoli perdevano la misura (23/12/2026).
   Lo carica browser-aggiunte.js, solo se servono: gli altri browser non scaricano questo file e non cambia niente.
   Come fa: rilegge i fogli di stile della pagina, calcola ogni min, max e clamp con lo schermo di adesso e mette al loro
   posto la copia con i numeri. Si rifà quando cambia lo schermo (misura, o telefono/TV: data-schermo).
   Dove c'è dentro una misura che cambia da elemento a elemento (var(--cw), em) il conto si fa su ogni elemento: nel
   foglio va var(--mis-N, ripiego) e a ogni cambio della pagina chi risponde a quella regola riceve il suo --mis-N.
   Il ripiego vale dove il conto non si può fare (%, ::before, i bordi, che sono tanti e sottili):
   - max: la misura dell'elemento (il minimo fisso serve ai telefoni piccoli, sulla TV le misure sono grandi);
   - min: il tetto fisso, se c'è; altrimenti l'ultima, che nei giochi è quella che fa stare tutto nella fila.
   Script classico in ES5. La Content-Security-Policy resta com'è: i fogli si mettono con adoptedStyleSheets. */
(function (w) {
  var d = w.document;

  /** Il testo fra parentesi che si apre in i → l'indice dopo la parentesi che chiude. */
  function chiude(t, i) {
    var n = 0;
    for (; i < t.length; i++) { if (t.charAt(i) === '(') n++; else if (t.charAt(i) === ')' && !--n) return i + 1; }
    return t.length;
  }
  /** Gli argomenti divisi dalle virgole di primo livello. */
  function argomenti(t) {
    var r = [], n = 0, da = 0;
    for (var i = 0; i < t.length; i++) {
      var c = t.charAt(i);
      if (c === '(') n++; else if (c === ')') n--; else if (c === ',' && !n) { r.push(t.slice(da, i)); da = i + 1; }
    }
    r.push(t.slice(da));
    return r;
  }

  /** Il valore di un'espressione in px (l: 1) o senza unità (l: 0), con lo schermo m; null se non si può sapere. */
  function valore(t, m) {
    var i = 0;
    function salta() { while (/\s/.test(t.charAt(i))) i++; }
    function somma() {
      var a = prodotto();
      for (salta(); a && (t.charAt(i) === '+' || t.charAt(i) === '-'); salta()) {
        var s = t.charAt(i++) === '-' ? -1 : 1, b = prodotto();
        a = b && a.l === b.l ? { n: a.n + s * b.n, l: a.l } : null;
      }
      return a;
    }
    function prodotto() {
      var a = pezzo();
      for (salta(); a && (t.charAt(i) === '*' || t.charAt(i) === '/'); salta()) {
        var per = t.charAt(i++) === '*', b = pezzo();
        a = !b || (per ? a.l && b.l : b.l || !b.n) ? null : { n: per ? a.n * b.n : a.n / b.n, l: per ? a.l + b.l : a.l };
      }
      return a;
    }
    function pezzo() {
      salta();
      var f = /^(-?)(calc|min|max|clamp|var)?\(/.exec(t.slice(i));
      if (f) {
        var apre = i + f[0].length - 1, fine = chiude(t, apre), dentro = t.slice(apre + 1, fine - 1), r;
        i = fine;
        if (f[2] === 'var') r = m.fissa(argomenti(dentro)[0].trim());
        else if (f[2] && f[2] !== 'calc') r = scelta(f[2], argomenti(dentro), m);
        else r = valore(dentro, m);
        return r && f[1] ? { n: -r.n, l: r.l } : r;
      }
      f = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(px|vw|vh|vmin|vmax|rem|em)?(?![\w%.])/i.exec(t.slice(i));
      var u = f && (f[2] || '').toLowerCase();
      if (!f || (u && !(u in m))) return null;   // em: solo quando si sa di quale elemento
      i += f[0].length;
      return { n: f[1] * (u ? m[u] : 1), l: u ? 1 : 0 };
    }
    var r = somma(); salta();
    return r && i >= t.length && isFinite(r.n) ? r : null;
  }
  /** min, max o clamp con gli argomenti tutti noti → il valore, o null. */
  function scelta(nome, arg, m) {
    var v = [], l = -1;
    for (var i = 0; i < arg.length; i++) {
      var x = valore(arg[i], m);
      if (!x || (l >= 0 && x.l !== l)) return null;
      l = x.l; v.push(x.n);
    }
    return { n: nome === 'clamp' ? Math.max(v[0], Math.min(v[1], v[2])) : Math[nome].apply(Math, v), l: l };
  }
  function scrivi(v) { return String(Math.round(v.n * 1000) / 1000) + (v.l ? 'px' : ''); }

  /** Un min, max o clamp → quello che si scrive al suo posto. */
  function alPosto(nome, dentro, m) {
    var arg = argomenti(dentro), tutto = scelta(nome, arg, m), note = [], altre = [];
    if (tutto) return scrivi(tutto);
    if (nome === 'clamp') return alPosto('max', arg[0] + ',min(' + arg[1] + ',' + arg[2] + ')', m);
    for (var i = 0; i < arg.length; i++) if (valore(arg[i], m)) note.push(arg[i]); else altre.push(arg[i].trim());
    if (nome === 'min' && note.length) return scrivi(scelta('min', note, m));
    var a = riscrivi(altre[altre.length - 1], m);
    return /\s/.test(a) && !/^(?:calc|var)\([^()]*\)$/.test(a) ? 'calc(' + a + ')' : a;
  }
  /** Un testo CSS con ogni min, max e clamp calcolato (minmax, max-width e simili non si toccano). perOgnuno(regola,
      proprietà, espressione), se c'è, dà il nome della variabile per quelli che cambiano da elemento a elemento. */
  function riscrivi(t, m, perOgnuno) {
    var cerca = /(^|[^\w-])(-?)(min|max|clamp)\(/g, r = '', da = 0, f;
    while ((f = cerca.exec(t))) {
      var apre = cerca.lastIndex - 1, fine = chiude(t, apre), x = alPosto(f[3], t.slice(apre + 1, fine - 1), m);
      if (perOgnuno && !valore(t.slice(cerca.lastIndex - f[3].length - 1, fine), m)) {
        var g = t.lastIndexOf('{', apre), p = Math.max(g, t.lastIndexOf(';', apre)) + 1;
        var nome = perOgnuno(t.slice(Math.max(t.lastIndexOf('}', g), t.lastIndexOf('{', g - 1)) + 1, g).trim(), t.slice(p, t.indexOf(':', p)).trim(),
          t.slice(apre - f[3].length, fine));
        if (nome) x = 'var(' + nome + ',' + x + ')';
      }
      r += t.slice(da, f.index) + f[1] + (f[2] ? 'calc(-1 * ' + x + ')' : x);
      da = cerca.lastIndex = fine;
    }
    return r + t.slice(da);
  }
  w.descoMisure = { riscrivi: riscrivi, valore: valore };
  if (!d || !d.documentElement || !w.fetch || !('adoptedStyleSheets' in d) || !w.CSSStyleSheet || !w.CSSStyleSheet.prototype.replaceSync) return;

  /** Lo schermo di adesso. Le variabili fisse sono quelle della radice che nessun elemento cambia (tokens.css). */
  function schermo() {
    var x = w.innerWidth, y = w.innerHeight, tv = d.documentElement.getAttribute('data-schermo') === 'tv';
    var m = { tv: tv, px: 1, vw: x / 100, vh: y / 100, vmin: Math.min(x, y) / 100, vmax: Math.max(x, y) / 100, rem: tv ? Math.max(16, x / 64) : 16 };
    var stile = w.getComputedStyle(d.documentElement), gia = {};
    m.fissa = function (nome) {
      if (!/^--(?:fs|sp|spazio)-/.test(nome)) return null;
      if (!(nome in gia)) { gia[nome] = null; gia[nome] = valore(stile.getPropertyValue(nome).trim(), m); }
      return gia[nome];
    };
    return m;
  }
  var fogli = [], ultimo = '', ognuno = [], misura = null, attesa = 0;
  function perOgnuno(regola, proprieta, espressione) {
    if (/^border/.test(proprieta) || /::?(?:before|after)|^@/.test(regola) || /%/.test(espressione)) return '';
    if (misura.tv && /\.tel\b/.test(regola) && !/\.tv\b/.test(regola)) return '';
    try { d.querySelector(regola); } catch (e) { return ''; }   // i passi di un'animazione (0%, to)
    ognuno.push({ regola: regola, scritta: /^font/.test(proprieta), espressione: espressione, nome: '--mis-' + ognuno.length });
    return ognuno[ognuno.length - 1].nome;
  }
  /** Il conto delle misure che cambiano da elemento a elemento. Chi ha già il suo valore non si tocca. */
  function suOgnuno() {
    if (attesa) { w.cancelAnimationFrame(attesa); attesa = 0; }
    for (var i = 0; i < ognuno.length; i++) {
      var o = ognuno[i], l = d.querySelectorAll(o.regola);
      for (var j = 0; j < l.length; j++) uno(o, l[j]);
    }
  }
  function uno(o, el) {
    var stile = w.getComputedStyle(el), m = Object.create(misura);
    m.em = parseFloat(o.scritta && el.parentElement ? w.getComputedStyle(el.parentElement).fontSize : stile.fontSize);
    m.fissa = function (nome) { var t = stile.getPropertyValue(nome).trim(); return t ? valore(t, m) : null; };
    var v = valore(o.espressione, m), x = v ? scrivi(v) : '';
    if (el.style.getPropertyValue(o.nome).trim() !== x) el.style.setProperty(o.nome, x);
  }
  function poi() { if (!attesa) attesa = w.requestAnimationFrame(suOgnuno); }
  function rifai() {
    var m = schermo(), k = [w.innerWidth, w.innerHeight, m.rem, fogli.length].join(' ');
    if (k === ultimo) return;
    ultimo = k; ognuno = []; misura = m;
    for (var i = 0; i < fogli.length; i++) fogli[i].copia.replaceSync(riscrivi(fogli[i].testo, m, perOgnuno));
    poi();
  }
  function leggi() {
    var l = d.querySelectorAll('link[rel="stylesheet"]'), attese = [];
    for (var i = 0; i < l.length; i++) attese.push(w.fetch(l[i].href).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }));
    Promise.all(attese).then(function (testi) {
      fogli = testi.map(function (t) { return { testo: t, copia: new w.CSSStyleSheet() }; });
      rifai();
      d.adoptedStyleSheets = fogli.map(function (f) { return f.copia; });
      w.addEventListener('resize', rifai);
      new w.MutationObserver(rifai).observe(d.documentElement, { attributes: true, attributeFilter: ['data-schermo'] });
      // un pezzo nuovo o una classe diversa: subito, prima che si veda; gli stili che cambiano di continuo: una volta a quadro
      var osserva = new w.MutationObserver(function (lista) {
        for (var i = 0; i < lista.length; i++) if (lista[i].attributeName !== 'style') { suOgnuno(); return; }
        poi();
      });
      // prima degli spazi (browser-aggiunte.js), che si contano su queste misure
      w.descoPassi.unshift(function () { if (osserva.takeRecords().length || attesa) suOgnuno(); });
      osserva.observe(d.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
      d.documentElement.className += ' misure-calcolate';
    }, function () { /* gli stili non si rileggono: la pagina resta com'è, con le scritte piccole */ });
  }
  leggi();
})(typeof window === 'undefined' ? this : window);
