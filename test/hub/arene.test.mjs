// Le arene dei giochi di Natale (apps/hub/src/arene.js, arene.css; docs/gaming-hub/redesign/18-arene.md): solo
// decorazione nascosta al lettore di schermo, una chiave per la mossa e una per il momento grande, solo per i giochi di
// Natale che ne hanno una, CSS che regge le TV.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arena, ARENE, idArena } from '../../apps/hub/src/arene.js';
import { CATALOG } from '../../games/catalog.js';
import tombolaUI from '../../games/tombola/ui.js';
import cucuUI from '../../games/cucu/ui.js';
import cavadduzzuUI from '../../games/cavadduzzu/ui.js';
import setteUI from '../../games/sette-e-mezzo/ui.js';
import mercanteUI from '../../games/mercante-in-rete/ui.js';
import asinoUI from '../../games/asino/ui.js';
import trentunoUI from '../../games/trentuno/ui.js';
import ocaUI from '../../games/oca/ui.js';
import quizUI from '../../games/quiz/ui.js';
import nomiUI from '../../games/nomi-cose-citta/ui.js';
import mimiUI from '../../games/mimi/ui.js';

const ROOT = new URL('../../', import.meta.url);

test('arene: decorazione nascosta, chiavi per la mossa e per il momento grande', () => {
  for (const id of ARENE){
    const ferma = arena(id);
    assert.match(ferma, new RegExp(`^<div class="arena arena-${id}" aria-hidden="true"`));
    assert.equal(idArena(ferma), id);
    assert.doesNotMatch(ferma, /data-act|<button|tabindex/, `${id}: niente da toccare`);
    assert.doesNotMatch(ferma, /anima-una/, `${id}: senza mossa niente si muove`);
    const mossa = arena(id, { mossa: 7 });
    assert.match(mossa, new RegExp(`data-anima="ar-${id}-7"`));
    assert.notEqual(arena(id, { mossa: 8 }), mossa, 'una mossa nuova è un disegno nuovo: l\'oggetto si muove ancora');
    assert.match(arena(id, { grande: 'x' }), /ar-(grande|fuoco|botto)-/, `${id}: il momento grande ha la sua chiave`);
  }
  assert.equal(arena('sconosciuta'), '');
});

test('arene: solo i giochi di Natale ne hanno una, e la chiave viene dalla vista', () => {
  const natale = new Set(CATALOG.filter((g) => g.categoria === 'natale').map((g) => g.id));
  for (const [id, ui] of [['tombola', tombolaUI], ['cucu', cucuUI], ['cavadduzzu', cavadduzzuUI], ['sette-e-mezzo', setteUI], ['mercante-in-rete', mercanteUI], ['asino', asinoUI], ['trentuno', trentunoUI], ['oca', ocaUI], ['quiz', quizUI], ['nomi-cose-citta', nomiUI], ['mimi', mimiUI]]){
    assert.ok(natale.has(id), `${id} è un gioco di Natale`);
    assert.equal(typeof ui.arena, 'function');
  }
  const st = { view: { last: 19, prizes: [{ prize: 'tombola', number: 19, winners: [] }] } };
  assert.match(tombolaUI.arena(st), /ar-salotto-19/);
  assert.match(tombolaUI.arena(st), /ar-grande-salotto-19/, 'alla tombola si apre il sipario');
  const corsa = { view: { uscite: ['D1', 'C2'], phase: 'corsa', vince: null } };
  assert.match(cavadduzzuUI.arena(corsa), /ar-ippodromo-2/);
  assert.doesNotMatch(cavadduzzuUI.arena(corsa), /ar-grande/);
  assert.match(cucuUI.arena({ view: { hand: 2, players: [{ shown: true, card: 'B10' }, { shown: false }], summary: null } }), /ar-camino-2-0/);
  // Sette e mezzo: la lampada a ogni carta, la luce piena solo a fine mano con un sette e mezzo
  const sette = (total, summary) => ({ view: { hand: 3, summary, players: [{ cards: ['D7', 'C10'], total }, { cards: [null], total: null }] } });
  assert.match(setteUI.arena(sette(7.5, null)), /ar-banco-3-3/);
  assert.doesNotMatch(setteUI.arena(sette(7.5, null)), /ar-grande/, 'a mano aperta non si dice niente');
  assert.match(setteUI.arena(sette(7.5, { banco: 0 })), /ar-grande-banco-3/);
  assert.doesNotMatch(setteUI.arena(sette(6, { banco: 0 })), /ar-grande/);
  // Mercante: il martelletto a ogni offerta e a ogni carta estratta, la festa a ogni premio scoperto
  const merc = { view: { phase: 'estrazione', lot: null, auctionLeft: 0, drawn: ['gatto', 'zebra'], prizes: [{ open: true }, { open: false }] } };
  assert.match(mercanteUI.arena(merc), /ar-fiera-e2/);
  assert.match(mercanteUI.arena(merc), /ar-grande-fiera-1/);
  // Asino: la stella quando qualcuno resta senza carte, l'asinello a fine partita
  assert.match(asinoUI.arena({ view: { phase: 'gioco', safe: [2], asino: null } }), /ar-stalla-1/);
  assert.match(asinoUI.arena({ view: { phase: 'over', safe: [2, 0], asino: { seat: 1 } } }), /ar-grande-stalla-1/);
  // Trentuno: il fiasco trema alla bussata, il tappo salta al trentuno
  assert.match(trentunoUI.arena({ view: { hand: 4, knocker: 1, summary: null } }), /ar-osteria-4/);
  assert.match(trentunoUI.arena({ view: { hand: 4, knocker: null, summary: { hand: 4, motivo: 'trentuno' } } }), /ar-botto-4/);
  assert.doesNotMatch(trentunoUI.arena({ view: { hand: 4, knocker: 1, summary: { hand: 4, motivo: 'bussata' } } }), /ar-botto/);
  // Oca, Quiz, Nomi cose città, Mimi
  assert.match(ocaUI.arena({ view: { last: { n: 5 }, arrivato: null } }), /ar-cortile-5/);
  assert.match(ocaUI.arena({ view: { last: { n: 9 }, arrivato: 0 } }), /ar-grande-cortile-0/);
  assert.match(quizUI.arena({ view: { phase: 'domanda', numero: 2, risposto: [true, false] } }), /ar-studio-2-1/);
  assert.match(quizUI.arena({ view: { phase: 'over', numero: 10, risposto: [true, true] } }), /ar-grande-studio-fine/);
  assert.match(nomiUI.arena({ view: { manche: 2, primo: null } }), /ar-lavagna-2/);
  assert.match(nomiUI.arena({ view: { manche: 2, primo: 1 } }), /ar-grande-lavagna-2/);
  assert.match(mimiUI.arena({ view: { phase: 'mima', turno: 3 } }), /ar-albero-3/);
  assert.match(mimiUI.arena({ view: { phase: 'over', turno: 8 } }), /ar-grande-albero-fine/);
});

test('arene: CSS per le TV (niente nesting, :has, color-mix) e niente animazioni infinite', () => {
  const css = readFileSync(new URL('apps/hub/src/arene.css', ROOT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /:has\(|color-mix\(|\binfinite\b/);
  assert.doesNotMatch(css, /\{[^{}]*\{[^{}]*\}[^{}]*&/, 'niente CSS annidato');
  assert.match(css, /prefers-reduced-motion/);
});
