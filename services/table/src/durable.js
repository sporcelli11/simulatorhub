// Tavolo online · Durable Object «Table»: un oggetto per tavolo, stato autorevole nello storage, WebSocket in
// hibernation. La logica è in table.js (la stessa del server di sviluppo e del gioco in solitaria nel browser).
// Un solo allarme serve due scopi: far giocare il computer (botAt) e chiudere i tavoli abbandonati.
import { createTable, handle, stateFor, tick, presence, wakeAt, isExpired, consegnaLeghe, rifiutaCollegamento, schermoDi, TABLE_LIMITS } from './table.js';
import { legheDa } from '../../lega/src/lega.js';
import { GAMES } from '../../../games/index.js';

const PING = 'ping', PONG = 'pong';
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export class Table {
  constructor(ctx, env){
    this.ctx = ctx; this.env = env; this.table = undefined; this.queue = Promise.resolve(); this.leghe = legheDa(env);
    if (typeof ctx.setWebSocketAutoResponse === 'function' && typeof globalThis.WebSocketRequestResponsePair === 'function')
      ctx.setWebSocketAutoResponse(new globalThis.WebSocketRequestResponsePair(PING, PONG));
  }
  serial(fn){ const run = this.queue.then(fn, fn); this.queue = run.catch(() => {}); return run; }
  async load(){ if (this.table === undefined) this.table = (await this.ctx.storage.get('table')) || null; return this.table; }
  async save(){
    await this.ctx.storage.put('table', this.table);
    const idle = this.table.touchedAt + TABLE_LIMITS.idleTtlMs;
    const wake = wakeAt(this.table, Date.now());   // mossa del computer, oppure il capotavola scollegato da troppo
    await this.ctx.storage.setAlarm(wake != null ? Math.min(wake, idle) : idle);
  }
  /** Partita di lega finita: prima tutti vedono la fine, poi il tavolo consegna il rapporto e mostra i punti. */
  async leghePoi(){
    if (!this.table?.uscita?.length || !this.leghe) return;
    if (await consegnaLeghe(this.table, this.leghe)){ await this.save(); this.broadcast(); }
    else await this.save();
  }
  sockets(){ return this.ctx.getWebSockets().map((ws) => ({ ws, att: ws.deserializeAttachment() || {} })).filter((c) => !c.att.gone); }
  online(){ return new Set(this.sockets().map((c) => c.att.id).filter(Boolean)); }
  broadcast(){
    const all = this.sockets();
    const online = new Set(all.map((c) => c.att.id).filter(Boolean));
    const tvs = all.filter((c) => c.att.role === 'tv').length;
    for (const c of all){ try { c.ws.send(JSON.stringify(stateFor(this.table, c.att, { games: GAMES, online, tvs }))); } catch { /* collegamento caduto */ } }
  }
  async fetch(request){
    const url = new URL(request.url);
    if (url.pathname.endsWith('/crea')) return this.serial(async () => {
      if (await this.load()) return json({ error: 'occupato' }, 409);
      this.table = createTable(url.searchParams.get('code'));
      await this.save();
      return json({ code: this.table.code }, 201);
    });
    if (!(await this.load())) return json({ error: 'non-trovato' }, 404);
    const role = url.searchParams.get('role') === 'tv' ? 'tv' : 'p';
    const schermo = schermoDi(role, url.searchParams.get('schermo'));
    const all = this.sockets();
    const vecchi = schermo ? all.filter((c) => c.att.role === 'tv' && c.att.schermo === schermo) : [];   // la stessa TV di prima
    const live = all.filter((c) => !vecchi.includes(c));
    const pieno = rifiutaCollegamento(role, live.map((c) => c.att.role));
    // GET /api/tavoli/CODICE (worker.js): il tavolo c'è; e se un collegamento nuovo di questo ruolo resterebbe fuori
    if (url.pathname.endsWith('/esiste')) return json(pieno ? { code: this.table.code, pieno } : { code: this.table.code });
    if (pieno) return json({ error: pieno }, 429);
    for (const c of vecchi){
      try { c.ws.serializeAttachment({ ...c.att, gone: true }); c.ws.close(4001, 'sostituito'); } catch { /* già chiuso */ }
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(schermo ? { role, schermo } : { role });
    if (role === 'tv') this.broadcast();   // i telefoni sanno subito che la TV c'è (table.tv)
    else server.send(JSON.stringify(stateFor(this.table, { role }, { games: GAMES, online: new Set(live.map((c) => c.att.id).filter(Boolean)), tvs: live.filter((c) => c.att.role === 'tv').length })));
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, message){
    if (typeof message !== 'string' || message.length > 4096){ ws.close(4000, 'messaggio non valido'); return; }
    if (message === PING){ ws.send(PONG); return; }
    return this.serial(async () => {
      if (!(await this.load())) return;
      let msg; try { msg = JSON.parse(message); } catch { return; }
      const att = ws.deserializeAttachment() || {};
      const r = await handle(this.table, att, msg, { games: GAMES, online: this.online(), leghe: this.leghe });
      ws.serializeAttachment(att);
      if (!r.ok){ try { ws.send(JSON.stringify({ t: 'errore', code: r.error, msg: r.msg })); } catch { /* */ } }
      const moved = presence(this.table, this.online(), Date.now());   // chi rientra ferma l'orologio del capotavola
      await this.save();
      if (r.changed || moved) this.broadcast();
      await this.leghePoi();
    });
  }
  async webSocketClose(ws){
    try { ws.serializeAttachment({ ...(ws.deserializeAttachment() || {}), gone: true }); } catch { /* */ }
    try { ws.close(1000, 'chiuso'); } catch { /* già chiuso */ }
    return this.serial(async () => {
      if (!(await this.load())) return;
      presence(this.table, this.online(), Date.now());               // da adesso conta l'assenza del capotavola
      await this.save();
      this.broadcast();
    });
  }
  async webSocketError(ws){ return this.webSocketClose(ws); }
  async alarm(){
    return this.serial(async () => {
      if (!(await this.load())) return;
      const now = Date.now();
      if (isExpired(this.table, now, this.sockets().length)){ await this.ctx.storage.deleteAll(); this.table = null; return; }
      const changed = tick(this.table, { games: GAMES, now });
      const moved = presence(this.table, this.online(), now);
      await this.save();
      if (changed || moved) this.broadcast();
      await this.leghePoi();
    });
  }
}
