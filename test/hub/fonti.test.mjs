// Fonti delle regole senza siti commerciali (backlog 33 di docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1,
// schema P05). Ai giocatori si mostrano Wikipedia, pagat, federazioni e istituzioni; le app di gioco, i concessionari
// di gioco con vincite in denaro e i portali con pubblicità restano nelle ricerche (02-benchmark-regole.md §1.1).
// Si controllano i dati (games/guide.js) e i link che la pagina delle regole disegna davvero (apps/hub/src/regole.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../../games/catalog.js';
import { guida } from '../../games/guide.js';
import { GAMES } from '../../games/index.js';
import { regoleHTML } from '../../apps/hub/src/regole.js';

/** Domini commerciali: un indirizzo che finisce con uno di questi non va tra le fonti visibili. */
export const COMMERCIALI = [
  // app e siti di gioco (docs/gaming-hub/redesign/01a-benchmark-italia.md, 02-benchmark-regole.md §1.1-1.3)
  'briscolapiu.it', 'scopapiu.it', 'scoponepiu.it', 'tressettepiu.it', 'burracopiu.it', 'scala40piu.it', 'rubamazzopiu.it',
  'spaghetti-interactive.it', 'whatwapp.com', 'burraconline.com', 'playok.com', 'boardgamearena.com', 'cardgames.io',
  'dalnegro.com', 'modiano.it', 'apps.apple.com', 'play.google.com',
  // concessionari di gioco con vincite in denaro
  'sisal.it', 'sisal.com', 'snai.it', 'lottomatica.it', 'goldbet.it', 'eurobet.it', 'betflag.it', 'pokerstars.it',
  'starcasino.it', 'giocodigitale.it', 'williamhill.it', '888.it', 'betway.it', 'netbet.it', 'leovegas.it',
  // portali di contenuti con pubblicità
  'studentville.it',
];
const host = (url) => new URL(url).hostname.toLowerCase().replace(/^www\./, '');
const commerciale = (url) => { const h = host(url); return COMMERCIALI.find((d) => h === d || h.endsWith(`.${d}`)) || null; };
const conRegole = CATALOG.filter((g) => GAMES[g.id] && guida(g.id));

test('l\'elenco dei domini riconosce i siti commerciali e lascia passare le fonti ammesse', () => {
  assert.equal(commerciale('https://www.briscolapiu.it/regole-del-gioco-della-briscola'), 'briscolapiu.it');
  assert.equal(commerciale('https://scopapiu.spaghetti-interactive.it/'), 'spaghetti-interactive.it');
  assert.equal(commerciale('https://www.studentville.it/guide/mercante-in-fiera-regole-del-gioco/'), 'studentville.it');
  for (const ok of ['https://it.wikipedia.org/wiki/Briscola', 'https://www.pagat.com/aceten/briscola.html',
    'https://www.fisca.it/regolamento_scala.html', 'https://mama.edu.ti.ch/wp-content/uploads/2021/11/x.pdf']) assert.equal(commerciale(ok), null, ok);
});

test('nessuna fonte visibile delle regole è un sito commerciale', () => {
  assert.ok(conRegole.length >= 11, `giochi con le regole: ${conRegole.length}`);
  const trovate = [];
  for (const g of conRegole) for (const f of guida(g.id).fonti){
    assert.match(f.url, /^https:\/\//, `${g.id}: ${f.url}`);
    const d = commerciale(f.url);
    if (d) trovate.push(`${g.id}: ${f.nome} (${d})`);
  }
  assert.deepEqual(trovate, []);
});

test('la pagina delle regole non apre siti commerciali, fuori e dentro il tavolo', () => {
  for (const g of conRegole){
    const opzioni = Object.fromEntries(Object.entries(GAMES[g.id].rules.options || {}).map(([k, o]) => [k, o.default]));
    for (const html of [regoleHTML(g.id), regoleHTML(g.id, { pre: 'f', opzioni })]){
      const link = [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
      assert.ok(link.length > 0, `${g.id}: nessuna fonte`);
      for (const u of link) assert.equal(commerciale(u), null, `${g.id}: ${u}`);
    }
  }
});

// Giochi popolari che non hanno una voce su Wikipedia né su pagat (ricerca del 19/12/2026): la fonte è la pagina che
// descrive le regole, non commerciale (docs/gaming-hub/ricerca/tombole-regionali.md §3.5).
const SENZA_VOCE_LIBERA = new Set(['cavadduzzu']);
test('ogni gioco tiene almeno una fonte libera: Wikipedia o pagat', () => {
  for (const g of conRegole){
    if (SENZA_VOCE_LIBERA.has(g.id)) continue;
    const h = guida(g.id).fonti.map((f) => host(f.url));
    assert.ok(h.some((x) => x.endsWith('wikipedia.org') || x === 'pagat.com'), `${g.id}: ${h.join(', ')}`);
  }
});
