// Piccoli attrezzi per disegnare la console senza librerie. Il testo va sempre in textContent: niente innerHTML con
// dati che arrivano dal server (nomi, azioni, dettagli).

/** el('div.classe', { attributi, on: { click } }, figli…) */
export function el(sel, attr = {}, ...figli){
  const [tag, ...classi] = sel.split('.');
  const n = document.createElement(tag || 'div');
  if (classi.length) n.className = classi.join(' ');
  for (const [k, v] of Object.entries(attr || {})){
    if (v == null || v === false) continue;
    if (k === 'on') for (const [ev, f] of Object.entries(v)) n.addEventListener(ev, f);
    else if (k === 'dataset') Object.assign(n.dataset, v);
    else if (k in n && typeof v !== 'string') n[k] = v;
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const f of figli.flat(Infinity)){
    if (f == null || f === false) continue;
    n.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return n;
}

const SVG = 'http://www.w3.org/2000/svg';
export function svg(tag, attr = {}, ...figli){
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attr)) if (v != null) n.setAttribute(k, String(v));
  for (const f of figli.flat()) if (f != null) n.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return n;
}

const numeri = new Intl.NumberFormat('it-IT');
export const numero = (n) => (n == null ? '–' : numeri.format(n));

const fmtData = new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtOra = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' });
/** «oggi, 21:30», «ieri, 21:30», «ven 18 dic, 21:30» */
export function quando(v){
  if (!v) return '–';
  const d = new Date(v), oggi = new Date();
  const g = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((g(oggi) - g(d)) / 86400_000);
  const giorno = diff === 0 ? 'oggi' : diff === 1 ? 'ieri' : fmtData.format(d).replace('.', '');
  return `${giorno}, ${fmtOra.format(d)}`;
}

/** Avviso in basso a destra; tipo: 'ok' | 'errore' */
export function avviso(testo, tipo = 'ok'){
  let box = document.querySelector('.avvisi');
  if (!box){ box = el('div.avvisi', { role: 'status', 'aria-live': 'polite' }); document.body.append(box); }
  const a = el(`div.avviso.${tipo}`, {}, testo);
  box.append(a);
  setTimeout(() => a.remove(), tipo === 'errore' ? 8000 : 4000);
}

/**
 * Conferma prima di un'azione che non si annulla: titolo a domanda, una riga sulle conseguenze, pulsante con lo stesso
 * verbo. scrivi: se c'è, bisogna scrivere quella parola per poter confermare. → Promise<boolean>
 */
export function conferma({ titolo, testo, azione, scrivi = null, pericolo = true }){
  return new Promise((risolvi) => {
    const campo = scrivi ? el('input.campo', { type: 'text', autocomplete: 'off', spellcheck: false, 'aria-label': `Scrivi ${scrivi}` }) : null;
    const si = el(`button.btn${pericolo ? '.pericolo' : ''}`, { type: 'button', disabled: !!scrivi }, azione);
    const no = el('button.btn.secondario', { type: 'button' }, 'Annulla');
    const d = el('dialog.dialogo', {},
      el('h2', {}, titolo), el('p', {}, testo),
      scrivi ? el('label.etichetta', {}, `Per confermare scrivi «${scrivi}»`, campo) : null,
      el('div.azioni', {}, no, si));
    const chiudi = (v) => { d.close(); d.remove(); risolvi(v); };
    campo?.addEventListener('input', () => { si.disabled = campo.value.trim() !== scrivi; });
    si.addEventListener('click', () => chiudi(true));
    no.addEventListener('click', () => chiudi(false));
    d.addEventListener('cancel', (e) => { e.preventDefault(); chiudi(false); });
    document.body.append(d);
    d.showModal();
    (campo || no).focus();
  });
}

/** Tabella da colonne [{ titolo, valore: (riga) => testo|Node, classe }] */
export function tabella(colonne, righe, { vuota = 'Niente da mostrare.', carte = false } = {}){
  if (!righe.length) return el('p.vuoto', {}, vuota);
  // «carte»: sul telefono ogni riga diventa una scheda, con il titolo della colonna accanto al valore (admin.css)
  return el('div.tabella-scorre', {}, el(`table.tabella${carte ? '.carte' : ''}`, {},
    el('thead', {}, el('tr', {}, colonne.map((c) => el('th', { scope: 'col', class: c.classe }, c.titolo)))),
    el('tbody', {}, righe.map((r) => el('tr', {}, colonne.map((c) => el('td', { class: c.classe, 'data-titolo': carte && c.titolo ? c.titolo : null }, c.valore(r))))))));
}

/** La testa di una sezione: titolo, una riga sotto, azioni a destra. */
export const testa = (titolo, sotto, ...azioni) => el('header.testa', {}, el('div', {}, el('h1', {}, titolo), sotto ? el('p.sotto', {}, sotto) : null), el('div.azioni', {}, azioni));

/** Un riempimento da 0 a 1. La misura va con il CSSOM: la CSP della console non accetta l'attributo style. */
export function barraDi(sel, quota, verso = 'width'){
  const n = el(sel, {}, el('i')); n.firstChild.style[verso] = `${Math.round(1000 * Math.min(1, Math.max(0, quota))) / 10}%`; return n;
}
/** Barre orizzontali che si leggono anche a 360 px: nome e numero sopra, barra sotto.
 *  righe: [{ nome, testo, valore (rispetto al massimo) | quota (0-1, sul binario intero), sotto?, forte?, pochi? }] */
export function righeBarre(righe){
  const max = Math.max(1, ...righe.map((r) => r.valore || 0));
  return el('ul.righe-barre', {}, righe.map((r) => el(`li${r.forte ? '.forte' : ''}${r.pochi ? '.pochi' : ''}${r.quota != null ? '.parte' : ''}`, {},
    el('span.rb-nome', {}, r.nome), el('span.rb-testo', {}, r.testo),
    barraDi('span.rb-barra', r.quota ?? (r.valore || 0) / max), r.sotto ? el('span.rb-sotto', {}, r.sotto) : null)));
}
