// Segnalazione online · Cloudflare Worker + Durable Object (opzione A di docs/MULTISPORT_ARCHITECTURE.md §5.4).
// Il Worker serve le pagine (cartella dist, «static assets») e inoltra /ws/<stanza> al Durable Object della stanza.
// Una stanza = un Durable Object (stato unico e coerente). WebSocket in «hibernation»: le connessioni ferme non
// tengono sveglio l'oggetto; lo stato della stanza è salvato nello storage dopo ogni messaggio.
// La logica è in rooms.js, la stessa del server di sviluppo. Classe in stile «fetch» (senza import di
// cloudflare:workers) perché si possa provare anche con Node (test/signal/worker.test.mjs).

import { isRoomId, ROLES, WS_PING, WS_PONG } from '../../../packages/protocol/src/signal.js';
import { createRoom, handleMessage, handleClose, isExpired, deliver, liveOf, createSerial, ROOM_DEFAULTS } from './rooms.js';
import { isCode, newCode } from '../../table/src/table.js';
import { isCodiceLega, nuovoCodiceLega } from '../../../packages/leghe/src/privata.js';
import { CORPO_MAX } from '../../lega/src/lega.js';
export { Table } from '../../table/src/durable.js';
export { Lega } from '../../lega/src/durable.js';

const WS_PATH = /^\/ws\/([A-Za-z0-9_-]{22})$/;

export default {
  async fetch(request, env){
    const url = new URL(request.url);
    const m = url.pathname.match(WS_PATH);
    if (m){
      if (!isRoomId(m[1])) return new Response('stanza non valida', { status: 400 });
      if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
      if (!ROLES.includes(url.searchParams.get('role'))) return new Response('ruolo non valido', { status: 400 });
      // solo le pagine di questo sito possono aprire stanze (i browser mandano sempre Origin con i WebSocket)
      if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
      return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(request);
    }
    // Gaming Hub: tavoli di gioco (uno per Durable Object «Table»)
    if (url.pathname === '/api/tavoli' && request.method === 'POST'){
      if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
      for (let i = 0; i < 6; i++){
        const code = newCode();
        const r = await env.TABLES.get(env.TABLES.idFromName(code)).fetch(new Request(new URL(`/crea?code=${code}`, url), { method: 'POST' }));
        if (r.status === 201) return r;
      }
      return new Response('nessun codice libero', { status: 503 });
    }
    // il tavolo c'è ancora? (apps/hub/src/net.js, dopo un collegamento non riuscito): 200 { code } oppure
    // 404 { error: 'non-trovato' }; con ?role=tv|p (e &schermo= della TV) anche { pieno: 'troppe-tv'|'troppi' } se un
    // collegamento nuovo resterebbe fuori. Dice solo questo, come già il WebSocket: niente nomi né carte.
    const tg = url.pathname.match(/^\/api\/tavoli\/([A-Z]{5})$/);
    if (tg && request.method === 'GET'){
      if (!isCode(tg[1])) return new Response(JSON.stringify({ error: 'non-trovato' }), { status: 404, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
      return env.TABLES.get(env.TABLES.idFromName(tg[1])).fetch(new Request(new URL(`/esiste${url.search}`, url)));
    }
    const tm = url.pathname.match(/^\/api\/tavoli\/([A-Z]{5})\/ws$/);
    if (tm){
      if (!isCode(tm[1])) return new Response('codice non valido', { status: 400 });
      if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
      if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
      return env.TABLES.get(env.TABLES.idFromName(tm[1])).fetch(request);
    }
    // Leghe tra amici (una per Durable Object «Lega»): da fuori solo crea e azione; info e risultato li chiede il tavolo
    if (url.pathname === '/api/leghe' || /^\/api\/leghe\/[A-Z0-9]{6}$/.test(url.pathname)){
      if (request.method !== 'POST') return new Response('serve POST', { status: 405 });
      if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
      if (!env.LEGHE) return new Response('leghe non attive', { status: 503 });
      const body = await request.text();
      if (body.length > CORPO_MAX) return new Response('richiesta troppo grande', { status: 413 });
      const stub = (code) => env.LEGHE.get(env.LEGHE.idFromName(code));
      if (url.pathname === '/api/leghe'){
        for (let i = 0; i < 6; i++){
          const code = nuovoCodiceLega();
          const r = await stub(code).fetch(new Request(new URL(`/crea?code=${code}`, url), { method: 'POST', body }));
          if (r.status !== 409) return r;
        }
        return new Response('nessun codice libero', { status: 503 });
      }
      const code = url.pathname.slice(-6);
      if (!isCodiceLega(code)) return new Response('codice non valido', { status: 400 });
      return stub(code).fetch(new Request(new URL('/azione', url), { method: 'POST', body }));
    }
    if (url.pathname === '/health') return new Response('ok', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    // la pagina dello schermo è anche la pagina principale del sito
    if (url.pathname === '/' || url.pathname === '/index.html') return env.ASSETS.fetch(new Request(new URL('/hub/', url), request));
    return env.ASSETS.fetch(request);
  },
};

/** Origine ammessa: la stessa del sito, più quelle elencate in ALLOWED_ORIGINS (separate da virgole), se c'è. */
export function originAllowed(origin, url, env = {}){
  if (!origin) return false;
  if (origin === url.origin) return true;
  return String(env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean).includes(origin);
}

export class Room {
  constructor(ctx, env){
    this.ctx = ctx;
    this.env = env;
    this.room = null;           // si ricarica dallo storage dopo l'ibernazione
    this.serial = createSerial();
    // battito del WebSocket servito senza svegliare l'oggetto (tiene vivi i NAT e i proxy sulle connessioni mute)
    if (typeof ctx.setWebSocketAutoResponse === 'function' && typeof globalThis.WebSocketRequestResponsePair === 'function')
      ctx.setWebSocketAutoResponse(new globalThis.WebSocketRequestResponsePair(WS_PING, WS_PONG));
  }
  async load(){
    if (!this.room) this.room = (await this.ctx.storage.get('room')) || createRoom();
    return this.room;
  }
  async save(){
    await this.ctx.storage.put('room', this.room);
    await this.ctx.storage.setAlarm(Date.now() + ROOM_DEFAULTS.idleTtlMs);
  }
  conns(){
    return this.ctx.getWebSockets().map(ws => ({
      ws,
      att: ws.deserializeAttachment() || {},
      send: t => ws.send(t),
      close: (code, why) => ws.close(code, why),
      retire(){ ws.serializeAttachment({ ...this.att, gone: true }); },
    }));
  }
  liveCount(){ return this.conns().filter(c => !c.att.gone).length; }
  async fetch(request){
    const role = new URL(request.url).searchParams.get('role');
    if (this.liveCount() >= ROOM_DEFAULTS.maxConns) return new Response('troppi collegamenti', { status: 429 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ role });
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, message){
    if (typeof message !== 'string'){ ws.close(4000, 'binario'); return; }
    if (message === WS_PING){ ws.send(WS_PONG); return; }   // di solito risponde già l'auto-risposta
    return this.serial(async () => {
      const room = await this.load();
      const conns = this.conns();
      const self = conns.find(c => c.ws === ws);
      if (!self) return;
      const result = await handleMessage(room, self.att, message, liveOf(conns, self));
      ws.serializeAttachment(self.att);
      if (result.reset){ await this.ctx.storage.deleteAll(); this.room = createRoom(); }
      else await this.save();
      deliver(result, self, conns);
    });
  }
  async webSocketClose(ws, code){
    try { ws.close(1000, 'chiuso'); } catch { /* già chiuso */ }   // completa la chiusura dal lato del servizio
    return this.serial(async () => {
      const att = ws.deserializeAttachment() || {};
      if (att.gone) return;                                    // errore seguito da chiusura: si avvisa una volta sola
      try { ws.serializeAttachment({ ...att, gone: true }); } catch { /* */ }
      const room = await this.load();
      const conns = this.conns();
      const self = conns.find(c => c.ws === ws) || { ws, att, send(){}, close(){} };
      self.att = { ...att, gone: true };
      const result = handleClose(room, att, liveOf(conns, self));
      if (!result.reset) await this.save();
      deliver(result, self, conns);
    });
  }
  async webSocketError(ws){ return this.webSocketClose(ws, 1011); }
  async alarm(){
    const room = await this.load();
    if (isExpired(room, Date.now(), this.liveCount())){ await this.ctx.storage.deleteAll(); this.room = createRoom(); }
    else await this.ctx.storage.setAlarm(Date.now() + ROOM_DEFAULTS.idleTtlMs);
  }
}
