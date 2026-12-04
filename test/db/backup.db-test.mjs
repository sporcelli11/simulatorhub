// Backup e ripristino su Postgres vero (tools/db/backup.sh e tools/db/ripristina.sh): dump cifrato con age verso una
// chiave pubblica, ripristino in un database nuovo, tutte le tabelle uguali riga per riga, permessi dell'app tornati
// (lettura e scrittura sì, DDL no), rifiuto di un database non vuoto, di una chiave sbagliata e di una chiave pubblica
// non valida. Servono age, pg_dump e pg_restore (PG_BIN se non sono nel PATH) di versione >= a quella del server: se
// mancano la prova si salta dicendo perché; con BACKUP_PROVA_OBBLIGATORIA=1 (la CI) saltarla è un errore.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { databaseDiProva, ADMIN, RUOLI } from './aiuto.mjs';

const RADICE = fileURLToPath(new URL('../../', import.meta.url));
const bin = (x) => (process.env.PG_BIN ? join(process.env.PG_BIN, x) : x);
const esegui = (cmd, args, env = {}) => spawnSync(cmd, args, { encoding: 'utf8', env: { ...process.env, ...env } });
const TABELLE = ['users', 'sessions', 'auth_accounts', 'verifications', 'profiles', 'roles', 'user_roles', 'games', 'matches',
  'match_players', 'user_game_stats', 'consents', 'security_events', 'login_throttle', 'kysely_migration'];

async function conClient(url, fn){
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return await fn(c); } finally { await c.end(); }
}
const conDatabase = (base, database) => { const u = new URL(base); u.pathname = `/${database}`; return u.toString(); };

/** Perché la prova non si può fare qui (null se si può). */
async function mancaQualcosa(){
  if (esegui('age', ['--version']).status !== 0) return 'manca age';
  const v = esegui(bin('pg_dump'), ['--version']);
  if (v.status !== 0) return 'manca pg_dump';
  const client = Number(v.stdout.match(/(\d+)\.\d+/)?.[1]);
  const server = await conClient(ADMIN, async (c) => Math.floor(Number((await c.query('SHOW server_version_num')).rows[0].server_version_num) / 10000));
  if (client < server) return `pg_dump ${client} è più vecchio del server (${server}): impostare PG_BIN`;
  return null;
}

test('backup cifrato e ripristino in un database nuovo: tutto uguale, permessi dell\'app tornati, rifiuti giusti', async (t) => {
  const motivo = await mancaQualcosa();
  if (motivo){
    assert.ok(process.env.BACKUP_PROVA_OBBLIGATORIA !== '1', `prova del backup obbligatoria, ma ${motivo}`);
    t.skip(motivo);
    return;
  }
  const db = await databaseDiProva();
  const cartella = mkdtempSync(join(tmpdir(), 'tavolata-backup-'));
  const ripristinati = [];
  try {
    // qualche dato in quasi tutte le tabelle (come superutente: l'app non può creare tutto da sola)
    await db.admin(`INSERT INTO users (id, name, email, email_verified, username) VALUES
      ('utente-prova-001', 'Anna', 'anna@esempio.it', true, 'anna'), ('utente-prova-002', 'Bruno', 'bruno@esempio.it', false, NULL)`);
    await db.admin(`INSERT INTO sessions (id, user_id, token, expires_at) VALUES ('sessione-001', 'utente-prova-001', 'token-001', now() + interval '1 day')`);
    await db.admin(`INSERT INTO profiles (user_id, display_name) VALUES ('utente-prova-001', 'Anna')`);
    await db.admin(`INSERT INTO consents (user_id, kind, version) VALUES ('utente-prova-001', 'privacy', '2026-12'), ('utente-prova-001', 'eta_minima', '2026-12')`);
    await db.admin(`INSERT INTO games (id, name, status) VALUES ('gioco-prova', 'Gioco di prova', 'gioca') ON CONFLICT DO NOTHING`);
    await db.admin(`INSERT INTO matches (id, game_id, seats, moves, started_at, ended_at) VALUES ('${'ab'.repeat(16)}', 'gioco-prova', 2, 40, now() - interval '5 minutes', now())`);
    await db.admin(`INSERT INTO match_players (match_id, seat, kind, user_id, bot_level, outcome, points) VALUES
      ('${'ab'.repeat(16)}', 0, 'utente', 'utente-prova-001', NULL, 'vinto', 70), ('${'ab'.repeat(16)}', 1, 'computer', NULL, 'facile', 'perso', 50)`);
    await db.admin(`INSERT INTO user_game_stats (user_id, game_id, played, won, points_total) VALUES ('utente-prova-001', 'gioco-prova', 1, 1, 70)`);
    await db.admin(`INSERT INTO security_events (kind, user_id) VALUES ('accesso', 'utente-prova-001')`);

    const chiave = join(cartella, 'chiave.key');
    const gen = esegui('age-keygen', ['-o', chiave]);
    assert.equal(gen.status, 0, gen.stderr);
    const pubblica = readFileSync(chiave, 'utf8').match(/age1[0-9a-z]{58}/)[0];

    // una chiave pubblica non valida: nessun file
    const male = esegui(join(RADICE, 'tools/db/backup.sh'), [], { BACKUP_DATABASE_URL: db.urlProprietario, BACKUP_CHIAVE_PUBBLICA: 'age1nonvalida', BACKUP_DESTINAZIONE: 'cartella', BACKUP_CARTELLA: join(cartella, 'uscita') });
    assert.notEqual(male.status, 0);
    assert.match(male.stderr, /non è una chiave pubblica age/);

    const b = esegui(join(RADICE, 'tools/db/backup.sh'), [], { BACKUP_DATABASE_URL: db.urlProprietario, BACKUP_CHIAVE_PUBBLICA: pubblica, BACKUP_DESTINAZIONE: 'cartella', BACKUP_CARTELLA: join(cartella, 'uscita') });
    assert.equal(b.status, 0, b.stderr);
    assert.ok(!(b.stdout + b.stderr).includes('prova-tavolata'), 'la password non si stampa');
    const [nome] = readdirSync(join(cartella, 'uscita'));
    assert.match(nome, /^tavolata-\d{8}T\d{6}Z\.dump\.age$/);
    const file = join(cartella, 'uscita', nome);
    const testa = readFileSync(file);
    assert.ok(testa.subarray(0, 21).toString() === 'age-encryption.org/v1', 'file cifrato con age');
    assert.ok(!testa.includes('anna@esempio.it') && !testa.includes('PGDMP'), 'niente in chiaro');

    const nuovo = async (suffisso) => {
      const nomeDb = `${db.nome}_${suffisso}`;
      await conClient(ADMIN, (c) => c.query(`CREATE DATABASE ${nomeDb} OWNER ${RUOLI.proprietario}`));
      ripristinati.push(nomeDb);
      return conDatabase(db.urlProprietario, nomeDb);
    };
    const ripristina = (url, chiavePrivata = chiave) => esegui(join(RADICE, 'tools/db/ripristina.sh'), [file], { BACKUP_CHIAVE_PRIVATA: chiavePrivata, RIPRISTINO_DATABASE_URL: url });

    // con la chiave sbagliata non si decifra (e il database resta vuoto)
    const altra = join(cartella, 'altra.key');
    esegui('age-keygen', ['-o', altra]);
    const urlR = await nuovo('r');
    const sbagliata = ripristina(urlR, altra);
    assert.notEqual(sbagliata.status, 0);
    assert.match(sbagliata.stderr, /non si decifra/);

    const r = ripristina(urlR);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /utenti\s+2/);

    // ogni tabella uguale riga per riga
    const impronte = (url) => conClient(url, async (c) => {
      const out = {};
      for (const tab of TABELLE) out[tab] = (await c.query(`SELECT count(*)::int AS n, md5(coalesce(string_agg(x::text, '|' ORDER BY x::text), '')) AS h FROM ${tab} x`)).rows[0];
      return out;
    });
    const prima = await impronte(db.urlProprietario), dopo = await impronte(urlR);
    assert.deepEqual(dopo, prima);
    assert.ok(prima.users.n === 2 && prima.matches.n === 1 && prima.kysely_migration.n >= 1);

    // l'app nel database ripristinato: legge e scrive dove può, niente DDL, niente modifiche alle partite
    const urlAppR = conDatabase(db.urlApp, ripristinati[0]);
    await conClient(urlAppR, async (c) => {
      assert.equal((await c.query('SELECT count(*)::int AS n FROM users')).rows[0].n, 2);
      await c.query(`INSERT INTO security_events (kind) VALUES ('accesso')`);
      await assert.rejects(c.query('UPDATE matches SET moves = 0'), (e) => e.code === '42501');
      await assert.rejects(c.query('CREATE TABLE intrusa (a int)'), (e) => e.code === '42501');
    });

    // mai sopra un database che ha già delle tabelle
    const ancora = ripristina(urlR);
    assert.notEqual(ancora.status, 0);
    assert.match(ancora.stderr, /non è vuoto/);
  } finally {
    rmSync(cartella, { recursive: true, force: true });
    for (const nomeDb of ripristinati) await conClient(ADMIN, (c) => c.query(`DROP DATABASE IF EXISTS ${nomeDb} WITH (FORCE)`));
    await db.chiudi();
  }
});
