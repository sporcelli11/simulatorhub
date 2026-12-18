// Abbinamento della TV (G26, docs/piattaforma/10-account-e-tavoli.md §5) · Durable Object «Schermo», uno per codice di
// abbinamento (4 lettere, valido SCHERMO_DURATA_MS).
//
// Perché un oggetto suo e non un percorso dentro «Table»: il codice di abbinamento nasce prima di qualunque tavolo (la
// TV lo chiede appena apre la pagina), vive 10 minuti e ha uno spazio di nomi diverso (4 lettere, non 5). Dentro «Table»
// sarebbe stato un tavolo finto, con la sua sveglia, la scrittura delle partite e la giurisdizione dei dati personali
// che qui non servono (un abbinamento non ha dati personali: il codice e, per un attimo, il codice del tavolo). Una
// classe piccola con la sua migrazione (v4 in wrangler.jsonc) tiene separate le due cose e si prova da sola.
//
// Giro: POST /api/schermi → il Worker sceglie un codice libero e chiama /crea (201, 409 se è già in uso) → la TV apre
// il WebSocket /api/schermi/CODICE/ws e riceve { t: 'attesa', codice, scadeTra } → il capotavola manda al suo tavolo
// collega-tv { schermo: CODICE } → il tavolo chiama /collega { tavolo } → l'oggetto manda alle TV in attesa
// { t: 'vai', tavolo }, le chiude e si cancella (un codice vale una volta). Alla scadenza le TV ricevono { t: 'scaduto' }.
// Al più SCHERMO_TV collegamenti per codice: la stessa pagina che si ricollega (stesso segno, come per i tavoli) prende
// il posto del suo collegamento di prima; un estraneo che indovina il codice mentre la TV aspetta resta fuori.
import { isCode, schermoDi, SCHERMO_DURATA_MS } from './table.js';

export const SCHERMO_TV = 2;
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export class Schermo {
  constructor(ctx, env){
    this.ctx = ctx; this.env = env; this.queue = Promise.resolve();
    if (typeof ctx.setWebSocketAutoResponse === 'function' && typeof globalThis.WebSocketRequestResponsePair === 'function')
      ctx.setWebSocketAutoResponse(new globalThis.WebSocketRequestResponsePair('ping', 'pong'));
  }
  serial(fn){ const run = this.queue.then(fn, fn); this.queue = run.catch(() => {}); return run; }
  /** L'abbinamento in corso, oppure null (mai creato, già usato o scaduto). */
  async stato(now = Date.now()){
    const s = await this.ctx.storage.get('schermo');
    return s && s.scade > now ? s : null;
  }
  sockets(){ return this.ctx.getWebSockets().map((ws) => ({ ws, att: ws.deserializeAttachment() || {} })).filter((c) => !c.att.gone); }
  async chiudi(messaggio, why){
    for (const c of this.sockets()){
      try { c.ws.send(JSON.stringify(messaggio)); } catch { /* caduto */ }
      try { c.ws.serializeAttachment({ ...c.att, gone: true }); c.ws.close(1000, why); } catch { /* già chiuso */ }
    }
    await this.ctx.storage.deleteAll();
    await this.ctx.storage.deleteAlarm?.();
  }
  async fetch(request){
    const url = new URL(request.url);
    const now = Date.now();
    if (url.pathname.endsWith('/crea')) return this.serial(async () => {
      if (await this.stato(now)) return json({ error: 'occupato' }, 409);
      const codice = url.searchParams.get('codice');
      const scade = now + SCHERMO_DURATA_MS;
      await this.ctx.storage.put('schermo', { codice, scade });
      await this.ctx.storage.setAlarm(scade);
      return json({ codice, scadeTra: Math.round(SCHERMO_DURATA_MS / 1000) }, 201);
    });
    // dal tavolo (solo il Durable Object «Table», mai il browser: il Worker non inoltra questo percorso)
    if (url.pathname.endsWith('/collega')) return this.serial(async () => {
      if (!(await this.stato(now))) return json({ error: 'non-trovato' }, 404);
      let tavolo = null; try { tavolo = JSON.parse(await request.text())?.tavolo; } catch { /* */ }
      if (!isCode(tavolo)) return json({ error: 'tavolo' }, 400);
      if (!this.sockets().length) return json({ error: 'nessuna-tv' }, 409);
      await this.chiudi({ t: 'vai', tavolo }, 'abbinato');
      return json({ ok: true });
    });
    // la TV che aspetta (WebSocket; Origin, upgrade e limiti li controlla il Worker)
    const s = await this.stato(now);
    if (!s) return json({ error: 'non-trovato' }, 404);
    const segno = schermoDi('tv', url.searchParams.get('schermo'));
    const all = this.sockets();
    const vecchi = segno ? all.filter((c) => c.att.segno === segno) : [];
    if (all.length - vecchi.length >= SCHERMO_TV) return json({ error: 'troppe-tv' }, 429);
    for (const c of vecchi){ try { c.ws.serializeAttachment({ ...c.att, gone: true }); c.ws.close(4001, 'sostituito'); } catch { /* */ } }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(segno ? { segno } : {});
    server.send(JSON.stringify({ t: 'attesa', codice: s.codice, scadeTra: Math.max(0, s.scade - now) }));
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, message){
    if (message === 'ping'){ try { ws.send('pong'); } catch { /* */ } }   // la TV non ha niente da dire
  }
  async webSocketClose(ws){
    try { ws.serializeAttachment({ ...(ws.deserializeAttachment() || {}), gone: true }); } catch { /* */ }
    try { ws.close(1000, 'chiuso'); } catch { /* già chiuso */ }
  }
  async webSocketError(ws){ return this.webSocketClose(ws); }
  async alarm(){
    return this.serial(async () => {
      const s = await this.ctx.storage.get('schermo');
      if (!s) return;
      if (s.scade > Date.now()){ await this.ctx.storage.setAlarm(s.scade); return; }
      await this.chiudi({ t: 'scaduto' }, 'scaduto');
    });
  }
}
