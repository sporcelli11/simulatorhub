// Punti esperienza, Descoin, traguardi e classifiche (G14, «Poi»); gli ospiti non si tracciano (G28) su Postgres vero (npm run test:db).
// Li scrive solo il tavolo, nella transazione della partita: qui si gioca una partita al tavolo (logica pura), la si
// scrive con scriviPartita e si guardano le righe. Le regole sono in packages/giocatore/src/progressi.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'kysely';
import { databaseDiProva } from './aiuto.mjs';
import { servizioEsterni, envProva, apiDiProva, Browser, consensi, datiRegistrazione, registraConLink } from './aiuto-api.mjs';
import { sincronizzaGiochi } from '../../services/db/src/giochi.js';
import { scriviPartita } from '../../services/api/src/partite.js';
import { assicuraProgressi } from '../../services/api/src/progressi.js';
import { improntaSessione } from '../../services/api/src/sessione-tavolo.js';
import { createTable, handle, stateFor, tick } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';
import { DESCOIN, PUNTI } from '../../packages/giocatore/src/progressi.js';
import { giornoDi, giocoSfida, semeSfida } from '../../packages/giocatore/src/sfida.js';

let t, prova, env;
test.before(async () => {
  t = await databaseDiProva();
  await sincronizzaGiochi(t.dbProprietario);
  prova = apiDiProva(servizioEsterni());
  env = envProva(t.urlApp);
});
test.after(async () => { prova?.ripristina(); await t?.chiudi(); });

const righe = async (q, db = t.dbApp) => (await q.execute(db)).rows;
const browser = {};
async function registra(email, username){
  prova.avanti();
  const b = new Browser(prova.api, env);
  browser[username] = b;
  await registraConLink(b, email, { nome: username });
  return (await righe(sql`SELECT id FROM users WHERE email = ${email}`))[0].id;
}
const sessioneDi = async (u) => improntaSessione((await righe(sql`SELECT id FROM sessions WHERE user_id = ${u} ORDER BY created_at DESC LIMIT 1`))[0].id);
const key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');

/** Una partita intera al tavolo: posti = utenti (id) o ospiti (null, con nome e animale). → la partita in coda. */
async function partita(gioco, posti, { bot, chiavi = [], sfida = false, adesso = 1000 } = {}){
  const table = createTable('ABCDE', adesso);
  const atts = [];
  for (const [i, utente] of posti.entries()){
    const att = { role: 'p', ...(utente ? { utente, sessione: await sessioneDi(utente) } : {}) };
    assert.ok((await handle(table, att, { t: 'ciao', name: `Ospite ${i}`, key: chiavi[i] || key(i), animale: 'gatto' }, { games, now: adesso })).ok);
    atts.push(att);
  }
  if (sfida) assert.ok((await handle(table, atts[0], { t: 'sfida' }, { games, now: adesso })).ok);
  else await handle(table, atts[0], { t: 'gioco', game: gioco }, { games, now: adesso });
  if (bot) await handle(table, atts[0], { t: 'bot', level: bot }, { games, now: adesso });
  await handle(table, atts[0], { t: 'via' }, { games, now: adesso + 1000 });
  let guard = 0;
  while (table.phase === 'partita'){
    for (const att of atts){
      const s = stateFor(table, att, { games });
      if (s.legal.length) assert.ok((await handle(table, att, { t: 'mossa', action: s.legal[0] }, { games, now: adesso + 2000 })).ok);
    }
    if (table.botAt != null) tick(table, { games, now: table.botAt });
    assert.ok(++guard < 500);
  }
  return table.daScrivere?.[0] ?? null;
}
const progressi = async (u) => (await righe(sql`SELECT xp, descoin FROM user_progress WHERE user_id = ${u}`))[0];
const esito = async (u, partitaId) => (await righe(sql`SELECT outcome FROM match_players WHERE match_id = ${partitaId} AND user_id = ${u}`))[0].outcome;
const registro = async (u, partitaId) => (await righe(sql`SELECT reason, detail, vs_computer, amount FROM descoin_ledger WHERE user_id = ${u} AND match_id = ${partitaId} ORDER BY id`));

test('prima partita contro il computer: 500 Descoin d\'inizio, punti, Descoin della partita, traguardi; due volte = una', async () => {
  const anna = await registra('anna@esempio.it', 'anna');
  const p = await partita('briscola', [anna], { bot: 'facile' });
  assert.equal(await scriviPartita(t.dbApp, p, { games }), 'scritta');
  const vinto = (await esito(anna, p.id)) === 'vinto';
  // Briscola: circa 20-30 minuti → partita «media», 15 Descoin; la vittoria contro il computer facile altrettanti
  const voci = await registro(anna, p.id);
  assert.deepEqual(voci.filter((v) => v.reason !== 'traguardo'), [
    { reason: 'partita', detail: null, vs_computer: true, amount: 15 }, ...(vinto ? [{ reason: 'vittoria', detail: null, vs_computer: true, amount: 15 }] : [])]);
  const traguardi = voci.filter((v) => v.reason === 'traguardo').map((v) => v.detail);
  assert.deepEqual(traguardi, ['prima-partita', ...(vinto ? ['prima-vittoria'] : [])]);
  assert.deepEqual((await righe(sql`SELECT achievement_id FROM user_achievements WHERE user_id = ${anna} ORDER BY 1`)).map((r) => r.achievement_id), traguardi.slice().sort());
  const atteso = { xp: PUNTI.partita + PUNTI.giocoNuovo + (vinto ? PUNTI.vittoria : 0), descoin: DESCOIN.inizio + 15 + 50 + (vinto ? 15 + 50 : 0) };
  assert.deepEqual(await progressi(anna), atteso);
  // il saldo è la somma del registro
  assert.equal((await righe(sql`SELECT sum(amount)::int AS s FROM descoin_ledger WHERE user_id = ${anna}`))[0].s, atteso.descoin);
  // il tavolo riprova la stessa partita: niente di nuovo
  assert.equal(await scriviPartita(t.dbApp, p, { games }), 'gia-scritta');
  assert.deepEqual(await progressi(anna), atteso);
  // i Descoin d'inizio una volta sola
  await t.dbApp.transaction().execute((x) => assicuraProgressi(x, anna));
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM descoin_ledger WHERE user_id = ${anna} AND reason = 'inizio'`))[0].n, 1);
  // la seconda partita dello stesso gioco: niente «gioco nuovo»
  const prima = await progressi(anna);
  const q = await partita('briscola', [anna], { bot: 'facile' });
  assert.equal(await scriviPartita(t.dbApp, q, { games }), 'scritta');
  const v2 = (await esito(anna, q.id)) === 'vinto';
  assert.equal((await progressi(anna)).xp, prima.xp + PUNTI.partita + (v2 ? PUNTI.vittoria : 0));
});

test('chi ha lasciato il posto al computer: la partita conta nelle statistiche, ma niente punti né Descoin', async () => {
  const bea = await registra('bea@esempio.it', 'bea');
  const p = await partita('briscola', [bea], { bot: 'facile' });
  const lasciata = { ...p, posti: p.posti.map((x) => (x.utente ? { ...x, lasciato: true } : x)) };
  assert.equal(await scriviPartita(t.dbApp, lasciata, { games }), 'scritta');
  assert.deepEqual(await progressi(bea), { xp: 0, descoin: DESCOIN.inizio });
  assert.deepEqual(await registro(bea, p.id), []);
  assert.equal((await righe(sql`SELECT played FROM user_game_stats WHERE user_id = ${bea}`))[0].played, 1);
});

test('tetto della settimana contro il computer: oltre il tetto, 2 Descoin a partita; il tetto con le persone è a parte', async () => {
  const carlo = await registra('carlo@esempio.it', 'carlo');
  await t.dbApp.transaction().execute((x) => assicuraProgressi(x, carlo));
  await righe(sql`INSERT INTO descoin_ledger (user_id, reason, vs_computer, amount) VALUES (${carlo}, 'partita', true, ${DESCOIN.tetto.computer})`, t.dbProprietario);
  const p = await partita('briscola', [carlo], { bot: 'bravo' });
  assert.equal(await scriviPartita(t.dbApp, p, { games }), 'scritta');
  assert.deepEqual((await registro(carlo, p.id)).filter((v) => v.reason !== 'traguardo'), [{ reason: 'partita', detail: null, vs_computer: true, amount: DESCOIN.oltre }]);
});

test('ospiti (G28): niente codice, nome né animale verso il server; soli ospiti non vanno in coda; con un utente il posto è «ospite» senza codice', async () => {
  // due ospiti senza computer, un ospite con il computer: niente in coda
  assert.equal(await partita('briscola', [null, null]), null);
  assert.equal(await partita('briscola', [null], { bot: 'facile' }), null);
  // un utente e un ospite: in coda, ma il posto dell'ospite non porta niente che lo riconosca
  const flavia = await registra('flavia@esempio.it', 'flavia');
  const p = await partita('briscola', [flavia, null]);
  assert.deepEqual(p.posti[1], { utente: null });
  assert.equal(await scriviPartita(t.dbApp, p, { games }), 'scritta');
  const posti = await righe(sql`SELECT kind, user_id, guest_id FROM match_players WHERE match_id = ${p.id} ORDER BY seat`);
  assert.deepEqual(posti.map((x) => [x.kind, x.guest_id]), [['utente', null], ['ospite', null]]);
  // una coda vecchia (di prima del 19/12/2026) con i codici degli ospiti: i codici non si scrivono
  const vecchia = { ...p, id: 'e'.repeat(32), posti: [p.posti[0], { utente: null, ospite: '3'.repeat(64), nome: 'Nonna', animale: 'gatto' }] };
  assert.equal(await scriviPartita(t.dbApp, vecchia, { games }), 'scritta');
  const soliOspiti = { ...vecchia, id: 'd'.repeat(32), posti: [{ utente: null, ospite: '4'.repeat(64) }, { utente: null, ospite: '3'.repeat(64) }] };
  assert.equal(await scriviPartita(t.dbApp, soliOspiti, { games }), 'senza-utenti');
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM guest_players`))[0].n, 0);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM match_players WHERE guest_id IS NOT NULL`))[0].n, 0);
});

test('stesso gruppo di persone: dalla 7ª partita in 24 ore la vittoria vale metà', async () => {
  const dario = await registra('dario@esempio.it', 'dario');
  const elena = await registra('elena@esempio.it', 'elena');
  let ultima;
  for (let i = 0; i < DESCOIN.gruppo.da; i++){
    ultima = await partita('briscola', [dario, elena]);
    assert.equal(await scriviPartita(t.dbApp, ultima, { games }), 'scritta');
  }
  const vincitore = (await righe(sql`SELECT user_id FROM match_players WHERE match_id = ${ultima.id} AND outcome = 'vinto'`))[0]?.user_id;
  if (!vincitore) return;   // patta: niente vittoria da controllare
  const vittoria = (await registro(vincitore, ultima.id)).find((v) => v.reason === 'vittoria');
  assert.deepEqual(vittoria, { reason: 'vittoria', detail: null, vs_computer: false, amount: Math.round(15 * DESCOIN.gruppo.quota) });
});

test('GET /api/io/progressi: livello, Descoin, traguardi, ultima partita; senza entrare 401', async () => {
  const fede = await registra('fede@esempio.it', 'fede');
  const b = browser.fede;
  let r = await b.json('/api/io/progressi');
  assert.equal(r.status, 200);
  assert.equal(r.corpo.descoin, DESCOIN.inizio, 'la prima volta: i Descoin d\'inizio');
  assert.deepEqual(r.corpo.livello, { livello: 1, dentro: 0, serve: 100 });
  assert.equal(r.corpo.ultimaPartita, null);
  assert.ok(r.corpo.traguardi.every((g) => g.preso === null));
  const p = await partita('scopa', [fede], { bot: 'normale' });
  assert.equal(await scriviPartita(t.dbApp, p, { games }), 'scritta');
  r = await b.json('/api/io/progressi');
  const conti = await progressi(fede);
  assert.equal(r.corpo.descoin, conti.descoin);
  assert.equal(r.corpo.xp, conti.xp);
  assert.equal(r.corpo.ultimaPartita.gioco, 'scopa');
  assert.equal(r.corpo.ultimaPartita.descoin, conti.descoin - DESCOIN.inizio);
  assert.ok(r.corpo.ultimaPartita.traguardi.includes('prima-partita'));
  assert.ok(r.corpo.traguardi.find((g) => g.id === 'prima-partita').preso);
  // nessun id di partita, di utente o di sessione nella risposta
  assert.ok(!JSON.stringify(r.corpo).includes(p.id) && !JSON.stringify(r.corpo).includes(fede));
  // i dati esportati comprendono progressi, Descoin e traguardi
  const dati = (await b.json('/api/io/dati')).corpo;
  assert.equal(dati.progressi.descoin, conti.descoin);
  assert.equal(dati.descoin.length, (await righe(sql`SELECT count(*)::int AS n FROM descoin_ledger WHERE user_id = ${fede}`))[0].n);
  assert.ok(dati.traguardi.length >= 1);
  assert.deepEqual(dati.diritti, [], 'oggi nessun diritto: tutto è libero');
  assert.ok(dati.descoin.every((v) => v.currency === 'descoin'));
  // senza sessione
  prova.avanti();
  assert.equal((await new Browser(prova.api, env).json('/api/io/progressi')).status, 401);
});

test('GET /api/classifiche: partite fra persone della settimana, almeno 10, con il nome al tavolo; niente id né ospiti', async () => {
  // due account giocano 10 partite fra loro (gli ospiti non entrano più: G28)
  const gino = await registra('gino@esempio.it', 'gino'), ugo = await registra('ugo@esempio.it', 'ugo');
  for (let i = 0; i < 10; i++){ const p = await partita('briscola', [gino, ugo]); assert.equal(await scriviPartita(t.dbApp, p, { games }), 'scritta'); }
  // il tavolo di prova gioca nel 1970 (orologio finto): le partite si portano a oggi
  await righe(sql`UPDATE matches SET ended_at = now() - interval '1 minute' WHERE ended_at < '2000-01-01'`, t.dbProprietario);
  prova.avanti();
  const b = new Browser(prova.api, env);
  const r = await b.json('/api/classifiche?gioco=briscola&periodo=settimana');
  assert.equal(r.status, 200);
  assert.equal(r.corpo.minimo, 10);
  // Dario ed Elena hanno 7 partite: non entrano; Gino e Ugo sì, con 10 partite. Gli ospiti mai
  assert.deepEqual(r.corpo.righe.map((x) => [x.nome, !!x.ospite, x.partite]).sort(), [['gino', false, 10], ['ugo', false, 10]]);
  assert.deepEqual(r.corpo.righe.map((x) => x.posto), [1, 2]);
  assert.ok(r.corpo.righe[0].vinte >= r.corpo.righe[1].vinte);
  assert.ok(!/[0-9a-f]{64}|@/.test(JSON.stringify(r.corpo)) && !JSON.stringify(r.corpo).includes(gino), 'né codici, né email, né id');
  assert.equal((await b.json('/api/classifiche?gioco=briscola&periodo=mese')).corpo.righe.length, 2);
  assert.equal((await b.json('/api/classifiche?gioco=scopa&periodo=settimana')).corpo.righe.length, 0, 'contro il computer non conta');
  assert.equal((await b.json('/api/classifiche?gioco=niente')).status, 400);
  assert.equal((await b.json('/api/classifiche?gioco=briscola&periodo=anno')).status, 400);
});

test('GET /api/io/amici: tu e chi ha giocato con te, con una partita basta; senza entrare 401', async () => {
  const dario = (await righe(sql`SELECT id FROM users WHERE email = 'dario@esempio.it'`))[0].id;
  const b = browser.dario;
  const r = await b.json('/api/io/amici?gioco=briscola&periodo=settimana');
  assert.equal(r.status, 200);
  assert.equal(r.corpo.minimo, 1);
  assert.deepEqual(r.corpo.righe.map((x) => [x.nome, x.partite, !!x.io]).sort(), [['dario', 7, true], ['elena', 7, false]]);
  assert.ok(!JSON.stringify(r.corpo).includes(dario));
  // Gino e Ugo non hanno mai giocato con Dario: non ci sono; ospiti mai
  assert.ok(!r.corpo.righe.some((x) => x.ospite || x.nome === 'gino'));
  prova.avanti();
  assert.equal((await new Browser(prova.api, env).json('/api/io/amici?gioco=briscola')).status, 401);
});

test('sfida del giorno: stesso mazzo per tutti, conta la prima del giorno, classifica del giorno; un seme diverso non conta', async () => {
  const gaia = await registra('gaia@esempio.it', 'gaia'), ivo = await registra('ivo@esempio.it', 'ivo');
  const oggi = giornoDi(), gioco = giocoSfida(oggi);
  const a = await partita(null, [gaia], { sfida: true, adesso: Date.now() });
  assert.equal(a.game, gioco);
  assert.equal(a.sfida, oggi);
  assert.equal(a.seed, semeSfida(oggi, ''), 'il seme del giorno (in sviluppo senza segreto)');
  const b = await partita(null, [ivo], { sfida: true, adesso: Date.now() });
  assert.equal(b.seed, a.seed, 'stesso mazzo per tutti');
  assert.equal(await scriviPartita(t.dbApp, a, { games }), 'scritta');
  assert.equal(await scriviPartita(t.dbApp, b, { games }), 'scritta');
  // la seconda sfida dello stesso giorno non cambia la riga
  const a2 = await partita(null, [gaia], { sfida: true, adesso: Date.now() });
  assert.equal(await scriviPartita(t.dbApp, a2, { games }), 'scritta');
  const giorno = await righe(sql`SELECT user_id, match_id FROM daily_challenges WHERE day = ${oggi}::date ORDER BY user_id`);
  assert.equal(giorno.length, 2);
  assert.equal(giorno.find((x) => x.user_id === gaia).match_id, a.id);
  // un seme che non è quello del giorno (segreto diverso): la partita conta, la sfida no
  const zeno = await registra('zeno@esempio.it', 'zeno');
  const z = await partita(null, [zeno], { sfida: true, adesso: Date.now() });
  assert.equal(await scriviPartita(t.dbApp, z, { games, segretoSfida: 'un altro segreto' }), 'scritta');
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM daily_challenges WHERE user_id = ${zeno}`))[0].n, 0);
  // classifica del giorno e stato nei progressi
  const r = await browser.gaia.json('/api/sfida');
  assert.equal(r.status, 200);
  assert.equal(r.corpo.gioco, gioco);
  assert.deepEqual(r.corpo.righe.map((x) => x.nome).sort(), ['gaia', 'ivo']);
  assert.ok(r.corpo.righe.every((x) => ['vinto', 'perso', 'pari'].includes(x.esito)));
  const pr = (await browser.gaia.json('/api/io/progressi')).corpo.sfida;
  assert.equal(pr.fatta, true);
  assert.equal(pr.gioco, gioco);
  assert.equal((await browser.zeno.json('/api/io/progressi')).corpo.sfida.fatta, false);
  assert.equal((await browser.gaia.json('/api/sfida?giorno=ieri')).status, 400);
});

test('POST /api/io/ospite: dal 19/12/2026 gli ospiti non hanno partite sul server (G28), quindi non si porta niente', async () => {
  const chiave = 'ab'.repeat(16), altra = 'cd'.repeat(16);
  assert.equal(await partita('scopa', [null, null], { chiavi: [chiave, altra] }), null, 'soli ospiti: niente in coda');
  const luca = await registra('luca@esempio.it', 'luca');
  const b = browser.luca;
  const prima = await progressi(luca);
  const r = await b.json('/api/io/ospite', { metodo: 'POST', corpo: { chiave } });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.partite, 0);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM user_game_stats WHERE user_id = ${luca}`))[0].n, 0);
  assert.deepEqual(await progressi(luca), prima);
  assert.equal((await b.json('/api/io/ospite', { metodo: 'POST', corpo: { chiave: 'non-una-chiave' } })).status, 400);
});
