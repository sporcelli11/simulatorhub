// Tavoli in UE (TAVOLI_GIURISDIZIONE, docs/piattaforma/07-dati-personali.md §6) insieme alle rotte della linea
// pubblicata: la domanda «il tavolo c'è ancora?» (GET /api/tavoli/CODICE, apps/hub/src/net.js) deve cercare il
// tavolo dove è nato. Se guardasse fuori dalla giurisdizione, sullo staging ogni telefono che si ricollega
// leggerebbe «Tavolo non trovato» anche con il tavolo aperto.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../../services/signal/src/worker.js';

function ambiente(extra = {}){
  const chiamate = [], giurisdizioni = [];
  const namespace = (prefisso) => ({ idFromName: (n) => `${prefisso}${n}`, get: (id) => ({ fetch: async (req) => {
    const path = new URL(req.url).pathname;
    chiamate.push([id, path]);
    // nella giurisdizione giusta il tavolo c'è; altrove no (oggetti diversi)
    if (path === '/esiste') return Response.json(id === 'eu:ABCDE' || id === 'globale:FGHJK' ? { code: id.slice(-5) } : { error: 'non-trovato' }, { status: id === 'eu:ABCDE' || id === 'globale:FGHJK' ? 200 : 404 });
    return new Response('{}', { status: 201 });
  } }) });
  const TABLES = { ...namespace('globale:'), jurisdiction: (j) => { giurisdizioni.push(j); return namespace(`${j}:`); } };
  return { env: { TABLES, ASSETS: { fetch: async () => new Response('pagina') }, ...extra }, chiamate, giurisdizioni };
}

test('GET /api/tavoli/CODICE: con TAVOLI_GIURISDIZIONE=eu chiede al tavolo nella giurisdizione, dove è nato', async () => {
  const { env, chiamate, giurisdizioni } = ambiente({ TAVOLI_GIURISDIZIONE: 'eu' });
  const r = await worker.fetch(new Request('https://sito.example/api/tavoli/ABCDE?role=p'), env);
  assert.equal(r.status, 200, 'il tavolo aperto in UE si trova');
  assert.deepEqual(await r.json(), { code: 'ABCDE' });
  assert.deepEqual(chiamate, [['eu:ABCDE', '/esiste']]);
  assert.deepEqual(giurisdizioni, ['eu']);
});

test('GET /api/tavoli/CODICE: senza la variabile (produzione di oggi) come prima, nessuna giurisdizione', async () => {
  const { env, chiamate, giurisdizioni } = ambiente();
  const r = await worker.fetch(new Request('https://sito.example/api/tavoli/FGHJK'), env);
  assert.equal(r.status, 200);
  assert.deepEqual(chiamate, [['globale:FGHJK', '/esiste']]);
  assert.deepEqual(giurisdizioni, []);
  const no = await worker.fetch(new Request('https://sito.example/api/tavoli/ZZZZZ'), env);
  assert.equal(no.status, 404, 'un tavolo che non c’è resta «non-trovato»');
});
