// Prove della console di amministrazione (npm run test:db): accesso solo con passkey, chiave di prima attivazione,
// sessioni (scadenza, browser diverso, revoca), conferma per le operazioni irreversibili, registro, permessi del
// database, panoramica con i numeri veri. Passkey vere (firme ES256) da un autenticatore finto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'kysely';
import { databaseDiProva, codiceErrore } from './aiuto.mjs';
import { servizioEsterni, envProva, apiDiProva, Browser, SITO, registraConLink, datiRegistrazione } from './aiuto-api.mjs';
import { AutenticatoreProva } from './autenticatore-prova.mjs';
import { COOKIE, INATTIVITA_MS } from '../../services/api/src/admin/sessione.js';
import { ROTTE_ADMIN } from '../../services/api/src/admin/rotte.js';

const CHIAVE = 'Kq8Wz3Lm5Xt1Vb7Nc2Hd9Jf4Gs6Ya0PeRr';
const ADMIN = { 'x-desco-admin': '1' };

async function ambiente(extra = {}){
  const t = await databaseDiProva();
  const esterni = servizioEsterni();
  const p = apiDiProva(esterni);
  const env = envProva(t.urlApp, { BACKOFFICE_CHIAVE: CHIAVE, ...extra });
  return { t, p, env, browser: () => new Browser(p.api, env), async chiudi(){ p.ripristina(); await t.chiudi(); } };
}

/** Attiva la console con la chiave e una passkey nuova; il browser resta dentro. */
async function attiva(b, aut, { chiave = CHIAVE } = {}){
  const o = await b.json('/api/admin/attivazione/opzioni', { metodo: 'POST', corpo: { chiave, nome: 'Sergio' } });
  if (o.status !== 200) return o;
  return b.json('/api/admin/attivazione', { metodo: 'POST', corpo: { id: o.corpo.id, risposta: aut.crea(o.corpo.opzioni, SITO), nomePasskey: 'Telefono' } });
}

async function entra(b, aut, opz){
  const o = await b.json('/api/admin/accesso/opzioni', { metodo: 'POST', corpo: {} });
  assert.equal(o.status, 200, JSON.stringify(o.corpo));
  return b.json('/api/admin/accesso', { metodo: 'POST', corpo: { id: o.corpo.id, risposta: aut.firma(o.corpo.opzioni, SITO, opz) } });
}

async function conferma(b, aut){
  const o = await b.json('/api/admin/conferma/opzioni', { metodo: 'POST', corpo: {}, intestazioni: ADMIN });
  assert.equal(o.status, 200, JSON.stringify(o.corpo));
  return b.json('/api/admin/conferma', { metodo: 'POST', corpo: { id: o.corpo.id, risposta: aut.firma(o.corpo.opzioni, SITO) }, intestazioni: ADMIN });
}

const registro = async (t) => (await sql`SELECT action, outcome FROM admin_audit ORDER BY id`.execute(t.dbProprietario)).rows.map((r) => `${r.action}:${r.outcome}`);

test('attivazione: solo con la chiave giusta, poi la passkey apre la console; niente cookie dei giocatori', async () => {
  const a = await ambiente();
  try {
    const b = a.browser(), aut = new AutenticatoreProva();
    assert.deepEqual((await b.json('/api/admin/stato')).corpo, { attiva: false, chiave: true, entrato: false });
    assert.equal((await b.json('/api/admin/io')).status, 401);
    const sbagliata = await attiva(b, aut, { chiave: 'una chiave che non è quella giusta' });
    assert.equal(sbagliata.status, 403);
    const r = await attiva(b, aut);
    assert.equal(r.status, 200, JSON.stringify(r.corpo));
    const set = r.r.headers.get('set-cookie');
    assert.match(set, new RegExp(`^${COOKIE}=[A-Za-z0-9_-]{43}; Path=/; HttpOnly; Secure; SameSite=Strict`));
    assert.ok(![...b.cookie.keys()].some((k) => k.startsWith('tavolata')), 'nessun cookie degli account dei giocatori');
    const io = await b.json('/api/admin/io');
    assert.equal(io.status, 200);
    assert.equal(io.corpo.nome, 'Sergio');
    // nel database solo l'impronta del token e la chiave pubblica
    const s = (await sql`SELECT token_hash FROM admin_sessions`.execute(a.t.dbProprietario)).rows;
    assert.equal(s.length, 1);
    assert.notEqual(s[0].token_hash, b.cookie.get(COOKIE));
    assert.deepEqual(await registro(a.t), ['attivazione.chiave-sbagliata:rifiutato', 'attivazione.avviata:ok', 'passkey.aggiunta:ok', 'accesso:ok']);
    assert.equal((await b.json('/api/admin/stato')).corpo.attiva, true);
  } finally { await a.chiudi(); }
});

test('attivazione: senza BACKOFFICE_CHIAVE (o con una chiave debole) non si attiva niente; troppi tentativi bloccano la rete', async () => {
  const a = await ambiente({ BACKOFFICE_CHIAVE: 'corta' });
  try {
    const b = a.browser(), aut = new AutenticatoreProva();
    assert.equal((await b.json('/api/admin/stato')).corpo.chiave, false);
    for (let i = 0; i < 5; i++) assert.equal((await attiva(b, aut, { chiave: 'corta' })).status, 403);
    assert.equal((await attiva(b, aut, { chiave: 'corta' })).status, 429, 'dopo 5 errori in un\'ora la rete aspetta');
    assert.equal((await sql`SELECT count(*)::int AS n FROM admin_passkeys`.execute(a.t.dbProprietario)).rows[0].n, 0);
  } finally { await a.chiudi(); }
});

test('accesso: la passkey giusta entra; una sfida riusata, una firma su un\'altra sfida o senza verifica dell\'utente no', async () => {
  const a = await ambiente();
  try {
    const aut = new AutenticatoreProva();
    assert.equal((await attiva(a.browser(), aut)).status, 200);
    const b = a.browser();
    const ok = await entra(b, aut);
    assert.equal(ok.status, 200, JSON.stringify(ok.corpo));
    assert.equal((await b.json('/api/admin/io')).status, 200);

    // la stessa sfida una seconda volta: no (si cancella quando si usa)
    const c = a.browser();
    const o = await c.json('/api/admin/accesso/opzioni', { metodo: 'POST', corpo: {} });
    const firma = aut.firma(o.corpo.opzioni, SITO);
    assert.equal((await c.json('/api/admin/accesso', { metodo: 'POST', corpo: { id: o.corpo.id, risposta: firma } })).status, 200);
    assert.equal((await c.json('/api/admin/accesso', { metodo: 'POST', corpo: { id: o.corpo.id, risposta: firma } })).status, 403);

    // firma su una sfida diversa da quella data dal server
    const d = a.browser();
    const o2 = await d.json('/api/admin/accesso/opzioni', { metodo: 'POST', corpo: {} });
    assert.equal((await d.json('/api/admin/accesso', { metodo: 'POST', corpo: { id: o2.corpo.id, risposta: aut.firma(o2.corpo.opzioni, SITO, { sfida: 'c2ZpZGEtaW52ZW50YXRhLWRhbC1icm93c2Vy' }) } })).status, 403);
    // firma fatta per un altro sito (origine diversa)
    const o3 = await d.json('/api/admin/accesso/opzioni', { metodo: 'POST', corpo: {} });
    assert.equal((await d.json('/api/admin/accesso', { metodo: 'POST', corpo: { id: o3.corpo.id, risposta: aut.firma(o3.corpo.opzioni, 'https://desco-falso.example') } })).status, 403);
    // contatore che torna indietro: passkey clonata
    const o4 = await d.json('/api/admin/accesso/opzioni', { metodo: 'POST', corpo: {} });
    const [idPk] = aut.chiavi.keys();
    aut.indietro(idPk, 3);
    assert.equal((await d.json('/api/admin/accesso', { metodo: 'POST', corpo: { id: o4.corpo.id, risposta: aut.firma(o4.corpo.opzioni, SITO) } })).status, 403);
    assert.equal((await d.json('/api/admin/io')).status, 401);

    // un dispositivo senza verifica dell'utente (niente impronta né PIN) non entra
    aut.uv = false;
    aut.indietro(idPk, -10);
    assert.equal((await entra(a.browser(), aut)).status, 403);
    // una passkey che il server non conosce
    assert.equal((await entra(a.browser(), new AutenticatoreProva(), { rpID: 'localhost' }).catch(() => ({ status: 'nessuna' }))).status, 'nessuna');
  } finally { await a.chiudi(); }
});

test('sessione: scade per inattività, non vale su un altro browser, si chiude con «Esci» e dall\'elenco', async () => {
  const a = await ambiente();
  try {
    const aut = new AutenticatoreProva();
    const b = a.browser();
    assert.equal((await attiva(b, aut)).status, 200);
    // lo stesso cookie da un browser diverso (altro user agent): no
    const ladro = a.browser();
    ladro.cookie.set(COOKIE, b.cookie.get(COOKIE));
    assert.equal((await ladro.json('/api/admin/io', { intestazioni: { 'user-agent': 'Altro browser/1.0' } })).status, 401);
    // metodi che cambiano qualcosa senza l'intestazione della console: no
    assert.equal((await b.json('/api/admin/esci', { metodo: 'POST', corpo: {} })).status, 403);
    // da un altro sito: no
    assert.equal((await b.json('/api/admin/esci', { metodo: 'POST', corpo: {}, intestazioni: ADMIN, origine: 'https://altro.example' })).status, 403);

    const c = a.browser();
    assert.equal((await entra(c, aut)).status, 200);
    const el = await b.json('/api/admin/sessioni');
    assert.equal(el.corpo.sessioni.filter((s) => s.stato === 'attiva').length, 2);
    const altra = el.corpo.sessioni.find((s) => !s.corrente);
    assert.equal((await b.json(`/api/admin/sessioni/${altra.id}`, { metodo: 'DELETE', intestazioni: ADMIN })).status, 200);
    assert.equal((await c.json('/api/admin/io')).status, 401, 'la sessione chiusa dall\'elenco non vale più');

    assert.equal((await b.json('/api/admin/esci', { metodo: 'POST', corpo: {}, intestazioni: ADMIN })).status, 200);
    assert.equal(b.cookie.has(COOKIE), false);
    assert.equal((await b.json('/api/admin/io')).status, 401);

    // inattività: l'ultimo uso più vecchio di 30 minuti
    const d = a.browser();
    assert.equal((await entra(d, aut)).status, 200);
    await sql`UPDATE admin_sessions SET last_seen_at = now() - ${`${INATTIVITA_MS / 1000 + 5} seconds`}::interval WHERE revoked_at IS NULL`.execute(a.t.dbProprietario);
    assert.equal((await d.json('/api/admin/io')).status, 401);
    const azioni = await registro(a.t);
    for (const x of ['sessione.browser-diverso:rifiutato', 'sessione.chiusa:ok', 'uscita:ok']) assert.ok(azioni.includes(x), x);
  } finally { await a.chiudi(); }
});

test('passkey: aggiungerne e toglierne una chiede la conferma; l\'ultima non si toglie', async () => {
  const a = await ambiente();
  try {
    const aut = new AutenticatoreProva(), aut2 = new AutenticatoreProva();
    const b = a.browser();
    assert.equal((await attiva(b, aut)).status, 200);
    // appena entrato la conferma è fresca; dopo 6 minuti no
    await sql`UPDATE admin_sessions SET confirmed_at = now() - interval '6 minutes'`.execute(a.t.dbProprietario);
    assert.equal((await b.json('/api/admin/passkey/opzioni', { metodo: 'POST', corpo: {}, intestazioni: ADMIN })).corpo.errore, 'riverifica');
    assert.equal((await conferma(b, aut)).status, 200);
    const o = await b.json('/api/admin/passkey/opzioni', { metodo: 'POST', corpo: {}, intestazioni: ADMIN });
    assert.equal(o.status, 200, JSON.stringify(o.corpo));
    assert.equal(o.corpo.opzioni.excludeCredentials.length, 1, 'la passkey che c\'è già non si registra due volte');
    const agg = await b.json('/api/admin/passkey', { metodo: 'POST', corpo: { id: o.corpo.id, risposta: aut2.crea(o.corpo.opzioni, SITO), nomePasskey: 'Computer' }, intestazioni: ADMIN });
    assert.equal(agg.status, 200, JSON.stringify(agg.corpo));
    const elenco = (await b.json('/api/admin/passkey')).corpo.passkey;
    assert.equal(elenco.length, 2);
    // la seconda passkey entra
    assert.equal((await entra(a.browser(), aut2)).status, 200);
    // togliere la prima: sì (ce n'è un'altra); poi la seconda è l'ultima e non si toglie
    const prima = elenco.find((p) => p.nome === 'Telefono');
    assert.equal((await b.json(`/api/admin/passkey/${prima.id}`, { metodo: 'DELETE', intestazioni: ADMIN })).status, 200);
    assert.equal((await entra(a.browser(), aut)).status, 403, 'una passkey revocata non apre più');
    const seconda = elenco.find((p) => p.nome === 'Computer');
    assert.equal((await b.json(`/api/admin/passkey/${seconda.id}`, { metodo: 'DELETE', intestazioni: ADMIN })).status, 403);
  } finally { await a.chiudi(); }
});

test('account dei giocatori: nemmeno con il ruolo «amministratore» si entra nella console', async () => {
  const a = await ambiente();
  try {
    const g = a.browser();
    const u = await registraConLink(g, 'anna@esempio.it');
    await a.t.admin(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, 'amministratore')`, [u.user.id]);
    assert.equal((await g.json('/api/io')).status, 200);
    for (const p of ['/api/admin/io', '/api/admin/panoramica', '/api/admin/registro', '/api/admin/sessioni']) assert.equal((await g.json(p)).status, 401, p);
  } finally { await a.chiudi(); }
});

test('registro: si aggiunge e basta (l\'app non cambia né cancella), filtri e CSV senza formule', async () => {
  const a = await ambiente();
  try {
    const b = a.browser(), aut = new AutenticatoreProva();
    assert.equal((await attiva(b, aut, { chiave: '=CMD()' })).status, 403);
    assert.equal((await attiva(b, aut)).status, 200);
    assert.equal(await codiceErrore(sql`UPDATE admin_audit SET outcome = 'ok'`.execute(a.t.dbApp)), '42501');
    assert.equal(await codiceErrore(sql`DELETE FROM admin_audit`.execute(a.t.dbApp)), '42501');
    const r = await b.json('/api/admin/registro?esito=rifiutato');
    assert.deepEqual(r.corpo.voci.map((v) => v.azione), ['attivazione.chiave-sbagliata']);
    assert.equal((await b.json('/api/admin/registro?esito=forse')).status, 400);
    const f = await b.chiedi('/api/admin/registro?formato=csv');
    assert.match(f.headers.get('content-type'), /^text\/csv/);
    const byte = new Uint8Array(await f.arrayBuffer());
    assert.deepEqual([...byte.slice(0, 3)], [0xef, 0xbb, 0xbf], 'BOM: Excel legge gli accenti');
    const testo = new TextDecoder().decode(byte);
    assert.match(testo, /^quando;azione;oggetto/);
    assert.match(testo, /attivazione\.chiave-sbagliata/);
  } finally { await a.chiudi(); }
});

test('panoramica: numeri veri dal database (account, partite, giochi)', async () => {
  const a = await ambiente();
  try {
    const b = a.browser(), aut = new AutenticatoreProva();
    assert.equal((await attiva(b, aut)).status, 200);
    const vuota = (await b.json('/api/admin/panoramica')).corpo;
    assert.equal(vuota.utenti.totali, 0);
    assert.equal(vuota.partite.totali, 0);
    await registraConLink(a.browser(), 'bruno@esempio.it', { nome: 'Bruno' });
    await a.t.admin(`INSERT INTO matches (id, game_id, seats, moves, started_at, ended_at) VALUES ('${'a'.repeat(32)}', 'briscola', 2, 40, now() - interval '12 minutes', now())`);
    const p = (await b.json('/api/admin/panoramica')).corpo;
    assert.equal(p.utenti.totali, 1);
    assert.equal(p.utenti.confermati, 1);
    assert.equal(p.utenti.nuovi1, 1);
    assert.equal(p.partite.totali, 1);
    assert.deepEqual(p.giochi.map((g) => [g.game_id, g.partite, g.posti, g.minuti]), [['briscola', 1, 2, 12]]);
  } finally { await a.chiudi(); }
});

test('statistiche: account attivi dall’app aperta e dalle partite, ritorno, partite per giorno; contatori spenti senza token; CSV', async () => {
  const a = await ambiente();
  try {
    const b = a.browser(), aut = new AutenticatoreProva();
    assert.equal((await b.json('/api/admin/statistiche')).status, 401, 'fuori dalla console niente');
    assert.equal((await attiva(b, aut)).status, 200);
    assert.equal((await b.json('/api/admin/statistiche?giorni=31')).status, 400, 'solo 7, 30 o 90 giorni');
    const g = a.browser();
    await registraConLink(g, 'carla@esempio.it', { nome: 'Carla' });
    const io = await g.json('/api/io');
    assert.equal(io.status, 200, JSON.stringify(io.corpo));
    await g.json('/api/io');                                         // due volte lo stesso giorno: una riga sola
    const id = io.corpo.utente.id;
    // un account nato 8 giorni fa, tornato dopo 1 e dopo 7 giorni con una partita
    await a.t.admin(`INSERT INTO users (id, name, email, email_verified, created_at) VALUES ('vecchio-01', 'Dino', 'dino@esempio.it', true, now() - interval '8 days')`);
    await a.t.admin(`INSERT INTO user_activity_days (user_id, day) VALUES ('vecchio-01', (now() AT TIME ZONE 'UTC')::date - 7)`);
    await a.t.admin(`INSERT INTO matches (id, game_id, seats, moves, started_at, ended_at) VALUES ('${'b'.repeat(32)}', 'scopa', 2, 30, now() - interval '1 day' - interval '10 minutes', now() - interval '1 day')`);
    await a.t.admin(`INSERT INTO match_players (match_id, seat, kind, user_id, bot_level) VALUES ('${'b'.repeat(32)}', 0, 'utente', 'vecchio-01', NULL), ('${'b'.repeat(32)}', 1, 'computer', NULL, 'facile')`);
    const r = await b.json('/api/admin/statistiche?giorni=7');
    assert.equal(r.status, 200, JSON.stringify(r.corpo));
    const { contatori, database: d } = r.corpo;
    assert.equal(contatori.acceso, false);
    assert.ok(['ambiente', 'token'].includes(contatori.motivo));
    assert.equal(d.giorni.length, 7);
    assert.equal(d.attivi.oggi, 1, 'Carla ha aperto l’app oggi');
    assert.equal(d.attivi.settimana, 2, 'più Dino, che ha giocato ieri');
    assert.equal(d.totali.registrati, 1, 'Dino è nato prima del periodo');
    assert.equal(d.totali.partite, 1);
    assert.deepEqual(d.giochi.map((x) => [x.gioco, x.partite, x.conAccount]), [['scopa', 1, 1]]);
    assert.deepEqual(d.ritorno.map((x) => [x.dopo, x.coorte, x.tornati]), [[1, 1, 1], [7, 1, 1]], 'Dino: attivo il giorno dopo e 7 giorni dopo; Carla è nata oggi');
    assert.equal((await a.t.admin(`SELECT count(*)::int AS n FROM user_activity_days WHERE user_id = '${id}'`)).rows[0].n, 1);
    const c = await b.chiedi('/api/admin/statistiche?giorni=7&formato=csv&tabella=giorni');
    assert.equal(c.status, 200);
    const testo = new TextDecoder('utf-8', { ignoreBOM: true }).decode(await c.arrayBuffer());
    assert.match(testo, /^\uFEFFgiorno;visite;tavoli/);
    assert.equal(testo.trim().split('\r\n').length, 8);
    const reg = (await b.json('/api/admin/registro?azione=statistiche')).corpo.voci;
    assert.deepEqual(reg.map((v) => [v.azione, v.idOggetto]), [['statistiche.esportate', 'giorni']]);
  } finally { await a.chiudi(); }
});

test('giochi: pausa, nascosto, nome, frase, ordine ed etichetta dalla console; /api/catalogo pubblica; il tavolo legge la pausa; registro', async () => {
  const a = await ambiente();
  try {
    const b = a.browser(), aut = new AutenticatoreProva();
    assert.equal((await b.json('/api/admin/giochi')).status, 401);
    assert.equal((await attiva(b, aut)).status, 200);
    const lista = (await b.json('/api/admin/giochi')).corpo.giochi;
    const scopa = lista.find((g) => g.id === 'scopa');
    assert.deepEqual([scopa.stato, scopa.nome, scopa.codice.nome], ['acceso', null, 'Scopa']);
    const cambia = (id, corpo, extra = {}) => b.json(`/api/admin/giochi/${id}`, { metodo: 'PATCH', corpo, intestazioni: { ...ADMIN, ...extra } });
    assert.equal((await b.json('/api/admin/giochi/scopa', { metodo: 'PATCH', corpo: { stato: 'pausa' } })).status, 403, 'senza l’intestazione della console no');
    assert.equal((await cambia('scopa', { stato: 'spento' })).status, 400);
    assert.equal((await cambia('scopa', { nome: '<script>' })).status, 400);
    assert.equal((await cambia('non-esiste', { stato: 'pausa' })).status, 404);
    assert.equal((await cambia('scopa', { stato: 'pausa' })).status, 200);
    assert.equal((await cambia('briscola', { nome: 'Briscola dei nonni', etichetta: 'consigliato', ordine: 1 })).status, 200);
    assert.equal((await cambia('burraco', { stato: 'nascosto' })).status, 200);
    // pubblica, senza entrare, uguale per tutti e con la cache di un minuto
    const pub = await a.browser().json('/api/catalogo');
    assert.equal(pub.status, 200);
    assert.equal(pub.r.headers.get('cache-control'), 'public, max-age=60');
    assert.deepEqual(pub.corpo.giochi, { briscola: { stato: 'acceso', nome: 'Briscola dei nonni', etichetta: 'consigliato' }, burraco: { stato: 'nascosto' }, scopa: { stato: 'pausa' } }, 'ordine 1 è quello del codice: non è un cambio');
    // il tavolo
    const { giochiInPausa, dimenticaPausa } = await import('../../services/api/src/catalogo.js');
    dimenticaPausa();
    assert.deepEqual([...await giochiInPausa(a.env, { runtime: 'node' })], ['scopa']);
    // si torna come nel codice: la riga sparisce
    assert.equal((await cambia('burraco', { stato: 'acceso' })).status, 200);
    assert.equal((await a.t.admin(`SELECT count(*)::int AS n FROM game_settings WHERE game_id = 'burraco'`)).rows[0].n, 0);
    assert.equal((await cambia('briscola', { nome: null, etichetta: null })).status, 200);
    assert.equal((await a.t.admin(`SELECT count(*)::int AS n FROM game_settings WHERE game_id = 'briscola'`)).rows[0].n, 0);
    const reg = (await b.json('/api/admin/registro?azione=gioco')).corpo.voci.map((v) => [v.azione, v.idOggetto]).reverse();
    assert.deepEqual(reg, [['gioco.pausa', 'scopa'], ['gioco.modificato', 'briscola'], ['gioco.nascosto', 'burraco'], ['gioco.acceso', 'burraco'], ['gioco.modificato', 'briscola']]);
    const voce = (await b.json('/api/admin/registro?azione=gioco.pausa')).corpo.voci[0];
    assert.deepEqual(voce.dettaglio, { campi: ['state'], prima: { state: 'acceso' }, dopo: { state: 'pausa' } });
  } finally { await a.chiudi(); }
});

test('account: elenco, ricerca, scheda, sospensione (niente accessi nuovi), uscita, dati e cancellazione con conferma; registro', async () => {
  const a = await ambiente();
  try {
    const anna = a.browser(), bruno = a.browser();
    await registraConLink(anna, 'anna@esempio.it', { nome: 'Anna' });
    await registraConLink(bruno, 'bruno@esempio.it', { nome: 'Bruno', conferma: false });
    const b = a.browser(), aut = new AutenticatoreProva();
    assert.equal((await b.json('/api/admin/utenti')).status, 401);
    assert.equal((await attiva(b, aut)).status, 200);
    let r = (await b.json('/api/admin/utenti')).corpo;
    assert.deepEqual(r.totali, { tutti: 2, daConfermare: 1, sospesi: 0 });
    assert.deepEqual(r.utenti.map((u) => u.email).sort(), ['anna@esempio.it', 'bruno@esempio.it']);
    assert.deepEqual((await b.json('/api/admin/utenti?q=ANNA')).corpo.utenti.map((u) => u.email), ['anna@esempio.it']);
    assert.deepEqual((await b.json('/api/admin/utenti?q=%25')).corpo.utenti, [], 'il % si cerca come carattere');
    assert.deepEqual((await b.json('/api/admin/utenti?filtro=da-confermare')).corpo.utenti.map((u) => u.email), ['bruno@esempio.it']);
    const id = r.utenti.find((u) => u.email === 'anna@esempio.it').id;
    const s = (await b.json(`/api/admin/utenti/${id}`)).corpo;
    assert.equal(s.email, 'anna@esempio.it');
    assert.equal(s.maggiorenne, true);
    assert.equal(s.sessioni.attive, 1);
    // chi è il titolare: nome, cognome e data di nascita (31/12/2026); gli altri dati solo come totali senza nomi
    const vero = datiRegistrazione({ nome: 'Anna' });
    assert.deepEqual([s.battesimo, s.cognome, s.nascita, s.mancano], ['Anna', vero.cognome, vero.nascita, []]);
    assert.equal(['sesso', 'nazionalita', 'citta', 'sex', 'nationality', 'city'].some((k) => k in s), false, 'sesso, nazionalità e città non sono nella scheda');
    assert.equal(r.utenti.find((u) => u.email === 'anna@esempio.it').cognome, vero.cognome);
    assert.equal((await b.json(`/api/admin/utenti?q=${encodeURIComponent(`anna ${vero.cognome}`)}`)).corpo.utenti.length, 1, 'si cerca per nome e cognome');
    // un account che non ha finito di scrivere i dati (Google, Microsoft); la stessa città scritta in due modi
    await a.t.admin(`UPDATE users SET last_name = NULL, sex = NULL, birth_date = NULL, city = upper(city) WHERE email = 'bruno@esempio.it'`);
    assert.equal((await a.browser().json('/api/admin/anagrafiche')).status, 401);
    const n = (await b.json('/api/admin/anagrafiche')).corpo;
    assert.deepEqual([n.account, n.completi, n.sesso, n.nazionalita, n.citta.map((x) => x.n)], [2, 1, [{ voce: vero.sesso, n: 1 }], [{ voce: vero.nazionalita, n: 2 }], [2]]);
    assert.equal(n.eta.reduce((t, x) => t + x.n, 0), 1);
    assert.equal(/anna|bruno|esempio/i.test(JSON.stringify(n)), false, 'nei totali nessun nome e nessuna email');
    const idB = r.utenti.find((u) => u.email === 'bruno@esempio.it').id;
    assert.deepEqual((await b.json(`/api/admin/utenti/${idB}`)).corpo.mancano, ['cognome', 'nascita', 'sesso']);
    assert.equal((await b.json('/api/admin/utenti/non-esiste')).status, 404);
    // sospensione: fuori subito, la password giusta non riapre
    const azione = (p, corpo = {}, metodo = 'POST') => b.json(`/api/admin/utenti/${id}${p}`, { metodo, corpo, intestazioni: ADMIN });
    assert.equal((await azione('/sospendi', {})).status, 400, 'serve il motivo');
    assert.equal((await azione('/sospendi', { motivo: 'Nomi offensivi' })).status, 200);
    assert.equal((await anna.json('/api/io')).status, 401);
    const prova = await a.browser().json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: 'una frase lunga e mia' } });
    assert.equal(prova.status, 403);
    assert.equal(prova.corpo.errore, 'account-sospeso');
    assert.equal((await a.browser().json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: 'sbagliata del tutto' } })).status, 401, 'con la password sbagliata non si sa che è sospeso');
    assert.deepEqual((await b.json('/api/admin/utenti?filtro=sospesi')).corpo.utenti.map((u) => u.email), ['anna@esempio.it']);
    assert.equal((await azione('/riattiva')).status, 200);
    const dentro = a.browser();
    assert.equal((await dentro.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: 'una frase lunga e mia' } })).status, 200);
    assert.equal((await azione('/esci')).corpo.chiuse, 1);
    assert.equal((await dentro.json('/api/io')).status, 401);
    // dati e cancellazione: conferma con la passkey recente
    const vecchia = Date.now() - 10 * 60_000;
    await a.t.admin(`UPDATE admin_sessions SET confirmed_at = to_timestamp(${vecchia / 1000})`);
    assert.equal((await b.json(`/api/admin/utenti/${id}/dati`)).corpo.errore, 'riverifica');
    assert.equal((await conferma(b, aut)).status, 200);
    const dati = (await b.json(`/api/admin/utenti/${id}/dati`)).corpo;
    assert.equal(dati.utente.email, 'anna@esempio.it');
    assert.equal((await azione('', { conferma: 'bruno@esempio.it' }, 'DELETE')).status, 400);
    assert.equal((await azione('', { conferma: 'Anna@esempio.it' }, 'DELETE')).status, 200);
    assert.equal((await a.t.admin(`SELECT count(*)::int AS n FROM users WHERE email = 'anna@esempio.it'`)).rows[0].n, 0);
    assert.equal((await a.t.admin(`SELECT count(*)::int AS n FROM deletion_log`)).rows[0].n, 1);
    const reg = (await b.json('/api/admin/registro?azione=utente')).corpo.voci;
    const cancellato = reg.find((v) => v.azione === 'utente.cancellato');
    assert.equal(cancellato.oggetto, 'cancellazione');
    assert.notEqual(cancellato.idOggetto, id, 'nel registro resta l’impronta, non il codice');
    assert.ok(reg.some((v) => v.azione === 'utente.sospeso') && reg.some((v) => v.azione === 'utente.cancellazione-rifiutata' && v.esito === 'rifiutato'));
    assert.equal(JSON.stringify(reg).includes('anna@esempio.it'), false, 'mai l’email nel registro');
  } finally { await a.chiudi(); }
});

test('tavoli: il tavolo scrive il suo riassunto (solo numeri), la console li elenca e ne chiude uno; partite scritte con CSV', async () => {
  const a = await ambiente();
  const reg = await import('../../services/api/src/tavoli-registro.js');
  try {
    const tavolo = { code: 'QWERT', createdAt: Date.now() - 60_000, phase: 'partita', game: 'briscola', played: 1,
      members: [{ id: 1, name: 'Nonna' }, { id: 2, name: 'Zio' }, { id: 3, name: 'Robot', bot: 'facile' }] };
    const r = reg.riassunto(tavolo, { tvs: 1 });
    assert.equal(JSON.stringify(r).includes('Nonna'), false, 'nessun nome nel registro');
    assert.equal(await reg.segnaTavolo(a.env, r, { runtime: 'node' }), true);
    tavolo.played = 2;
    assert.equal(await reg.segnaTavolo(a.env, reg.riassunto(tavolo, { tvs: 1 }), { runtime: 'node' }), true, 'la stessa riga si aggiorna');
    assert.equal(await reg.segnaTavolo(a.env, reg.riassunto({ code: 'ZXCVB', createdAt: Date.now() - 3600_000, phase: 'fine', game: 'scopa', played: 3, members: [{ id: 1 }] }), { fine: 'scaduto', runtime: 'node' }), true);
    assert.equal(await reg.segnaTavolo({ ...a.env, ACCOUNTS: 'spenti' }, r, { runtime: 'node' }), false, 'account spenti: niente');
    const b = a.browser(), aut = new AutenticatoreProva();
    assert.equal((await b.json('/api/admin/tavoli')).status, 401);
    assert.equal((await attiva(b, aut)).status, 200);
    let t = (await b.json('/api/admin/tavoli')).corpo;
    assert.deepEqual(t.aperti.map((x) => [x.codice, x.gioco, x.persone, x.computer, x.tv, x.partite]), [['QWERT', 'briscola', 2, 1, 1, 2]]);
    assert.deepEqual(t.adesso, { tavoli: 1, inPartita: 1, persone: 2, tv: 1 });
    assert.deepEqual(t.finiti.map((x) => [x.codice, x.perche]), [['ZXCVB', 'scaduto']]);
    // chiusura: il tavolo (qui finto, in memoria) riceve la richiesta; un codice che non c'è chiude la riga come scaduta
    const chiusi = [];
    reg.chiusuraInSviluppo(async (codice) => { chiusi.push(codice); return codice === 'QWERT'; });
    const chiudi = (codice, h = ADMIN) => b.json(`/api/admin/tavoli/${codice}/chiudi`, { metodo: 'POST', corpo: {}, intestazioni: h });
    assert.equal((await chiudi('QWERT', {})).status, 403, 'senza l’intestazione della console no');
    assert.equal((await chiudi('qwert')).status, 404);
    assert.equal((await chiudi('QWERT')).corpo.esito, 'chiuso');
    assert.equal((await chiudi('NONCE')).corpo.esito, 'non-trovato');
    assert.deepEqual(chiusi, ['QWERT', 'NONCE']);
    t = (await b.json('/api/admin/tavoli')).corpo;
    assert.deepEqual(t.aperti, []);
    assert.ok(t.finiti.some((x) => x.codice === 'QWERT' && x.perche === 'chiuso'));
    const voci = (await b.json('/api/admin/registro?azione=tavolo')).corpo.voci.map((v) => [v.azione, v.idOggetto]).reverse();
    assert.deepEqual(voci, [['tavolo.chiuso', 'QWERT'], ['tavolo.non-trovato', 'NONCE']]);
    // partite scritte
    await a.t.admin(`INSERT INTO matches (id, game_id, seats, moves, started_at, ended_at) VALUES ('${'a'.repeat(32)}', 'briscola', 2, 40, now() - interval '20 minutes', now() - interval '5 minutes')`);
    await a.t.admin(`INSERT INTO match_players (match_id, seat, kind, bot_level) VALUES ('${'a'.repeat(32)}', 0, 'ospite', NULL), ('${'a'.repeat(32)}', 1, 'computer', 'facile')`);
    const p = (await b.json('/api/admin/partite?giorni=1')).corpo.partite;
    assert.deepEqual(p.map((x) => [x.gioco, x.minuti, x.ospiti, x.computer]), [['briscola', 15, 1, 1]]);
    assert.deepEqual((await b.json('/api/admin/partite?gioco=scopa')).corpo.partite, []);
    const csv = await b.chiedi('/api/admin/partite?formato=csv');
    assert.match(new TextDecoder('utf-8', { ignoreBOM: true }).decode(await csv.arrayBuffer()), /^\uFEFFid;gioco;inizio|^\uFEFFid,gioco,inizio/);
  } finally { reg.chiusuraInSviluppo(null); await a.chiudi(); }
});

test('impostazioni: manutenzione (niente tavoli nuovi), avviso, registrazioni chiuse; stato dei servizi con le migrazioni; registro', async () => {
  const a = await ambiente();
  const imp = await import('../../services/api/src/impostazioni.js');
  try {
    const b = a.browser(), aut = new AutenticatoreProva();
    assert.equal((await b.json('/api/admin/impostazioni')).status, 401);
    assert.equal((await attiva(b, aut)).status, 200);
    let r = (await b.json('/api/admin/impostazioni')).corpo;
    assert.deepEqual(r.impostazioni.map((x) => [x.chiave, x.valore]), [['manutenzione', false], ['avviso', ''], ['registrazioni', true], ['annuncio', null]]);
    const migr = r.servizi.find((x) => x.id === 'migrazioni');
    assert.equal(migr.stato, 'ok', migr.dettaglio);
    assert.equal(r.servizi.find((x) => x.id === 'database').stato, 'ok');
    const cambia = (chiave, valore, h = ADMIN) => b.json('/api/admin/impostazioni', { metodo: 'PATCH', corpo: { chiave, valore }, intestazioni: h });
    assert.equal((await cambia('manutenzione', true, {})).status, 403);
    assert.equal((await cambia('manutenzione', 'sì')).status, 400);
    assert.equal((await cambia('avviso', '<script>')).status, 400);
    assert.equal((await cambia('manutenzione', true)).status, 200);
    assert.equal((await cambia('avviso', 'Stasera alle 21 si gioca a Tombola')).status, 200);
    assert.equal((await cambia('registrazioni', false)).status, 200);
    const pub = (await a.browser().json('/api/catalogo')).corpo;
    assert.deepEqual(pub.sito, { manutenzione: true, avviso: 'Stasera alle 21 si gioca a Tombola', annuncio: null });
    imp.dimenticaImpostazioni();
    assert.equal((await imp.impostazioniDelSito(a.env, { runtime: 'node' })).manutenzione, true, 'il Worker legge la manutenzione');
    // registrazioni chiuse: il modulo risponde prima di creare l'account
    const nuova = await a.browser().json('/api/auth/sign-up/email', { metodo: 'POST', corpo: (await import('./aiuto-api.mjs')).datiRegistrazione({ email: 'nuova@esempio.it', nome: 'Nuova' }) });
    assert.equal(nuova.status, 503);
    assert.equal(nuova.corpo.errore, 'registrazioni-chiuse');
    assert.equal((await a.t.admin(`SELECT count(*)::int AS n FROM users`)).rows[0].n, 0);
    // tornare come nel codice toglie la riga
    assert.equal((await cambia('manutenzione', false)).status, 200);
    assert.equal((await cambia('registrazioni', true)).status, 200);
    assert.deepEqual((await a.t.admin(`SELECT key FROM app_settings ORDER BY key`)).rows.map((x) => x.key), ['avviso']);
    const voci = (await b.json('/api/admin/registro?azione=impostazione')).corpo.voci.map((v) => [v.idOggetto, v.dettaglio.dopo]).reverse();
    assert.deepEqual(voci, [['manutenzione', true], ['avviso', 'Stasera alle 21 si gioca a Tombola'], ['registrazioni', false], ['manutenzione', false], ['registrazioni', true]]);
  } finally { imp.dimenticaImpostazioni(); await a.chiudi(); }
});

test('errori: la pagina manda l’errore ripulito, gli uguali si contano, visto e risolto; se torna si riapre; registro', async () => {
  const a = await ambiente();
  const err = await import('../../services/api/src/errori.js');
  try {
    const ospite = a.browser();
    const manda = (corpo) => ospite.json('/api/errori', { metodo: 'POST', corpo });
    const msg = 'TypeError: x is undefined per mario.rossi@esempio.it al tavolo QWERT https://desco.games/t/QWERT?nome=Mario';
    assert.equal((await manda({ messaggio: msg, dove: 'https://desco.games/app.js:10:5', pagina: '/t/QWERT' })).status, 204);
    assert.equal((await manda({ messaggio: msg, dove: 'https://desco.games/app.js:10:5', pagina: '/t/ZXCVB' })).status, 204);
    assert.equal((await manda({ messaggio: 'x', extra: 1 })).status, 400);
    const righe = (await a.t.admin(`SELECT kind, message, place, detail, count, state FROM app_errors`)).rows;
    assert.equal(righe.length, 1);
    assert.equal(righe[0].count, 2);
    assert.equal(righe[0].kind, 'browser');
    assert.doesNotMatch(JSON.stringify(righe[0]), /mario|QWERT|ZXCVB|nome=/i);
    // dal server
    assert.equal(await err.segnaErrore(a.env, { tipo: 'lento', messaggio: 'GET /api/catalogo', dettaglio: { ms: 4100 } }, { runtime: 'node' }), true);

    const b = a.browser(), aut = new AutenticatoreProva();
    assert.equal((await b.json('/api/admin/errori')).status, 401);
    assert.equal((await attiva(b, aut)).status, 200);
    let r = (await b.json('/api/admin/errori')).corpo;
    assert.equal(r.errori.length, 2);
    assert.deepEqual([r.numeri.browser.aperti, r.numeri.lento.aperti, r.numeri.server.aperti], [1, 1, 0]);
    const e = r.errori.find((x) => x.tipo === 'browser');
    const cambia = (stato, h = ADMIN) => b.json(`/api/admin/errori/${e.id}`, { metodo: 'PATCH', corpo: { stato }, intestazioni: h });
    assert.equal((await cambia('risolto', {})).status, 403);
    assert.equal((await cambia('chiuso')).status, 400);
    assert.equal((await cambia('risolto')).status, 200);
    assert.equal((await b.json('/api/admin/errori/999999', { metodo: 'PATCH', corpo: { stato: 'visto' }, intestazioni: ADMIN })).status, 404);
    r = (await b.json('/api/admin/errori?tipo=browser')).corpo;
    assert.equal(r.errori.length, 0, 'i risolti non stanno fra quelli da guardare');
    assert.equal((await b.json('/api/admin/errori?stato=risolto')).corpo.errori.length, 1);
    // torna: si riapre
    assert.equal((await manda({ messaggio: msg, dove: 'https://desco.games/app.js:10:5' })).status, 204);
    const di = (await b.json('/api/admin/errori?tipo=browser')).corpo.errori;
    assert.equal(di.length, 1); assert.equal(di[0].stato, 'aperto'); assert.equal(di[0].volte, 3);
    const voci = (await b.json('/api/admin/registro')).corpo.voci.filter((v) => v.azione.startsWith('errore.'));
    assert.deepEqual(voci.map((v) => v.azione), ['errore.risolto']);
  } finally { await a.chiudi(); }
});

test('contenuti: carico un’immagine (formato controllato dal server), la uso nell’annuncio, il sito la vede; non si cancella finché si vede; registro', async () => {
  const a = await ambiente();
  const imp = await import('../../services/api/src/impostazioni.js');
  const { png } = await import('../helpers/immagini.mjs');
  try {
    const b = a.browser(), aut = new AutenticatoreProva();
    assert.equal((await b.json('/api/admin/media')).status, 401);
    assert.equal((await attiva(b, aut)).status, 200);
    const b64 = (u8) => Buffer.from(u8).toString('base64');
    const carica = (corpo, h = ADMIN) => b.json('/api/admin/media', { metodo: 'POST', corpo, intestazioni: h });
    assert.equal((await carica({ nome: 'x', dati: b64(png(4, 4)) }, {})).status, 403);
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">' + ' '.repeat(60) + '</svg>').toString('base64');
    assert.equal((await carica({ nome: 'finta', dati: svg })).status, 400, 'un SVG non passa');
    let r = await carica({ nome: 'Tombola', alt: 'Cartelle della tombola sul tavolo', dati: b64(png(120, 60)) });
    assert.equal(r.status, 201, JSON.stringify(r.corpo));
    const id = r.corpo.id;
    assert.deepEqual([r.corpo.tipo, r.corpo.larghezza, r.corpo.altezza], ['image/png', 120, 60]);
    assert.equal((await carica({ nome: 'di nuovo', dati: b64(png(120, 60)) })).corpo.nuova, false, 'la stessa immagine non si duplica');
    // la pagina pubblica
    const pubblica = await a.browser().chiedi(`/api/media/${id}`);
    assert.equal(pubblica.status, 200);
    assert.equal(pubblica.headers.get('content-type'), 'image/png');
    assert.match(pubblica.headers.get('cache-control'), /max-age=31536000/);
    assert.deepEqual(new Uint8Array(await pubblica.arrayBuffer()), png(120, 60));
    assert.equal((await a.browser().chiedi('/api/media/' + '0'.repeat(24))).status, 404);
    // annuncio con immagine e gioco
    const annuncio = (valore) => b.json('/api/admin/impostazioni', { metodo: 'PATCH', corpo: { chiave: 'annuncio', valore }, intestazioni: ADMIN });
    assert.equal((await annuncio({ titolo: 'Tombola', immagine: 'f'.repeat(24) })).status, 400, 'immagine che non c’è');
    assert.equal((await annuncio({ titolo: 'Tombola', gioco: 'non-esiste' })).status, 400, 'gioco che non c’è');
    assert.equal((await annuncio({ titolo: 'Stasera Tombola', testo: 'Alle 21, tutti insieme', immagine: id, gioco: 'tombola', dal: '', al: '' })).status, 200);
    imp.dimenticaImpostazioni();
    const sito = (await a.browser().json('/api/catalogo')).corpo.sito;
    assert.deepEqual(sito.annuncio, { titolo: 'Stasera Tombola', testo: 'Alle 21, tutti insieme', immagine: id, gioco: 'tombola', dal: '', al: '' });
    r = (await b.json('/api/admin/media')).corpo;
    assert.deepEqual(r.immagini.map((x) => [x.nome, x.usata]), [['Tombola', ['annuncio in Inizio']]]);
    // non si cancella finché si vede
    assert.equal((await b.json(`/api/admin/media/${id}`, { metodo: 'DELETE', intestazioni: ADMIN })).status, 409);
    assert.equal((await b.json(`/api/admin/media/${id}`, { metodo: 'PATCH', corpo: { alt: 'Due cartelle' }, intestazioni: ADMIN })).status, 200);
    assert.equal((await annuncio(null)).status, 200);
    assert.equal((await b.json(`/api/admin/media/${id}`, { metodo: 'DELETE', intestazioni: ADMIN })).status, 200);
    assert.equal((await a.t.admin(`SELECT count(*)::int AS n FROM media`)).rows[0].n, 0);
    const voci = (await b.json('/api/admin/registro')).corpo.voci.filter((v) => v.oggetto === 'immagine').map((v) => [v.azione, v.esito]).reverse();
    assert.deepEqual(voci, [['immagine.caricata', 'ok'], ['immagine.caricata', 'ok'], ['immagine.cancellata', 'rifiutato'], ['immagine.cambiata', 'ok'], ['immagine.cancellata', 'ok']]);
  } finally { imp.dimenticaImpostazioni(); await a.chiudi(); }
});

test('valute: Descoin in circolo e per motivo, livelli, traguardi, prodotti e diritti; solo lettura; niente pagamenti', async () => {
  const a = await ambiente();
  try {
    await a.t.admin(`INSERT INTO users (id, name, email, email_verified) VALUES ('utente-val1', 'Anna', 'val1@esempio.it', true), ('utente-val2', 'Bruno', 'val2@esempio.it', false)`);
    await a.t.admin(`INSERT INTO user_progress (user_id, xp, descoin) VALUES ('utente-val1', 260, 545), ('utente-val2', 10, 500)`);
    await a.t.admin(`INSERT INTO descoin_ledger (user_id, reason, amount) VALUES ('utente-val1', 'inizio', 500), ('utente-val1', 'traguardo', 50)`);
    await a.t.admin(`INSERT INTO descoin_ledger (user_id, reason, amount, vs_computer, created_at) VALUES ('utente-val1', 'partita', 10, true, now() - interval '40 days')`);
    await a.t.admin(`INSERT INTO user_achievements (user_id, achievement_id) VALUES ('utente-val1', 'prima-partita')`);
    const b = a.browser(), aut = new AutenticatoreProva();
    assert.equal((await b.json('/api/admin/valute')).status, 401);
    assert.equal((await attiva(b, aut)).status, 200);
    assert.equal((await b.json('/api/admin/valute?giorni=5')).status, 400);
    let r = (await b.json('/api/admin/valute')).corpo;
    assert.deepEqual([r.descoin.inCircolo, r.descoin.account], [545, 1], 'solo gli account con l’email confermata');
    assert.deepEqual(r.movimenti.map((m) => [m.motivo, m.descoin]), [['inizio', 500], ['partita', 0], ['vittoria', 0], ['traguardo', 50]]);
    assert.equal(r.livelli.find((l) => l.livello === '3').account, 1, '260 punti: livello 3');
    assert.equal(r.traguardi.find((t) => t.id === 'prima-partita').presi, 1);
    assert.ok(r.prodotti.length > 20 && r.prodotti.every((p) => p.accesso === 'libero'));
    r = (await b.json('/api/admin/valute?giorni=90')).corpo;
    assert.equal(r.movimenti.find((m) => m.motivo === 'partita').controComputer, 10);
    assert.equal(ROTTE_ADMIN.filter((x) => /valute|negozio|pagament|acquist/.test(x.percorso) && x.metodo !== 'GET').length, 0, 'nessuna rotta che cambia valute o fa pagare');
  } finally { await a.chiudi(); }
});

test('opinioni: chiunque manda voto e frase (ripulita, senza chi è); la console le elenca, filtra, scarica e toglie; registro', async () => {
  const a = await ambiente();
  try {
    const ospite = a.browser();
    const manda = (corpo) => ospite.json('/api/opinioni', { metodo: 'POST', corpo });
    assert.equal((await manda({ voto: 'giu', testo: 'Carte piccole. Scrivete a anna@esempio.it', gioco: 'briscola', computer: true })).status, 204);
    assert.equal((await manda({ voto: 'su', gioco: 'scopa' })).status, 204);
    assert.equal((await manda({ voto: 'su', gioco: 'non-esiste' })).status, 204, 'un gioco sconosciuto resta vuoto');
    assert.equal((await manda({ voto: 'meh' })).status, 400);
    assert.equal((await manda({ voto: 'su', utente: 'x' })).status, 400);
    const righe = (await a.t.admin(`SELECT vote, message, game_id, vs_computer, device FROM feedback ORDER BY id`)).rows;
    assert.deepEqual(righe.map((r) => [r.vote, r.game_id]), [['giu', 'briscola'], ['su', 'scopa'], ['su', null]]);
    assert.equal(righe[0].message, 'Carte piccole. Scrivete a [email]');
    const colonne = (await a.t.admin(`SELECT column_name FROM information_schema.columns WHERE table_name = 'feedback' ORDER BY 1`)).rows.map((r) => r.column_name);
    assert.deepEqual(colonne, ['created_at', 'device', 'game_id', 'id', 'message', 'vote', 'vs_computer'], 'nessuna colonna su chi l’ha mandata');

    const b = a.browser(), aut = new AutenticatoreProva();
    assert.equal((await b.json('/api/admin/opinioni')).status, 401);
    assert.equal((await attiva(b, aut)).status, 200);
    let r = (await b.json('/api/admin/opinioni')).corpo;
    assert.deepEqual(r.numeri, { su: 2, giu: 1, frasi: 1 });
    assert.equal(r.opinioni.length, 3);
    assert.equal(r.perGioco.find((g) => g.gioco === 'briscola').giu, 1);
    assert.equal((await b.json('/api/admin/opinioni?voto=giu')).corpo.opinioni.length, 1);
    assert.equal((await b.json('/api/admin/opinioni?frase=si')).corpo.opinioni.length, 1);
    assert.equal((await b.json('/api/admin/opinioni?giorni=3')).status, 400);
    const csv = await b.chiedi('/api/admin/opinioni?formato=csv');
    assert.match(await csv.text(), /Carte piccole/);
    const id = r.opinioni.find((o) => o.voto === 'giu').id;
    assert.equal((await b.json(`/api/admin/opinioni/${id}`, { metodo: 'DELETE' })).status, 403);
    assert.equal((await b.json(`/api/admin/opinioni/${id}`, { metodo: 'DELETE', intestazioni: ADMIN })).status, 200);
    assert.equal((await b.json('/api/admin/opinioni')).corpo.opinioni.length, 2);
    const voci = (await b.json('/api/admin/registro')).corpo.voci.map((v) => v.azione).filter((x) => x.startsWith('opinion'));
    assert.deepEqual(voci, ['opinione.cancellata', 'opinioni.scaricate']);
  } finally { await a.chiudi(); }
});
