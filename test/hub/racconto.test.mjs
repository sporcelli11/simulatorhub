// Desco che si racconta (22/12/2026): l'Inizio e la guida dicono solo cose vere, mostrano schermate che esistono e
// chiamano i pulsanti con il nome che hanno nell'app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { menuScreen } from '../../apps/hub/src/menu.js';
import { motivi, scenaFamiglia, passiHTML, percheHTML, modiHTML } from '../../apps/hub/src/racconto.js';
import { guidaHTML, CAPITOLI_GUIDA } from '../../apps/hub/src/guida.js';
import { giocabili } from '../../games/catalog.js';

const qui = (x) => new URL(`../../${x}`, import.meta.url);
const tutto = [scenaFamiglia({ feste: true }), passiHTML(), percheHTML(), modiHTML(), guidaHTML()].join('');

test('le schermate: ci sono tutte, sono leggere e nessuna avanza', () => {
  const usate = new Set([...tutto.matchAll(/\/racconto\/([a-z-]+)\.webp/g)].map((m) => m[1]));
  for (const n of usate) assert.ok(existsSync(qui(`apps/public/racconto/${n}.webp`)), n);
  const file = readdirSync(qui('apps/public/racconto')).map((f) => f.replace('.webp', ''));
  assert.deepEqual(file.filter((f) => !usate.has(f)), [], 'file che nessuno usa');
  const peso = file.reduce((t, f) => t + readFileSync(qui(`apps/public/racconto/${f}.webp`)).length, 0);
  assert.ok(peso < 320000, `${Math.round(peso / 1024)} KB in tutto`);
});

test('ogni telefono ha la schermata di chi lo tiene: tre telefoni, tre schermate diverse', () => {
  const passo3 = passiHTML().split('<li').at(-1);
  assert.deepEqual([...passo3.matchAll(/racconto\/tel-([a-z]+)/g)].map((m) => m[1]), ['nonna', 'marco', 'giulia']);
});

test('i motivi: i numeri sono quelli del catalogo, niente promesse', () => {
  const m = motivi().map((x) => x.join(' ')).join(' · '), g = giocabili();
  assert.match(m, new RegExp(`${g.length} giochi`));
  const max = Math.max(...g.flatMap((x) => (x.giocatori.match(/\d+/g) || []).map(Number)));
  assert.match(m, new RegExp(`Fino a ${max} persone`));
  // la frase dice in quali giochi: devono essere proprio quelli
  assert.deepEqual(g.filter((x) => new RegExp(`\\b${max}\\b`).test(x.giocatori)).map((x) => x.id).sort(), ['quiz', 'tombola']);
  assert.ok(!/gratis|per sempre|pubblicità|acquist/i.test(tutto.replace(/<[^>]+>/g, ' ')));
});

test('si parte dal telefono: nessun testo dice che ogni TV ha un browser', () => {
  assert.match(passiHTML(), /<b>Scegli un gioco sul telefono<\/b>/);
  assert.match(passiHTML(), /trasmetti\. Oppure apri desco\.games\/tv/);
  assert.match(guidaHTML(), /La TV non ha il browser e non riceve la trasmissione/);
});

test('la guida: sei capitoli con l\'indirizzo loro, e i pulsanti si chiamano come nell\'app', () => {
  const h = guidaHTML();
  for (const c of CAPITOLI_GUIDA){ assert.ok(h.includes(`id="guida-${c}"`), c); assert.ok(h.includes(`href="#/come/${c}"`), `${c} nell'indice`); }
  const dir = 'apps/hub/src/', altri = readdirSync(qui(dir)).filter((f) => f.endsWith('.js') && !['guida.js', 'racconto.js'].includes(f)).map((f) => readFileSync(qui(dir + f), 'utf8')).join('\n');
  const nomi = new Set([...h.replace(/<[^>]+>/g, ' ').matchAll(/«([^»]+)»/g)].map((m) => m[1]));
  assert.ok(nomi.size >= 10);
  for (const n of nomi) assert.ok(altri.includes(n), `«${n}» non è scritto in nessuna schermata`);
});

test('la guida è sempre a un tocco: tondo in alto, menu del computer, fondo della pagina', () => {
  const tel = menuScreen({ view: 'inizio' }).html;
  assert.match(tel, /href="#\/come" aria-label="Guida"/);
  assert.match(tel, /<footer[\s\S]*href="#\/come" data-nav>Guida</);
  assert.match(menuScreen({ view: 'inizio' }, { largo: true }).html, /href="#\/come"/);
});
