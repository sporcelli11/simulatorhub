// A caccia di italiano nelle pagine in inglese (docs/gaming-hub/inglese.md §7): mentre una prova gioca, raccoglie ogni
// testo che compare sulla pagina (anche per un attimo, anche solo per il lettore di schermo) e alla fine segnala quelli
// con parole che stanno solo nei testi italiani di Desco.
import { dizionario } from '../../testi/inglese.mjs';

/** Da mettere nel contesto del browser prima di aprire le pagine. */
export const raccogli = (ctx) => ctx.addInitScript(() => {
  const visti = window.__testi = new Set(), ATTR = ['aria-label', 'alt', 'title', 'placeholder', 'aria-description', 'aria-valuetext'];
  const nodo = (n) => {
    if (n.nodeType === 3){ const t = n.data.replace(/\s+/g, ' ').trim(); if (t && !/^(SCRIPT|STYLE)$/.test(n.parentNode?.nodeName)) visti.add(t); return; }
    if (n.nodeType !== 1) return;
    if (n.closest?.('[lang="it"]') && document.documentElement.lang !== 'it') return;   // «Italiano» è scritto in italiano apposta
    for (const a of ATTR) if (n.hasAttribute(a)) visti.add(`[${a}] ${n.getAttribute(a)}`);
    n.childNodes.forEach(nodo);
  };
  const titolo = () => { if (document.title) visti.add(`[titolo] ${document.title}`); };
  // si guarda il documento e non <html>: quando questo script parte la pagina può essere ancora vuota
  if (document.documentElement) nodo(document.documentElement);
  new MutationObserver((l) => { for (const m of l){ if (m.type === 'characterData') nodo(m.target); else if (m.type === 'attributes') { if (m.target.hasAttribute(m.attributeName) && !(m.target.closest('[lang="it"]') && document.documentElement.lang !== 'it')) visti.add(`[${m.attributeName}] ${m.target.getAttribute(m.attributeName)}`); } else m.addedNodes.forEach(nodo); } titolo(); })
    .observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
});
export const testiDi = (p) => p.evaluate(() => [...(window.__testi || [])]).catch(() => []);

/** I nomi dei giochi, che restano in italiano, e l'impronta del mazzo («2 a a e b»). */
const NOMI = /sette e mezzo( reale)?|mercante in fiera|scopa a 15|deck fingerprint [0-9a-f ]+|(table code:|code of the (table|league)) [a-z0-9 ]+|per (card|deck|game|hand|league|pair|player|row|suit|word|category|combination)s?|re bello|il morto|’[eoa] \p{L}+|\b[a-h][1-8]\b/gu;
const parole = (s) => s.toLowerCase().replace(/^\[[^\]]*\]/, '').replace(/[’'](re|ve|ll|s|t|d|m)(?!\p{L})/gu, ' ').replace(/^[0-9a-f]{4}( [0-9a-f]{4})+$|^[a-z]$/, ' ').replace(NOMI, ' ').replace(/\{\d+\}|<[^>]*>/g, ' ').match(/\p{L}+/gu) || [];
let soloItaliane = null;
function elenco(){
  if (soloItaliane) return soloItaliane;
  const it = new Set(), en = new Set();
  for (const [a, b] of dizionario().d){ if (a !== b) parole(a.replace(/ ⟦.*/, '')).forEach((w) => it.add(w)); parole(b).forEach((w) => en.add(w)); }
  for (const w of en) it.delete(w);
  for (const w of ['di', 'e', 'è', 'il', 'lo', 'gli', 'un', 'una', 'del', 'della', 'al', 'alla', 'tu', 'con', 'per', 'non', 'che', 'ha', 'hai', 'sono', 'nel', 'sul', 'da', 'ad',
    // parole che i testi inglesi citano ogni tanto («il re»), ma che da sole sono un testo dimenticato
    'fante', 're', 'asso', 'donna', 'denari', 'coppe', 'spade', 'bastoni', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'sì',
    'carta', 'carte', 'punti', 'punto', 'mazzo', 'mano', 'presa', 'partita', 'turno', 'giro', 'tocca', 'alfiere', 'torre', 'pedone', 'bianco', 'nero']) it.add(w);
  return soloItaliane = it;
}
/** Pezzi di codice finiti in pagina: un testo tradotto che era anche il nome di qualcosa. */
const ROTTE = /\bundefined\b|\bNaN\b|\bnull\b|\[object|\{\d\}/g;
/** I testi che hanno almeno una parola solo italiana. ammessi: parole che si possono lasciare (nomi delle persone). */
export function italiani(testi, ammessi = []){
  const it = elenco(), no = new Set(ammessi.map((x) => x.toLowerCase()));
  return [...new Set(testi)].map((t) => [t, [...parole(t).filter((w) => it.has(w) && !no.has(w)), ...(t.match(ROTTE) || [])]]).filter(([, w]) => w.length);
}
