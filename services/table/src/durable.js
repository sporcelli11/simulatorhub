// Tavolo online · Durable Object «Table»: un oggetto per tavolo, stato autorevole nello storage, WebSocket in
// hibernation. La logica è in table.js (la stessa del server di sviluppo e del gioco in solitaria nel browser).
// Un solo allarme serve tre scopi: far giocare il computer (botAt), chiudere i tavoli abbandonati e riprovare a
// scrivere nel database le partite finite (table.daScrivere, quando ci sono utenti: services/api/src/partite.js).
// Chi è l'utente di un collegamento lo dice SOLO il Worker, con le intestazioni INTESTAZIONE_UTENTE e
// INTESTAZIONE_SESSIONE (impronta della sessione) lette dalla sessione (services/api/src/sessione-tavolo.js); il
// Worker toglie sempre quelle mandate dal browser e il Durable Object non è raggiungibile direttamente dai browser.
// A fine partita di lega il tavolo consegna il rapporto alla lega (leghePoi, services/lega/src/lega.js).
import { createTable, handle, stateFor, tick, presence, wakeAt, isExpired, consegnaLeghe, rifiutaCollegamento, schermoDi, TABLE_LIMITS, PENDING } from './table.js';
import { legheDa } from '../../lega/src/lega.js';
import { GAMES } from '../../../games/index.js';

export const INTESTAZIONE_UTENTE = 'x-tavolata-utente';
export const INTESTAZIONE_SESSIONE = 'x-tavolata-sessione';
/** Le intestazioni che mette solo il server: il Worker le toglie sempre dalla richiesta del browser. */
export const INTESTAZIONI_DEL_SERVER = Object.freeze([INTESTAZIONE_UTENTE, INTESTAZIONE_SESSIONE]);
const ID_UTENTE = /^[A-Za-z0-9_-]{8,64}$/, IMPRONTA = /^[0-9a-f]{64}$/;

const PING = 'ping', PONG = 'pong';
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export class Table {
  constructor(ctx, env){
    this.ctx = ctx; this.env = env; this.table = undefined; this.queue = Promise.resolve(); this.leghe = legheDa(env); this.scrivendo = null;
    if (typeof ctx.setWebSocketAutoResponse === 'function' && typeof globalThis.WebSocketRequestResponsePair === 'function')
      ctx.setWebSocketAutoResponse(new globalThis.WebSocketRequestResponsePair(PING, PONG));
  }
  serial(fn){ const run = this.queue.then(fn, fn); this.queue = run.catch(() => {}); return run; }
  async load(){ if (this.table === undefined) this.table = (await this.ctx.storage.get('table')) || null; return this.table; }
  async save(){
    await this.ctx.storage.put('table', this.table);
    const idle = this.table.touchedAt + TABLE_LIMITS.idleTtlMs;
    const now = Date.now();
    const wake = wakeAt(this.table, now);          // mossa del computer, oppure il capotavola scollegato da troppo
    // partite da scrivere: subito, oppure (dopo un errore del database) a scriviDopo; l'allarme fa da riserva
    const pending = this.table.daScrivere?.length > 0, dopo = this.table.scriviDopo ?? 0;
    const retry = pending ? (dopo > now ? dopo : now + PENDING.retryMs) : null;
    await this.ctx.storage.setAlarm(Math.min(...[wake, retry, idle].filter((x) => x != null)));
    if (pending && dopo <= now) this.scriviPartite();
  }
  /** Scrive le partite in coda (fuori dalla coda dei messaggi: il tavolo non aspetta il database). */
  scriviPartite(){
    if (this.scrivendo) return this.scrivendo;
    const coda = (this.table?.daScrivere || []).slice();
    if (!coda.length) return null;
    this.scrivendo = (async () => {
      let esiti;
      try { esiti = await (await import('../../api/src/partite-tavolo.js')).scriviCoda(coda, this.env); }
      catch { esiti = coda.map(() => 'riprova'); }
      await this.serial(async () => {
        if (!(await this.load())) return;
        const fatte = new Set(coda.filter((_, i) => esiti[i] === 'fatto').map((p) => p.id));
        const riprova = new Set(coda.filter((_, i) => esiti[i] !== 'fatto').map((p) => p.id));
        this.table.daScrivere = (this.table.daScrivere || []).filter((p) => !fatte.has(p.id))
          .map((p) => (riprova.has(p.id) ? { ...p, tentativi: (p.tentativi || 0) + 1 } : p))
          .filter((p) => p.tentativi < PENDING.tries);
        // dopo un errore del database si riprova con attese che raddoppiano (1, 2, 4… fino a 64 minuti)
        const prove = Math.max(0, ...this.table.daScrivere.map((p) => p.tentativi || 0));
        this.table.scriviDopo = riprova.size && this.table.daScrivere.length ? Date.now() + PENDING.retryMs * 2 ** Math.min(prove - 1, 6) : null;
        await this.save();
      });
    })().finally(() => {
      this.scrivendo = null;
      // partite finite mentre si scriveva: subito, se il database non ha appena dato errore
      if (this.table?.daScrivere?.length && !(this.table.scriviDopo > Date.now())) this.scriviPartite();
    });
    return this.scrivendo;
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
    // utente e impronta della sessione: tutti e due ben fatti, solo per i giocatori; altrimenti ospite
    const utente = role === 'p' ? request.headers?.get?.(INTESTAZIONE_UTENTE) : null;
    const sessione = utente ? request.headers?.get?.(INTESTAZIONE_SESSIONE) : null;
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ role, ...(schermo ? { schermo } : {}), ...(ID_UTENTE.test(utente || '') && IMPRONTA.test(sessione || '') ? { utente, sessione } : {}) });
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
      if (isExpired(this.table, now, this.sockets().length) && !this.table.daScrivere?.length){ await this.ctx.storage.deleteAll(); this.table = null; return; }
      const changed = tick(this.table, { games: GAMES, now });
      const moved = presence(this.table, this.online(), now);
      await this.save();
      if (changed || moved) this.broadcast();
      await this.leghePoi();
    });
  }
}
