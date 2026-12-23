// G14 «Poi» · Descoin e classifiche nel telefono (apps/hub/src/premi.js): con gli account spenti non si vede niente; con
// l'account si mostra solo quello che scrive il server. Niente parole da gioco d'azzardo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { riquadroCamminoHTML, descoinFineHTML, schermoPremi, _imposta, GIOCHI_CLASSIFICA } from '../../apps/hub/src/premi.js';
import { camminoHTML } from '../../apps/hub/src/cammino.js';

const reteVietata = () => { globalThis.fetch = () => { throw new Error('niente rete nelle prove'); }; };
const fine = { table: { code: 'ABCDE', played: 1, game: 'scopa', phase: 'fine' }, me: { id: 'g1', seat: 0 } };
const progressi = { xp: 160, livello: { livello: 2, dentro: 60, serve: 150 }, descoin: 590, traguardi: [], movimenti: [],
  ultimaPartita: { gioco: 'scopa', finita: new Date().toISOString(), descoin: 90, traguardi: ['prima-partita'] } };

test('account spenti: niente riquadro, niente riga a fine partita, le classifiche «arrivano con l’account»', () => {
  reteVietata();
  _imposta({ account: 'spenti' });
  assert.equal(riquadroCamminoHTML(), '');
  assert.equal(descoinFineHTML(fine), '');
  assert.match(schermoPremi({ view: 'classifiche' }).html, /Per vedere le classifiche serve un account\./);
  // il cammino resta quello del telefono
  assert.match(camminoHTML({ xp: 0, partite: 0, vinte: 0, giochi: {}, traguardi: [] }, riquadroCamminoHTML()), /restano su questo telefono/);
});

test('account accesi, non entrato: l’invito; entrato: Descoin e livello del server, link alle classifiche', () => {
  reteVietata();
  _imposta({ account: 'accesi', progressi: 'fuori' });
  assert.match(riquadroCamminoHTML(), /Con l’account ricevi Descoin/);
  _imposta({ account: 'accesi', progressi });
  const h = riquadroCamminoHTML();
  assert.match(h, /<b>590<\/b> Descoin/);
  assert.match(h, /Livello 2 con l’account/);
  assert.match(h, /href="#\/classifiche"/);
  assert.match(h, /Bottega: in arrivo/);
});

test('fine partita: «Hai ricevuto N Descoin» quando il server ha scritto la partita', () => {
  _imposta({ account: 'accesi', progressi });
  globalThis.setTimeout = ((orig) => (fn, ms) => orig(() => {}, 0))(globalThis.setTimeout);   // nessuna richiesta vera
  assert.equal(descoinFineHTML(fine), '', 'la prima volta si chiede al server, poco dopo');
  assert.match(descoinFineHTML(fine), /Hai ricevuto <b>90<\/b> Descoin/);
  assert.equal(descoinFineHTML({ ...fine, table: { ...fine.table, game: 'briscola', played: 2 } }), '');
  assert.equal(descoinFineHTML({ ...fine, table: { ...fine.table, game: 'briscola' } }), '', 'altro gioco: non è questa partita');
});

test('classifiche: gioco e periodo, ospiti segnati, niente parole da gioco d’azzardo', () => {
  reteVietata();
  _imposta({ account: 'accesi', classifiche: { 'scopa:mese': { gioco: 'scopa', periodo: 'mese', minimo: 10, righe: [
    { posto: 1, nome: 'Nonna <b>', animale: 'gatto', ospite: true, partite: 12, vinte: 9 }, { posto: 2, nome: 'Anna', animale: null, ospite: false, partite: 10, vinte: 4 }] } } });
  const { key, html } = schermoPremi({ view: 'classifiche', id: 'scopa', periodo: 'mese' });
  assert.equal(key, 'menu:classifiche:scopa:mese:tutti');
  assert.match(html, /Nonna &lt;b&gt;/);
  assert.match(html, /<b>9<\/b> su 12/);
  assert.match(html, /aria-current="page">Scopa</);
  assert.match(html, /aria-current="page">Mese</);
  assert.equal((html.match(/class="nota">ospite/g) || []).length, 1);
  _imposta({ account: 'accesi', classifiche: { 'briscola:settimana': { minimo: 10, righe: [] } } });
  assert.match(schermoPremi({ view: 'classifiche', id: 'niente' }).html, /almeno 10 partite/);
  for (const t of [html, riquadroCamminoHTML()]) assert.doesNotMatch(t, /soldi|scommess|vincit|guadagn|vinci /i);
  assert.ok(GIOCHI_CLASSIFICA.includes('briscola'));
});

test('classifica degli amici solo da entrati; sfida del giorno nel riquadro e #/sfida', () => {
  reteVietata();
  _imposta({ account: 'accesi', progressi: { ...progressi, sfida: { gioco: 'briscola', fatta: false } }, classifiche: {
    'amici:scopa:settimana': { minimo: 1, righe: [{ posto: 1, nome: 'Anna', animale: null, ospite: false, partite: 2, vinte: 2, io: true }] },
    sfida: { giorno: '2026-12-09', gioco: 'briscola', righe: [{ posto: 1, nome: 'Bea', animale: 'gatto', esito: 'vinto', punti: 71 }] } } });
  const a = schermoPremi({ view: 'classifiche', id: 'scopa', periodo: 'settimana', chi: 'amici' });
  assert.equal(a.key, 'menu:classifiche:scopa:settimana:amici');
  assert.match(a.html, /aria-current="page">Amici</);
  assert.match(a.html, /<li class="io">/);
  assert.match(a.html, /negli ultimi 90 giorni/);
  assert.match(riquadroCamminoHTML(), /Sfida del giorno: Briscola/);
  const s = schermoPremi({ view: 'sfida' }).html;
  assert.match(s, /Bea/);
  assert.match(s, /vinta · <b>71<\/b>/);
  _imposta({ account: 'accesi', progressi: { ...progressi, sfida: { gioco: 'briscola', fatta: true, esito: 'perso' } } });
  assert.match(riquadroCamminoHTML(), /Sfida di oggi: persa/);
  // fuori: niente «Amici» e l'invito porta ad «Accedi» (G27)
  _imposta({ account: 'accesi', progressi: 'fuori', classifiche: { 'scopa:settimana': { minimo: 10, righe: [] } } });
  assert.doesNotMatch(schermoPremi({ view: 'classifiche', id: 'scopa' }).html, />Amici</);
  assert.match(riquadroCamminoHTML(), /href="#\/accedi"[^>]*>[\s\S]*Accedi<\/a>/);
});
