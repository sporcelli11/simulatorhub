// Statistiche del lancio (docs/piattaforma/11-statistiche.md): numeri complessivi in Workers Analytics Engine, senza
// dati personali. Qui: la pulizia della campagna, il punto scritto, i link brevi delle bio, le visite, i tavoli e le
// partite contate dal tavolo, e che niente di tutto questo arrivi ai telefoni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { conta, campagnaDa, testoCampagna, arrivoDa, EVENTI } from '../../services/api/src/statistiche.js';
import worker, { Table, INDIRIZZI_BREVI } from '../../services/signal/src/worker.js';
import { eventiStatistiche } from '../../services/table/src/durable.js';
import { createTable, stateFor } from '../../services/table/src/table.js';
import { GAMES } from '../../games/index.js';

/** Un dataset finto di Analytics Engine: tiene i punti scritti. */
function datasetFinto(){
  const punti = [];
  return { punti, writeDataPoint(p){ punti.push(structuredClone(p)); } };
}

test('campagnaDa: nomi utm o brevi; fonti e mezzi da elenchi chiusi; nomi solo con lettere, cifre, - e _', () => {
  assert.deepEqual(campagnaDa('utm_source=Instagram&utm_medium=storia&utm_campaign=lancio&utm_content=post-1'),
    { fonte: 'instagram', mezzo: 'storia', campagna: 'lancio', contenuto: 'post-1', primo: false });
  assert.deepEqual(campagnaDa(new URLSearchParams('s=tiktok&m=bio&c=profilo&p=1')), { fonte: 'tiktok', mezzo: 'bio', campagna: 'profilo', contenuto: '', primo: true });
  assert.equal(campagnaDa('s=sitoqualsiasi').fonte, 'altro', 'una fonte fuori elenco si conta come «altro», senza il suo nome');
  assert.equal(campagnaDa('m=boh').mezzo, 'altro');
  assert.equal(campagnaDa('c=anna.rossi@esempio.it').campagna, '', 'un’email in un link non arriva nelle statistiche');
  assert.equal(campagnaDa('c=Mario Rossi').campagna, '');
  assert.equal(campagnaDa(`c=${'a'.repeat(30)}`).campagna, '', 'al massimo 24 caratteri');
  const vuota = { fonte: '', mezzo: '', campagna: '', contenuto: '', primo: false };
  assert.deepEqual(campagnaDa(undefined), vuota);
  assert.deepEqual(campagnaDa(42), vuota);
  assert.equal(testoCampagna(campagnaDa('utm_source=instagram&utm_campaign=lancio')), 's=instagram&c=lancio');
  assert.equal(testoCampagna({ primo: true }), 'p=1', 'il primo tavolo della pagina anche senza campagna');
  assert.equal(testoCampagna({}), '');
  assert.equal(arrivoDa('invito'), 'invito'); assert.equal(arrivoDa('<x>'), '');
});

test('conta: un punto con l’evento, la campagna, il gioco, il modo e i numeri; niente senza binding o con un evento ignoto', () => {
  const ds = datasetFinto();
  assert.equal(conta({}, 'visita'), false, 'sviluppo e prove: niente binding, niente punti');
  assert.equal(conta(undefined, 'visita'), false);
  assert.equal(conta({ STATISTICHE: ds }, 'clic-segreto'), false);
  assert.equal(conta({ STATISTICHE: ds }, 'partita', { campagna: campagnaDa('s=instagram&c=lancio'), gioco: 'scopa', modo: 'tv', umani: 3, computer: 1, account: true }), true);
  assert.deepEqual(ds.punti, [{ indexes: ['partita'], blobs: ['partita', 'instagram', '', 'lancio', '', 'scopa', 'tv', ''], doubles: [1, 3, 1, 1, 0, 0] }]);
  conta({ STATISTICHE: ds }, 'tavolo', { gioco: 'Nome Persona', umani: -4, computer: 'tanti' });
  assert.deepEqual(ds.punti[1].blobs.slice(5), ['', '', ''], 'un testo libero storto resta fuori');
  assert.deepEqual(ds.punti[1].doubles, [1, 0, 0, 0, 0, 0]);
  const rotto = { STATISTICHE: { writeDataPoint(){ throw new Error('pieno'); } } };
  assert.equal(conta(rotto, 'visita'), false, 'non lancia mai');
  assert.deepEqual(EVENTI, ['visita', 'tavolo', 'partita', 'fine', 'registrazione', 'conferma']);
});

test('Worker: i link brevi delle bio portano alla pagina d’inizio con la campagna, sul dominio', async () => {
  assert.deepEqual(Object.keys(INDIRIZZI_BREVI), ['/ig', '/tt', '/fb', '/yt', '/wa']);
  const env = { INDIRIZZO_PUBBLICO: 'https://desco.games', ASSETS: { fetch: async () => new Response('pagina') } };
  const r = await worker.fetch(new Request('https://simulatorhub.esempio.workers.dev/ig'), env);
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), 'https://desco.games/?utm_source=instagram&utm_medium=bio&utm_campaign=profilo');
  const tt = await worker.fetch(new Request('https://sito.example/TT/'), { ASSETS: env.ASSETS });
  assert.equal(tt.headers.get('location'), 'https://sito.example/?utm_source=tiktok&utm_medium=bio&utm_campaign=profilo', 'senza dominio pubblico resta sullo stesso indirizzo');
  assert.equal((await worker.fetch(new Request('https://sito.example/ig', { method: 'POST' }), env)).status !== 302, true);
  assert.equal(await (await worker.fetch(new Request('https://sito.example/igloo'), env)).text(), 'pagina', 'gli altri percorsi sono pagine come prima');
  const wa = await worker.fetch(new Request('https://desco.games/wa'), env);
  assert.equal(wa.headers.get('location'), 'https://desco.games/?utm_source=whatsapp&utm_medium=messaggio&utm_campaign=passaparola');
  for (const q of Object.values(INDIRIZZI_BREVI)){
    const c = campagnaDa(q);
    assert.ok(c.fonte && c.fonte !== 'altro' && c.mezzo && c.mezzo !== 'altro' && c.campagna, `${q}: valori che le statistiche tengono`);
  }
});

test('Worker: /api/stato?v=1 conta una visita con la campagna; senza v=1 (pagina ricaricata) no', async () => {
  const ds = datasetFinto();
  const env = { STATISTICHE: ds, APP_ENV: 'prova', ASSETS: { fetch: async () => new Response('pagina') } };
  await worker.fetch(new Request('https://sito.example/api/stato?v=1&a=campagna&s=instagram&m=storia&c=lancio'), env);
  await worker.fetch(new Request('https://sito.example/api/stato?v=1&a=invito'), env);
  await worker.fetch(new Request('https://sito.example/api/stato'), env);
  assert.deepEqual(ds.punti.map((p) => p.blobs), [
    ['visita', 'instagram', 'storia', 'lancio', '', '', 'campagna', ''],
    ['visita', '', '', '', '', '', 'invito', ''],
  ]);
});

test('Worker POST /api/tavoli: conta il tavolo e passa la campagna al tavolo solo con l’intestazione che scrive lui', async () => {
  const ds = datasetFinto(), create = [];
  const TABLES = { idFromName: (n) => n, get: (id) => ({ fetch: async (req) => { create.push(Object.fromEntries(req.headers)); return new Response(JSON.stringify({ code: id }), { status: 201 }); } }) };
  const env = { TABLES, STATISTICHE: ds, ASSETS: { fetch: async () => new Response('pagina') } };
  const post = (body, headers = {}) => worker.fetch(new Request('https://sito.example/api/tavoli', { method: 'POST', body, headers: { Origin: 'https://sito.example', ...headers } }), env);
  assert.equal((await post(JSON.stringify({ modo: 'computer', campagna: 's=instagram&m=storia&c=lancio', primo: true }))).status, 201);
  assert.equal((await post(JSON.stringify({ modo: 'amici' }), { 'x-desco-campagna': 's=finto', 'x-desco-amici': '0' })).status, 201);
  assert.equal((await post(JSON.stringify({ modo: 'amici', primo: true }))).status, 201);
  assert.deepEqual(create, [{ 'x-desco-amici': '0', 'x-desco-campagna': 's=instagram&m=storia&c=lancio&p=1' }, { 'x-desco-amici': '1' }, { 'x-desco-amici': '1', 'x-desco-campagna': 'p=1' }], 'quella del browser si toglie');
  assert.deepEqual(ds.punti.map((p) => [p.blobs, p.doubles]), [
    [['tavolo', 'instagram', 'storia', 'lancio', '', '', 'computer', ''], [1, 0, 0, 0, 1, 0]],
    [['tavolo', '', '', '', '', '', 'amici', ''], [1, 0, 0, 0, 0, 0]],
    [['tavolo', '', '', '', '', '', 'amici', ''], [1, 0, 0, 0, 1, 0]],
  ]);
});

test('eventiStatistiche: partita cominciata, finita, rivincita; il modo dice da soli, con la TV o solo telefoni', () => {
  const t = { phase: 'salotto', played: 0, game: 'briscola', campagna: 's=tiktok&c=lancio',
    members: [{ id: 'a', name: 'Anna' }, { id: 'b', name: 'Bruno' }, { id: 'c', bot: true }] };
  const via = { ...t, phase: 'partita' };
  const [e] = eventiStatistiche({ fase: 'salotto', giocate: 0 }, via, { tvs: 1 });
  assert.equal(e.evento, 'partita');
  assert.deepEqual(e.dati, { campagna: { fonte: 'tiktok', mezzo: '', campagna: 'lancio', contenuto: '', primo: false }, gioco: 'briscola', umani: 2, computer: 1, modo: 'tv', account: false, ospitiAccount: 0, prima: false });
  // la prima partita della pagina: solo con p=1 e una volta sola per tavolo
  const primo = { ...via, campagna: 'p=1' };
  assert.equal(eventiStatistiche({ fase: 'salotto', giocate: 0 }, primo)[0].dati.prima, true);
  assert.equal(eventiStatistiche({ fase: 'fine', giocate: 1 }, { ...primo, played: 1, primaContata: true })[0].dati.prima, false);
  assert.ok(!JSON.stringify(e).includes('Anna'), 'nessun nome');
  assert.equal(eventiStatistiche({ fase: 'salotto', giocate: 0 }, via)[0].dati.modo, 'telefoni');
  assert.deepEqual(eventiStatistiche({ fase: 'partita', giocate: 0 }, via), [], 'la stessa partita non si conta due volte');
  assert.deepEqual(eventiStatistiche({ fase: 'partita', giocate: 0 }, { ...t, phase: 'fine', played: 1 }).map((x) => x.evento), ['fine']);
  assert.deepEqual(eventiStatistiche({ fase: 'fine', giocate: 1 }, { ...t, phase: 'partita', played: 1 }).map((x) => x.evento), ['partita'], 'rivincita');
  assert.deepEqual(eventiStatistiche({ fase: 'partita', giocate: 0 }, { ...t, phase: 'salotto' }), [], 'una partita interrotta non finisce');
  const solo = { ...t, phase: 'partita', members: [{ id: 'a' }, { id: 'c', bot: true }], proprietario: 'utente0001' };
  assert.deepEqual([eventiStatistiche({ fase: 'salotto', giocate: 0 }, solo)[0].dati.modo, eventiStatistiche({ fase: 'salotto', giocate: 0 }, solo)[0].dati.account], ['da-soli', true]);
  assert.deepEqual(eventiStatistiche(undefined, via), []);
});

test('Durable Object Table: la campagna nasce con il tavolo, le partite si contano al salvataggio, i telefoni non la vedono', async () => {
  const store = new Map(), ds = datasetFinto();
  const ctx = { storage: { get: async (k) => structuredClone(store.get(k)), put: async (k, v) => { store.set(k, structuredClone(v)); },
    setAlarm: async () => {}, deleteAlarm: async () => {} }, getWebSockets: () => [] };
  const obj = new Table(ctx, { STATISTICHE: ds });
  const h = new Headers({ 'x-desco-campagna': 's=facebook&m=post&c=lancio&z=1&p=1' });
  assert.equal((await obj.fetch(new Request('https://x/crea?code=ABCDE', { method: 'POST', headers: h }))).status, 201);
  assert.equal(store.get('table').campagna, 's=facebook&m=post&c=lancio&p=1');
  assert.deepEqual(ds.punti, [], 'un tavolo nuovo non è una partita');
  obj.table.game = 'scopa'; obj.table.members = [{ id: 'a', name: 'Anna' }, { id: 'b', bot: true }]; obj.table.phase = 'partita';
  await obj.save();
  obj.table.phase = 'fine'; obj.table.played = 1;
  await obj.save();
  await obj.save();
  assert.deepEqual(ds.punti.map((p) => p.blobs), [['partita', 'facebook', 'post', 'lancio', '', 'scopa', 'da-soli', ''], ['fine', 'facebook', 'post', 'lancio', '', 'scopa', 'da-soli', '']]);
  assert.deepEqual(ds.punti.map((p) => p.doubles[4]), [1, 0], 'la prima partita della pagina');
  assert.equal(store.get('table').primaContata, true);
  obj.table.phase = 'partita'; await obj.save();
  assert.equal(ds.punti.at(-1).doubles[4], 0, 'la rivincita non è più la prima');
  obj.table.phase = 'fine'; obj.table.played = 2; await obj.save();
  ds.punti.splice(2);
  // dopo l'ibernazione il tavolo riparte da ciò che ha salvato: niente partite contate due volte
  const obj2 = new Table(ctx, { STATISTICHE: ds });
  await obj2.load(); await obj2.save();
  assert.equal(ds.punti.length, 2);
  const tav = createTable('FGHJK'); tav.campagna = 's=instagram&c=lancio';
  for (const ruolo of ['tv', 'p']) assert.doesNotMatch(JSON.stringify(stateFor(tav, { role: ruolo }, { games: GAMES })), /instagram|campagna/);
});
