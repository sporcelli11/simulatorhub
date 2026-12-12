// Guardia del tavolo (punto 9 degli appunti di Sergio dell'11/12/2026): seduto in partita ma su un'altra schermata.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creaGuardia, daGuardare, strisciaTavoloHTML } from '../../apps/hub/src/guardia.js';
import { TITOLO, TITOLO_TURNO, VIBRAZIONE } from '../../apps/hub/src/turno.js';
import { menuTavoloHTML } from '../../apps/hub/src/menu-tavolo.js';

function finto(){
  const corpo = { html: '', insertAdjacentHTML(_, h){ this.html = h; } };
  const doc = { title: TITOLO, body: corpo, getElementById: (id) => (id === 'torna-tavolo' && corpo.html ? { remove(){ corpo.html = ''; } } : null) };
  const vibrazioni = [], nav = { vibrate: (ms) => vibrazioni.push(ms) };
  let stato = null, chiusa = 0, link = null;
  const g = creaGuardia({ connetti: ({ onState, onLink }) => { stato = onState; link = onLink; return { close(){ chiusa++; } }; }, tocca: (st) => st.mio, doc, nav, vibra: () => true });
  return { g, doc, corpo, vibrazioni, manda: (st) => stato(st), link: (s) => link(s), chiusa: () => chiusa };
}
const st = (mio, extra = {}) => ({ me: { id: 'a', seat: 0 }, table: { phase: 'partita', code: 'ABCDE' }, mio, ...extra });

test('guardia: la striscia dice «Partita in corso», poi «Tocca a te» con il titolo e una vibrazione sola', () => {
  const f = finto();
  f.g.apri('ABCDE');
  assert.equal(f.g.codice(), 'ABCDE');
  f.manda(st(false));
  assert.match(f.corpo.html, /href="#\/t\/ABCDE"[^>]*><span class="torna-stato">Partita in corso<\/span><span class="torna-vai">Torna al tavolo<\/span>/);
  assert.equal(f.doc.title, TITOLO);
  f.manda(st(true));
  assert.match(f.corpo.html, /class="torna-tavolo tocca"[^>]*><span class="torna-stato">Tocca a te<\/span>/);
  assert.equal(f.doc.title, TITOLO_TURNO);
  f.manda(st(true));
  assert.deepEqual(f.vibrazioni, [VIBRAZIONE], 'una volta sola, sul passaggio del turno');
  f.manda(st(false));
  assert.equal(f.doc.title, TITOLO);
});

test('guardia: sul primo stato non vibra; a partita finita o senza posto si chiude e toglie la striscia', () => {
  const f = finto();
  f.g.apri('ABCDE');
  f.manda(st(true));
  assert.deepEqual(f.vibrazioni, []);
  f.manda({ me: { id: 'a', seat: 0 }, table: { phase: 'fine' } });
  assert.equal(f.corpo.html, ''); assert.equal(f.g.codice(), null); assert.equal(f.chiusa(), 1); assert.equal(f.doc.title, TITOLO);
  const h = finto(); h.g.apri('ABCDE'); h.manda(st(false)); h.link('assente');
  assert.equal(h.g.codice(), null); assert.equal(h.corpo.html, '');
  assert.ok(!daGuardare({ me: null, table: { phase: 'partita' } }));
  assert.ok(!daGuardare({ me: { seat: null }, table: { phase: 'partita' } }));
});

test('guardia: la striscia è un link al tavolo con lo stato per il lettore di schermo', () => {
  assert.match(strisciaTavoloHTML('ABCDE', true), /^<a class="torna-tavolo tocca" id="torna-tavolo" href="#\/t\/ABCDE" role="status">/);
});

test('menu del tavolo: in partita da seduti due uscite, «Vai all’inizio» e «Lascia la partita»; fuori «Lascia il tavolo»', () => {
  const membri = [{ id: 'a', name: 'Anna', seat: 0, capo: true, on: true }, { id: 'b', name: 'Bruno', seat: 1, on: true }];
  const partita = menuTavoloHTML({ code: 'ABCDE', modo: 'telefoni', vibra: false, st: { me: { id: 'b', seat: 1 }, table: { phase: 'partita', game: 'scopa', members: membri } } });
  assert.match(partita, /data-act="inizio"[^>]*>[^]*?<span>Vai all’inizio<\/span>/);
  assert.match(partita, /Il tuo posto resta al tavolo: ti avvisiamo quando arriva il tuo turno\./);
  assert.match(partita, /data-act="lascia-partita"[^>]*>[^]*?<span>Lascia la partita<\/span>/);
  assert.doesNotMatch(partita, /data-act="esci"/);
  const salotto = menuTavoloHTML({ code: 'ABCDE', modo: 'telefoni', vibra: false, st: { me: { id: 'b', seat: null }, table: { phase: 'salotto', game: 'scopa', members: membri } } });
  assert.match(salotto, /data-act="esci"[^>]*>[^]*?<span>Lascia il tavolo<\/span>/);
  assert.doesNotMatch(salotto, /lascia-partita|data-act="inizio"/);
});
