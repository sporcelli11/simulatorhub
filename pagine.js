// Le pagine con il loro indirizzo (richiesta di Sergio del 22/12/2026): desco.games/tombola, /cucu … e /natale. La build
// (vite.config.js) chiama scriviPagine(dist) dopo Vite: da dist/hub/index.html fa una pagina per ogni gioco con il suo
// titolo, la sua descrizione, la sua anteprima per WhatsApp e i social, i dati per i motori di ricerca e la schermata già
// disegnata dentro #app. La schermata la scrivono le stesse funzioni dell'app (menu.js): chi arriva da un Reel la vede
// mentre main.js si scarica, poi main.js la riprende (motion.js, morph) e la pagina risponde al tocco.
// Fa anche la pagina d'inizio (con i giochi di Natale: presto.js la nasconde fuori dalle feste), robots.txt e sitemap.xml.
// Le stesse funzioni scrivono anche le pagine in inglese (desco.games/en/…), dalla copia tradotta di questo file
// (tools/testi/inglese.mjs): ogni pagina dice qual è la sua gemella nell'altra lingua (hreflang).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { CATALOG, giochiDi } from './games/catalog.js';
import { percorsoGioco, NATALE, SULLA_TV, GUIDA, CASA, LINGUA, COPPIE } from './games/indirizzi.js';
import { menuScreen } from './apps/hub/src/menu.js';
import { cardSymbolsSVG } from './apps/hub/src/cards.js';
import { SFUMATURE } from './games/mercante-in-rete/figure.js';
import { TITOLO_HOME, DESCRIZIONE_HOME, TITOLO_GUIDA, DESCRIZIONE_GUIDA, TITOLO_NATALE, DESCRIZIONE_NATALE, titoloGioco, descrizioneGioco } from './apps/hub/src/titoli.js';

export const SITO = 'https://desco.games';
/** Un giorno delle feste: con questa data si disegnano le pagine, così Natale viene prima anche se la build è di marzo. */
const FESTE = new Date(2026, 11, 20);
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const pronti = () => CATALOG.filter((g) => g.stato === 'gioca');

/** I disegni delle carte che la schermata usa (<use href="#nap-…">), con quelli che usano a loro volta: solo loro. */
let disegni = null;
function simboli(html){
  if (!disegni){
    disegni = new Map();
    for (const m of `${cardSymbolsSVG()}${SFUMATURE}`.matchAll(/<(symbol|g|linearGradient|radialGradient|clipPath|pattern)\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/\1>/g)) disegni.set(m[2], m[0]);
  }
  const presi = new Set();
  const segui = (t) => { for (const m of t.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) if (!presi.has(m[1]) && disegni.has(m[1])){ presi.add(m[1]); segui(disegni.get(m[1])); } };
  segui(html);
  return presi.size ? `<svg id="semi-statici" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[...presi].map((k) => disegni.get(k)).join('')}</defs></svg>` : '';
}

/** L'anteprima di una pagina: /anteprime/scopa.jpg, /en/anteprime/scopa.jpg. */
const anteprima = (p) => `${CASA}anteprime/${p.slice(CASA.length)}.jpg`;
/** Le due lingue della pagina, per i motori di ricerca e per presto.js; chi non parla italiano trova l'inglese. */
const lingue = (percorso) => { const c = COPPIE.find((x) => x.includes(percorso)); return c ? [['it', c[0]], ['en', c[1]], ['x-default', c[1]]].map(([l, p]) => `\n  <link rel="alternate" hreflang="${l}" href="${SITO}${p}">`).join('') : ''; };
const persone = (g) => { const n = String(g.giocatori || '').match(/\d+/g)?.map(Number) || [1]; return { '@type': 'QuantitativeValue', minValue: Math.min(...n), maxValue: Math.max(...n) }; };
const datiGioco = (g) => ({ '@type': 'Game', name: g.name, description: g.tagline, url: SITO + percorsoGioco(g.id), image: `${SITO}${anteprima(percorsoGioco(g.id))}`, inLanguage: LINGUA, numberOfPlayers: persone(g) });
const elenco = (list, name) => ({ '@type': 'ItemList', name, itemListElement: list.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.name, url: SITO + percorsoGioco(g.id) })) });
const briciole = (...passi) => ({ '@type': 'BreadcrumbList', itemListElement: passi.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITO + p })) });

/** Cambia un pezzo della pagina e si ferma se non c'è: un titolo perso non deve passare in silenzio. */
function cambia(html, re, nuovo){
  if (!re.test(html)) throw new Error(`pagine.js: nella pagina non c'è ${re}`);
  return html.replace(re, () => nuovo);
}
const meta = (html, chiave, nome, valore) => cambia(html, new RegExp(`<meta ${chiave}="${nome}" content="[^"]*">`), `<meta ${chiave}="${nome}" content="${attr(valore)}">`);

/** La pagina di dist/hub/index.html con un'altra testata e la schermata già disegnata. */
export function pagina(base, { percorso, titolo, descrizione, immagine, testoImmagine, dati, rotta }){
  const url = SITO + percorso;
  let h = cambia(base, /<title>[^<]*<\/title>/, `<title>${attr(titolo)}</title>\n  <link rel="canonical" href="${url}">${lingue(percorso)}\n  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': dati }).replace(/</g, '\\u003c')}</script>`);
  h = meta(h, 'name', 'description', descrizione);
  h = meta(h, 'property', 'og:title', titolo.replace(/ · Desco$/, ''));
  h = meta(h, 'property', 'og:description', descrizione);
  h = meta(h, 'property', 'og:url', url);
  h = meta(h, 'property', 'og:image', SITO + immagine);
  h = meta(h, 'property', 'og:image:alt', testoImmagine);
  const corpo = menuScreen(rotta, { oggi: FESTE }).html;
  return cambia(h, /<div id="app"><\/div>/, `${simboli(corpo)}<div id="app" data-pronta="${rotta.view === 'inizio' ? 'inizio' : 'gioco'}">${corpo}</div>`);
}

/** La pagina che Vite ha scritto, da cui nascono tutte. */
export const PAGINA_INIZIO = LINGUA === 'en' ? 'en/index.html' : 'hub/index.html';
/** Tutte le pagine: [nome del file, contenuto]. */
export function lePagine(base){
  const natale = giochiDi('natale').filter((g) => g.stato === 'gioca');
  return [
    [PAGINA_INIZIO, pagina(base, { percorso: CASA, titolo: TITOLO_HOME, descrizione: DESCRIZIONE_HOME, immagine: anteprima(`${CASA}desco`), testoImmagine: 'Una famiglia davanti alla TV gioca a carte con i telefoni.', rotta: { view: 'inizio' },
      dati: [{ '@type': 'WebSite', name: 'Desco', url: SITO + CASA, inLanguage: LINGUA, description: DESCRIZIONE_HOME }, elenco(natale, 'Giochi di Natale')] })],
    [`${NATALE.slice(1)}.html`, pagina(base, { percorso: NATALE, titolo: TITOLO_NATALE, descrizione: DESCRIZIONE_NATALE(), immagine: anteprima(NATALE), testoImmagine: 'I giochi di Natale di Desco.', rotta: { view: 'gioca', f: 'natale' },
      dati: [elenco(natale, 'Giochi di Natale'), briciole(['Desco', CASA], ['Giochi di Natale', NATALE])] })],
    [`${SULLA_TV.slice(1)}.html`, pagina(base, { percorso: SULLA_TV, titolo: 'Gioca sulla TV · Desco', descrizione: 'Il tavolo sulla TV e le carte sul telefono: come collegare Chromecast, smart TV Samsung e LG, Fire TV Stick, Apple TV o un computer.', immagine: anteprima(`${CASA}desco`), testoImmagine: 'Una famiglia davanti alla TV gioca a carte con i telefoni.', rotta: { view: 'sulla-tv' },
      dati: [briciole(['Desco', CASA], ['Gioca sulla TV', SULLA_TV])] })],
    [`${GUIDA.slice(1)}.html`, pagina(base, { percorso: GUIDA, titolo: TITOLO_GUIDA, descrizione: DESCRIZIONE_GUIDA, immagine: anteprima(`${CASA}desco`), testoImmagine: 'Come si gioca a Desco.', rotta: { view: 'come' },
      dati: [briciole(['Desco', CASA], ['Guida', GUIDA])] })],
    ...pronti().map((g) => [`${percorsoGioco(g.id).slice(1)}.html`, pagina(base, { percorso: percorsoGioco(g.id), titolo: titoloGioco(g), descrizione: descrizioneGioco(g), immagine: anteprima(percorsoGioco(g.id)), testoImmagine: `${g.name} su Desco.`, rotta: { view: 'gioco', id: g.id },
      dati: [datiGioco(g), briciole(['Desco', CASA], ...(g.categoria === 'natale' ? [['Giochi di Natale', NATALE]] : []), [g.name, percorsoGioco(g.id)])] })]),
  ];
}
export const robots = () => `User-agent: *\nDisallow: /api/\nDisallow: /ws/\n\nSitemap: ${SITO}/sitemap.xml\n`;
/** Tutte le pagine nelle due lingue, ognuna con la sua gemella; prima i giochi di Natale. */
export function sitemap(){
  const natale = new Set(giochiDi('natale').map((g) => percorsoGioco(g.id, 'it')));
  const coppie = [...COPPIE].sort((a, b) => natale.has(b[0]) - natale.has(a[0])).sort((a, b) => ['/', '/natale', '/tv', '/guida'].includes(b[0]) - ['/', '/natale', '/tv', '/guida'].includes(a[0]));
  const gemelle = ([it, en]) => [['it', it], ['en', en], ['x-default', en]].map(([l, p]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITO}${p}"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[0, 1].flatMap((l) => coppie.map((c) => `  <url><loc>${SITO}${c[l]}</loc>${gemelle(c)}</url>`)).join('\n')}\n</urlset>\n`;
}

/** Scrive le pagine di questa lingua; robots.txt e sitemap.xml, uno solo per tutto il sito, li scrive la copia italiana. */
export function scriviPagine(dist){
  const base = readFileSync(resolve(dist, PAGINA_INIZIO), 'utf8');
  for (const [nome, html] of lePagine(base)){ mkdirSync(dirname(resolve(dist, nome)), { recursive: true }); writeFileSync(resolve(dist, nome), html); }
  if (LINGUA !== 'it') return;
  writeFileSync(resolve(dist, 'robots.txt'), robots());
  writeFileSync(resolve(dist, 'sitemap.xml'), sitemap());
}
