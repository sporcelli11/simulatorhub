// Segnalazione online · Cloudflare Worker + Durable Object (opzione A di docs/MULTISPORT_ARCHITECTURE.md §5.4).
// Il Worker serve le pagine (cartella dist, «static assets») e inoltra /ws/<stanza> al Durable Object della stanza.
// Una stanza = un Durable Object (stato unico e coerente). WebSocket in «hibernation»: le connessioni ferme non
// tengono sveglio l'oggetto; lo stato della stanza è salvato nello storage dopo ogni messaggio.
// La logica è in rooms.js, la stessa del server di sviluppo. Classe in stile «fetch» (senza import di
// cloudflare:workers) perché si possa provare anche con Node (test/signal/worker.test.mjs).

import { isRoomId, ROLES } from '../../../packages/protocol/src/signal.js';
import { createRoom, handleMessage, handleClose, isExpired, deliver, liveOf, createSerial, ROOM_DEFAULTS } from './rooms.js';

const WS_PATH = /^\/ws\/([A-Za-z0-9_-]{22})$/;

export default {
  async fetch(request, env){
    const url = new URL(request.url);
    const m = url.pathname.match(WS_PATH);
    if (m){
      if (!isRoomId(m[1])) return new Response('stanza non valida', { status: 400 });
      if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
      if (!ROLES.includes(url.searchParams.get('role'))) return new Response('ruolo non valido', { status: 400 });
      return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(request);
    }
    if (url.pathname === '/health') return new Response('ok', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    // la pagina dello schermo è anche la pagina principale del sito
    if (url.pathname === '/' || url.pathname === '/index.html') return env.ASSETS.fetch(new Request(new URL('/screen/', url), request));
    return env.ASSETS.fetch(request);
  },
};

export class Room {
  constructor(ctx, env){
    this.ctx = ctx;
    this.env = env;
    this.room = null;           // si ricarica dallo storage dopo l'ibernazione
    this.serial = createSerial();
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
  async fetch(request){
    const role = new URL(request.url).searchParams.get('role');
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ role });
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, message){
    if (typeof message !== 'string'){ ws.close(4000, 'binario'); return; }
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
  async webSocketClose(ws){
    return this.serial(async () => {
      const room = await this.load();
      const conns = this.conns();
      const self = conns.find(c => c.ws === ws) || { ws, att: ws.deserializeAttachment() || {}, send(){}, close(){} };
      deliver(handleClose(room, self.att, liveOf(conns, self)), self, conns);
    });
  }
  async webSocketError(ws){ return this.webSocketClose(ws); }
  async alarm(){
    const room = await this.load();
    const live = this.ctx.getWebSockets().length;
    if (isExpired(room, Date.now(), live)){ await this.ctx.storage.deleteAll(); this.room = createRoom(); }
    else await this.ctx.storage.setAlarm(Date.now() + ROOM_DEFAULTS.idleTtlMs);
  }
}
