// Prove dei tavoli aperti a tutti sulle pagine di Desco (docs/gaming-hub/stanze-pubbliche.md): l'elenco, il collegamento
// con la Sala, «Con chi è su Desco», «Chi può entrare», «Persone al tavolo», i nomi. Il server: test/table/aperti.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameInfo } from '../../games/catalog.js';

globalThis.location ??= { host: 'desco.example', origin: 'https://desco.example', pathname: '/' };
const A = await import('../../apps/hub/src/aperti.js');
const { lobbyHTML, sieditiHTML } = await import('../../apps/hub/src/salotto.js');
const { personeHTML, cambiaGiocoHTML } = await import('../../apps/hub/src/menu-tavolo.js');
const { nomiAperti } = await import('../../apps/hub/src/parole-tavolo.js');
const { modiDi } = await import('../../apps/hub/src/menu.js');

const tavolo = (x = {}) => ({ codice: 'ABCDE', gioco: 'briscola', persone: 1, computer: 1, liberi: 1, gioca: true, ...x });
class Finto { static nati = []; constructor(u){ this.u = u; this.mandati = []; Finto.nati.push(this); } send(x){ this.mandati.push(x); } close(){ this.chiuso = true; } arriva(m){ this.onmessage({ data: JSON.stringify(m) }); } }
function pagina({ prova = false } = {}){
  Finto.nati = []; let attivo = true, cambi = 0;
  const doc = { visibilityState: 'visible', addEventListener(_, f){ this.f = f; } };
  const a = A.creaAperti({ attivo: () => attivo, suCambio: () => cambi++, prova: () => prova, doc, Socket: Finto, indirizzo: 'https://desco.example' });
  return { a, doc, spegni(){ attivo = false; a.aggiorna(); }, get cambi(){ return cambi; }, get ws(){ return Finto.nati.at(-1); } };
}

test('senza tavoli non si vede niente: né la sezione né uno zero', () => { const p = pagina(); p.a.aggiorna(); p.ws.arriva({ t: 'aperti', tavoli: [] }); assert.equal(A.apertiHTML(), ''); assert.equal(p.cambi, 0); p.spegni(); });

test('l’elenco arriva, si ridisegna solo se cambia, e la pagina di un gioco mostra i suoi', () => {
  const p = pagina(); p.a.aggiorna(); p.a.aggiorna();
  assert.equal(Finto.nati.length, 1, 'un collegamento solo'); assert.equal(p.ws.u, 'wss://desco.example/api/aperti');
  const m = { t: 'aperti', tavoli: [tavolo(), tavolo({ codice: 'FGHJK', gioco: 'scacchi', computer: 0, gioca: false })] };
  p.ws.arriva(m); p.ws.arriva(m); assert.equal(p.cambi, 1);
  assert.equal((A.apertiHTML().match(/data-act="siediti-aperto"/g) || []).length, 2);
  assert.match(A.apertiHTML('scacchi'), /Una persona aspetta/); assert.ok(!A.apertiHTML('scacchi').includes('Briscola'));
  assert.equal(A.apertiHTML('dama'), '');
  p.spegni(); assert.ok(p.ws.chiuso); assert.equal(A.apertiHTML(), '', 'lasciata la pagina l’elenco vecchio si butta');
});

test('un browser guidato da un programma vede solo i tavoli di prova', () => { const p = pagina({ prova: true }); p.a.aggiorna(); assert.ok(p.ws.u.endsWith('?prova=1')); p.spegni(); });

test('la pagina non si fida di un elenco strano', () => {
  assert.deepEqual(A.leggiElenco({ tavoli: [tavolo(), tavolo({ codice: '<b>' }), tavolo({ gioco: 'mimi' }), tavolo({ liberi: 0 }), tavolo({ persone: 0 }), null] }).map((t) => t.codice), ['ABCDE']);
  assert.deepEqual(A.leggiElenco(null), []);
});

test('si vedono sull’Inizio, in «Scegli il gioco» e nella pagina del gioco; mai al tavolo o sulla TV', () => {
  for (const view of ['inizio', 'gioca', 'gioco']) assert.ok(A.mostraAperti({ page: 'menu', view }));
  for (const r of [{ page: 'telefono' }, { page: 'tv' }, { page: 'menu', view: 'come' }, null]) assert.ok(!A.mostraAperti(r));
});

test('le parole contano le persone vere, mai i computer', () => {
  assert.equal(A.statoAperto(tavolo()), 'Una persona gioca contro il computer');
  assert.equal(A.statoAperto(tavolo({ persone: 2, liberi: 2 })), '2 persone stanno giocando');
  assert.equal(A.statoAperto(tavolo({ persone: 3, gioca: false })), '3 persone aspettano');
  assert.equal(A.postiAperto(2), '2 posti liberi');
});

test('«Con chi è su Desco» c’è solo nei giochi che si aprono a tutti', () => {
  const c = (g) => JSON.stringify(modiDi(g)).includes('"aperto"');
  assert.ok(c('briscola')); for (const g of ['mimi', 'sette-e-mezzo', 'tombola', 'burraco']) assert.ok(!c(g), g);
});

const persona = (id, name, x = {}) => ({ id, name, capo: false, on: true, seat: null, bot: null, animale: 'volpe', ...x });
function stato({ game = 'briscola', me = 'g1', aperto = false, anonimo = aperto, phase = 'salotto', members } = {}){
  members ??= [persona('g1', 'Volpe', { capo: true }), persona('g2', 'Volpe 2')];
  return { table: { code: 'ABCDE', game, phase, played: 0, tv: 0, options: {}, members, aperto, anonimo, siApre: A.siApre(game) }, me: members.find((m) => m.id === me) };
}
const sala = (o) => lobbyHTML({ code: 'ABCDE' }, stato(o), gameInfo(o?.game || 'briscola'), { modo: 'telefoni', contro: 'amici' });

test('«Chi può entrare»: privato finché il capotavola non sceglie «Tutti», e lo sceglie solo lui', () => {
  assert.match(sala(), /aria-checked="true"[^>]*>\s*(<[^>]+>)*Solo chi inviti/); assert.match(sala({ aperto: true }), /aria-checked="true"[^>]*>\s*(<[^>]+>)*Tutti/);
  assert.ok(!sala({ me: 'g2' }).includes('Solo chi inviti')); assert.ok(!sala({ game: 'burraco' }).includes('Solo chi inviti'));
});

test('«Persone al tavolo»: il capotavola toglie e segnala, gli altri segnalano, nessuno se stesso né un computer', () => {
  const members = [persona('g1', 'Volpe', { capo: true }), persona('g2', 'Gufo'), persona('b1', 'Computer', { bot: 'normale' })];
  const capo = personeHTML(stato({ aperto: true, phase: 'partita', members })), altro = personeHTML(stato({ aperto: true, phase: 'partita', members, me: 'g2' }));
  assert.equal((capo.match(/data-act="togli"/g) || []).length, 1); assert.equal((capo.match(/data-act="segnala"/g) || []).length, 1);
  assert.equal((altro.match(/data-act="togli"/g) || []).length, 0); assert.match(altro, /data-act="segnala"[^>]*data-id="g1"|data-id="g1"[^>]*data-act="segnala"/);
  assert.ok(!capo.includes('b1')); assert.equal(personeHTML(stato()), '', 'a un tavolo privato non cambia niente');
});

test('chi apre il link di un tavolo aperto si siede con l’animale, senza un campo per il nome', () => {
  const h = sieditiHTML({ code: 'ABCDE' }, { ...stato({ aperto: true }), me: null }, gameInfo('briscola'), { animale: 'koala' });
  assert.match(h, /data-act="siediti-animale"/); assert.ok(!/<input/.test(h));
});

test('i nomi sono quelli degli animali; il numero resta', () => {
  const st = nomiAperti(stato({ aperto: true, members: [persona('g1', 'Volpe', { capo: true }), persona('g2', 'Volpe 2')] }));
  assert.deepEqual(st.table.members.map((m) => m.name), ['Volpe', 'Volpe 2']);
});

test('da un tavolo aperto si passa solo a giochi che si aprono a tutti', () => {
  const h = cambiaGiocoHTML({ st: stato({ aperto: true }) }); assert.ok(h.includes('data-id="dama"') || h.includes('Dama')); assert.ok(!h.includes('Tombola'));
});
