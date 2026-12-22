// Prove dello schema su un Postgres vero (npm run test:db): migrazioni su e giù ripetibili, catalogo dei giochi,
// vincoli, cancellazione di un utente (dati personali via, partite anonime), privilegi minimi del ruolo dell'app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'kysely';
import { databaseDiProva, codiceErrore } from './aiuto.mjs';
import { migraTutto, indietroDiUna, statoMigrazioni, versioneServer } from '../../services/db/src/migrazioni.js';
import { sincronizzaGiochi, giochiDelCatalogo } from '../../services/db/src/giochi.js';
import { pulizia } from '../../services/db/src/pulizia.js';

const TABELLE = ['admin_audit', 'admin_challenges', 'admin_passkeys', 'admin_sessions', 'admin_users', 'app_errors', 'app_settings', 'auth_accounts', 'consents', 'daily_challenges', 'deletion_log', 'descoin_ledger', 'entitlements', 'feedback', 'game_settings', 'games', 'guest_players', 'login_throttle', 'match_players',
  'matches', 'media', 'products', 'profiles', 'roles', 'security_events', 'sessions', 'table_sessions', 'user_achievements', 'user_activity_days', 'user_game_stats', 'user_progress', 'user_roles', 'users',
  'verifications'];
const DELLA_0003 = ['descoin_ledger', 'guest_players', 'user_achievements', 'user_progress'];
const DELLA_0004 = ['daily_challenges'];
const DELLA_0005 = ['entitlements', 'products'];
const DELLA_0008 = ['admin_audit', 'admin_challenges', 'admin_passkeys', 'admin_sessions', 'admin_users', 'user_activity_days', 'game_settings', 'table_sessions', 'app_settings', 'app_errors', 'media', 'feedback'];
const tabelle = async (db) => (await sql`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT LIKE 'kysely_%' ORDER BY 1`.execute(db)).rows.map((r) => r.tablename);

const utente = (db, id, extra = {}) => db.insertInto('users').values({ id, name: 'Anna', email: `${id}@esempio.it`, ...extra }).execute();

test('migrazioni: su, giù e di nuovo su danno lo stesso schema; Postgres 16 o più', async () => {
  const t = await databaseDiProva({ migrato: false });
  try {
    assert.ok(await versioneServer(t.dbProprietario) >= 160000);
    assert.deepEqual((await statoMigrazioni(t.dbProprietario)).map((m) => m.eseguita), Array(16).fill(false));
    const primo = await migraTutto(t.dbProprietario);
    assert.deepEqual(primo.passi.map((p) => p.stato), Array(16).fill('Success'));
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE);
    const dopo = await migraTutto(t.dbProprietario);           // seconda volta: niente da fare
    assert.equal(dopo.passi.length, 0);
    // 0006: solo colonne nuove in users (cognome, nascita, nazionalità, città), nessuna tabella
    const colonne = async () => (await sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'users' AND column_name IN ('last_name', 'birth_date', 'nationality', 'city') ORDER BY 1`.execute(t.dbProprietario)).rows.map((r) => r.column_name);
    assert.deepEqual(await colonne(), ['birth_date', 'city', 'last_name', 'nationality']);
    // 0007: la colonna del sesso, con le sole tre risposte del modulo
    const sesso = async () => (await sql`SELECT count(*)::int AS n FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'sex'`.execute(t.dbProprietario)).rows[0].n;
    assert.equal(await sesso(), 1);
    await assert.rejects(sql`INSERT INTO users (id, email, name, sex) VALUES ('prova-sesso', 'sesso@esempio.it', 'Prova', 'altro')`.execute(t.dbProprietario), /check/i);
    // 0016: le opinioni a fine partita
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0016_opinioni']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => x !== 'feedback'));
    // 0015: la libreria delle immagini
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0015_immagini']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => x !== 'media' && x !== 'feedback'));
    // 0014: gli errori del sito
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0014_errori']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => x !== 'app_errors' && x !== 'media' && x !== 'feedback'));
    // 0013: le impostazioni del sito
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0013_impostazioni']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => x !== 'app_settings' && x !== 'app_errors' && x !== 'media' && x !== 'feedback'));
    // 0012: il registro dei tavoli
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0012_tavoli']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => x !== 'table_sessions' && x !== 'app_settings' && x !== 'app_errors' && x !== 'media' && x !== 'feedback'));
    // 0011: account sospesi (due colonne in users)
    const sospensione = async () => (await sql`SELECT count(*)::int AS n FROM information_schema.columns WHERE table_name = 'users' AND column_name IN ('suspended_at', 'suspended_reason')`.execute(t.dbProprietario)).rows[0].n;
    assert.equal(await sospensione(), 2);
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0011_sospensioni']);
    assert.equal(await sospensione(), 0);
    // 0010: i cambi dei giochi dalla console
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0010_impostazioni_giochi']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => x !== 'game_settings' && x !== 'table_sessions' && x !== 'app_settings' && x !== 'app_errors' && x !== 'media' && x !== 'feedback'));
    // 0009: i giorni di uso degli account (statistiche della console)
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0009_giorni_attivi']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => x !== 'user_activity_days' && x !== 'game_settings' && x !== 'table_sessions' && x !== 'app_settings' && x !== 'app_errors' && x !== 'media' && x !== 'feedback'));
    // 0008: le tabelle della console; giù le toglie tutte e lascia il resto
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0008_backoffice']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => !DELLA_0008.includes(x)));
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0007_sesso']);
    assert.equal(await sesso(), 0);
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0006_registrazione_completa']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => !DELLA_0008.includes(x)));
    assert.deepEqual(await colonne(), []);
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0005_registro_prodotti_diritti']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => !DELLA_0005.includes(x) && !DELLA_0008.includes(x)));
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0004_sfida_unione_ospite']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => !DELLA_0004.includes(x)).filter((x) => !DELLA_0005.includes(x) && !DELLA_0008.includes(x)));
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0003_progressi_descoin']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => !DELLA_0003.includes(x) && !DELLA_0004.includes(x)).filter((x) => !DELLA_0005.includes(x) && !DELLA_0008.includes(x)));
    assert.deepEqual((await indietroDiUna(t.dbProprietario)).map((p) => p.nome), ['0002_registro_cancellazioni']);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE.filter((x) => x !== 'deletion_log' && !DELLA_0003.includes(x) && !DELLA_0004.includes(x)).filter((x) => !DELLA_0005.includes(x) && !DELLA_0008.includes(x)));
    await indietroDiUna(t.dbProprietario);
    assert.deepEqual(await tabelle(t.dbProprietario), []);
    await migraTutto(t.dbProprietario);
    assert.deepEqual(await tabelle(t.dbProprietario), TABELLE);
    assert.deepEqual((await statoMigrazioni(t.dbProprietario)).map((m) => m.eseguita), Array(16).fill(true));
    // il registro delle cancellazioni: solo impronta, contrassegno della chiave e data (nessun dato personale)
    const registro = (await sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'deletion_log' ORDER BY ordinal_position`.execute(t.dbProprietario)).rows.map((r) => r.column_name);
    assert.deepEqual(registro, ['user_hmac', 'key_id', 'deleted_at']);
  } finally { await t.chiudi(); }
});

test('giochi: copiati dal catalogo, idempotenti; un gioco tolto diventa «ritirato» e non si cancella', async () => {
  const t = await databaseDiProva();
  try {
    const db = t.dbProprietario;
    const righe = await db.selectFrom('games').selectAll().orderBy('id').execute();
    const catalogo = giochiDelCatalogo();
    assert.equal(righe.length, catalogo.length);
    assert.equal(righe.find((g) => g.id === 'briscola').status, 'gioca');
    // ogni gioco con lo stato del catalogo («gioca» o «presto»); quale gioco è ancora «presto» cambia con le fasi (la
    // Dama lo era fino al 12/12/2026): la prova non ne nomina uno
    for (const g of catalogo) assert.equal(righe.find((r) => r.id === g.id)?.status, g.status, g.id);
    const tolto = catalogo.find((g) => g.status === 'presto') || catalogo.at(-1);
    const stato = (id) => db.selectFrom('games').select('status').where('id', '=', id).executeTakeFirst().then((r) => r.status);
    const senza = catalogo.filter((g) => g.id !== tolto.id);
    assert.deepEqual((await sincronizzaGiochi(db, senza)).ritirati, [tolto.id]);
    assert.equal(await stato(tolto.id), 'ritirato');
    assert.deepEqual((await sincronizzaGiochi(db, senza)).ritirati, []);
    await sincronizzaGiochi(db);
    assert.equal(await stato(tolto.id), tolto.status);
  } finally { await t.chiudi(); }
});

test('vincoli: email minuscola e unica, nome utente, profilo, preferenze piccole, posti coerenti, statistiche', async () => {
  const t = await databaseDiProva();
  try {
    const db = t.dbApp;
    await utente(db, 'utente-aaaa1');
    assert.equal(await codiceErrore(utente(db, 'utente-bbbb2', { email: 'utente-aaaa1@esempio.it' })), '23505');   // doppione
    assert.equal(await codiceErrore(utente(db, 'utente-cccc3', { email: 'Maiuscola@esempio.it' })), '23514');
    assert.equal(await codiceErrore(utente(db, 'utente-dddd4', { username: 'Con Spazio' })), '23514');
    await utente(db, 'utente-eeee5', { username: 'anna_92' });
    assert.equal(await codiceErrore(utente(db, 'utente-ffff6', { username: 'anna_92' })), '23505');
    const profilo = (v) => db.insertInto('profiles').values({ user_id: 'utente-aaaa1', display_name: 'Anna', ...v }).execute();
    assert.equal(await codiceErrore(profilo({ display_name: '<b>Anna</b>' })), '23514');
    assert.equal(await codiceErrore(profilo({ display_name: 'x'.repeat(17) })), '23514');
    assert.equal(await codiceErrore(profilo({ language: 'xx' })), '23514');
    assert.equal(await codiceErrore(profilo({ preferences: JSON.stringify({ x: 'a'.repeat(5000) }) })), '23514');
    assert.equal(await codiceErrore(profilo({ preferences: '[]' })), '23514');
    await profilo({ preferences: JSON.stringify({ mazzo: 'napoletano' }) });
    await db.insertInto('matches').values({ id: 'a'.repeat(32), game_id: 'briscola', seats: 2, moves: 40, started_at: new Date(Date.now() - 6e5), ended_at: new Date() }).execute();
    const posto = (v) => db.insertInto('match_players').values({ match_id: 'a'.repeat(32), seat: 0, kind: 'ospite', ...v }).execute();
    assert.equal(await codiceErrore(posto({ kind: 'ospite', user_id: 'utente-aaaa1' })), '23514');   // un ospite non ha utente
    assert.equal(await codiceErrore(posto({ kind: 'computer' })), '23514');                           // computer senza livello
    assert.equal(await codiceErrore(posto({ kind: 'ospite', outcome: 'vincita' })), '23514');
    await posto({ kind: 'utente', user_id: 'utente-aaaa1', outcome: 'vinto', points: 70 });
    assert.equal(await codiceErrore(posto({ seat: 1, kind: 'utente', user_id: 'utente-aaaa1' })), '23505');  // stesso utente su due posti
    assert.equal(await codiceErrore(db.insertInto('matches').values({ id: 'non-esadecimale', game_id: 'briscola', seats: 2, moves: 1, started_at: new Date(), ended_at: new Date() }).execute()), '23514');
    assert.equal(await codiceErrore(db.insertInto('matches').values({ id: 'b'.repeat(32), game_id: 'inesistente', seats: 2, moves: 1, started_at: new Date(), ended_at: new Date() }).execute()), '23503');
    assert.equal(await codiceErrore(db.insertInto('user_game_stats').values({ user_id: 'utente-aaaa1', game_id: 'briscola', played: 1, won: 1, lost: 1 }).execute()), '23514');
    assert.equal(await codiceErrore(db.insertInto('consents').values({ user_id: 'utente-aaaa1', kind: 'pubblicita', version: '1' }).execute()), '23514');
    await db.insertInto('consents').values({ user_id: 'utente-aaaa1', kind: 'privacy', version: '2026-12' }).execute();
    assert.equal(await codiceErrore(db.insertInto('consents').values({ user_id: 'utente-aaaa1', kind: 'privacy', version: '2026-12' }).execute()), '23505');
    assert.equal(await codiceErrore(db.insertInto('auth_accounts').values({ id: 'acc-1', user_id: 'utente-aaaa1', account_id: 'g-1', provider_id: 'google', password: 'x' }).execute()), '23514');
    assert.equal(await codiceErrore(db.insertInto('security_events').values({ kind: 'accesso_ok', ip_hash: '10.0.0.1' }).execute()), '23514');   // mai l'IP in chiaro
  } finally { await t.chiudi(); }
});

test('cancellare un utente cancella i suoi dati personali e lascia le partite anonime', async () => {
  const t = await databaseDiProva();
  try {
    const db = t.dbApp;
    await utente(db, 'utente-via01'); await utente(db, 'utente-resta');
    await db.insertInto('sessions').values({ id: 's1', user_id: 'utente-via01', token: 't1', expires_at: new Date(Date.now() + 1e6) }).execute();
    await db.insertInto('auth_accounts').values({ id: 'a1', user_id: 'utente-via01', account_id: 'utente-via01', provider_id: 'credential', password: 'scrypt$…' }).execute();
    await db.insertInto('profiles').values({ user_id: 'utente-via01', display_name: 'Via' }).execute();
    await db.insertInto('consents').values({ user_id: 'utente-via01', kind: 'termini', version: '1' }).execute();
    await t.admin(`INSERT INTO user_roles (user_id, role_id, granted_by) VALUES ('utente-via01', 'moderatore', NULL), ('utente-resta', 'moderatore', 'utente-via01')`);
    await db.insertInto('matches').values({ id: 'c'.repeat(32), game_id: 'scopa', seats: 2, moves: 50, started_at: new Date(Date.now() - 6e5), ended_at: new Date() }).execute();
    await db.insertInto('match_players').values([{ match_id: 'c'.repeat(32), seat: 0, kind: 'utente', user_id: 'utente-via01', outcome: 'vinto', points: 11 },
      { match_id: 'c'.repeat(32), seat: 1, kind: 'utente', user_id: 'utente-resta', outcome: 'perso', points: 5 }]).execute();
    await db.insertInto('user_game_stats').values({ user_id: 'utente-via01', game_id: 'scopa', played: 1, won: 1 }).execute();
    await db.insertInto('security_events').values({ kind: 'accesso_ok', user_id: 'utente-via01' }).execute();

    await db.deleteFrom('users').where('id', '=', 'utente-via01').execute();          // come ruolo dell'app

    const conta = async (tab, col = 'user_id') => Number((await db.selectFrom(tab).select(sql`count(*)`.as('n')).where(col, '=', 'utente-via01').executeTakeFirst()).n);
    for (const tab of ['sessions', 'auth_accounts', 'profiles', 'consents', 'user_roles', 'user_game_stats', 'match_players', 'security_events']) assert.equal(await conta(tab), 0, tab);
    const posti = await db.selectFrom('match_players').selectAll().where('match_id', '=', 'c'.repeat(32)).orderBy('seat').execute();
    assert.equal(posti.length, 2);
    assert.equal(posti[0].user_id, null);                 // il posto resta, anonimo
    assert.equal(posti[0].outcome, 'vinto');
    assert.equal(posti[1].user_id, 'utente-resta');
    assert.equal((await db.selectFrom('user_roles').select('granted_by').where('user_id', '=', 'utente-resta').executeTakeFirst()).granted_by, null);
    assert.equal(Number((await db.selectFrom('security_events').select(sql`count(*)`.as('n')).executeTakeFirst()).n), 1);   // l'evento resta, senza utente
  } finally { await t.chiudi(); }
});

test('ruolo dell\'app: legge e scrive i dati, ma niente DDL, niente TRUNCATE, niente risultati da riscrivere', async () => {
  const t = await databaseDiProva();
  try {
    const db = t.dbApp;
    await utente(db, 'utente-app01');
    assert.equal((await db.selectFrom('users').select('id').executeTakeFirst()).id, 'utente-app01');
    for (const ddl of ['CREATE TABLE x (a int)', 'DROP TABLE users', 'ALTER TABLE users ADD COLUMN x int', 'TRUNCATE sessions',
      'CREATE INDEX x ON users (name)', 'CREATE ROLE altro', 'CREATE SCHEMA altro']){
      const c = await codiceErrore(sql.raw(ddl).execute(db));
      assert.ok(c === '42501' || c === '42P06', `${ddl} → ${c}`);   // permesso negato
    }
    // GRANT senza diritto di concederlo: Postgres avvisa ma non concede nulla
    await sql`GRANT SELECT ON users TO PUBLIC`.execute(db);
    assert.equal((await sql`SELECT has_table_privilege('public', 'users', 'SELECT') AS p`.execute(db)).rows[0].p, false);
    await db.insertInto('matches').values({ id: 'd'.repeat(32), game_id: 'briscola', seats: 2, moves: 40, started_at: new Date(), ended_at: new Date() }).execute();
    assert.equal(await codiceErrore(db.updateTable('matches').set({ moves: 1 }).execute()), '42501');           // i risultati non si riscrivono
    assert.equal(await codiceErrore(db.deleteFrom('matches').execute()), '42501');
    assert.equal(await codiceErrore(db.deleteFrom('security_events').execute()), '42501');                     // li cancella solo la pulizia
    assert.equal(await codiceErrore(db.insertInto('games').values({ id: 'nuovo', name: 'Nuovo', status: 'gioca' }).execute()), '42501');
    assert.equal(await codiceErrore(db.insertInto('roles').values({ id: 'capo', description: 'x' }).execute()), '42501');
    assert.equal(await codiceErrore(sql`SELECT * FROM kysely_migration`.execute(db)), '42501');
    // registro delle cancellazioni: l'app aggiunge e basta (ON CONFLICT DO NOTHING senza colonne: non serve leggere)
    const riga = { user_hmac: 'a'.repeat(64), key_id: 'b'.repeat(16) };
    await sql`INSERT INTO deletion_log (user_hmac, key_id) VALUES (${riga.user_hmac}, ${riga.key_id}) ON CONFLICT DO NOTHING`.execute(db);
    await sql`INSERT INTO deletion_log (user_hmac, key_id) VALUES (${riga.user_hmac}, ${riga.key_id}) ON CONFLICT DO NOTHING`.execute(db);
    for (const q of [sql`SELECT * FROM deletion_log`, sql`UPDATE deletion_log SET key_id = ${'c'.repeat(16)}`, sql`DELETE FROM deletion_log`])
      assert.equal(await codiceErrore(q.execute(db)), '42501');
    assert.equal(await codiceErrore(sql`INSERT INTO deletion_log (user_hmac, key_id) VALUES ('anna@esempio.it', ${riga.key_id})`.execute(db)), '23514');
    // ogni tabella dello schema ha privilegi espliciti per tavolata_app (una migrazione nuova non può dimenticarli):
    // almeno la lettura, o la sola aggiunta per le tabelle che l'app scrive e non legge (deletion_log)
    const senza = (await sql`SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname NOT LIKE 'kysely_%'
      AND NOT has_table_privilege('tavolata_app', c.oid, 'SELECT') AND NOT has_table_privilege('tavolata_app', c.oid, 'INSERT')`.execute(t.dbProprietario)).rows;
    assert.deepEqual(senza, []);
  } finally { await t.chiudi(); }
});

test('pulizia: via sessioni e codici scaduti, eventi oltre 90 giorni, tentativi vecchi, account mai confermati o senza consensi, registro oltre 35 giorni, ospiti fermi da 12 mesi', async () => {
  const t = await databaseDiProva();
  try {
    const db = t.dbProprietario;
    await utente(db, 'utente-pul01');
    const ieri = new Date(Date.now() - 86400_000), domani = new Date(Date.now() + 86400_000);
    await db.insertInto('sessions').values([{ id: 's-old', user_id: 'utente-pul01', token: 'a', expires_at: ieri }, { id: 's-new', user_id: 'utente-pul01', token: 'b', expires_at: domani }]).execute();
    await db.insertInto('verifications').values([{ id: 'v-old', identifier: 'x', value: 'y', expires_at: ieri }, { id: 'v-new', identifier: 'x', value: 'y', expires_at: domani }]).execute();
    await db.insertInto('security_events').values([{ kind: 'vecchio', occurred_at: new Date(Date.now() - 91 * 86400_000) }, { kind: 'nuovo' }]).execute();
    await db.insertInto('login_throttle').values([{ key_hash: 'a'.repeat(64), failures: 3, window_started_at: new Date(Date.now() - 3 * 86400_000) }, { key_hash: 'b'.repeat(64), failures: 1 }]).execute();
    const giorniFa = (n) => new Date(Date.now() - n * 86400_000);
    await utente(db, 'mai-confermato', { created_at: giorniFa(8) });                          // via dopo 7 giorni (G27)
    await utente(db, 'appena-registrato', { created_at: giorniFa(6) });                       // ancora in tempo per confermare
    await db.insertInto('consents').values({ user_id: 'appena-registrato', kind: 'privacy', version: 'v1' }).execute();
    await utente(db, 'senza-consensi', { email_verified: true, created_at: giorniFa(8) });   // via dopo una settimana
    await utente(db, 'tutto-a-posto', { email_verified: true, created_at: giorniFa(30) });
    await db.insertInto('consents').values({ user_id: 'tutto-a-posto', kind: 'privacy', version: 'v1' }).execute();
    await db.insertInto('deletion_log').values([{ user_hmac: 'c'.repeat(64), key_id: 'd'.repeat(16), deleted_at: giorniFa(36) },
      { user_hmac: 'e'.repeat(64), key_id: 'd'.repeat(16), deleted_at: giorniFa(34) }]).execute();
    await db.insertInto('guest_players').values([{ id: '1'.repeat(64), display_name: 'Nonna', last_seen: giorniFa(366) },
      { id: '2'.repeat(64), display_name: 'Zio', last_seen: giorniFa(300) }]).execute();      // ospiti: via tutti (G28, prima 12 mesi)
    // console: sfida scaduta, sessione finita da più di 30 giorni (una recente resta), registro oltre 24 mesi
    await db.insertInto('admin_users').values({ id: 'amministratore', name: 'Sergio' }).execute();
    await db.insertInto('admin_challenges').values({ id: 'x'.repeat(24), kind: 'accesso', challenge: 'y'.repeat(43), expires_at: giorniFa(1) }).execute();
    await db.insertInto('admin_sessions').values([
      { id: 's'.repeat(22), token_hash: 'a'.repeat(64), admin_id: 'amministratore', ua_hash: 'b'.repeat(64), created_at: giorniFa(40), last_seen_at: giorniFa(40), confirmed_at: giorniFa(40), expires_at: giorniFa(39) },
      { id: 't'.repeat(22), token_hash: 'c'.repeat(64), admin_id: 'amministratore', ua_hash: 'b'.repeat(64), created_at: giorniFa(2), last_seen_at: giorniFa(2), confirmed_at: giorniFa(2), expires_at: giorniFa(1) }]).execute();
    await db.insertInto('admin_audit').values([{ action: 'accesso', outcome: 'ok', occurred_at: giorniFa(800) }, { action: 'accesso', outcome: 'ok', occurred_at: giorniFa(10) }]).execute();
    // giorni di uso degli account: via dopo 13 mesi
    await db.insertInto('user_activity_days').values([{ user_id: 'tutto-a-posto', day: giorniFa(401) }, { user_id: 'tutto-a-posto', day: giorniFa(399) }]).execute();
    // errori del sito: 90 giorni dall'ultima volta
    await db.insertInto('feedback').values([{ vote: 'su', created_at: giorniFa(366) }, { vote: 'giu', created_at: giorniFa(364) }]).execute();
    await db.insertInto('app_errors').values([{ fingerprint: '1'.repeat(32), kind: 'server', message: 'vecchio', last_seen: giorniFa(91) }, { fingerprint: '2'.repeat(32), kind: 'server', message: 'nuovo', last_seen: giorniFa(89) }]).execute();
    // registro dei tavoli: 30 giorni
    await db.insertInto('table_sessions').values([{ id: 'ABCDE-1', code: 'ABCDE', phase: 'fine', created_at: giorniFa(31) }, { id: 'ABCDE-2', code: 'ABCDE', phase: 'salotto', created_at: giorniFa(29) }]).execute();
    assert.deepEqual(await pulizia(db), { sessioni: 1, verifiche: 1, eventi: 1, tentativi: 1, nonConfermati: 1, senzaConsensi: 1, registroCancellazioni: 1, ospiti: 2, sfideConsole: 1, sessioniConsole: 1, registroConsole: 1, giorniAttivi: 1, tavoli: 1, errori: 1, opinioni: 1 });
    assert.deepEqual((await db.selectFrom('guest_players').select('display_name').execute()).map((r) => r.display_name), [], 'G28: nessun ospite resta');
    assert.deepEqual((await db.selectFrom('users').select('id').orderBy('id').execute()).map((u) => u.id), ['appena-registrato', 'tutto-a-posto', 'utente-pul01']);
    assert.deepEqual(await pulizia(db), { sessioni: 0, verifiche: 0, eventi: 0, tentativi: 0, nonConfermati: 0, senzaConsensi: 0, registroCancellazioni: 0, ospiti: 0, sfideConsole: 0, sessioniConsole: 0, registroConsole: 0, giorniAttivi: 0, tavoli: 0, errori: 0, opinioni: 0 });
    assert.deepEqual((await db.selectFrom('deletion_log').select('user_hmac').execute()).map((r) => r.user_hmac), ['e'.repeat(64)]);
  } finally { await t.chiudi(); }
});
