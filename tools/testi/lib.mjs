// Testi dell'app · motore comune di `npm run testi:estrai` e `npm run testi:applica`.
//
// Che cosa fa: legge i sorgenti con un parser vero (quello di rolldown, già installato con vite), trova stringhe e
// template literal, li divide in «unità» di testo per le persone (testo fra i tag, aria-label, frasi, regole, errori)
// e ricorda per ogni unità il punto esatto del file (inizio e fine, in caratteri). Con quelle posizioni `applica`
// sostituisce solo il testo, lasciando al loro posto le espressioni `${…}` (nei CSV: {1}, {2}…).
//
// Nessun elenco fisso di giochi: le cartelle `games/*/` e i file si scoprono a ogni giro.
import { parseAst } from 'rolldown/parseAst';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const E = '';   // al posto di ogni espressione ${…} nel testo «piatto» di un template

// ---------------------------------------------------------------------------------------------------------------
// 1 · Quali file si leggono
// ---------------------------------------------------------------------------------------------------------------

const elenca = (radice, dir, filtro) => {
  const d = path.join(radice, dir);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isFile() && filtro(e.name)).map((e) => `${dir}/${e.name}`).sort();
};
const cartelle = (radice, dir) => {
  const d = path.join(radice, dir);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
};
const ricorsivo = (radice, dir, filtro, out = []) => {
  const d = path.join(radice, dir);
  if (!fs.existsSync(d)) return out;
  for (const e of fs.readdirSync(d, { withFileTypes: true })){
    if (e.name === 'node_modules' || e.name === 'build' || e.name.startsWith('.')) continue;
    if (e.isDirectory()) ricorsivo(radice, `${dir}/${e.name}`, filtro, out);
    else if (filtro(e.name)) out.push(`${dir}/${e.name}`);
  }
  return out.sort();
};

// Pacchetti senza frasi per le persone (motore, rete, vecchio progetto dei sensori): i loro errori sono per chi programma.
const PACCHETTI_TECNICI = new Set(['engine', 'net', 'platform', 'protocol']);
// Tabelle di appunti nei sorgenti che l'app non mostra (il significato delle icone, le fonti che mancano).
const NON_MOSTRATE = new Set(['SIGNIFICATI', 'SENZA_FONTE']);

const eJs = (n) => /\.(js|mjs)$/.test(n) && !/\.test\./.test(n);

/** I giochi presenti: ogni cartella di games/ con un rules.js o un ui.js. */
export function giochi(radice){
  return cartelle(radice, 'games').filter((g) => fs.existsSync(path.join(radice, 'games', g, 'rules.js')) || fs.existsSync(path.join(radice, 'games', g, 'ui.js')));
}

/** Tutti i file da leggere, con il modo di leggerli. */
export function fileDaLeggere(radice){
  const f = [];
  const js = (p) => f.push({ file: p, modo: 'js' });
  ricorsivo(radice, 'apps/hub/src', eJs).forEach(js);
  elenca(radice, 'apps/hub', (n) => n.endsWith('.html')).forEach((p) => f.push({ file: p, modo: 'html' }));
  elenca(radice, 'apps/public', eJs).forEach(js);
  elenca(radice, 'apps/public', (n) => n.endsWith('.webmanifest')).forEach((p) => f.push({ file: p, modo: 'json' }));
  elenca(radice, 'games', eJs).forEach(js);
  for (const g of cartelle(radice, 'games')) elenca(radice, `games/${g}`, (n) => eJs(n) && n !== 'bot.js').forEach(js);
  for (const s of ['table', 'lega']) elenca(radice, `services/${s}/src`, eJs).forEach(js);
  for (const p of cartelle(radice, 'packages').filter((x) => !PACCHETTI_TECNICI.has(x))) ricorsivo(radice, `packages/${p}/src`, eJs).forEach(js);
  elenca(radice, 'apps/tv-samsung', eJs).forEach(js);
  elenca(radice, 'apps/tv-samsung', (n) => n.endsWith('.html')).forEach((p) => f.push({ file: p, modo: 'html' }));
  elenca(radice, 'apps/tv-samsung', (n) => n === 'config.xml').forEach((p) => f.push({ file: p, modo: 'html' }));
  ricorsivo(radice, 'apps/android/app/src/main', (n) => n.endsWith('.java')).forEach((p) => f.push({ file: p, modo: 'java' }));
  ricorsivo(radice, 'apps/android/app/src/main/assets', (n) => n.endsWith('.html')).forEach((p) => f.push({ file: p, modo: 'html' }));
  ricorsivo(radice, 'apps/android/app/src/main/assets', eJs).forEach(js);
  ricorsivo(radice, 'apps/android/app/src/main/res', (n) => n === 'strings.xml').forEach((p) => f.push({ file: p, modo: 'html' }));
  return f;
}

// ---------------------------------------------------------------------------------------------------------------
// 2 · Scrittura e lettura delle virgolette dei sorgenti
// ---------------------------------------------------------------------------------------------------------------

/** Dal testo scritto nel sorgente (con gli escape) al testo vero. `q`: ' " ` html json java. */
export function leggiCrudo(crudo, q){
  if (q === 'html') return crudo;
  return crudo.replace(/\\(u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|\r?\n|[\s\S])/g, (m, tutto, u1, u2, x) => {
    if (u1) return String.fromCodePoint(parseInt(u1, 16));
    if (u2) return String.fromCharCode(parseInt(u2, 16));
    if (x) return String.fromCharCode(parseInt(x, 16));
    if (tutto === '\n' || tutto === '\r\n') return '';
    return { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', 0: '\0' }[tutto] ?? tutto;
  });
}

/** Dal testo vero a come si scrive nel sorgente, dentro le virgolette `q`. */
export function scriviCrudo(testo, q){
  if (q === 'html') return testo;
  let s = testo.replace(/\\/g, '\\\\');
  if (q === '`') return s.replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  s = s.replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\t/g, '\\t');
  if (q === "'") return s.replace(/'/g, "\\'");
  return s.replace(/"/g, '\\"');   // " json java
}

// ---------------------------------------------------------------------------------------------------------------
// 3 · HTML dentro le stringhe: testo fra i tag e attributi che si leggono
// ---------------------------------------------------------------------------------------------------------------

const ATTR_TESTO = new Set(['aria-label', 'aria-description', 'aria-roledescription', 'aria-valuetext', 'aria-placeholder', 'title', 'placeholder', 'alt']);
const META_TESTO = /description|og:title|og:site_name|twitter:title|application-name|apple-mobile-web-app-title/i;
const VUOTI = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'use', 'path', 'circle', 'rect', 'line', 'ellipse', 'polygon', 'polyline', 'source', 'wbr', 'col', 'area', 'base', 'embed', 'track', 'stop']);
const IN_RIGA = /^<\/?(b|i|em|strong|u|small|sup|sub|kbd|mark|br|wbr)\s*\/?>/i;

/**
 * Divide un testo «piatto» (le espressioni sono il carattere E) in unità.
 * @returns {{ unita: Array, ctx: Map<number,string>, script: Array }} ctx: per ogni espressione dove sta
 *   ('testo' fra i tag o in un attributo che si legge, 'tag' fra gli attributi, 'salta' in classi, href, data-*…).
 */
export function tokenizza(flat, stato0 = 'testo'){
  const n = flat.length, unita = [], ctx = new Map(), pila = [], script = [];
  const segna = (a, b, c) => { for (let k = a; k < b; k++) if (flat[k] === E) ctx.set(k, c); };
  const testo = (a, b) => { if (b > a){ segna(a, b, 'testo'); unita.push({ a, b, tipo: 'testo', tag: pila.at(-1) || null }); } };

  function attributi(j, tag){
    const attrs = [];
    while (j < n){
      while (j < n && /\s/.test(flat[j])) j++;
      if (j >= n) break;
      if (flat[j] === '>'){ j++; tag.finito = true; break; }
      if (flat[j] === '/'){ if (flat[j + 1] === '>'){ tag.chiuso = true; tag.finito = true; j += 2; break; } j++; continue; }
      if (flat[j] === E){ ctx.set(j, 'tag'); j++; continue; }
      let k = j;
      while (k < n && !/[\s=>]/.test(flat[k]) && !(flat[k] === '/' && flat[k + 1] === '>')) k++;
      if (k === j){ j++; continue; }
      const nome = flat.slice(j, k).toLowerCase();
      segna(j, k, 'salta');
      j = k;
      if (flat[j] !== '='){ attrs.push({ nome, va: k, vb: k, q: '' }); continue; }
      j++;
      let q = flat[j];
      if (q === '\\' && (flat[j + 1] === '"' || flat[j + 1] === "'")) q = flat.slice(j, j + 2);
      if (q === '"' || q === "'" || q.length === 2){
        const va = j + q.length;
        let vb = flat.indexOf(q, va);
        if (vb < 0) vb = n;
        j = Math.min(n, vb + q.length);
        attrs.push({ nome, va, vb, q });
      } else {
        const va = j;
        while (j < n && !/[\s>]/.test(flat[j])) j++;
        attrs.push({ nome, va, vb: j, q: '' });
      }
    }
    const grezzo = (x) => (x ? flat.slice(x.va, x.vb).split(E).join(' ') : '');
    tag.cls = grezzo(attrs.find((x) => x.nome === 'class'));
    tag.ruolo = grezzo(attrs.find((x) => x.nome === 'role'));
    const metaTesto = tag.nome === 'meta' && attrs.some((x) => (x.nome === 'name' || x.nome === 'property') && META_TESTO.test(grezzo(x)));
    for (const x of attrs){
      const legge = ATTR_TESTO.has(x.nome) || (metaTesto && x.nome === 'content');
      segna(x.va, x.vb, legge ? 'testo' : 'salta');
      if (legge && x.vb > x.va) unita.push({ a: x.va, b: x.vb, tipo: 'attr', attr: x.nome, q: x.q, tag });
    }
    return j;
  }

  let i = 0, a0 = 0;
  if (stato0 === 'tag'){ i = attributi(0, { nome: '' }); a0 = i; }
  const basso = flat.toLowerCase();
  while (i < n){
    const lt = flat.indexOf('<', i);
    if (lt < 0) break;
    const c = flat[lt + 1];
    if (c === undefined || !/[a-zA-Z/!]/.test(c)){ i = lt + 1; continue; }
    if (flat.startsWith('<!--', lt)){
      testo(a0, lt);
      const f = flat.indexOf('-->', lt + 4);
      i = f < 0 ? n : f + 3; a0 = i; continue;
    }
    const m = IN_RIGA.exec(flat.slice(lt, lt + 12));
    if (m){ i = lt + m[0].length; continue; }
    testo(a0, lt);
    let j = lt + 1;
    const chiude = flat[j] === '/';
    if (chiude) j++;
    let k = j;
    while (k < n && !/[\s>/]/.test(flat[k])) k++;
    const nome = flat.slice(j, k).toLowerCase();
    segna(j, k, 'salta');
    const tag = { nome, cls: '' };
    i = attributi(k, tag);
    if (chiude){
      const p = pila.map((t) => t.nome).lastIndexOf(nome);
      if (p >= 0) pila.length = p;
    } else if (!tag.chiuso && !VUOTI.has(nome) && nome[0] !== '!' && nome[0] !== '?') pila.push(tag);
    if (!chiude && (nome === 'script' || nome === 'style')){
      const f = basso.indexOf(`</${nome}`, i);
      const fine = f < 0 ? n : f;
      segna(i, fine, 'salta');
      if (nome === 'script') script.push({ a: i, b: fine });
      i = fine;
    }
    a0 = i;
  }
  testo(a0, n);
  return { unita, ctx, script };
}

// ---------------------------------------------------------------------------------------------------------------
// 4 · È un testo per le persone?
// ---------------------------------------------------------------------------------------------------------------

const STOP = new Set(('il lo la i gli le un uno una di a da in con su per tra fra e ed o ma se che non è ha hai ho sei sono del dello della dei '
  + 'delle degli al allo alla ai alle agli dal dalla dai dalle nel nella nei nelle sul sulla sui sulle tuo tua tuoi tue mio mia suo sua loro '
  + 'chi come più già ora qui poi anche solo tutti tutte tutto ogni questo questa quando dove ti si ci ne tu io voi noi lui lei mai sempre '
  + 'ancora prima dopo senza contro fino ecco').split(' '));
const TECNICHE = new Set(('Enter Escape Tab Backspace Delete Shift Control Alt Meta Space Home End Object String Number Array Boolean Function '
  + 'Symbol Map Set Promise Error Bearer Content Accept Lax Strict None Path Secure Upgrade Connection Location Authorization Origin Referer '
  + 'Cookie Vary Unknown Infinity Mozilla Chrome Safari Firefox Android Windows Linux Tizen Samsung Edge Opera Notification').split(' '));

const senzaContorno = (x) => x.toLowerCase().replace(/^[«(“"'‘]+|[.,;:!?»)…”"'’]+$/g, '');

/** Sembra codice (CSS, selettori, funzioni), non una frase. */
export const tecnico = (t) => (/;\s*$/.test(t) && !/^\p{Ll}[\p{L}\d’«»,.()\s]{8,}(:[\p{L}\d’«»,.()\s]{30,})?;\s*$/u.test(t)) || /\[data-|\[aria-|::|\bvar\(--|[{}]\s*$|\d\s?(px|ms|rem|em|vh|vw|deg|fr)\b|[a-z]\d?\(\S|=>|===|&&|\|\||^[a-z-]+:\s*\S+;/.test(t);

/**
 * @param t testo fisso (senza i segnaposto), già senza spazi ai bordi
 * @param aiuti { chiaveTesto, ctxTesto, spazi, plurale }
 * @returns 'si' | 'forse' | 'no'
 */
export function giudica(t, aiuti = {}){
  if (!/\p{L}{2}/u.test(t)) return 'no';
  if (/\b[\w-]+\.(md|mjs|js|css)\b/.test(t)) return 'no';   // appunti con nomi di file
  if (/^(https?:|mailto:|wss?:|data:|blob:|\.{0,2}\/|#\/|\/\/)/.test(t) || t.includes('://')) return 'no';
  if (/^[.#[@][\w-]/.test(t) || /^:[a-z-]+(\(|$)/.test(t) || /^--[\w-]/.test(t)) return 'no';
  if (tecnico(t)) return 'no';
  if (/^[Mm]\s?-?[\d.]/.test(t) && !/\p{Ll}{3}/u.test(t)) return 'no';   // tracciato di un disegno SVG
  if (/^\([a-z-]+:\s*[a-z-]+\)$/.test(t)) return 'no';   // media query
  const tok0 = t;
  void tok0;
  if (false && /\[data-|\[aria-|::|\bvar\(--|[;{}]\s*$|\b\d+(\.\d+)?(px|ms|rem|em|vh|vw|deg|fr)\b|[a-z]\(\S|=>|===|&&|\|\||^[a-z-]+:\s*\S+;/.test(t)) return 'no';
  if (/^[\w.+-]+\/[\w.+-]+(;\s*charset=[\w-]+)?$/i.test(t)) return 'no';   // tipi MIME
  const tok = t.split(/\s+/);
  const testuale = aiuti.chiaveTesto || aiuti.ctxTesto;
  if (tok.length === 1){
    t = t.replace(/^[(«]+|[)»]+$/g, '');
    if (/^\p{Lu}[\p{Ll}’']+[.!?…:,]*$/u.test(t) && !TECNICHE.has(t.replace(/[.!?…:,]+$/, ''))) return 'si';
    if (/^[«“]?\p{Lu}[\p{L}’'‑-]*[\p{Ll}][.!?…:,»”]*$/u.test(t) && !/\p{Ll}\p{Lu}/u.test(t) && (testuale || /[.!?…»]$/.test(t))) return 'si';
    if (/^[\p{L}’']+[.!?…:,]*$/u.test(t) && !/\p{Ll}\p{Lu}/u.test(t)){
      if (testuale) return 'si';
      if (/[!?…]$/.test(t)) return 'si';
      if ((aiuti.spazi || aiuti.plurale) && /^\p{Ll}{3,}$/u.test(t)) return 'forse';
    }
    if (testuale && /^\p{Lu}[\p{L}\d’'‑-]+$/u.test(t) && !/\p{Ll}\p{Lu}/u.test(t)) return 'forse';
    return 'no';
  }
  const lower = tok.map(senzaContorno);
  const stop = lower.some((x) => STOP.has(x) || /^(l|un|dell|all|nell|sull|dall|c|d|quest|com|dov|cos|quell|n|s|m|t)[’']\p{L}/u.test(x));
  const maiusc = /^[«(“]?\p{Lu}/u.test(t);
  const punt = /[.!?…:»]$/.test(t);
  const codice = tok.every((x) => /^[a-z0-9_-]+$/.test(x)) && tok.some((x) => /[-_]|[a-z]\d|\d[a-z]/.test(x));
  if (codice && !(testuale && stop)) return 'no';
  if (tok.some((x) => /[_=<>{}[\]\\|#$^~`]/.test(x)) && !testuale) return 'no';
  if (tok.some((x) => /@/.test(x)) && !stop) return 'no';
  const parole = tok.every((x) => /^[\p{L}\d’'.,;:!?«»()…%+×·–—‑/@°*-]+$/u.test(x));
  if (!parole) return testuale || (stop && (maiusc || punt)) ? 'forse' : 'no';
  return 'si';
}

// ---------------------------------------------------------------------------------------------------------------
// 5 · JavaScript: stringhe e template literal con il loro contesto
// ---------------------------------------------------------------------------------------------------------------

const CHIAVI_CLASSE = new Set(['key', 'class', 'className', 'classe', 'classi', 'cls', 'extra', 'style', 'stile', 'cssText', 'viewBox', 'href', 'src', 'url',
  'htmlFor', 'id', 'type', 'rel', 'target', 'method', 'mode', 'credentials', 'cache', 'role', 'inputMode', 'autocomplete', 'pattern', 'accept',
  'charset', 'lang', 'dir', 'd', 'fill', 'stroke', 'transform', 'font', 'fontFamily', 'animation', 'transition', 'display', 'cursor', 'position']);
// nomi di variabili che tengono classi, stili o indirizzi («extra» qui no: come variabile è spesso un pezzo di pagina)
const VAR_CLASSE = /^(class|className|classe|classi|cls|cl|style|stile|cssText|href|src|sel|selettore|viewBox)$|[a-z](Cls|Cl|Class|Classe|Classi|Sel)$/;
const CHIAVI_TAG = new Set(['attrs', 'attributi']);
const CHIAVI_TESTO = new Set(['name', 'nome', 'nomi', 'names', 'label', 'etichetta', 'nota', 'note', 'titolo', 'title', 'testo', 'text', 'tagline', 'help', 'aiuto',
  'intro', 'passi', 'punti', 'parole', 'frase', 'frasi', 'messaggio', 'message', 'descrizione', 'description', 'scritta', 'voce', 'aria', 'ariaLabel',
  'placeholder', 'breve', 'sotto', 'sottotitolo', 'domanda', 'domande', 'risposta', 'risposte', 'avviso', 'spiega', 'dice', 'detto', 'corpo', 'short_name',
  'textContent', 'innerText', 'innerHTML', 'esempio', 'parola', 'motto', 'saluto', 'invito']);
const CHIAMATE_MUTE = new Set(['querySelector', 'querySelectorAll', 'closest', 'matches', 'getElementById', 'getElementsByClassName',
  'getElementsByTagName', 'createElement', 'createElementNS', 'addEventListener', 'removeEventListener', 'dispatchEvent', 'getAttribute',
  'removeAttribute', 'hasAttribute', 'toggleAttribute', 'getItem', 'setItem', 'removeItem', 'includes', 'startsWith', 'endsWith', 'indexOf',
  'lastIndexOf', 'split', 'test', 'match', 'matchAll', 'fetch', 'require', 'URL', 'CustomEvent', 'Event', 'log', 'warn', 'error', 'info',
  'debug', 'setProperty', 'getPropertyValue', 'removeProperty', 'getContext', 'createOscillator', 'RegExp', 'TextEncoder', 'TextDecoder',
  'toLocaleString', 'toLocaleDateString', 'toLocaleTimeString', 'DateTimeFormat', 'NumberFormat', 'PluralRules', 'localeCompare', 'padStart',
  'padEnd', 'matchMedia', 'digest', 'importKey', 'sign', 'verify', 'define', 'get', 'has', 'delete', 'animate', 'observe', 'insertAdjacentHTML_pos',
  'postMessage', 'close', 'mark', 'measure', 'request', 'on', 'off', 'emit', 'once', 'hasOwn', 'assert', 'ok', 'equal', 'strictEqual', 'typeOf']);
const ERRORI = new Set(['Error', 'TypeError', 'RangeError', 'SyntaxError']);

const nomeChiave = (k) => (k?.type === 'Identifier' ? k.name : k?.type === 'Literal' ? String(k.value) : null);
const nomeChiamato = (c) => {
  if (!c) return { nome: null, ogg: null };
  if (c.type === 'Identifier') return { nome: c.name, ogg: null };
  if (c.type === 'MemberExpression'){
    const o = c.object;
    return { nome: nomeChiave(c.property), ogg: o?.type === 'Identifier' ? o.name : o?.type === 'MemberExpression' ? nomeChiave(o.property) : o?.type === 'ThisExpression' ? 'this' : null };
  }
  return { nome: null, ogg: null };
};

/** Un'espressione che disegna (icone, carte, pezzi di HTML): ai bordi di un testo si lascia fuori. */
function disegna(nodo){
  let si = false;
  (function giro(x){
    if (si || !x || typeof x !== 'object') return;
    if (Array.isArray(x)) return x.forEach(giro);
    if (x.type === 'Literal' && typeof x.value === 'string' && /<[a-zA-Z/]/.test(x.value)) si = true;
    else if (x.type === 'TemplateElement' && /<[a-zA-Z/]/.test(x.value.raw)) si = true;
    else if (x.type === 'Identifier' && /(HTML|Html|SVG|Svg)$|^(ICON|ICONE|LOGO|SEMI)$|^(icona|icone|svg|pedina|carta|carte|dorso|emblema|mazzetto|seme|faccia|tondo|segno)/.test(x.name)) si = true;
    else for (const k in x) if (k !== 'type' && x[k] && typeof x[k] === 'object') giro(x[k]);
  })(nodo);
  return si;
}

/** 'carta' e 'carte', 'punto' e 'punti': singolare e plurale della stessa parola. */
function coppia(p, q){
  const parola = (x) => x?.type === 'Literal' && typeof x.value === 'string' && /^\p{Ll}{3,}$/u.test(x.value);
  if (!parola(p) || !parola(q) || p.value === q.value) return false;
  let c = 0;
  while (c < p.value.length && p.value[c] === q.value[c]) c++;
  return c >= 3 && c >= Math.max(p.value.length, q.value.length) - 2;
}

const rigaCol = (src, off) => {
  let riga = 1, ultimo = -1;
  for (let i = src.indexOf('\n'); i >= 0 && i < off; i = src.indexOf('\n', i + 1)){ riga++; ultimo = i; }
  return { riga, col: off - ultimo };
};

/**
 * Estrae le unità di un sorgente JavaScript.
 * @param src   tutto il file
 * @param opz   { file, da, a (pezzo da leggere, per gli script nelle pagine), json }
 */
export function estraiJs(src, opz = {}){
  const da = opz.da ?? 0, a = opz.a ?? src.length;
  const codice = opz.json ? `(${src.slice(da, a)})` : src.slice(da, a);
  const sposta = da - (opz.json ? 1 : 0);
  let ast;
  try { ast = parseAst(codice); } catch (e){ return { unita: [], errore: String(e.message || e).split('\n')[0] }; }
  const unita = [];
  const sorgente = (n) => codice.slice(n.start, n.end);

  /** Una stringa o un template: `pezzi` alterna testo crudo ed espressioni. */
  function letterale(nodo, pezzi, q, er){
    if (er.ctx === 'salta' || er.ctx === 'muto') return pezzi.filter((p) => p.nodo).forEach((p) => giro(p.nodo, { ...er, ctx: er.ctx === 'salta' ? 'salta' : 'auto', chiamata: null }));
    let flat = '';
    const inizio = [], fine = [], espr = new Map();
    for (const p of pezzi){
      if (p.nodo){ espr.set(flat.length, p); inizio.push(p.start); fine.push(p.end); flat += E; }
      else for (let k = 0; k < p.crudo.length; k++){ inizio.push(p.start + k); fine.push(p.start + k + 1); flat += p.crudo[k]; }
    }
    const haTag = /<[a-zA-Z/!]/.test(flat);
    const pezzoTag = !haTag && /^\s*[\w:-]+=(\\?["'])[^"']*\1(\s|$)/.test(flat);
    const codaTag = haTag && /^[^<>]*>/.test(flat) && /["=]/.test(flat.slice(0, flat.indexOf('>')));
    const comeHtml = haTag || pezzoTag || er.ctx === 'tag';
    let trovate, ctx = new Map();
    if (comeHtml){
      const r = tokenizza(flat, er.ctx === 'tag' || pezzoTag || codaTag ? 'tag' : 'testo');
      trovate = r.unita; ctx = r.ctx;
    } else trovate = [{ a: 0, b: flat.length, tipo: 'piano' }];

    const markup = new Map();
    const eDisegno = (pos) => { if (!markup.has(pos)) markup.set(pos, disegna(espr.get(pos).nodo)); return markup.get(pos); };

    for (const u of trovate){
      let { a: x, b: y } = u;
      const spazi = /^\s|\s$/.test(flat.slice(x, y));
      for (let cambia = true; cambia;){
        cambia = false;
        while (x < y && /\s/.test(flat[x])){ x++; }
        while (y > x && /\s/.test(flat[y - 1])){ y--; }
        if (x < y && flat[x] === E && eDisegno(x)){ x++; cambia = true; }
        if (y > x && flat[y - 1] === E && eDisegno(y - 1)){ y--; cambia = true; }
        let m = /^<br\s*\/?>/i.exec(flat.slice(x, y));
        if (m){ x += m[0].length; cambia = true; }
        m = /<br\s*\/?>$/i.exec(flat.slice(x, y));
        if (m){ y -= m[0].length; cambia = true; }
        m = /^<(b|i|em|strong|u|small)>([^<]*)<\/\1>$/i.exec(flat.slice(x, y));
        if (m){ x += m[1].length + 2; y -= m[1].length + 3; cambia = true; }
        // un segno aperto fuori e chiuso dentro (o il contrario) resta fuori
        const dentro = flat.slice(x, y);
        m = /<\/(\w+)>$/.exec(dentro);
        if (m && dentro.split(`<${m[1]}>`).length < dentro.split(`</${m[1]}>`).length){ y -= m[0].length; cambia = true; }
        m = /^<(\w+)>/.exec(dentro);
        if (m && dentro.split(`<${m[1]}>`).length > dentro.split(`</${m[1]}>`).length){ x += m[0].length; cambia = true; }
      }
      if (y <= x) continue;
      const pezzo = flat.slice(x, y);
      const fisso = pezzo.split(E).join(' ').replace(/<[^>]*>/g, ' ').replace(/&[#\w]+;/g, ' ').replace(/\s+/g, ' ').trim();
      if (!/\p{L}{2}/u.test(fisso)) continue;
      if (/\{\d+\}/.test(pezzo)) continue;   // un testo che contiene già «{1}» non si può distinguere dai segnaposto
      const html = u.tipo !== 'piano';
      let sicuro = 'si';
      if (!html){
        // un template senza spazi («menu:${v}:${id}») è una chiave, non una frase
        if (tecnico(pezzo.split(E).join('0'))) continue;
        sicuro = giudica(/\s/.test(pezzo) ? fisso : pezzo.split(E).join(''), { chiaveTesto: er.chiaveTesto, ctxTesto: er.ctx === 'testo', spazi: spazi && er.somma, plurale: er.plurale });
        if (sicuro === 'no') continue;
        if (er.chiamata && ERRORI.has(er.chiamata.nome) && sicuro === 'si' && !/[.!?…]$/.test(fisso)) sicuro = 'forse';
      } else if (u.tipo === 'testo' && /^[\p{Ll}\d\s-]+$/u.test(fisso) && /[-\d]/.test(fisso) && !/\s/.test(fisso)) continue;
      const parti = [];
      let testo = '', nEspr = 0, t0 = x;
      const qq = q === "'" || q === '"' || q === '`' || q === 'json' ? q : 'html';
      for (let k = x; k <= y; k++){
        if (k === y || flat[k] === E){
          if (k > t0) testo += leggiCrudo(flat.slice(t0, k), qq);
          if (k < y){ nEspr++; testo += `{${nEspr}}`; parti.push({ start: inizio[k] + sposta, end: fine[k] + sposta, codice: sorgente(espr.get(k).nodo) }); }
          t0 = k + 1;
        }
      }
      const start = inizio[x] + sposta, end = fine[y - 1] + sposta;
      unita.push({
        file: opz.file, start, end, ...rigaCol(src, start), q: qq, testo, espr: parti, html,
        attr: u.tipo === 'attr' ? u.attr : null, qAttr: u.tipo === 'attr' ? u.q : null,
        tag: u.tag?.nome || null, cls: u.tag?.cls || '', ruolo: u.tag?.ruolo || '',
        chiavi: er.chiavi, oid: er.oid, chiamata: er.chiamata?.nome || er.fuori || null, sicuro,
      });
    }
    // le espressioni dentro: ognuna con il suo posto (testo, attributo, classi…)
    for (const [pos, p] of espr){
      const c = comeHtml ? (ctx.get(pos) || 'testo') : (er.ctx === 'testo' ? 'testo' : 'auto');
      giro(p.nodo, { ...er, ctx: c, chiamata: null, plurale: false, somma: !comeHtml });
    }
  }

  const DIRETTI = new Set(['ConditionalExpression', 'LogicalExpression', 'ParenthesizedExpression', 'SequenceExpression', 'TSAsExpression']);

  function giro(n, er){
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach((x) => giro(x, er));
    switch (n.type){
      case 'ImportDeclaration': case 'ExportAllDeclaration': return;
      case 'ImportExpression': return;
      case 'ExportNamedDeclaration': return giro(n.declaration, er);
      case 'Literal': {
        if (typeof n.value !== 'string' || n.regex) return;
        const q = opz.json ? 'json' : codice[n.start];
        return letterale(n, [{ crudo: codice.slice(n.start + 1, n.end - 1), start: n.start + 1 }], q, er);
      }
      case 'TemplateLiteral': {
        const pezzi = [];
        n.quasis.forEach((qu, k) => {
          pezzi.push({ crudo: codice.slice(qu.start, qu.end), start: qu.start });
          if (k < n.expressions.length) pezzi.push({ nodo: n.expressions[k], start: qu.end, end: n.quasis[k + 1].start });
        });
        return letterale(n, pezzi, '`', er);
      }
      case 'TaggedTemplateExpression': return giro(n.quasi.expressions, { ...er, chiamata: null });
      case 'Property': {
        if (n.computed) giro(n.key, { ...er, ctx: 'muto' });
        // una frase intera usata come chiave («Nel primo giro non si chiude.»: la frase breve che la sostituisce)
        else if (n.key.type === 'Literal' && typeof n.key.value === 'string' && /^\p{Lu}.*\s.*[.!?…]$/u.test(n.key.value) && er.ctx !== 'salta'){
          giro(n.key, { ...er, ctx: 'auto', chiamata: null, chiaveTesto: false, plurale: false, somma: false });
        }
        const k = n.computed ? null : nomeChiave(n.key);
        const sotto = { ...er, chiamata: null, plurale: false, somma: false, chiavi: k ? [...er.chiavi, k] : er.chiavi };
        if (k && CHIAVI_CLASSE.has(k)) sotto.ctx = 'salta';
        else if (k && CHIAVI_TAG.has(k)) sotto.ctx = 'tag';
        else if (er.ctx !== 'salta') sotto.ctx = 'auto';
        sotto.chiaveTesto = !!k && (CHIAVI_TESTO.has(k) || er.dentroNomi || (k === 'chiave' && /^games\//.test(opz.file || '')));
        sotto.dentroNomi = k === 'names' || k === 'nomi' || k === 'parole' || k === 'frasi';
        return giro(n.value, sotto);
      }
      case 'VariableDeclarator': {
        const k = n.id?.type === 'Identifier' ? n.id.name : null;
        const sotto = { ...er, chiamata: null, plurale: false, somma: false, chiavi: k ? [...er.chiavi, k] : er.chiavi, chiaveTesto: false };
        if (k && (VAR_CLASSE.test(k) || NON_MOSTRATE.has(k))) sotto.ctx = 'salta';
        else if (k && CHIAVI_TAG.has(k)) sotto.ctx = 'tag';
        if (n.id?.type !== 'Identifier') giro(n.id, { ...er, ctx: er.ctx });
        return giro(n.init, sotto);
      }
      case 'AssignmentExpression': {
        const k = n.left?.type === 'MemberExpression' ? nomeChiave(n.left.property) : n.left?.type === 'Identifier' ? n.left.name : null;
        giro(n.left, { ...er, chiamata: null });
        const sotto = { ...er, chiamata: null, plurale: false, somma: n.operator === '+=', chiavi: k ? [...er.chiavi, k] : er.chiavi };
        if (k && VAR_CLASSE.test(k)) sotto.ctx = 'salta';
        sotto.chiaveTesto = !!k && CHIAVI_TESTO.has(k);
        return giro(n.right, sotto);
      }
      case 'AssignmentPattern': giro(n.left, er); return giro(n.right, { ...er, chiamata: null });
      case 'MemberExpression':
        giro(n.object, { ...er, chiamata: null, chiaveTesto: false });
        if (n.computed) giro(n.property, { ...er, ctx: 'muto' });
        return;
      case 'BinaryExpression': {
        if (n.operator === '+') { const s = { ...er, somma: true }; giro(n.left, s); return giro(n.right, s); }
        const muto = { ...er, ctx: er.ctx === 'salta' ? 'salta' : 'muto' }, altro = { ...er, chiamata: null, chiaveTesto: false, ctx: er.ctx === 'salta' ? 'salta' : 'auto' };
        const str = (x) => x?.type === 'Literal' || x?.type === 'TemplateLiteral';
        giro(n.left, str(n.left) ? muto : altro);
        return giro(n.right, str(n.right) ? muto : altro);
      }
      case 'SwitchCase': giro(n.test, { ...er, ctx: 'muto' }); return giro(n.consequent, er);
      case 'ConditionalExpression': {
        giro(n.test, { ...er, chiamata: null, chiaveTesto: false, plurale: false, somma: false, ctx: er.ctx === 'salta' ? 'salta' : 'auto' });
        const s = coppia(n.consequent, n.alternate) && er.ctx !== 'salta' && er.ctx !== 'muto' ? { ...er, chiaveTesto: true } : er;
        giro(n.consequent, s); return giro(n.alternate, s);
      }
      case 'CallExpression': case 'NewExpression': {
        const { nome, ogg } = nomeChiamato(n.callee);
        giro(n.callee, { ...er, chiamata: null, chiaveTesto: false });
        const primo = n.arguments[0]?.type === 'Literal' ? n.arguments[0].value : null;
        n.arguments.forEach((arg, idx) => {
          let ctx = er.ctx === 'salta' ? 'salta' : 'auto';
          if (er.ctx === 'testo' && (nome === 'esc' || nome === 'String')) ctx = 'testo';
          const zitto = er.ctx === 'salta' ? 'salta' : 'muto';
          if (CHIAMATE_MUTE.has(nome) || ogg === 'classList' || ogg === 'console' || ogg === 'assert') ctx = zitto;
          if (nome === 'set' && idx === 0) ctx = zitto;
          if (nome === 'setAttribute' || nome === 'setAttributeNS'){
            const at = nome === 'setAttribute' ? 0 : 1;
            if (idx <= at || !ATTR_TESTO.has(String(n.arguments[at]?.value))) ctx = zitto;
            else ctx = 'testo';
          }
          if (nome === 'RuleError' && idx > 0) ctx = zitto;
          if (nome === 'replace' || nome === 'replaceAll') ctx = idx === 0 ? zitto : ctx;
          if (nome === 'join') ctx = zitto;
          const paio = ctx === 'auto' && ((idx > 0 && coppia(arg, n.arguments[idx + 1])) || (idx > 1 && coppia(n.arguments[idx - 1], arg)));   // conta(n, 'carta', 'carte')
          giro(arg, { ...er, ctx, chiamata: { nome, ogg, idx, primo }, fuori: nome || er.fuori, chiaveTesto: paio, plurale: false, somma: false });
        });
        return;
      }
      case 'ReturnStatement': return giro(n.argument, { ...er, chiamata: null, plurale: false, somma: false });
      case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression': {
        const k = n.id?.name;
        const sotto = { ...er, chiamata: null, plurale: false, somma: false, chiavi: k ? [...er.chiavi, k] : er.chiavi,
          ctx: er.ctx === 'salta' ? 'salta' : (n.type === 'ArrowFunctionExpression' && n.expression && er.ctx === 'testo' ? 'testo' : 'auto') };
        giro(n.params, { ...sotto, ctx: sotto.ctx === 'salta' ? 'salta' : 'auto' });
        return giro(n.body, sotto);
      }
      case 'ArrayExpression': {
        // ['carta', 'carte']: singolare e plurale di una parola dei conti
        if (n.elements.length === 2 && coppia(n.elements[0], n.elements[1]) && er.ctx !== 'salta' && er.ctx !== 'muto') return giro(n.elements, { ...er, chiaveTesto: true });
        // [a && 're bello', b && 'figure 10, 9, 8 nella primiera']: un elenco di testi a condizione, valgono anche le parole sole
        const voce = (x) => (x?.type === 'LogicalExpression' && x.operator === '&&' ? x.right : x);
        const frase = (x) => x?.type === 'Literal' && typeof x.value === 'string' && /\s/.test(x.value.trim()) && giudica(x.value.trim()) === 'si';
        if (er.ctx === 'auto' && n.elements.length > 1 && n.elements.every((x) => voce(x)?.type === 'Literal' && typeof voce(x).value === 'string') && n.elements.some((x) => frase(voce(x))) && n.elements.some((x) => x.type === 'LogicalExpression')){
          return giro(n.elements, { ...er, chiaveTesto: true });
        }
        return giro(n.elements, er);
      }
      case 'ObjectExpression': {
        const idp = n.properties.find((p) => p.type === 'Property' && !p.computed && nomeChiave(p.key) === 'id' && p.value?.type === 'Literal' && typeof p.value.value === 'string');
        return giro(n.properties, { ...er, chiamata: null, oid: idp ? idp.value.value : er.oid });
      }
      default: {
        const diretto = DIRETTI.has(n.type);
        const sotto = diretto ? er : { ...er, chiamata: null, plurale: false, somma: false, chiaveTesto: false, ctx: er.ctx === 'salta' ? 'salta' : 'auto' };
        for (const k in n){
          if (k === 'type' || k === 'start' || k === 'end') continue;
          const v = n[k];
          if (v && typeof v === 'object') giro(v, sotto);
        }
      }
    }
  }
  giro(ast, { ctx: 'auto', chiavi: [], oid: null, chiamata: null, fuori: null, chiaveTesto: false, dentroNomi: false, plurale: false, somma: false });
  return { unita };
}

// ---------------------------------------------------------------------------------------------------------------
// 6 · Pagine HTML, file XML, Java
// ---------------------------------------------------------------------------------------------------------------

export function estraiHtml(src, file){
  const r = tokenizza(src, 'testo');
  const unita = [];
  for (const u of r.unita){
    let { a: x, b: y } = u;
    while (x < y && /\s/.test(src[x])) x++;
    while (y > x && /\s/.test(src[y - 1])) y--;
    const pezzo = src.slice(x, y);
    const fisso = pezzo.replace(/<[^>]*>/g, ' ').replace(/&[#\w]+;/g, ' ').trim();
    if (!/\p{L}{2}/u.test(fisso) || /\{\d+\}/.test(pezzo)) continue;
    if (/^(https?:|\*$)/.test(fisso) || (u.tag && /^(access|content|uses-permission|privilege|feature|tizen:)/.test(u.tag.nome))) continue;
    if (u.tipo === 'testo' && u.tag && /^(tizen:application|author|license)$/.test(u.tag.nome)) continue;
    unita.push({ file, start: x, end: y, ...rigaCol(src, x), q: 'html', testo: pezzo, espr: [], html: true,
      attr: u.tipo === 'attr' ? u.attr : null, qAttr: u.tipo === 'attr' ? u.q : null, tag: u.tag?.nome || null, cls: u.tag?.cls || '',
      ruolo: u.tag?.ruolo || '', chiavi: [], oid: null, chiamata: null, sicuro: 'si' });
  }
  for (const s of r.script){
    if (!src.slice(s.a, s.b).trim()) continue;
    unita.push(...estraiJs(src, { file, da: s.a, a: s.b }).unita);
  }
  return { unita };
}

/** Le stringhe "…" di un file Java (commenti e caratteri esclusi). Le frasi spezzate con + restano pezzi separati. */
export function estraiJava(src, file){
  const unita = [];
  let i = 0;
  const n = src.length;
  while (i < n){
    const c = src[i];
    if (c === '/' && src[i + 1] === '/'){ const f = src.indexOf('\n', i); i = f < 0 ? n : f; continue; }
    if (c === '/' && src[i + 1] === '*'){ const f = src.indexOf('*/', i + 2); i = f < 0 ? n : f + 2; continue; }
    if (c === "'"){ i++; while (i < n && src[i] !== "'"){ if (src[i] === '\\') i++; i++; } i++; continue; }
    if (c !== '"'){ i++; continue; }
    let j = i + 1;
    while (j < n && src[j] !== '"' && src[j] !== '\n'){ if (src[j] === '\\') j++; j++; }
    const prima = src.slice(Math.max(0, i - 40), i);
    let x = i + 1, y = j;
    i = j + 1;
    // gli a capo scritti \n ai bordi restano fuori, come gli spazi
    for (let cambia = true; cambia;){
      cambia = false;
      while (x < y && src[x] === ' '){ x++; cambia = true; }
      while (y > x && src[y - 1] === ' '){ y--; cambia = true; }
      if (src.startsWith('\\n', x)){ x += 2; cambia = true; }
      if (y - x >= 2 && src.slice(y - 2, y) === '\\n' && src[y - 3] !== '\\'){ y -= 2; cambia = true; }
    }
    if (y <= x) continue;
    if (/(case|Log\.\w+\(|getString\(|optString\(|opt\w*\(|put\(|has\(|equals\(|startsWith\(|contains\(|Exception\(|Pattern\.compile\(|parse\(|getSystemService\()\s*$/.test(prima)) continue;
    const testo = leggiCrudo(src.slice(x, y), 'java');
    if (/\{\d+\}/.test(testo) || /\\r|HTTP\/|^[a-z]+ $|^(OK|Not Found)$/.test(src.slice(x, y))) continue;
    const sicuro = giudica(testo.trim(), { spazi: /^ | $/.test(src.slice(i - 1 - (j - (i - 1)), j)) });
    if (sicuro === 'no') continue;
    unita.push({ file, start: x, end: y, ...rigaCol(src, x), q: 'java', testo, espr: [], html: false, attr: null, qAttr: null, tag: null, cls: '', ruolo: '',
      chiavi: [], oid: null, chiamata: (/(\w+)\(\s*$/.exec(prima) || [])[1] || null, sicuro });
  }
  return { unita };
}

// ---------------------------------------------------------------------------------------------------------------
// 7 · Sezioni (un CSV per schermata o gioco), tipo e note
// ---------------------------------------------------------------------------------------------------------------

const HUB = {
  'index.html': ['01-inizio-e-menu', 'Inizio · pagina e anteprima del link'],
  'main.js': ['01-inizio-e-menu', 'Inizio e menu'],
  'menu.js': ['01-inizio-e-menu', 'Inizio e menu'],
  'animali.js': ['01-inizio-e-menu', 'Chi sei · animali'],
  'giocatore.js': ['01-inizio-e-menu', 'Chi sei'],
  'salotto.js': ['02-tavolo-prima-del-via', 'Tavolo prima del via · telefono'],
  'menu-tavolo.js': ['02-tavolo-prima-del-via', 'Tavolo · fogli e menu «⋯»'],
  'tv-salotto.js': ['02-tavolo-prima-del-via', 'Tavolo prima del via · TV'],
  'net.js': ['02-tavolo-prima-del-via', 'Tavolo · collegamento'],
  'partita.js': ['03-partita', 'Partita · telefono'],
  'frasi.js': ['03-partita', 'Partita · frasi comuni a tutti i giochi'],
  'tv.js': ['03-partita', 'Partita · TV'],
  'dati.js': ['03-partita', 'Partita · numeri e conti'],
  'formati.js': ['03-partita', 'Date, ore e durate'],
  'prese.js': ['03-partita', 'Partita · «Le prese»'],
  'scena.js': ['03-partita', 'Partita · scene degli eventi'],
  'controlla.js': ['04-fine-partita-e-cammino', 'Fine partita · «Controlla la partita»'],
  'cammino.js': ['04-fine-partita-e-cammino', 'Fine partita · il cammino'],
  'premi.js': ['04-fine-partita-e-cammino', 'Descoin, livello e classifiche'],
  'regole.js': ['05-pagina-delle-regole', 'Pagina delle regole (cornice)'],
  'leghe.js': ['06-leghe', 'Leghe'],
  'conto.js': ['07-account', 'Account'],
  'cast.js': ['08-tv-e-trasmissione', 'Collega la TV'],
};

function sezione(u, ids){
  const f = u.file, base = path.posix.basename(f);
  let m;
  if ((m = /^apps\/hub\/(?:src\/)?(.+)$/.exec(f))) return HUB[m[1]] || (/^(gesti|arrivi|motion|coda|colonne|turno|suoni|sveglia|avviso|nuvolette|cards|carte-|icon|pioggia)/.test(base)
    ? ['03-partita', `Partita · ${base.replace(/\.js$/, '')}`] : ['09-altre-schermate', `Altro · ${base.replace(/\.js$/, '')}`]);
  if (/^apps\/public\//.test(f)) return ['01-inizio-e-menu', base.includes('vecchio') ? 'Avviso per i browser vecchi' : 'Inizio · nome e descrizione dell’app'];
  if (/^apps\/shared\//.test(f)) return ['09-altre-schermate', `Altro · ${base.replace(/\.js$/, '')}`];
  if ((m = /^games\/([^/]+)\/(.+)\.js$/.exec(f))){
    const nome = nomeGioco(m[1], ids);
    const dove = m[2] === 'ui' ? `${nome} · partita` : m[2] === 'rules' ? (u.chiavi.includes('options') ? `${nome} · scelte prima del via` : `${nome} · regole del motore`) : `${nome} · ${m[2]}`;
    return [`10-gioco-${m[1]}`, dove];
  }
  if ((m = /^games\/(.+)\.js$/.exec(f))){
    const gid = u.chiavi.find((k) => ids.has(k)) || (u.oid && ids.has(u.oid) ? u.oid : null);
    if (m[1] === 'guide') return gid ? [`30-regole-${gid}`, `Regole · ${nomeGioco(gid, ids)}`] : ['30-regole-comuni', 'Regole · comuni a più giochi'];
    if (m[1] === 'prove') return gid ? [`35-prova-${gid}`, `Giro di prova · ${nomeGioco(gid, ids)}`] : ['35-prova-comune', 'Giro di prova · comune'];
    if (m[1] === 'catalog') return ['20-catalogo', `Catalogo · ${u.oid ? nomeGioco(u.oid, ids) : (u.chiavi[0] || 'voci')}`];
    return ['20-catalogo', `Giochi · ${m[1]}${gid ? ` · ${nomeGioco(gid, ids)}` : ''}`];
  }
  if (/^packages\/giocatore\//.test(f)) return ['40-giocatore', `Giocatore · ${base.replace(/\.js$/, '')}`];
  if (/^packages\/leghe\//.test(f) || /^services\/lega\//.test(f)) return ['06-leghe', /^services/.test(f) ? 'Leghe · risposte del server' : `Leghe · ${base.replace(/\.js$/, '')}`];
  if (/^services\/table\//.test(f)) return ['90-errori-del-tavolo', 'Tavolo (server) · errori e nomi'];
  if (/^apps\/android\//.test(f)) return ['50-app-android', /assets/.test(f) ? 'App Android · pagina sulla TV' : 'App Android'];
  if (/^apps\/tv-samsung\//.test(f)) return ['51-app-tv-samsung', 'App per la TV Samsung'];
  return ['95-altro', `Altro · ${f}`];
}
const nomeGioco = (id, ids) => ids.get(id) || id;

const parole = (t) => t.replace(/\{\d+\}/g, ' ').replace(/<[^>]*>/g, ' ').trim().split(/\s+/).filter((x) => /[\p{L}\d]/u.test(x)).length;

function tipoDi(u){
  const k = u.chiavi, ultima = k.at(-1), f = u.file;
  if (u.attr === 'title') return 'suggerimento';
  if (u.attr === 'placeholder' || u.attr === 'aria-placeholder') return 'testo nel campo vuoto';
  if (u.attr === 'content') return 'descrizione della pagina';
  if (u.attr) return 'voce per lettore di schermo';
  if (/solo-voce|sr-only|visually-hidden/.test(u.cls)) return 'voce per lettore di schermo';
  if (/\/rules\.js$/.test(f)){
    if (k.includes('options')) return k.includes('names') ? 'opzione (scelta)' : ultima === 'help' ? 'opzione (spiegazione)' : 'opzione (domanda)';
    if (u.chiamata === 'RuleError' || ERRORI.has(u.chiamata)) return 'errore';
  }
  if (f === 'games/guide.js'){
    if (ultima === 'titolo') return 'titolo di regola';
    if (ultima === 'chiave') return 'regola da ricordare';
    // la forma disegnata (10/12/2026): i passi con l'icona, l'esempio di una riga, la tabellina dei punti
    if (k.includes('breve')) return 'passo con l’icona';
    if (ultima === 'riga') return 'riga dell’esempio';
    if (ultima === 'segno' && k.includes('esempio')) return 'etichetta nell’esempio';
    if ((k.includes('punti') && !k.includes('sezioni')) || k.includes('PUNTI_SCOPA')) return ultima === 'valore' ? 'valore nella tabellina' : 'voce della tabellina';
    if (ultima === 'puntiTitolo') return 'titolo di regola';
    if (ultima === 'nome') return 'fonte';
    if (ultima === 'chi') return 'nome nell’esempio';
    if (k.includes('parole')) return 'parola del gioco';
    return 'regola';
  }
  if (f === 'games/catalog.js'){
    if (ultima === 'name') return 'nome';
    if (ultima === 'tagline') return 'frase del gioco';
  }
  if (k.includes('BOT_NAMES') || /^(BOT|COMPUTER)_?(NAMES|NOMI)$/.test(ultima || '')) return 'nome del computer';
  if (u.chiamata === 'RuleError' || u.chiamata === 'fail' || ERRORI.has(u.chiamata) || /^(errore|err|rifiuta|esito\.errore)$/.test(u.chiamata || '')) return 'errore';
  if (/^(avviso|avvisa|toast|annuncia|alert|notifica)$/.test(u.chiamata || '')) return 'avviso';
  if (/^(confirm|conferma|chiedi)$/.test(u.chiamata || '')) return 'conferma';
  if (/^(setTitle)$/.test(u.chiamata || '')) return 'titolo';
  if (/^(setPositiveButton|setNegativeButton|setNeutralButton)$/.test(u.chiamata || '')) return 'pulsante';
  if (u.tag === 'button' || u.ruolo === 'button' || /(^|[\s-])(btn|bottone|pulsante|tondo|azione)([\s-]|$)/.test(u.cls)) return 'pulsante';
  if (/^h[1-6]$/.test(u.tag || '') || /titolo/.test(u.cls) || u.tag === 'title' || u.tag === 'summary' || u.tag === 'legend') return 'titolo';
  if (u.tag === 'label' || u.tag === 'th' || u.tag === 'dt' || u.tag === 'option') return 'etichetta';
  if (ultima === 'titolo' || ultima === 'title') return 'titolo';
  if (ultima === 'name' || ultima === 'nome') return 'nome';
  const t = u.testo.trim();
  if (/\?$/.test(t)) return 'domanda';
  if (parole(t) <= 3 && !/[.!…]$/.test(t)) return 'etichetta';
  return 'frase';
}

const LIMITI = {
  pulsante: 'pulsante: al massimo 2 parole',
  titolo: 'titolo: al massimo 3 parole',
  'titolo di regola': 'titolo: da 1 a 3 parole',
  regola: 'regola: circa 20 parole al massimo',
  'passo con l’icona': 'passo in vista: una riga, al massimo 13 parole',
  'riga dell’esempio': 'una riga sola, al massimo 12 parole',
  'voce della tabellina': 'poche parole: sta sotto un disegno piccolo',
  'voce per lettore di schermo': 'si sente, non si vede: parole intere, niente sigle',
  'opzione (domanda)': 'domanda breve',
  'nome del computer': 'nome di un giocatore finto',
};

const accorcia = (s, n = 70) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

function noteDi(gruppo){
  const u = gruppo.occ[0], note = [];
  if (u.espr.length){
    note.push(`Lascia ${u.espr.map((_, i) => `{${i + 1}}`).join(', ')}: il programma ci mette un valore. ${u.espr.map((e, i) => `{${i + 1}} = ${accorcia(e.codice)}`).join(' · ')}`);
  }
  if (/<\/?[a-zA-Z][^>]*>/.test(u.testo)) note.push('Lascia i segni fra < e > come sono (grassetto, a capo)');
  if (/\*\*[^*]+\*\*/.test(u.testo)) note.push('**parola** = grassetto');
  if (/&[#\w]+;/.test(u.testo)) note.push('Lascia i codici come &nbsp; o &amp;');
  if (/[  ‑]/.test(u.testo)) note.push('Contiene uno spazio o un trattino che non va a capo');
  if (LIMITI[gruppo.tipo]) note.push(LIMITI[gruppo.tipo]);
  if (gruppo.occ.length > 1) note.push(`compare ${gruppo.occ.length} volte`);
  if (gruppo.occ.every((o) => o.sicuro === 'forse')) note.push('DA CONTROLLARE: forse non è un testo che si vede');
  return note.join(' | ');
}

export const impronta = (testo) => createHash('sha1').update(testo.normalize('NFC')).digest('hex').slice(0, 8);

/** Legge tutti i sorgenti sotto `radice` e restituisce le unità, i gruppi (una riga di CSV ciascuno) e le sezioni. */
export function estrai(radice){
  const unita = [], avvisi = [];
  for (const { file, modo } of fileDaLeggere(radice)){
    const src = fs.readFileSync(path.join(radice, file), 'utf8');
    const r = modo === 'js' ? estraiJs(src, { file }) : modo === 'json' ? estraiJs(src, { file, json: true })
      : modo === 'java' ? estraiJava(src, file) : estraiHtml(src, file);
    if (r.errore) avvisi.push(`${file}: non letto (${r.errore})`);
    unita.push(...r.unita);
  }
  // nomi dei giochi, per scrivere «Briscola» e non «briscola» nella colonna «dove»
  const ids = new Map(giochi(radice).map((g) => [g, g]));
  for (const u of unita) if (u.file === 'games/catalog.js' && u.chiavi.at(-1) === 'name' && u.oid && ids.has(u.oid)) ids.set(u.oid, u.testo);
  for (const u of unita) if (/^games\/[^/]+\/rules\.js$/.test(u.file) && u.chiavi.length === 1 && u.chiavi[0] === 'name'){
    const g = u.file.split('/')[1];
    if (ids.get(g) === g) ids.set(g, u.testo);
  }
  const gruppi = new Map();
  for (const u of unita){
    const [sez, dove] = sezione(u, ids);
    const id = `${sez}#${impronta(u.testo)}`;
    let g = gruppi.get(id);
    if (!g){ g = { id, sezione: sez, dove, testo: u.testo, occ: [] }; gruppi.set(id, g); }
    else if (g.testo !== u.testo) avvisi.push(`impronta uguale per due testi diversi in ${sez}: «${accorcia(g.testo, 40)}» e «${accorcia(u.testo, 40)}»`);
    g.occ.push(u);
  }
  for (const g of gruppi.values()){ g.tipo = tipoDi(g.occ[0]); g.note = noteDi(g); }
  return { unita, gruppi, avvisi };
}

// ---------------------------------------------------------------------------------------------------------------
// 8 · CSV
// ---------------------------------------------------------------------------------------------------------------

export const COLONNE = ['id', 'dove', 'tipo', 'testo', 'nuovo', 'note'];
const cella = (v) => { const s = String(v ?? ''); return /[",\n\r;]|^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const scriviCsv = (righe) => `﻿${[COLONNE, ...righe.map((r) => COLONNE.map((c) => r[c]))].map((r) => r.map(cella).join(',')).join('\n')}\n`;

/** Legge un CSV: virgola, punto e virgola (Excel in italiano) o tabulazione; virgolette doppie; BOM. */
export function leggiCsv(testo){
  let s = testo.replace(/^﻿/, '');
  const prima = s.split(/\r?\n/, 1)[0] || '';
  const sep = [',', ';', '\t'].map((c) => [c, prima.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const righe = [];
  let riga = [], campo = '', dentro = false;
  for (let i = 0; i < s.length; i++){
    const c = s[i];
    if (dentro){
      if (c === '"'){ if (s[i + 1] === '"'){ campo += '"'; i++; } else dentro = false; }
      else campo += c;
    } else if (c === '"' && campo === '') dentro = true;
    else if (c === sep){ riga.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r'){
      if (c === '\r' && s[i + 1] === '\n') i++;
      riga.push(campo); campo = ''; righe.push(riga); riga = [];
    } else campo += c;
  }
  if (campo !== '' || riga.length){ riga.push(campo); righe.push(riga); }
  const testa = (righe.shift() || []).map((x) => x.trim().toLowerCase());
  return righe.filter((r) => r.some((x) => x !== '')).map((r) => Object.fromEntries(testa.map((k, i) => [k, (r[i] ?? '').replace(/\r\n/g, '\n')])));
}

/** I testi nuovi già scritti nei CSV di una cartella: id → { nuovo, testo, da }. I doppioni diversi finiscono in `conflitti`. */
export function leggiNuovi(files){
  const nuovi = new Map(), conflitti = [];
  for (const f of files){
    if (!fs.existsSync(f)) continue;
    for (const r of leggiCsv(fs.readFileSync(f, 'utf8'))){
      if (!r.id || r.nuovo == null || r.nuovo.trim() === '') continue;
      const prima = nuovi.get(r.id);
      if (prima && prima.nuovo !== r.nuovo){ conflitti.push({ id: r.id, a: prima, b: { ...r, da: f } }); continue; }
      if (!prima) nuovi.set(r.id, { nuovo: r.nuovo, testo: r.testo ?? '', dove: r.dove ?? '', tipo: r.tipo ?? '', note: r.note ?? '', da: f });
    }
  }
  return { nuovi, conflitti };
}

// ---------------------------------------------------------------------------------------------------------------
// 9 · Scrivere la cartella testi/
// ---------------------------------------------------------------------------------------------------------------

const NON_TROVATI = '99-non-trovati.csv';
const TITOLI = [
  [/^01-/, 'Inizio, menu, scelta del gioco, «Come funziona»'],
  [/^02-/, 'Il tavolo prima del via: nome, posti, invito, fogli e menu «⋯»'],
  [/^03-/, 'La partita: frasi comuni a tutti i giochi, conti, TV'],
  [/^04-/, 'Fine partita, «Controlla la partita», cammino, Descoin'],
  [/^05-/, 'La pagina delle regole (la cornice, non le regole)'],
  [/^06-/, 'Leghe tra amici'],
  [/^07-/, 'Account'],
  [/^08-/, 'Collega la TV'],
  [/^09-/, 'Altre schermate'],
  [/^10-gioco-(.+)$/, (m, n) => `${n(m[1])}: partita, scelte prima del via, errori di mossa`],
  [/^20-/, 'Catalogo: nomi dei giochi, frasi brevi, famiglie'],
  [/^30-regole-comuni$/, 'Regole: frasi comuni a più giochi'],
  [/^30-regole-(.+)$/, (m, n) => `Regole di ${n(m[1])}`],
  [/^35-prova-(.+)$/, (m, n) => `Giro di prova di ${n(m[1])}`],
  [/^40-/, 'Giocatore: traguardi, reazioni, frasi pronte'],
  [/^50-/, 'App Android'],
  [/^51-/, 'App per la TV Samsung'],
  [/^90-/, 'Errori del tavolo e nomi dei computer'],
  [/^95-/, 'Altro'],
];
function titoloSezione(sez, nomi){
  for (const [re, t] of TITOLI){ const m = re.exec(sez); if (m) return typeof t === 'function' ? t(m, (id) => nomi.get(id) || id) : t; }
  return sez;
}

const leggimi = (sezioni, totale, nomi, orfani) => `# I testi di Desco

Qui ci sono tutti i testi in italiano che una persona vede o sente usando Desco: pulsanti, titoli, avvisi, errori,
regole dei giochi, voci per chi usa il lettore di schermo. Sono **${totale} testi** in **${sezioni.length} file**, uno per
schermata o per gioco. Il file \`tutti.csv\` li contiene tutti insieme.

Questa cartella è una copia per lavorare: l'app non la legge. Quando hai scritto i testi nuovi, l'agente li porta
nell'app con un comando.

## Come sono fatti i file

Ogni file è una tabella. Ogni riga è un testo.

| Colonna | Che cosa c'è | Si tocca? |
|---|---|---|
| \`id\` | Il codice della riga. Serve a ritrovare il testo nell'app. | No |
| \`dove\` | La schermata o il gioco. | No |
| \`tipo\` | Pulsante, titolo, frase, avviso, errore, regola, voce per lettore di schermo… | No |
| \`testo\` | Il testo di oggi. | No |
| \`nuovo\` | **Il tuo testo.** Vuota vuol dire «resta com'è». | **Sì** |
| \`note\` | Avvisi per quella riga: segnaposto, lunghezza. | No |

## Come cambiare un testo

Scegli il modo più comodo.

**Su GitHub, senza scaricare niente**

1. Apri il file della schermata (per esempio \`01-inizio-e-menu.csv\`).
2. Tocca la matita in alto a destra.
3. Trova la riga. Le colonne sono separate da virgole: il testo nuovo va fra la penultima e l'ultima virgola della riga.
4. Se il testo nuovo contiene una virgola, mettilo fra virgolette doppie: \`"Prima pesca, poi scarta."\`
5. Tocca «Commit changes».

**Con un foglio di calcolo (più comodo per tanti testi)**

1. Apri il file su GitHub e tocca «Download raw file» (la freccia in giù).
2. Aprilo con Google Fogli (File → Importa) o con Excel.
3. Scrivi nella colonna \`nuovo\`.
4. Salva come CSV (in Google Fogli: File → Scarica → Valori separati da virgola).
5. Ricarica il file su GitHub («Add file» → «Upload files») oppure mandalo all'agente in chat.

**In chat**

Scrivi all'agente il testo di oggi e quello che vuoi al suo posto. Vale anche un elenco.

## Che cosa non toccare

- **La colonna \`id\`** e la colonna \`testo\`: servono a ritrovare la riga. Se cambiano, la riga viene rifiutata.
- **I segnaposto \`{1}\`, \`{2}\`…**: al loro posto il programma mette un nome o un numero. Per esempio in
  «Tocca a {1}» il programma scrive «Tocca a Lucia». Nel testo nuovo devono esserci tutti, una volta ciascuno. Puoi
  spostarli nella frase. La colonna \`note\` dice che cosa sono.
- **I segni fra \`<\` e \`>\`**, come \`<b>\` e \`</b>\` (grassetto): lasciali attorno alle parole giuste.
- Nelle regole \`**parola**\` vuol dire grassetto.

## Da sapere

- Lo stesso testo può comparire in più file (per esempio «Indietro»). Ogni file ha la sua riga: se vuoi cambiarlo
  dappertutto, cambialo in ogni file. Dentro lo stesso file compare una volta sola, e la nota dice quante volte è usato.
- Le parole dei conti hanno due righe, singolare e plurale: «carta» e «carte», «punto» e «punti».
- Una riga con la nota «DA CONTROLLARE» forse non è un testo che si vede: nel dubbio lasciala vuota.
- Il tipo «etichetta» vuol dire poche parole: spesso è un pulsante o un dato. Tienile corte come sono.
- Alcune frasi sono in pezzi, perché in mezzo c'è un link o un nome: «Ho letto» e «l’informativa» sono due righe.
- I pulsanti hanno poco spazio: di norma due o tre parole. Se la frase giusta è più lunga, scrivila: lo spazio si trova.
- L'apostrofo giusto è ’ (quello curvo). Se scrivi ' viene corretto da solo.

## Come arrivano nell'app

1. Tu riempi la colonna \`nuovo\` e lo dici all'agente.
2. L'agente lancia \`npm run testi:applica -- --prova\`: vede che cosa cambierebbe, senza toccare niente.
3. Poi \`npm run testi:applica\`: i testi entrano nell'app. Le righe che non vanno (un segnaposto mancante, un testo
   che nel frattempo è cambiato) restano fuori e l'agente ti dice quali e perché.
4. L'agente controlla che le prove passino e pubblica.
5. I file di questa cartella si rigenerano: il testo nuovo passa nella colonna \`testo\` e \`nuovo\` torna vuota.

Per rigenerare i file dopo che l'app è cambiata: \`npm run testi:estrai\`. I testi nuovi già scritti e non ancora
applicati restano al loro posto.${orfani ? `

**Attenzione:** ${orfani} ${orfani === 1 ? 'testo nuovo non trova' : 'testi nuovi non trovano'} più la sua riga (il testo dell'app è cambiato). ${orfani === 1 ? 'È' : 'Sono'} in \`${NON_TROVATI}\`.` : ''}

## I file

| File | Che cosa contiene | Righe |
|---|---|---|
${sezioni.map((s) => `| [\`${s.nome}.csv\`](${s.nome}.csv) | ${s.titolo} | ${s.righe} |`).join('\n')}
| [\`tutti.csv\`](tutti.csv) | Tutto insieme | ${totale} |
`;

/**
 * Rigenera la cartella dei testi. I testi nuovi già scritti nei CSV restano nella colonna `nuovo`.
 * @param opz { radice, uscita, tolti: Set di id appena applicati (il loro «nuovo» non si riporta),
 *              extra: Map id → { nuovo, testo, dove, tipo } di testi nuovi arrivati da file fuori dalla cartella }
 */
export function scriviTesti({ radice, uscita, tolti = new Set(), extra = new Map(), dati = null }){
  const r = dati || estrai(radice);
  fs.mkdirSync(uscita, { recursive: true });
  const vecchi = fs.readdirSync(uscita).filter((f) => f.endsWith('.csv'));
  // prima i file delle sezioni, poi tutti.csv, poi i non trovati: a parità di id vale il primo
  const ordine = [...vecchi.filter((f) => f !== 'tutti.csv' && f !== NON_TROVATI), ...vecchi.filter((f) => f === 'tutti.csv'), ...vecchi.filter((f) => f === NON_TROVATI)];
  const { nuovi, conflitti } = leggiNuovi(ordine.map((f) => path.join(uscita, f)));
  for (const [id, n] of extra) if (!nuovi.has(id)) nuovi.set(id, n);
  for (const id of tolti) nuovi.delete(id);

  const perSezione = new Map();
  for (const g of r.gruppi.values()){
    if (!perSezione.has(g.sezione)) perSezione.set(g.sezione, []);
    const n = nuovi.get(g.id);
    perSezione.get(g.sezione).push({ id: g.id, dove: g.dove, tipo: g.tipo, testo: g.testo, nuovo: n && n.nuovo !== g.testo ? n.nuovo : '', note: g.note });
    nuovi.delete(g.id);
  }
  const nomi = new Map();
  for (const g of r.gruppi.values()){ const m = /^Regole · (.+)$/.exec(g.dove), s = /^30-regole-(.+)$/.exec(g.sezione); if (m && s) nomi.set(s[1], m[1]); }
  for (const g of r.gruppi.values()){ const s = /^10-gioco-(.+)$/.exec(g.sezione); if (s && !nomi.has(s[1])) nomi.set(s[1], g.dove.split(' · ')[0]); }

  const nomiSez = [...perSezione.keys()].sort();
  const scritti = new Set();
  const sezioni = [], tutte = [];
  for (const sez of nomiSez){
    const righe = perSezione.get(sez);
    fs.writeFileSync(path.join(uscita, `${sez}.csv`), scriviCsv(righe));
    scritti.add(`${sez}.csv`);
    sezioni.push({ nome: sez, titolo: titoloSezione(sez, nomi), righe: righe.length });
    tutte.push(...righe);
  }
  fs.writeFileSync(path.join(uscita, 'tutti.csv'), scriviCsv(tutte));
  scritti.add('tutti.csv');
  const orfani = [...nuovi].map(([id, n]) => ({ id, dove: n.dove, tipo: n.tipo, testo: n.testo, nuovo: n.nuovo, note: 'Riga non più trovata nell’app: il testo è cambiato o è stato tolto' }));
  if (orfani.length){ fs.writeFileSync(path.join(uscita, NON_TROVATI), scriviCsv(orfani)); scritti.add(NON_TROVATI); }
  // i file di sezioni che non esistono più (un gioco tolto, una sezione rinominata)
  for (const f of vecchi) if (!scritti.has(f) && (/^\d\d-[\w-]+\.csv$/.test(f))) fs.rmSync(path.join(uscita, f));
  fs.writeFileSync(path.join(uscita, 'LEGGIMI.md'), leggimi(sezioni, tutte.length, nomi, orfani.length));
  return { sezioni, totale: tutte.length, occorrenze: r.unita.length, orfani, conflitti, avvisi: r.avvisi, dati: r };
}
