// Giochi in pausa dalla console (backoffice, fase 3): il tavolo rifiuta di sceglierli e di cominciarne una partita;
// una partita già in corso continua. Il catalogo dell'hub applica i cambi e li toglie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, IN_PAUSA } from '../../services/table/src/table.js';
import { GAMES } from '../../games/index.js';
import { applicaImpostazioni, giochiDi, giocabili, gameInfo, originaleDi } from '../../games/catalog.js';
import { conIntestazioni, json } from '../../services/api/src/http.js';

const online = new Set(['p1']);
async function tavoloConUno(){
  const t = createTable('ABCDE');
  const att = { role: 'p', id: 'p1' };
  const r = await handle(t, att, { t: 'ciao', name: 'Anna', key: 'a'.repeat(32) }, { games: GAMES, online });
  assert.ok(r.ok, JSON.stringify(r));
  return { t, att };
}

test('tavolo: un gioco in pausa non si sceglie e non parte; gli altri sì', async () => {
  const { t, att } = await tavoloConUno();
  const pausa = new Set(['briscola']);
  const no = await handle(t, att, { t: 'gioco', game: 'briscola' }, { games: GAMES, online, pausa });
  assert.equal(no.error, 'pausa'); assert.equal(no.msg, IN_PAUSA);
  assert.ok((await handle(t, att, { t: 'gioco', game: 'scopa' }, { games: GAMES, online, pausa })).ok);
  // scelto prima della pausa: il via si rifiuta
  const v = await handle(t, att, { t: 'via' }, { games: GAMES, online, pausa: new Set(['scopa']) });
  assert.equal(v.error, 'pausa');
  assert.notEqual(t.phase, 'partita');
});

test('tavolo: una partita cominciata prima della pausa continua (le mosse non guardano la pausa)', async () => {
  const { t, att } = await tavoloConUno();
  assert.ok((await handle(t, att, { t: 'gioco', game: 'briscola' }, { games: GAMES, online })).ok);
  assert.ok((await handle(t, att, { t: 'bot' }, { games: GAMES, online })).ok);
  await handle(t, att, { t: 'via' }, { games: GAMES, online: new Set() });
  assert.equal(t.phase, 'partita');
  const r = await handle(t, att, { t: 'reazione', r: 'x' }, { games: GAMES, online, pausa: new Set(['briscola']) });
  assert.notEqual(r.error, 'pausa');
  assert.equal(t.phase, 'partita');
});

test('catalogo dell’hub: nascosto e in pausa spariscono dagli scaffali, nome, frase, ordine ed etichetta si applicano e tornano', () => {
  try {
    applicaImpostazioni({ scopa: { stato: 'pausa' }, burraco: { stato: 'nascosto' }, briscola: { nome: 'Briscolone', frase: 'Una frase nuova.', ordine: 50, etichetta: 'nuovo' } });
    const classici = giochiDi('classici').map((g) => g.id);
    assert.ok(!classici.includes('scopa') && !classici.includes('burraco'));
    assert.ok(!giocabili().some((g) => g.id === 'scopa'));
    assert.equal(gameInfo('scopa').pausa, true, 'chi ha un link lo trova ancora');
    const b = gameInfo('briscola');
    assert.deepEqual([b.name, b.tagline, b.ordine, b.etichetta], ['Briscolone', 'Una frase nuova.', 50, 'nuovo']);
    assert.notEqual(classici[0], 'briscola', 'ordine 50: non è più il primo');
    // valori storti restano quelli del codice
    applicaImpostazioni({ briscola: { nome: '<b>x</b>', ordine: 'tanti', etichetta: 'gratis' } });
    assert.equal(gameInfo('briscola').name, originaleDi('briscola').name);
    assert.equal(gameInfo('briscola').etichetta, null);
  } finally { applicaImpostazioni({}); }
  assert.equal(giochiDi('classici')[0].id, 'briscola');
  assert.ok(giochiDi('classici').some((g) => g.id === 'scopa'));
});

test('intestazioni: una risposta pubblica tiene la sua cache, le altre no-store; con un cookie mai pubblica', () => {
  assert.equal(conIntestazioni(json({}, 200, { 'cache-control': 'public, max-age=60' })).headers.get('cache-control'), 'public, max-age=60');
  assert.equal(conIntestazioni(json({})).headers.get('cache-control'), 'no-store');
  assert.equal(conIntestazioni(json({}, 200, { 'cache-control': 'public, max-age=60', 'set-cookie': 'a=b' })).headers.get('cache-control'), 'no-store');
});
