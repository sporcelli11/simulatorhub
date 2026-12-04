// Prove del tavolo sul telefono prima della partita (PL-A, 08 S10-S14): passi secondo il modo, «Collega la TV» che si
// chiude con table.tv, il secondo gioco senza passi, quanti mancano in parole, regole in una riga sopra «Dai il via».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../../games/index.js';
import { gameInfo } from '../../games/catalog.js';

globalThis.location ??= { host: 'tavolata.example', origin: 'https://tavolata.example', pathname: '/' };
const { lobbyHTML, mancano } = await import('../../apps/hub/src/salotto.js');

const r = { code: 'ABCDE' };
const persona = (id, name, capo = false) => ({ id, name, capo, on: true, seat: null, bot: null });
function stato({ game = 'briscola', tv = 0, played = 0, n = 2, me = 'g1' } = {}){
  const members = [persona('g1', 'Anna', true), persona('g2', 'Bruno'), persona('g3', 'Carla'), persona('g4', 'Dario')].slice(0, n);
  return { table: { code: r.code, game, phase: 'salotto', played, tv, options: {}, members }, me: members.find((m) => m.id === me) };
}
const salotto = (opts, modo) => lobbyHTML(r, stato(opts), gameInfo(opts.game || 'briscola'), { modo });
const conta = (html, re) => (html.match(re) || []).length;

test('con la TV (S10, S11): «Collega la TV» una volta, poi «TV collegata»; per invitare solo il link', () => {
  const html = salotto({ tv: 0 }, 'tv');
  assert.equal(conta(html, /data-act="cast"/g), 1, 'la TV compare una volta sola (R1)');
  assert.ok(!/tel-tv/.test(html), 'niente pulsante TV nella testata (R1)');
  assert.ok(!/invita-qr/.test(html), 'codice e QR stanno sulla TV');
  assert.match(html, /data-act="condividi"/);
  assert.equal(conta(html, /ABCDE/g), 2, 'il codice: piccolo nella testata e nel link da condividere (R4)');
  const dopo = salotto({ tv: 1 }, 'tv');
  assert.ok(!/data-act="cast"/.test(dopo), 'con la TV collegata il passo si chiude');
  assert.match(dopo, /class="passo fatto"[^>]*><h3>TV collegata</);
});

test('con i telefoni (S11): niente TV; codice grande, QR e link insieme', () => {
  const html = salotto({}, 'telefoni');
  assert.ok(!/data-act="cast"/.test(html));
  assert.match(html, /invita-qr/);
  assert.match(html, /class="invita-codice"><b>ABCDE<\/b>/);
  assert.match(html, /data-act="condividi"/);
});

test('il secondo gioco salta la preparazione (S14)', () => {
  const tv = salotto({ tv: 1, played: 1, n: 4 }, 'tv');
  assert.ok(!/<ol class="passi-tavolo">/.test(tv), 'niente passi');
  assert.match(tv, /✓ TV collegata · 4 al tavolo · <button[^>]*data-act="condividi"[^>]*>Invita</);
  const tel = salotto({ played: 2, n: 3 }, 'telefoni');
  assert.match(tel, /class="riassunto-tavolo"[^>]*>3 al tavolo · /);
  const senzaTv = salotto({ tv: 0, played: 1 }, 'tv');
  assert.match(senzaTv, /data-act="cast"/, 'se la TV non c\'è più, il passo torna');
});

test('chi manca in parole (S12) e regole in una riga sopra «Dai il via» (S13)', () => {
  const rb = GAMES.briscola.rules, rs = GAMES.scopone.rules;
  assert.equal(mancano(rb, 1), 'Serve ancora 1 giocatore');
  assert.equal(mancano(rb, 2), '');
  assert.equal(mancano(rs, 2), 'Servono ancora 2 giocatori');
  assert.match(mancano(rb, 5), /^Siete troppi: si gioca/);
  const solo = salotto({ n: 1 }, 'tv');
  assert.match(solo, /data-act="via" disabled aria-describedby="via-perche"/);
  assert.match(solo, /id="via-perche">Serve ancora 1 giocatore</);
  assert.match(solo, /data-act="bot"/, '«Aggiungi il computer» dove il gioco lo ha');
  const scopa = salotto({ game: 'scopa' }, 'telefoni');
  const iRegole = scopa.indexOf('Regole: classiche · Cambia'), iVia = scopa.indexOf('data-act="via"');
  assert.ok(iRegole > 0 && iRegole < iVia, '«Regole: classiche · Cambia» sopra «Dai il via»');
  assert.ok(!/data-act="bot"/.test(salotto({ game: 'tombola' }, 'telefoni')), 'Tombola: niente computer');
});

test('ospite: il gioco, chi c\'è, le regole in una riga; niente via, niente TV', () => {
  const html = salotto({ me: 'g2', tv: 0 }, 'tv');
  assert.ok(!/data-act="via"/.test(html));
  assert.ok(!/data-act="cast"/.test(html));
  assert.ok(!/data-act="bot"/.test(html));
  assert.match(html, /Pronti: il via lo dà Anna/);
  assert.match(html, /Regole: <b>classiche<\/b>/);
  assert.match(html, /data-act="menu-tavolo"/);
});
