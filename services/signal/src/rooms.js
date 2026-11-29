// Segnalazione · logica di una stanza (docs/MULTISPORT_ARCHITECTURE.md §5). Pura: niente rete, niente orologio di
// sistema. La usano sia il server di sviluppo (dev-server.js, Node) sia il Durable Object online (worker.js), così il
// protocollo è uno solo. Lo stato della stanza è un oggetto JSON semplice che chi la ospita salva dopo ogni messaggio.
//
// Chi è collegato si descrive con un «aggancio» (att): { role: 'screen' | 'ctl', hosted?: true, seat?: 'p1'… }.
// Il servizio non conserva campioni né dati personali: solo hash del segreto dello schermo e delle chiavi di ripresa,
// i codici monouso validi, quando un posto è rimasto senza telefono e i tentativi recenti (per limitarli).

import { parseClientMessage, S, SEATS, randomToken } from '../../../packages/protocol/src/signal.js';

export const ROOM_DEFAULTS = Object.freeze({
  codeTtlMs: 10*60e3,      // durata del codice del QR [I: punto di partenza, da rivedere dopo le prove a casa]
  idleTtlMs: 30*60e3,      // stanza senza nessuno collegato da tanto: si cancella
  maxAttempts: 10,         // codici sbagliati ammessi nella finestra (le chiavi di ripresa, a 128 bit, non contano)
  attemptWindowMs: 60e3,
  reclaimAwayMs: 60e3,     // a stanza piena, un posto senza telefono collegato da tanto si libera per uno nuovo
  maxConns: 12,            // collegamenti aperti per stanza (schermo, quattro telefoni, ricariche in corso)
});

// codes: codici validi (il corrente e il precedente, finché non scadono: chi ha appena inquadrato il QR non resta
// fuori se nel frattempo il codice si rinnova)
export const createRoom = () => ({ screen: null, codes: [], seats: {}, attempts: [], touched: 0 });

/** SHA-256 in base64url (Web Crypto: c'è sia in Node ≥ 20 sia nei Workers). */
export async function sha256(text){
  const d = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  let s = '';
  for (const x of d) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const defaultDeps = () => ({ now: () => Date.now(), token: () => randomToken(), hash: sha256 });

function issueCode(room, deps, C){
  const now = deps.now();
  const k = deps.token(), exp = now + C.codeTtlMs;
  room.codes = [...(room.codes || []).filter(c => now < c.exp).slice(-1), { k, exp }];
  // ttl relativo: lo schermo non deve fidarsi del proprio orologio (può essere avanti o indietro)
  return S.code({ k, exp, ttl: C.codeTtlMs });
}
const currentCode = room => (room.codes || [])[(room.codes || []).length - 1] || null;
function tooMany(room, now, C){
  room.attempts = room.attempts.filter(t => now - t < C.attemptWindowMs);
  return room.attempts.length >= C.maxAttempts;
}

/**
 * Gestisce un messaggio di testo di un collegamento.
 * @param room stato della stanza (modificato sul posto)
 * @param att aggancio del collegamento che scrive (modificato sul posto)
 * @param live { screen: boolean, seats: string[] } posti con un collegamento vivo (per l'elenco allo schermo)
 * @returns {{ out: {to: 'self'|'screen'|'ctl'|string, msg: object}[], closeSelf?: string, closeOthers?: string, reset?: true }}
 *   to: 'self', 'screen', 'ctl' (tutti i telefoni) o un posto ('p1'…); closeOthers: 'screen' o un posto, vecchio
 *   collegamento sostituito dal nuovo; reset: la stanza è chiusa e va cancellata.
 */
export async function handleMessage(room, att, text, live = { screen: false, seats: [] }, deps = defaultDeps(), opts = {}){
  const C = { ...ROOM_DEFAULTS, ...opts };
  const now = deps.now();
  const r = parseClientMessage(text, att.role);
  if (!r.ok) return { out: [{ to: 'self', msg: S.err({ why: r.why }) }], closeSelf: r.why === 'versione' ? 'versione' : undefined };
  const m = r.msg;
  room.touched = now;
  room.codes = (room.codes || []).filter(c => now < c.exp);
  const err = (why, close = true) => ({ out: [{ to: 'self', msg: S.err({ why }) }], closeSelf: close ? why : undefined });

  switch (m.t){
    case 'host': {
      const h = await deps.hash(m.secret);
      if (room.screen && room.screen !== h) return err('taken');
      const first = !room.screen;
      room.screen = h;
      att.hosted = true;
      if (!room.codes.length) issueCode(room, deps, C);
      const cur = currentCode(room);
      const seats = Object.keys(room.seats).map(seat => ({ seat, live: live.seats.includes(seat) }));
      const out = [{ to: 'self', msg: S.hosted({ k: cur.k, exp: cur.exp, ttl: cur.exp - now, seats }) }];
      if (!first) out.push({ to: 'ctl', msg: S.peer({ seat: 'screen', ev: 'back' }) });   // lo schermo è tornato
      return { out, closeOthers: first ? undefined : 'screen' };
    }
    case 'join': {
      if (att.seat) return err('stato', false);
      if (!room.screen) return err('noroom');
      if (m.k){
        if (tooMany(room, now, C)) return err('lento');
        const used = room.codes.find(c => c.k === m.k);
        if (!used){ room.attempts.push(now); return err('codice'); }
        let seat = SEATS.find(s => !room.seats[s]);
        const out = [];
        if (!seat){
          // stanza piena: si libera il posto rimasto senza telefono da più tempo (scheda chiusa senza «Esci»)
          const stale = SEATS.filter(s => !live.seats.includes(s) && room.seats[s].awaySince != null && now - room.seats[s].awaySince >= C.reclaimAwayMs)
            .sort((a, b) => room.seats[a].awaySince - room.seats[b].awaySince);
          if (!stale.length) return err('pieno');
          seat = stale[0];
          delete room.seats[seat];
          out.push({ to: 'screen', msg: S.peer({ seat, ev: 'leave' }) });
        }
        room.codes = room.codes.filter(c => c !== used);          // il codice usato non vale più
        const key = deps.token();
        room.seats[seat] = { rHash: await deps.hash(key), since: now, awaySince: null };
        att.seat = seat;
        const code = issueCode(room, deps, C);                     // codice nuovo per un altro telefono
        out.push({ to: 'self', msg: S.joined({ seat, r: key }) }, { to: 'screen', msg: S.peer({ seat, ev: 'join' }) }, { to: 'screen', msg: code });
        return { out };
      }
      const h = await deps.hash(m.r);
      const seat = SEATS.find(s => room.seats[s]?.rHash === h);
      if (!seat) return err('chiave');
      room.seats[seat].awaySince = null;
      att.seat = seat;
      return { out: [
        { to: 'self', msg: S.joined({ seat, r: m.r, resumed: true }) },
        { to: 'screen', msg: S.peer({ seat, ev: 'resume' }) },
      ], closeOthers: seat };
    }
    case 'sig': {
      if (att.role === 'screen'){
        if (!att.hosted) return err('stato', false);
        if (!live.seats.includes(m.to)) return { out: [] };          // il telefono non c'è: niente da inoltrare
        return { out: [{ to: m.to, msg: S.sig({ from: 'screen', data: m.data }) }] };
      }
      if (!att.seat) return err('stato', false);
      if (!live.screen) return { out: [] };
      return { out: [{ to: 'screen', msg: S.sig({ from: att.seat, data: m.data }) }] };
    }
    case 'newcode':
      if (!att.hosted) return err('stato', false);
      return { out: [{ to: 'self', msg: issueCode(room, deps, C) }] };
    case 'leave': {
      if (!att.seat) return err('stato', false);
      const seat = att.seat;
      delete room.seats[seat];
      att.seat = undefined;
      return { out: [{ to: 'screen', msg: S.peer({ seat, ev: 'leave' }) }], closeSelf: 'leave' };
    }
    case 'close':
      if (!att.hosted) return err('stato', false);
      Object.assign(room, createRoom());
      return { out: [{ to: 'ctl', msg: S.closed() }], reset: true };
    default:
      return err('tipo', false);
  }
}

/** Un collegamento si è chiuso (senza `leave`): il posto resta per la ripresa, chi resta viene avvisato. */
export function handleClose(room, att, live = { screen: false, seats: [] }, now = Date.now()){
  if (att.role === 'ctl' && att.seat && room.seats[att.seat] && !live.seats.includes(att.seat)){
    room.seats[att.seat].awaySince = now;
    return { out: [{ to: 'screen', msg: S.peer({ seat: att.seat, ev: 'away' }) }] };
  }
  if (att.role === 'screen' && att.hosted && !live.screen)
    return { out: [{ to: 'ctl', msg: S.peer({ seat: 'screen', ev: 'away' }) }] };
  return { out: [] };
}

/** Stanza da cancellare: nessuno collegato da più di idleTtlMs. */
export function isExpired(room, now, liveCount, opts = {}){
  const C = { ...ROOM_DEFAULTS, ...opts };
  return liveCount === 0 && now - room.touched >= C.idleTtlMs;
}

/**
 * Consegna un risultato ai collegamenti. conns: [{ att, send(text), close(code, why) }]; self: quello che ha scritto.
 * Usata da entrambi gli ospiti (Node e Durable Object).
 */
export function deliver(result, self, conns){
  const text = m => JSON.stringify(m);
  let others = conns.filter(c => c !== self && !c.att.gone);
  if (result.closeOthers){
    const old = others.filter(c => result.closeOthers === 'screen' ? c.att.role === 'screen' : c.att.seat === result.closeOthers);
    for (const c of old){ retire(c); try { c.send(text(S.replaced())); c.close(4001, 'replaced'); } catch { /* già chiuso */ } }
    others = others.filter(c => !old.includes(c));     // un collegamento sostituito non riceve più nulla
  }
  for (const { to, msg } of result.out){
    const targets = to === 'self' ? [self]
      : to === 'screen' ? others.filter(c => c.att.role === 'screen' && c.att.hosted)
      : to === 'ctl' ? others.filter(c => c.att.role === 'ctl' && c.att.seat)
      : others.filter(c => c.att.seat === to);
    for (const c of targets){ try { c.send(text(msg)); } catch { /* collegamento appena caduto */ } }
  }
  if (result.reset) for (const c of others) if (c.att.role === 'ctl'){ retire(c); try { c.close(4002, 'closed'); } catch { /* */ } }
  if (result.closeSelf){ try { self.close(4000, result.closeSelf); } catch { /* */ } }
}

// Un collegamento chiuso dal servizio (sostituito o stanza chiusa) resta nell'elenco finché il client non risponde alla
// chiusura: si segna «gone» (e l'ospite lo salva con retire(), se lo prevede) per non contarlo più tra i vivi.
function retire(c){ c.att.gone = true; try { c.retire?.(); } catch { /* */ } }

/** Chi è vivo, per handleMessage/handleClose: esclude i collegamenti indicati (es. quello appena chiuso). */
export function liveOf(conns, exclude = null){
  const alive = conns.filter(c => c !== exclude && !c.att.gone);
  return {
    screen: alive.some(c => c.att.role === 'screen' && c.att.hosted),
    seats: alive.filter(c => c.att.role === 'ctl' && c.att.seat).map(c => c.att.seat),
  };
}

/** Coda: un messaggio alla volta per stanza (gli hash sono asincroni e non devono intrecciarsi). */
export function createSerial(){
  let tail = Promise.resolve();
  return fn => (tail = tail.then(fn, fn));
}
