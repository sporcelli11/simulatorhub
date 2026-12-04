// Backup e ripristino su Postgres vero (tools/db/backup.sh e tools/db/ripristina.sh): dump cifrato con age verso una
// chiave pubblica, ripristino in un database nuovo con il registro delle cancellazioni del database in uso (gli account
// cancellati dopo il backup non tornano), tutte le tabelle uguali riga per riga, permessi dell'app tornati (lettura e
// scrittura sì, DDL no), rifiuti giusti: database non vuoto, chiave age sbagliata, chiave pubblica non valida, registro
// mancante, chiave delle cancellazioni mancante o sbagliata; il dump in chiaro non tocca il disco. Servono age,
// pg_dump e pg_restore (PG_BIN se non sono nel PATH) di versione >= a quella del server: se mancano la prova si salta
// dicendo perché; con BACKUP_PROVA_OBBLIGATORIA=1 (la CI) saltarla è un errore.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { databaseDiProva, ADMIN, RUOLI } from './aiuto.mjs';
import { rigaRegistro } from '../../services/api/src/registro-cancellazioni.js';

const RADICE = fileURLToPath(new URL('../../', import.meta.url));
const bin = (x) => (process.env.PG_BIN ? join(process.env.PG_BIN, x) : x);
const esegui = (cmd, args, env = {}) => spawnSync(cmd, args, { encoding: 'utf8', env: { ...process.env, ...env } });
const TABELLE = ['users', 'sessions', 'auth_accounts', 'verifications', 'profiles', 'roles', 'user_roles', 'games', 'matches',
  'match_players', 'user_game_stats', 'consents', 'security_events', 'login_throttle', 'deletion_log', 'kysely_migration'];
// chiavi del registro delle cancellazioni: quella di oggi, quella di prima (cambiata da poco) e una sbagliata
const CHIAVE = 'Rk7Vq2Lm9Xt4Wb1Nc8Hd3Jf6Gs0Ya5PeTz', PRECEDENTE = 'Mw3Kp8Zr1Vt6Qb4Nd9Hx2Jc7Fs5Ly0GeUa', SBAGLIATA = 'Tb6Nq1Xw8Kr3Vm5Pz0Hd7Jc2Fs9Ly4GeRa';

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

test('backup cifrato e ripristino in un database nuovo: tutto uguale, cancellazioni rifatte, permessi tornati, rifiuti giusti', async (t) => {
  const motivo = await mancaQualcosa();
  if (motivo){
    assert.ok(process.env.BACKUP_PROVA_OBBLIGATORIA !== '1', `prova del backup obbligatoria, ma ${motivo}`);
    t.skip(motivo);
    return;
  }
  const db = await databaseDiProva();
  const cartella = mkdtempSync(join(tmpdir(), 'tavolata-backup-'));
  const ripristinati = [];
  // come il Worker (DELETE /api/io), con il ruolo dell'app: utente via e riga nel registro, nella stessa transazione
  const cancellaComeIlWorker = (id, chiave) => conClient(db.urlApp, async (c) => {
    const r = await rigaRegistro(id, chiave);
    await c.query('BEGIN');
    await c.query('DELETE FROM users WHERE id = $1', [id]);
    await c.query('INSERT INTO deletion_log (user_hmac, key_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [r.user_hmac, r.key_id]);
    await c.query('COMMIT');
  });
  try {
    // qualche dato in quasi tutte le tabelle (come superutente: l'app non può creare tutto da sola)
    await db.admin(`INSERT INTO users (id, name, email, email_verified, username) VALUES
      ('utente-prova-001', 'Anna', 'anna@esempio.it', true, 'anna'), ('utente-prova-002', 'Bruno', 'bruno@esempio.it', false, NULL),
      ('utente-prova-003', 'Carla', 'carla@esempio.it', true, NULL), ('utente-prova-004', 'Dario', 'dario@esempio.it', true, 'dario')`);
    await db.admin(`INSERT INTO sessions (id, user_id, token, expires_at) VALUES ('sessione-001', 'utente-prova-001', 'token-001', now() + interval '1 day'),
      ('sessione-004', 'utente-prova-004', 'token-004', now() + interval '1 day')`);
    await db.admin(`INSERT INTO profiles (user_id, display_name) VALUES ('utente-prova-001', 'Anna'), ('utente-prova-004', 'Dario')`);
    await db.admin(`INSERT INTO consents (user_id, kind, version) VALUES ('utente-prova-001', 'privacy', '2026-12'), ('utente-prova-001', 'eta_minima', '2026-12')`);
    await db.admin(`INSERT INTO games (id, name, status) VALUES ('gioco-prova', 'Gioco di prova', 'gioca') ON CONFLICT DO NOTHING`);
    await db.admin(`INSERT INTO matches (id, game_id, seats, moves, started_at, ended_at) VALUES ('${'ab'.repeat(16)}', 'gioco-prova', 2, 40, now() - interval '5 minutes', now())`);
    await db.admin(`INSERT INTO match_players (match_id, seat, kind, user_id, bot_level, outcome, points) VALUES
      ('${'ab'.repeat(16)}', 0, 'utente', 'utente-prova-001', NULL, 'vinto', 70), ('${'ab'.repeat(16)}', 1, 'utente', 'utente-prova-004', NULL, 'perso', 50)`);
    await db.admin(`INSERT INTO user_game_stats (user_id, game_id, played, won, points_total) VALUES ('utente-prova-001', 'gioco-prova', 1, 1, 70)`);
    await db.admin(`INSERT INTO security_events (kind, user_id) VALUES ('accesso', 'utente-prova-001')`);
    await cancellaComeIlWorker('utente-prova-003', CHIAVE);              // cancellata PRIMA del backup

    const chiave = join(cartella, 'chiave.key');
    const gen = esegui('age-keygen', ['-o', chiave]);
    assert.equal(gen.status, 0, gen.stderr);
    const pubblica = readFileSync(chiave, 'utf8').match(/age1[0-9a-z]{58}/)[0];

    // una chiave pubblica non valida: nessun file
    const male = esegui(join(RADICE, 'tools/db/backup.sh'), [], { BACKUP_DATABASE_URL: db.urlProprietario, BACKUP_CHIAVE_PUBBLICA: 'age1nonvalida', BACKUP_DESTINAZIONE: 'cartella', BACKUP_CARTELLA: join(cartella, 'uscita') });
    assert.notEqual(male.status, 0);
    assert.match(male.stderr, /non è una chiave pubblica age/);

    // il dump in chiaro non tocca il disco: un age finto davanti nel PATH lascia cifrare quello vero e, a flusso finito
    // (prima che il backup cancelli la sua cartella), cerca nella cartella temporanea file che iniziano con «PGDMP»
    const finto = join(cartella, 'finto'), temporanea = join(cartella, 'tmp'), visti = join(cartella, 'visti.txt');
    mkdirSync(finto); mkdirSync(temporanea);
    const ageVero = esegui('sh', ['-c', 'command -v age']).stdout.trim();
    writeFileSync(join(finto, 'age'), `#!/usr/bin/env bash
"${ageVero}" "$@"; s=$?
find "${temporanea}" -type f | while read -r f; do echo "$f $(head -c 5 "$f")"; done >> "${visti}"
exit $s
`);
    chmodSync(join(finto, 'age'), 0o755);
    const b = esegui(join(RADICE, 'tools/db/backup.sh'), [], { BACKUP_DATABASE_URL: db.urlProprietario, BACKUP_CHIAVE_PUBBLICA: pubblica, BACKUP_DESTINAZIONE: 'cartella', BACKUP_CARTELLA: join(cartella, 'uscita'),
      PATH: `${finto}:${process.env.PATH}`, TMPDIR: temporanea });
    assert.equal(b.status, 0, b.stderr);
    const fileVisti = readFileSync(visti, 'utf8').trim().split('\n');
    assert.ok(fileVisti.some((r) => /\.dump\.age age-e$/.test(r)), `l'age finto ha guardato mentre cifrava: ${fileVisti}`);
    assert.deepEqual(fileVisti.filter((r) => r.endsWith(' PGDMP')), [], 'nessun dump in chiaro sul disco durante il backup');
    assert.deepEqual(readdirSync(temporanea), [], 'la cartella temporanea del backup è cancellata');
    assert.ok(!(b.stdout + b.stderr).includes('prova-tavolata'), 'la password non si stampa');
    const [nome] = readdirSync(join(cartella, 'uscita'));
    assert.match(nome, /^tavolata-\d{8}T\d{6}Z\.dump\.age$/);
    const file = join(cartella, 'uscita', nome);
    const testa = readFileSync(file);
    assert.ok(testa.subarray(0, 21).toString() === 'age-encryption.org/v1', 'file cifrato con age');
    assert.ok(!testa.includes('anna@esempio.it') && !testa.includes('PGDMP'), 'niente in chiaro');

    // DOPO il backup: Anna cancella l'account (chiave di oggi); Bruno lo aveva cancellato con la chiave di prima
    await cancellaComeIlWorker('utente-prova-002', PRECEDENTE);
    await cancellaComeIlWorker('utente-prova-001', CHIAVE);

    const nuovo = async (suffisso) => {
      const nomeDb = `${db.nome}_${suffisso}`;
      await conClient(ADMIN, (c) => c.query(`CREATE DATABASE ${nomeDb} OWNER ${RUOLI.proprietario}`));
      ripristinati.push(nomeDb);
      return conDatabase(db.urlProprietario, nomeDb);
    };
    const conRegistro = { RIPRISTINO_REGISTRO_URL: db.urlProprietario, CANCELLAZIONI_CHIAVE: CHIAVE, CANCELLAZIONI_CHIAVE_PRECEDENTE: PRECEDENTE, RIPRISTINO_SENZA_REGISTRO: '' };
    const ripristina = (url, env = {}, chiavePrivata = chiave) => esegui(join(RADICE, 'tools/db/ripristina.sh'), [file],
      { BACKUP_CHIAVE_PRIVATA: chiavePrivata, RIPRISTINO_DATABASE_URL: url, ...conRegistro, ...env });
    const vuoto = (url) => conClient(url, async (c) => (await c.query(`SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public'`)).rows[0].n === 0);

    // con la chiave age sbagliata non si decifra (e il database resta vuoto)
    const altra = join(cartella, 'altra.key');
    esegui('age-keygen', ['-o', altra]);
    const urlR = await nuovo('r');
    const sbagliata = ripristina(urlR, {}, altra);
    assert.notEqual(sbagliata.status, 0);
    assert.match(sbagliata.stderr, /non si decifra/);

    // senza il registro del database in uso (e senza dichiararlo) si rifiuta
    const senzaRegistro = ripristina(urlR, { RIPRISTINO_REGISTRO_URL: '' });
    assert.notEqual(senzaRegistro.status, 0);
    assert.match(senzaRegistro.stderr, /RIPRISTINO_REGISTRO_URL/);
    // il registro ha righe ma manca la chiave: si rifiuta
    const senzaChiave = ripristina(urlR, { CANCELLAZIONI_CHIAVE: '', CANCELLAZIONI_CHIAVE_PRECEDENTE: '' });
    assert.notEqual(senzaChiave.status, 0);
    assert.match(senzaChiave.stderr, /manca CANCELLAZIONI_CHIAVE/);
    // chiave sbagliata: si rifiuta, non si salta in silenzio; manca la chiave di prima: idem
    const chiaveSbagliata = ripristina(urlR, { CANCELLAZIONI_CHIAVE: SBAGLIATA, CANCELLAZIONI_CHIAVE_PRECEDENTE: '' });
    assert.notEqual(chiaveSbagliata.status, 0);
    assert.match(chiaveSbagliata.stderr, /chiave sbagliata/);
    const soloDiOggi = ripristina(urlR, { CANCELLAZIONI_CHIAVE_PRECEDENTE: '' });
    assert.notEqual(soloDiOggi.status, 0);
    assert.match(soloDiOggi.stderr, /chiave sbagliata/);
    assert.ok(await vuoto(urlR), 'dopo ogni rifiuto il database di destinazione resta vuoto');

    // ripristino con il registro: Anna e Bruno, cancellati dopo il backup, non tornano
    const r = ripristina(urlR);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, /registro delle cancellazioni del database in uso: 3 righe; utenti nel backup: 3; da cancellare di nuovo: 2/);
    assert.match(r.stdout, /utenti\s+1\n/);
    assert.match(r.stdout, /cancellazioni\s+3\n/);
    assert.ok(!/anna|bruno|esempio\.it|utente-prova/.test(r.stdout + r.stderr), 'niente dati personali stampati');

    // ogni tabella uguale riga per riga al database in uso (registro compreso, con le date al microsecondo)
    const impronte = (url) => conClient(url, async (c) => {
      const out = {};
      for (const tab of TABELLE) out[tab] = (await c.query(`SELECT count(*)::int AS n, md5(coalesce(string_agg(x::text, '|' ORDER BY x::text), '')) AS h FROM ${tab} x`)).rows[0];
      return out;
    });
    const prima = await impronte(db.urlProprietario), dopo = await impronte(urlR);
    assert.deepEqual(dopo, prima);
    assert.ok(prima.users.n === 1 && prima.deletion_log.n === 3 && prima.matches.n === 1 && prima.kysely_migration.n >= 2);
    const posti = await conClient(urlR, async (c) => (await c.query('SELECT seat, user_id FROM match_players ORDER BY seat')).rows);
    assert.deepEqual(posti, [{ seat: 0, user_id: null }, { seat: 1, user_id: 'utente-prova-004' }]);   // il posto di Anna resta anonimo

    // l'app nel database ripristinato: legge e scrive dove può, niente DDL, niente modifiche alle partite; il registro
    // lo può solo aggiungere
    const urlAppR = conDatabase(db.urlApp, ripristinati[0]);
    await conClient(urlAppR, async (c) => {
      assert.equal((await c.query('SELECT count(*)::int AS n FROM users')).rows[0].n, 1);
      await c.query(`INSERT INTO security_events (kind) VALUES ('accesso')`);
      await c.query(`INSERT INTO deletion_log (user_hmac, key_id) VALUES ($1, $2)`, ['e'.repeat(64), 'f'.repeat(16)]);
      await assert.rejects(c.query('SELECT * FROM deletion_log'), (e) => e.code === '42501');
      await assert.rejects(c.query('UPDATE matches SET moves = 0'), (e) => e.code === '42501');
      await assert.rejects(c.query('CREATE TABLE intrusa (a int)'), (e) => e.code === '42501');
    });

    // mai sopra un database che ha già delle tabelle
    const ancora = ripristina(urlR);
    assert.notEqual(ancora.status, 0);
    assert.match(ancora.stderr, /non è vuoto/);

    // database in uso perso (dichiarato): il ripristino si fa, avvisa, e gli account cancellati dopo il backup tornano.
    // È il rischio scritto in 05 e 06 §7: prima il ripristino a un momento preciso di Neon, poi le richieste a mano.
    const urlP = await nuovo('p');
    const perso = ripristina(urlP, { RIPRISTINO_REGISTRO_URL: '', RIPRISTINO_SENZA_REGISTRO: 'si' });
    assert.equal(perso.status, 0, perso.stderr);
    assert.match(perso.stderr, /ATTENZIONE, senza il registro/);
    assert.match(perso.stdout, /utenti\s+3\n/);
  } finally {
    rmSync(cartella, { recursive: true, force: true });
    for (const nomeDb of ripristinati) await conClient(ADMIN, (c) => c.query(`DROP DATABASE IF EXISTS ${nomeDb} WITH (FORCE)`));
    await db.chiudi();
  }
});
