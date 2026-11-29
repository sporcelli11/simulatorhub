// Prove della logica delle stanze (services/signal/src/rooms.js): abbinamento, codice monouso, ripresa, posti,
// inoltro, limiti, chiusura. Orologio e token iniettati: prove ripetibili.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, handleMessage, handleClose, isExpired, deliver, liveOf, createSerial, sha256, ROOM_DEFAULTS } from '../../services/signal/src/rooms.js';

function deps(start = 1_000_000){
  let now = start, n = 0;
  return { now: () => now, tick: ms => { now += ms; }, token: () => `tok${String(++n).padStart(19, '0')}`, hash: async s => `h:${s}` };
}
const J = o => JSON.stringify(o);
const SECRET = 'secret0000000000000000';

async function hosted(d){
  const room = createRoom(), screen = { role: 'screen' };
  const r = await handleMessage(room, screen, J({ t: 'host', v: 1, secret: SECRET }), { screen: false, seats: [] }, d);
  return { room, screen, code: r.out[0].msg.k, r };
}

test('lo schermo apre la stanza e riceve un codice monouso con scadenza', async () => {
  const d = deps();
  const { room, screen, r } = await hosted(d);
  assert.equal(r.out[0].to, 'self');
  assert.equal(r.out[0].msg.t, 'hosted');
  assert.equal(r.out[0].msg.exp, 1_000_000 + ROOM_DEFAULTS.codeTtlMs);
  assert.ok(screen.hosted);
  assert.equal(room.screen, `h:${SECRET}`);            // si conserva solo l'hash del segreto
});

test('il telefono entra con il codice: posto p1, chiave di ripresa, codice nuovo allo schermo; il codice non vale due volte', async () => {
  const d = deps();
  const { room, code } = await hosted(d);
  const phone = { role: 'ctl' };
  const r = await handleMessage(room, phone, J({ t: 'join', v: 1, k: code }), { screen: true, seats: [] }, d);
  assert.deepEqual(r.out.map(o => `${o.to}:${o.msg.t}`), ['self:joined', 'screen:peer', 'screen:code']);
  assert.equal(r.out[0].msg.seat, 'p1');
  assert.equal(phone.seat, 'p1');
  assert.notEqual(r.out[2].msg.k, code);
  assert.equal(room.seats.p1.rHash, `h:${r.out[0].msg.r}`);   // solo l'hash della chiave
  const again = await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: code }), { screen: true, seats: ['p1'] }, d);
  assert.equal(again.out[0].msg.why, 'codice');
  assert.equal(again.closeSelf, 'codice');
});

test('codice scaduto rifiutato; lo schermo ne chiede uno nuovo', async () => {
  const d = deps();
  const { room, screen, code } = await hosted(d);
  d.tick(ROOM_DEFAULTS.codeTtlMs);
  assert.equal((await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: code }), { screen: true, seats: [] }, d)).out[0].msg.why, 'codice');
  const nc = await handleMessage(room, screen, J({ t: 'newcode' }), { screen: true, seats: [] }, d);
  const r = await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: nc.out[0].msg.k }), { screen: true, seats: [] }, d);
  assert.equal(r.out[0].msg.t, 'joined');
});

test('ripresa con la chiave: stesso posto, il vecchio collegamento viene sostituito', async () => {
  const d = deps();
  const { room, code } = await hosted(d);
  const first = await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: code }), { screen: true, seats: [] }, d);
  const key = first.out[0].msg.r;
  const back = { role: 'ctl' };
  const r = await handleMessage(room, back, J({ t: 'join', v: 1, r: key }), { screen: true, seats: ['p1'] }, d);
  assert.deepEqual(r.out[0].msg, { t: 'joined', v: 1, seat: 'p1', r: key, resumed: true });
  assert.deepEqual(r.out[1], { to: 'screen', msg: { t: 'peer', seat: 'p1', ev: 'resume' } });
  assert.equal(r.closeOthers, 'p1');
  assert.equal(back.seat, 'p1');
  const wrong = await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, r: 'x'.repeat(22) }), { screen: true, seats: [] }, d);
  assert.equal(wrong.out[0].msg.why, 'chiave');
});

test('quattro posti al massimo; il quinto telefono riceve «pieno»', async () => {
  const d = deps();
  const { room, code: first } = await hosted(d);
  let code = first;
  for (const seat of ['p1', 'p2', 'p3', 'p4']){
    const r = await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: code }), { screen: true, seats: [] }, d);
    assert.equal(r.out[0].msg.seat, seat);
    code = r.out[2].msg.k;
  }
  assert.equal((await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: code }), { screen: true, seats: [] }, d)).out[0].msg.why, 'pieno');
});

test('troppi tentativi sbagliati: «lento» anche con il codice giusto, poi si riprova dopo la finestra', async () => {
  const d = deps();
  const { room, code } = await hosted(d);
  for (let i = 0; i < ROOM_DEFAULTS.maxAttempts; i++)
    await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: 'y'.repeat(22) }), { screen: true, seats: [] }, d);
  assert.equal((await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: code }), { screen: true, seats: [] }, d)).out[0].msg.why, 'lento');
  d.tick(ROOM_DEFAULTS.attemptWindowMs);
  assert.equal((await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: code }), { screen: true, seats: [] }, d)).out[0].msg.t, 'joined');
});

test('un altro schermo con un segreto diverso non prende la stanza; lo stesso schermo la riprende', async () => {
  const d = deps();
  const { room } = await hosted(d);
  const thief = await handleMessage(room, { role: 'screen' }, J({ t: 'host', v: 1, secret: 'z'.repeat(22) }), { screen: true, seats: [] }, d);
  assert.equal(thief.out[0].msg.why, 'taken');
  const again = await handleMessage(room, { role: 'screen' }, J({ t: 'host', v: 1, secret: SECRET }), { screen: true, seats: [] }, d);
  assert.equal(again.out[0].msg.t, 'hosted');
  assert.equal(again.closeOthers, 'screen');
  assert.deepEqual(again.out[1], { to: 'ctl', msg: { t: 'peer', seat: 'screen', ev: 'back' } });   // i telefoni lo sanno
});

test('senza stanza aperta il telefono riceve «noroom»; versione sbagliata chiude', async () => {
  const d = deps();
  const r = await handleMessage(createRoom(), { role: 'ctl' }, J({ t: 'join', v: 1, k: 'k'.repeat(22) }), undefined, d);
  assert.equal(r.out[0].msg.why, 'noroom');
  const v = await handleMessage(createRoom(), { role: 'ctl' }, J({ t: 'join', v: 9, k: 'k'.repeat(22) }), undefined, d);
  assert.equal(v.closeSelf, 'versione');
});

test('inoltro: schermo → posto vivo, telefono → schermo; niente inoltro a chi non c\'è; serve essere abbinati', async () => {
  const d = deps();
  const { room, screen, code } = await hosted(d);
  const phone = { role: 'ctl' };
  await handleMessage(room, phone, J({ t: 'join', v: 1, k: code }), { screen: true, seats: [] }, d);
  const data = { sdp: { type: 'offer', sdp: 'v=0' } };
  assert.deepEqual((await handleMessage(room, screen, J({ t: 'sig', to: 'p1', data }), { screen: true, seats: ['p1'] }, d)).out,
    [{ to: 'p1', msg: { t: 'sig', from: 'screen', data } }]);
  assert.deepEqual((await handleMessage(room, screen, J({ t: 'sig', to: 'p2', data }), { screen: true, seats: ['p1'] }, d)).out, []);
  assert.deepEqual((await handleMessage(room, phone, J({ t: 'sig', data }), { screen: true, seats: ['p1'] }, d)).out,
    [{ to: 'screen', msg: { t: 'sig', from: 'p1', data } }]);
  assert.equal((await handleMessage(room, { role: 'ctl' }, J({ t: 'sig', data }), { screen: true, seats: ['p1'] }, d)).out[0].msg.why, 'stato');
});

test('uscita, caduta e chiusura: chi resta viene avvisato; la stanza chiusa si azzera', async () => {
  const d = deps();
  const { room, screen, code } = await hosted(d);
  const phone = { role: 'ctl' };
  await handleMessage(room, phone, J({ t: 'join', v: 1, k: code }), { screen: true, seats: [] }, d);
  assert.deepEqual(handleClose(room, phone, { screen: true, seats: [] }).out, [{ to: 'screen', msg: { t: 'peer', seat: 'p1', ev: 'away' } }]);
  assert.deepEqual(handleClose(room, screen, { screen: false, seats: ['p1'] }).out, [{ to: 'ctl', msg: { t: 'peer', seat: 'screen', ev: 'away' } }]);
  const left = await handleMessage(room, phone, J({ t: 'leave' }), { screen: true, seats: ['p1'] }, d);
  assert.equal(left.closeSelf, 'leave');
  assert.equal(room.seats.p1, undefined);
  const closed = await handleMessage(room, screen, J({ t: 'close' }), { screen: true, seats: [] }, d);
  assert.ok(closed.reset);
  assert.deepEqual(room, createRoom());
});

test('stanza scaduta solo senza nessuno collegato da idleTtlMs', () => {
  const room = { ...createRoom(), touched: 0 };
  assert.equal(isExpired(room, ROOM_DEFAULTS.idleTtlMs - 1, 0), false);
  assert.equal(isExpired(room, ROOM_DEFAULTS.idleTtlMs, 1), false);
  assert.equal(isExpired(room, ROOM_DEFAULTS.idleTtlMs, 0), true);
});

test('consegna: destinatari giusti, sostituzione dei vecchi collegamenti, nessuna eccezione da un collegamento caduto', () => {
  const mk = att => { const c = { att, sent: [], closed: null, send(t){ this.sent.push(JSON.parse(t)); }, close(code, why){ this.closed = why; } }; return c; };
  const screen = mk({ role: 'screen', hosted: true }), p1 = mk({ role: 'ctl', seat: 'p1' }), p1old = mk({ role: 'ctl', seat: 'p1' });
  const dead = mk({ role: 'ctl', seat: 'p2' }); dead.send = () => { throw new Error('chiuso'); };
  deliver({ out: [{ to: 'screen', msg: { t: 'peer' } }, { to: 'ctl', msg: { t: 'x' } }], closeOthers: 'p1' }, p1, [screen, p1, p1old, dead]);
  assert.deepEqual(screen.sent, [{ t: 'peer' }]);
  assert.deepEqual(p1old.sent, [{ t: 'replaced' }]);
  assert.equal(p1old.closed, 'replaced');
  assert.deepEqual(p1.sent, []);
  assert.deepEqual(liveOf([screen, p1, dead], dead), { screen: true, seats: ['p1'] });
  assert.ok(p1old.att.gone);                                   // sostituito: non conta più tra i vivi
  assert.deepEqual(liveOf([screen, p1old]), { screen: true, seats: [] });
});

test('coda: i messaggi di una stanza si gestiscono uno alla volta, anche se uno fallisce', async () => {
  const serial = createSerial(), seen = [];
  const slow = ms => new Promise(r => setTimeout(r, ms));
  const a = serial(async () => { await slow(20); seen.push('a'); });
  const b = serial(async () => { seen.push('b'); throw new Error('x'); });
  const c = serial(async () => { seen.push('c'); });
  await Promise.allSettled([a, b, c]);
  assert.deepEqual(seen, ['a', 'b', 'c']);
});

test('hash SHA-256 in base64url (Web Crypto)', async () => {
  assert.equal(await sha256('abc'), 'ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0');
});

test('il codice precedente resta valido fino alla scadenza dopo un rinnovo; il messaggio porta la durata relativa', async () => {
  const d = deps();
  const { room, screen, code: old, r } = await hosted(d);
  assert.equal(r.out[0].msg.ttl, ROOM_DEFAULTS.codeTtlMs);
  d.tick(ROOM_DEFAULTS.codeTtlMs - 30e3);
  const nc = await handleMessage(room, screen, J({ t: 'newcode' }), { screen: true, seats: [] }, d);
  assert.equal(nc.out[0].msg.ttl, ROOM_DEFAULTS.codeTtlMs);
  // chi ha inquadrato il QR vecchio un attimo prima del rinnovo entra lo stesso
  assert.equal((await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: old }), { screen: true, seats: [] }, d)).out[0].msg.t, 'joined');
  d.tick(30e3);
  assert.equal((await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: old }), { screen: true, seats: [] }, d)).out[0].msg.why, 'codice');
});

test('stanza piena: il posto senza telefono da più di un minuto si libera per il nuovo; quello appena uscito no', async () => {
  const d = deps();
  const { room, code: first } = await hosted(d);
  let code = first;
  const phones = [];
  for (let i = 0; i < 4; i++){
    const att = { role: 'ctl' };
    const r = await handleMessage(room, att, J({ t: 'join', v: 1, k: code }), { screen: true, seats: [] }, d);
    phones.push(att); code = r.out[2].msg.k;
  }
  // p2 chiude la scheda senza «Esci»
  handleClose(room, phones[1], { screen: true, seats: ['p1', 'p3', 'p4'] }, d.now());
  assert.ok(room.seats.p2.awaySince != null);
  const live = { screen: true, seats: ['p1', 'p3', 'p4'] };
  assert.equal((await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: code }), live, d)).out[0].msg.why, 'pieno');
  d.tick(ROOM_DEFAULTS.reclaimAwayMs);
  const r = await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: code }), live, d);
  assert.deepEqual(r.out.map(o => `${o.to}:${o.msg.t}:${o.msg.seat ?? ''}${o.msg.ev ?? ''}`), ['screen:peer:p2leave', 'self:joined:p2', 'screen:peer:p2join', 'screen:code:']);
});

test('ripresa con la chiave: azzera l\'assenza e non è bloccata dai codici sbagliati di altri', async () => {
  const d = deps();
  const { room, code } = await hosted(d);
  const att = { role: 'ctl' };
  const key = (await handleMessage(room, att, J({ t: 'join', v: 1, k: code }), { screen: true, seats: [] }, d)).out[0].msg.r;
  handleClose(room, att, { screen: true, seats: [] }, d.now());
  for (let i = 0; i < ROOM_DEFAULTS.maxAttempts + 2; i++)
    await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, k: 'w'.repeat(22) }), { screen: true, seats: [] }, d);
  const back = await handleMessage(room, { role: 'ctl' }, J({ t: 'join', v: 1, r: key }), { screen: true, seats: [] }, d);
  assert.equal(back.out[0].msg.t, 'joined');
  assert.equal(room.seats.p1.awaySince, null);
});
