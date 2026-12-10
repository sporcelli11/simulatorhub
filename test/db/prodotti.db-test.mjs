// Fondamenta per G19 su Postgres vero (npm run test:db): registro con entrate e uscite, prodotti, diritti.
// Niente negozio: si prova solo che la forma dei dati tiene (doppi, saldo mai sotto zero, privilegi, cancellazione).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'kysely';
import { databaseDiProva, codiceErrore } from './aiuto.mjs';
import { sincronizzaProdotti, prodottiDelCatalogo } from '../../services/db/src/prodotti.js';
import { muoviDescoin, assicuraProgressi } from '../../services/api/src/progressi.js';
import { PRODOTTI, puoUsare } from '../../packages/giocatore/src/prodotti.js';
import { DESCOIN } from '../../packages/giocatore/src/progressi.js';

let t;
test.before(async () => { t = await databaseDiProva(); });
test.after(async () => { await t?.chiudi(); });

const utente = (id) => t.dbApp.insertInto('users').values({ id, name: 'Anna', email: `${id}@esempio.it` }).execute();
const inTx = (fn) => t.dbApp.transaction().execute(fn);
const righe = async (q, db = t.dbApp) => (await q.execute(db)).rows;

test('prodotti: copiati dall\'elenco, tutti liberi; uno tolto diventa «ritirato»; l\'app li legge e non li scrive', async () => {
  const db = t.dbProprietario;
  const tutti = await righe(sql`SELECT id, kind, access, status FROM products ORDER BY id`, db);
  assert.equal(tutti.length, PRODOTTI.length);
  assert.ok(tutti.every((p) => p.access === 'libero' && p.status === 'attivo'));
  assert.deepEqual((await sincronizzaProdotti(db)).ritirati, []);
  const senza = prodottiDelCatalogo().filter((p) => p.id !== 'mazzo.moderno');
  assert.deepEqual((await sincronizzaProdotti(db, senza)).ritirati, ['mazzo.moderno']);
  assert.equal((await righe(sql`SELECT status FROM products WHERE id = 'mazzo.moderno'`, db))[0].status, 'ritirato');
  await sincronizzaProdotti(db);
  assert.equal((await righe(sql`SELECT status FROM products WHERE id = 'mazzo.moderno'`, db))[0].status, 'attivo');
  assert.equal(await codiceErrore(sql`INSERT INTO products (id, kind, access) VALUES ('mazzo.nuovo', 'mazzo', 'libero')`.execute(t.dbApp)), '42501');
  assert.equal(await codiceErrore(sql`UPDATE products SET access = 'riservato'`.execute(t.dbApp)), '42501');
  assert.equal(await codiceErrore(sql`INSERT INTO products (id, kind, access) VALUES ('mazzo.x', 'gioco', 'libero')`.execute(db)), '23514');   // id e tipo d'accordo
  assert.equal(await codiceErrore(sql`INSERT INTO products (id, kind, access) VALUES ('mazzo.x', 'mazzo', 'a-pagamento')`.execute(db)), '23514');
});

test('registro: entrate e uscite con una chiave contro i doppi; il saldo non scende sotto zero', async () => {
  await utente('utente-reg01');
  const u = 'utente-reg01';
  const saldo = async () => (await righe(sql`SELECT descoin FROM user_progress WHERE user_id = ${u}`))[0].descoin;
  const somma = async () => (await righe(sql`SELECT sum(amount)::int AS s FROM descoin_ledger WHERE user_id = ${u}`))[0].s;
  await inTx((tx) => assicuraProgressi(tx, u));
  assert.equal(await saldo(), DESCOIN.inizio);
  const spesa = { utente: u, importo: -200, motivo: 'prova-uscita', dettaglio: 'tovaglia-noce', chiave: 'richiesta-0001' };
  assert.deepEqual(await inTx((tx) => muoviDescoin(tx, spesa)), { ok: true, saldo: DESCOIN.inizio - 200, ripetuto: false });
  assert.deepEqual(await inTx((tx) => muoviDescoin(tx, spesa)), { ok: true, saldo: DESCOIN.inizio - 200, ripetuto: true });   // la stessa richiesta due volte
  assert.equal(await saldo(), DESCOIN.inizio - 200);
  assert.deepEqual(await inTx((tx) => muoviDescoin(tx, { ...spesa, importo: -(DESCOIN.inizio), chiave: 'richiesta-0002' })), { ok: false, motivo: 'saldo' });
  assert.equal(await saldo(), DESCOIN.inizio - 200);
  assert.deepEqual(await inTx((tx) => muoviDescoin(tx, { utente: u, importo: 50, motivo: 'regalo', chiave: 'richiesta-0003' })), { ok: true, saldo: DESCOIN.inizio - 150, ripetuto: false });
  assert.equal(await somma(), await saldo(), 'il saldo è la somma del registro');
  const voci = await righe(sql`SELECT reason, detail, amount, currency FROM descoin_ledger WHERE user_id = ${u} ORDER BY id`);
  assert.deepEqual(voci, [
    { reason: 'inizio', detail: null, amount: DESCOIN.inizio, currency: 'descoin' },
    { reason: 'prova-uscita', detail: 'tovaglia-noce', amount: -200, currency: 'descoin' },
    { reason: 'regalo', detail: null, amount: 50, currency: 'descoin' },
  ]);
  // due richieste uguali nello stesso momento: una sola muove il saldo
  const insieme = { utente: u, importo: -10, motivo: 'prova-uscita', chiave: 'richiesta-0004' };
  const esiti = await Promise.allSettled([inTx((tx) => muoviDescoin(tx, insieme)), inTx((tx) => muoviDescoin(tx, insieme))]);
  assert.ok(esiti.some((e) => e.status === 'fulfilled' && e.value.ok && !e.value.ripetuto));
  assert.equal(await saldo(), DESCOIN.inizio - 160);
  assert.equal(await somma(), await saldo());
  // vincoli: importo zero, motivo con spazi, chiave troppo corta; il registro non si riscrive e non si cancella
  assert.equal(await codiceErrore(sql`INSERT INTO descoin_ledger (user_id, reason, amount) VALUES (${u}, 'regalo', 0)`.execute(t.dbApp)), '23514');
  assert.equal(await codiceErrore(sql`INSERT INTO descoin_ledger (user_id, reason, amount) VALUES (${u}, 'Motivo Lungo', 5)`.execute(t.dbApp)), '23514');
  assert.equal(await codiceErrore(sql`INSERT INTO descoin_ledger (user_id, reason, amount, idem_key) VALUES (${u}, 'regalo', 5, 'x')`.execute(t.dbApp)), '23514');
  assert.equal(await codiceErrore(sql`UPDATE descoin_ledger SET amount = 1`.execute(t.dbApp)), '42501');
  assert.equal(await codiceErrore(sql`DELETE FROM descoin_ledger`.execute(t.dbApp)), '42501');
  await assert.rejects(() => inTx((tx) => muoviDescoin(tx, { utente: u, importo: 0, motivo: 'regalo', chiave: 'richiesta-0005' })));
  await assert.rejects(() => inTx((tx) => muoviDescoin(tx, { utente: u, importo: 5, motivo: 'regalo' })));
});

test('diritti: uno per utente e prodotto, con la scadenza; puoUsare li legge; via con l\'utente', async () => {
  await utente('utente-dir01');
  const u = 'utente-dir01';
  await sql`INSERT INTO entitlements (user_id, product_id, source) VALUES (${u}, 'tovaglia.natale', 'regalo')`.execute(t.dbApp);
  assert.equal(await codiceErrore(sql`INSERT INTO entitlements (user_id, product_id, source) VALUES (${u}, 'tovaglia.natale', 'regalo')`.execute(t.dbApp)), '23505');
  assert.equal(await codiceErrore(sql`INSERT INTO entitlements (user_id, product_id, source) VALUES (${u}, 'tovaglia.inesistente', 'regalo')`.execute(t.dbApp)), '23503');
  await sql`INSERT INTO entitlements (user_id, product_id, source, expires_at) VALUES (${u}, 'mazzo.moderno', 'prova', now() - interval '1 day')`.execute(t.dbApp);
  const diritti = (await righe(sql`SELECT product_id, expires_at FROM entitlements WHERE user_id = ${u}`)).map((r) => ({ prodotto: r.product_id, scade: r.expires_at }));
  assert.equal(diritti.length, 2);
  assert.equal(puoUsare('tovaglia.natale', diritti), true);
  assert.equal(puoUsare('mazzo.moderno', []), true, 'oggi è libero: il diritto scaduto non toglie niente');
  // un prodotto non si cancella finché qualcuno ne ha il diritto
  assert.equal(await codiceErrore(sql`DELETE FROM products WHERE id = 'tovaglia.natale'`.execute(t.dbProprietario)), '23503');
  await t.dbApp.deleteFrom('users').where('id', '=', u).execute();
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM entitlements WHERE user_id = ${u}`))[0].n, 0);
});
