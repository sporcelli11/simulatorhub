// Uscire dall'account e chiudere la pagina, dalla parte del telefono (Sergio, 23/12/2026): store.js, net.js, conto.js.
import test from 'node:test';
import assert from 'node:assert/strict';

const memoria = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
globalThis.localStorage = memoria(); globalThis.sessionStorage = memoria();
const store = await import('../../apps/hub/src/store.js');
const { diUscita } = await import('../../apps/hub/src/net.js');
const { azioneConto, impostaUscitaTavolo } = await import('../../apps/hub/src/conto.js');
const giro = () => new Promise((r) => setTimeout(r, 5));

test('pagina chiusa: «Torna al tavolo» vale meno di un minuto; tornare al tavolo toglie il segno', () => {
  store.ricordaTavolo('ABCDE', 'briscola', 1000); store.ricordaPosto('ABCDE');
  store.segnaChiusi(2000);
  assert.equal(store.ultimoTavolo(3000).codice, 'ABCDE');
  store.segnaChiusi(40_000);   // una seconda chiusura non allunga il tempo della prima
  assert.equal(store.ultimoTavolo(2000 + store.RITORNO_MS), null);
  store.ricordaTavolo('ABCDE', 'briscola', 3000);
  assert.equal(store.ultimoTavolo(2000 + store.RITORNO_MS).chiuso, undefined);
  store.segnaChiusi(4000); store.scordaChiusi(5000);
  assert.ok(store.seated('ABCDE'));
  store.scordaChiusi(4000 + store.RITORNO_MS);
  assert.ok(!store.seated('ABCDE')); assert.deepEqual(store.tavoliVivi(5000), []);
});

test('il telefono aspetta meno del tavolo: «Torna al tavolo» non porta a un posto già libero', async () => {
  const { TABLE_LIMITS } = await import('../../services/table/src/table.js');
  assert.ok(store.RITORNO_MS < TABLE_LIMITS.chiusaMs);
});

test('diUscita: la chiave del telefono al tavolo; a pagina chiusa sendBeacon, altrimenti fetch con altri tentativi', async () => {
  const beacon = [], fetche = []; let esiti = [500, 200];
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { sendBeacon: (u, b) => { beacon.push([u, JSON.parse(b)]); return true; } } });
  globalThis.fetch = async (u, o) => { fetche.push([u, JSON.parse(o.body), o.keepalive]); return { status: esiti.shift() }; };
  await diUscita('ABCDE', 'chiusa');
  assert.equal(beacon[0][0], '/api/tavoli/ABCDE/uscita'); assert.equal(beacon[0][1].quando, 'chiusa'); assert.match(beacon[0][1].key, /^[0-9a-f]{32}$/);
  assert.equal(fetche.length, 0);
  await diUscita('ABCDE', 'ora', { attesaMs: 1 });
  assert.equal(fetche.length, 2, 'un errore del server: si riprova'); assert.equal(fetche[1][1].quando, 'ora'); assert.equal(fetche[1][2], true);
});

for (const [act, url] of [['conto-esci', '/api/auth/sign-out'], ['conto-esci-tutti', '/api/auth/revoke-sessions'], ['conto-rientra', '/api/auth/sign-out']])
  test(`${act}: con un tavolo aperto chiede; «Resta» non fa niente, «Esci» lascia il tavolo e chiude la sessione`, async () => {
    const fatte = []; let domanda = null, chiesta = null;
    globalThis.fetch = async (u) => { fatte.push(u); return { status: 200, ok: true, json: async () => ({}) }; };
    impostaUscitaTavolo({ domanda: () => domanda, lascia: () => fatte.push('lascia'), conferma: (x) => { chiesta = x; } });
    domanda = { titolo: 'Esci dall’account?', testo: 'Lasci anche il tavolo dove sei seduto.' };
    assert.ok(azioneConto(act)); await giro();
    assert.deepEqual(fatte, []); assert.equal(chiesta.si, 'Esci'); assert.equal(chiesta.no, 'Resta');
    chiesta.onSi(); await giro();
    assert.deepEqual(fatte, ['lascia', url]);
    // senza tavolo nessuna domanda
    domanda = null; chiesta = null; fatte.length = 0;
    azioneConto(act); await giro();
    assert.equal(chiesta, null); assert.ok(fatte.includes(url));
  });
