// Tavolo · logica di un tavolo di gioco, pura e indipendente da dove gira: Durable Object online, server di
// sviluppo, oppure dentro il browser per chi gioca da solo. Il tavolo detiene lo stato autorevole della partita:
// ogni collegamento riceve soltanto la propria vista (il telefono le sue carte, la TV il tavolo comune).
//
// Collegamenti: att = { role: 'tv' } oppure { role: 'p', id } dopo il saluto.
// Messaggi dal dispositivo: ciao { name, key } · gioco { game, options } · bot { level } · via-bot { id } ·
//   via · mossa { action } · ancora · salotto · esci
// Risposta: handle() → { ok, error?, changed } ; poi chi ospita manda a ogni collegamento stateFor(table, att).
import { createMatch, resolveOptions, seatsAllowed, seatsPhrase, RuleError } from '../../../packages/engine/src/match.js';

export const TABLE_LIMITS = Object.freeze({ members: 30, tvs: 4, nameMax: 16, idleTtlMs: 6 * 3600 * 1000, botDelayMs: 1100 });
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';          // senza I e O, facili da confondere sulla TV
export const CODE_LENGTH = 5;
export const isCode = (c) => typeof c === 'string' && c.length === CODE_LENGTH && [...c].every((x) => CODE_ALPHABET.includes(x));

export function newCode(randomInt = (n) => { const b = new Uint32Array(1); globalThis.crypto.getRandomValues(b); return b[0] % n; }){
  let out = '';
  for (let i = 0; i < CODE_LENGTH; i++) out += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return out;
}

export async function hashKey(key){
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(`tavolo:${key}`));
  return Array.from(new Uint8Array(buf), (x) => x.toString(16).padStart(2, '0')).join('');
}

export function createTable(code, now = Date.now()){
  return { v: 1, code, phase: 'salotto', members: [], nextId: 1, game: null, options: {}, match: null, seats: [], botAt: null, played: 0, createdAt: now, touchedAt: now };
}

const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, TABLE_LIMITS.nameMax);
const fail = (error, msg) => ({ ok: false, error, msg, changed: false });
const done = () => ({ ok: true, changed: true });
const humans = (t) => t.members.filter((m) => !m.bot);
export const capoOf = (t) => humans(t)[0] || null;
const memberOf = (t, att) => (att?.role === 'p' ? t.members.find((m) => m.id === att.id) : null);
const BOT_NAMES = ['Nonna Ada', 'Zio Pino', 'Lella', 'Tonino', 'Rosa', 'Gigi'];

function matchOf(t, games){ return t.match ? createMatch(games[t.game].rules, { saved: t.match }) : null; }
// Quale computer deve muovere adesso: il posto di turno, oppure (fasi senza turno, come le puntate) il primo
// computer che ha una mossa. Le mosse «di servizio» (avanti, chiudi) restano ai giocatori veri, se ce ne sono
// che possono farle: altrimenti il riepilogo sparirebbe prima che qualcuno lo legga.
const SERVICE = new Set(['avanti', 'chiudi']);
function botMove(t, m, games){
  if (!games[t.game].bot) return null;
  const st = m.status();
  if (st.over) return null;
  const isBot = (seat) => !!t.members.find((x) => x.id === t.seats[seat])?.bot;
  const all = t.seats.map((_, i) => i);
  const humanService = all.some((seat) => !isBot(seat) && m.legal(seat).some((a) => SERVICE.has(a.type)));
  for (const seat of (st.turn != null ? [st.turn] : all)){
    if (!isBot(seat)) continue;
    const legal = m.legal(seat).filter((a) => !(humanService && SERVICE.has(a.type)));
    if (legal.length) return { seat, legal };
  }
  return null;
}
function scheduleBot(t, games, now){
  t.botAt = null;
  const m = matchOf(t, games);
  if (!m || t.phase !== 'partita') return;
  if (botMove(t, m, games)) t.botAt = now + TABLE_LIMITS.botDelayMs;
}
function afterMove(t, m, games, now){
  t.match = m.snapshot();
  if (m.status().over){ t.phase = 'fine'; t.botAt = null; t.played++; }
  else scheduleBot(t, games, now);
}

/** Un messaggio da un collegamento. att viene aggiornato (id del giocatore dopo il saluto). */
export async function handle(table, att, msg, { games, now = Date.now() } = {}){
  if (!msg || typeof msg !== 'object') return fail('messaggio', 'messaggio non valido');
  table.touchedAt = now;
  if (msg.t === 'ciao'){
    if (att.role !== 'p') return fail('ruolo', 'solo i giocatori si presentano');
    if (typeof msg.key !== 'string' || msg.key.length < 16 || msg.key.length > 128) return fail('chiave', 'chiave non valida');
    const keyHash = await hashKey(msg.key);
    let me = table.members.find((m) => m.keyHash === keyHash);
    const name = cleanName(msg.name);
    if (!me){
      // chi arriva tardi: durante la partita aspetta; a partita finita entra e si siede alla prossima («ancora»)
      if (table.phase === 'partita') return fail('iniziata', 'La partita è già iniziata: entri appena finisce.');
      if (table.members.length >= TABLE_LIMITS.members) return fail('pieno', `Il tavolo è pieno: ci sono già ${TABLE_LIMITS.members} persone.`);
      if (!name) return fail('nome', 'Scrivi il tuo nome.');
      me = { id: `g${table.nextId++}`, keyHash, name, bot: null };
      table.members.push(me);
    } else if (name) me.name = name;
    att.id = me.id;
    return done();
  }
  const me = memberOf(table, att);
  if (!me) return fail('ospite', 'Prima presentati.');
  const capo = capoOf(table)?.id === me.id;

  switch (msg.t){
    case 'gioco': {
      if (!capo) return fail('capotavola', 'Sceglie il capotavola.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      const g = games[msg.game];
      if (!g) return fail('gioco', 'Gioco non disponibile.');
      try { table.options = resolveOptions(g.rules, msg.options || {}); } catch (e){ return fail('variante', e.message); }
      table.game = msg.game; table.phase = 'salotto'; table.match = null;
      if (!g.bot) table.members = table.members.filter((m) => !m.bot);
      return done();
    }
    case 'bot': {
      if (!capo) return fail('capotavola', 'Lo decide il capotavola.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      if (!table.game || !games[table.game].bot) return fail('bot', 'In questo gioco non c’è il computer.');
      if (table.members.length >= TABLE_LIMITS.members) return fail('pieno', 'Il tavolo è pieno.');
      const level = ['facile', 'normale', 'bravo'].includes(msg.level) ? msg.level : 'normale';
      const used = new Set(table.members.map((m) => m.name));
      const name = BOT_NAMES.find((n) => !used.has(n)) || `Computer ${table.nextId}`;
      table.members.push({ id: `c${table.nextId++}`, keyHash: null, name, bot: level });
      return done();
    }
    case 'via-bot': {
      if (!capo) return fail('capotavola', 'Lo decide il capotavola.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      const before = table.members.length;
      table.members = table.members.filter((m) => !(m.bot && m.id === msg.id));
      return before === table.members.length ? fail('bot', 'Non c’è.') : done();
    }
    case 'via':
    case 'ancora': {
      if (!capo) return fail('capotavola', 'Dà il via il capotavola.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è già una partita in corso.');
      const g = games[table.game];
      if (!g) return fail('gioco', 'Scegli prima un gioco.');
      const n = table.members.length;
      if (!seatsAllowed(g.rules, n)) return fail('giocatori', `A ${g.rules.name || table.game} si gioca ${seatsPhrase(g.rules)}: ${n === 1 ? 'ora ci sei solo tu' : `ora siete ${n}`}.`);
      // a ogni nuova partita chi era primo di mano passa in fondo: il mazzo gira, come al tavolo. Si siedono tutti i
      // presenti, anche chi è arrivato a partita finita.
      const order = table.members.map((m) => m.id);
      const shift = g.rules.rotateDeal === false ? 0 : table.played % n;   // nei giochi con il banco, lo tiene il capotavola
      table.seats = [...order.slice(shift), ...order.slice(0, shift)];
      const m = createMatch(g.rules, { seats: n, options: table.options });
      table.phase = 'partita';
      afterMove(table, m, games, now);
      return done();
    }
    case 'mossa': {
      if (table.phase !== 'partita') return fail('ferma', 'Non c’è una partita in corso.');
      const seat = table.seats.indexOf(me.id);
      if (seat < 0) return fail('posto', 'Non sei seduto a questa partita.');
      const m = matchOf(table, games);
      try { m.act(seat, msg.action); } catch (e){ if (e instanceof RuleError) return fail(e.code, e.message); throw e; }
      afterMove(table, m, games, now);
      return done();
    }
    case 'salotto': {
      if (!capo) return fail('capotavola', 'Lo decide il capotavola.');
      table.phase = 'salotto'; table.match = null; table.botAt = null;
      return done();
    }
    case 'esci': {
      if (table.phase === 'partita' && table.seats.includes(me.id)) return fail('iniziata', 'Durante la partita il tuo posto resta: puoi rientrare.');
      table.members = table.members.filter((m) => m.id !== me.id);
      att.id = null;
      return done();
    }
    default: return fail('messaggio', 'messaggio sconosciuto');
  }
}

/** Da chiamare quando scade botAt: fa giocare il computer. Restituisce true se qualcosa è cambiato. */
export function tick(table, { games, now = Date.now(), rnd = Math.random } = {}){
  if (table.botAt == null || now < table.botAt || table.phase !== 'partita') return false;
  const m = matchOf(table, games);
  const bm = botMove(table, m, games);
  if (!bm){ table.botAt = null; return false; }
  const member = table.members.find((x) => x.id === table.seats[bm.seat]);
  const action = games[table.game].bot(m.view(bm.seat), bm.legal, { level: member.bot, rnd }) || bm.legal[0];
  m.act(bm.seat, action);
  afterMove(table, m, games, now);
  return true;
}

/** Ciò che un collegamento può sapere. online: insieme degli id dei giocatori collegati in questo momento. */
export function stateFor(table, att, { games, online = new Set() } = {}){
  const me = memberOf(table, att);
  const capo = capoOf(table);
  const out = {
    t: 'stato',
    table: {
      code: table.code, phase: table.phase, game: table.game, options: table.options, played: table.played,
      members: table.members.map((m) => ({ id: m.id, name: m.name, bot: m.bot, capo: capo?.id === m.id, on: !!m.bot || online.has(m.id), seat: table.phase === 'salotto' ? null : (table.seats.indexOf(m.id) < 0 ? null : table.seats.indexOf(m.id)) })),
    },
    me: me ? { id: me.id, name: me.name, capo: capo?.id === me.id, seat: null } : null,
  };
  if (table.match && table.phase !== 'salotto'){
    const m = matchOf(table, games);
    const seat = me ? table.seats.indexOf(me.id) : -1;
    out.view = m.view(seat >= 0 ? seat : null);
    out.legal = seat >= 0 ? m.legal(seat) : [];
    out.status = m.status();
    if (out.me) out.me.seat = seat >= 0 ? seat : null;
  }
  return out;
}

export const isExpired = (table, now, live) => live === 0 && now - table.touchedAt > TABLE_LIMITS.idleTtlMs;
