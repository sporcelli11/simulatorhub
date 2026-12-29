// Prove delle pagine con il loro indirizzo (22/12/2026): desco.games/tombola, /natale. Ogni gioco ha la sua pagina con
// titolo, descrizione, anteprima e schermata già disegnata; le immagini esistono davvero e sono leggere; un indirizzo
// scritto male porta a quello giusto; presto.js nasconde la schermata pronta quando non è quella giusta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { CATALOG, giochiDi, gameInfo } from '../../games/catalog.js';
import { percorsoGioco, rottaDaPercorso, rimandoGioco, PERCORSI, NATALE, SULLA_TV, GUIDA, COPPIE } from '../../games/indirizzi.js';
import { lePagine, sitemap, robots, SITO } from '../../pagine.js';
import { locandina, LOCANDINE } from '../../apps/hub/src/locandine.js';
import { HA_FOTO } from '../../apps/hub/src/foto.js';
import { indirizzoSito } from '../../apps/hub/src/indirizzo.js';

const pub = (f) => new URL(`../../apps/public/${f}`, import.meta.url);
const pronti = CATALOG.filter((g) => g.stato === 'gioca');
const pagine = new Map(lePagine(readFileSync(new URL('../../apps/hub/index.html', import.meta.url), 'utf8')));

test('ogni gioco ha un indirizzo suo, e l\'indirizzo porta alla sua pagina', () => {
  assert.equal(new Set(PERCORSI).size, pronti.length + 1);
  for (const g of pronti){
    assert.match(percorsoGioco(g.id), /^\/[a-z0-9-]+$/);
    assert.deepEqual(rottaDaPercorso(percorsoGioco(g.id)), { page: 'menu', view: 'gioco', id: g.id });
    assert.ok(pagine.has(`${percorsoGioco(g.id).slice(1)}.html`), g.id);
  }
  assert.equal(rottaDaPercorso(NATALE).f, 'natale');
  for (const p of ['/', '/hub/', '/admin/', '/ig', '/niente']) assert.equal(rottaDaPercorso(p), null, p);
  for (const p of PERCORSI) assert.ok(!['/ig', '/tt', '/fb', '/yt', '/wa', '/hub', '/admin', '/api', '/ws', '/health', '/assets', '/foto', '/anteprime'].includes(p), p);
  assert.equal(percorsoGioco('mercante-in-rete'), '/mercante-in-fiera', 'gli indirizzi pubblicati non si cambiano');
});

test('un indirizzo scritto a mano porta a quello giusto; quello giusto non rimanda a sé stesso', () => {
  for (const [da, a] of [['/Tombola', '/tombola'], ['/TOMBOLA/', '/tombola'], ['/oca', '/gioco-dell-oca'], ['/cuc%C3%B9', '/cucu'], ['/mercante', '/mercante-in-fiera'], ['/Natale', '/natale'], ['/giochi-di-natale', '/natale']]) assert.equal(rimandoGioco(da), a, da);
  for (const p of [...PERCORSI, '/', '/admin/', '/%E0%A4%A', '/api/stato']) assert.equal(rimandoGioco(p), null, p);
});

test('titolo, descrizione, indirizzo e anteprima propri di ogni pagina; dati per i motori di ricerca leggibili', () => {
  const uno = (h, re) => { const t = [...h.matchAll(re)]; assert.equal(t.length, 1, `${re}: ${t.length}`); return t[0][1]; };
  const titoli = new Set(), testi = new Set();
  for (const [nome, h] of pagine){
    const percorso = nome === 'hub/index.html' ? '/' : `/${nome.replace('.html', '')}`;
    const titolo = uno(h, /<title>([^<]+)<\/title>/g), descrizione = uno(h, /<meta name="description" content="([^"]+)">/g);
    assert.ok(titolo.length <= 70 && descrizione.length >= 60 && descrizione.length <= 240, `${nome}: ${titolo.length} e ${descrizione.length}`);
    assert.ok(!/gratis|soldi|scommess|vincit/i.test(titolo + descrizione), nome);
    titoli.add(titolo); testi.add(descrizione);
    assert.equal(uno(h, /<link rel="canonical" href="([^"]+)">/g), SITO + percorso);
    assert.equal(uno(h, /<meta property="og:url" content="([^"]+)">/g), SITO + percorso);
    const img = uno(h, /<meta property="og:image" content="([^"]+)">/g).replace(SITO, '');
    assert.ok(existsSync(pub(img.slice(1))), img);
    const dati = JSON.parse(uno(h, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g));
    assert.equal(dati['@context'], 'https://schema.org');
    for (const u of JSON.stringify(dati).match(/https:\/\/desco\.games\/[a-z0-9-]*(?=")/g) || []) assert.ok([...PERCORSI, SULLA_TV, GUIDA, '/'].includes(u.replace(SITO, '')), u);
    // la schermata pronta: un titolo solo, e ogni disegno di carta citato c'è
    assert.equal((h.match(/<h1/g) || []).length, 1, nome);
    for (const m of h.matchAll(/href="#((?:nap|frc|frs)-[\w-]+)"/g)) assert.ok(h.includes(`id="${m[1]}"`), `${nome}: manca #${m[1]}`);
    for (const m of h.matchAll(/url\(#(m[a-z]*-[\w-]+)\)/g)) assert.ok(h.includes(`id="${m[1]}"`), `${nome}: manca #${m[1]}`);
    for (const m of h.matchAll(/<a [^>]*href="(\/[^"]*)"/g)) assert.ok([...PERCORSI, SULLA_TV, GUIDA, '/en/'].includes(m[1]), `${nome}: collegamento a ${m[1]}`);
    for (const m of h.matchAll(/<img [^>]*src="(\/[^"]+)"/g)) assert.ok(existsSync(pub(m[1].slice(1))), `${nome}: immagine ${m[1]}`);
  }
  assert.equal(titoli.size, pagine.size); assert.equal(testi.size, pagine.size);
});

test('l\'Inizio e /natale mostrano gli undici giochi di Natale già nella pagina, senza aspettare il programma', () => {
  for (const nome of ['hub/index.html', 'natale.html']) for (const g of giochiDi('natale').filter((x) => x.stato === 'gioca')) assert.ok(pagine.get(nome).includes(`href="${percorsoGioco(g.id)}" data-game="${g.id}"`), `${nome}: ${g.name}`);
});

test('sitemap e robots: tutti gli indirizzi, nessun altro', () => {
  assert.deepEqual([...sitemap().matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITO, '')).sort(), COPPIE.flat().sort());
  assert.deepEqual(COPPIE.map((c) => c[0]).sort(), ['/', SULLA_TV, GUIDA, ...PERCORSI].sort());
  for (const [it, en] of COPPIE) assert.ok(sitemap().includes(`<url><loc>${SITO}${it}</loc><xhtml:link rel="alternate" hreflang="it" href="${SITO}${it}"/><xhtml:link rel="alternate" hreflang="en" href="${SITO}${en}"/>`), it);
  assert.match(robots(), /Sitemap: https:\/\/desco\.games\/sitemap\.xml/);
});

test('una scena diversa per ogni gioco che si può giocare, e la frase corta', () => {
  const natale = giochiDi('natale').filter((g) => g.stato === 'gioca');
  assert.deepEqual([...LOCANDINE].sort(), natale.map((g) => g.id).sort());
  const tutti = ['natale', 'classici', 'tavolo'].flatMap(giochiDi).filter((g) => g.stato === 'gioca');
  assert.equal(new Set(tutti.map((g) => locandina(g.id)).filter(Boolean)).size, tutti.length);
  const css = readFileSync(new URL('../../apps/hub/src/locandine.css', import.meta.url), 'utf8');
  for (const g of tutti) assert.ok(css.includes(`[data-gioco="${g.id}"] { --lo: `), `${g.id}: manca il suo colore`);
  for (const g of tutti) assert.ok(g.breve && g.breve.split(/\s+/).length <= 10, `${g.id}: ${g.breve}`);
  assert.equal(locandina('non-esiste'), '');
});

test('le schermate vere: due per gioco, leggere; anteprime dei link sotto i 150 kB', () => {
  for (const id of HA_FOTO){
    assert.ok(gameInfo(id), id);
    for (const t of ['tv', 'tel']) assert.ok(statSync(pub(`foto/${id}-${t}.webp`)).size < 60000, `${id}-${t}`);
  }
  for (const p of PERCORSI) assert.ok(statSync(pub(`anteprime${p}.jpg`)).size < 150000, p);
});

test('un invito fatto dalla pagina di un gioco porta al tavolo, non al gioco', () => {
  const loc = { origin: SITO, host: 'desco.games', pathname: '/tombola' };
  assert.equal(indirizzoSito('#/t/ABCDE', loc), 'https://desco.games/#/t/ABCDE');
});

const PRESTO = readFileSync(pub('presto.js'), 'utf8');
const attesa = ({ pathname = '/', hash = '', search = '', largo = false, giocato = false, giorno = '2026-12-22T10:00:00' }) => {
  const html = { className: '' }, vera = Date;
  class Oggi extends vera { constructor(...a){ super(...(a.length ? a : [giorno])); } }
  const w = { location: { pathname, hash, search }, document: { documentElement: html }, Date: Oggi, JSON, matchMedia: () => ({ matches: largo }), localStorage: { getItem: (k) => (k === 'desco.cammino' && giocato ? '{}' : null) } };
  w.window = w;
  vm.runInNewContext(PRESTO, w);
  return /attesa/.test(html.className);
};
test('presto.js: la schermata pronta si vede solo quando è quella giusta', () => {
  assert.equal(attesa({}), false, 'l\'inizio nelle feste');
  assert.equal(attesa({ hash: '#/' }), false);
  assert.equal(attesa({ pathname: '/tombola' }), false, 'da un Reel');
  assert.equal(attesa({ pathname: '/tombola', giorno: '2027-03-01T10:00:00' }), false, 'la pagina di un gioco vale tutto l\'anno');
  assert.equal(attesa({ giorno: '2027-01-07T10:00:00' }), true, 'fuori dalle feste l\'inizio è un altro');
  assert.equal(attesa({ hash: '#/t/ABCDE' }), true, 'un invito al tavolo');
  assert.equal(attesa({ search: '?ricevitore=cast' }), true, 'la TV');
  assert.equal(attesa({ largo: true }), true, 'il computer ha il menu a sinistra');
  assert.equal(attesa({ giocato: true }), true, 'chi torna vede i suoi giochi');
});
