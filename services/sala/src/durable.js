// Durable Object «Sala»: uno solo per tutto Desco. Tiene i conti in tempo reale per la console (sala.js), i collegamenti
// di chi guarda il sito senza essere a un tavolo e, con gli account spenti, serve l'API della console.
//
// Costi (docs/backoffice/12-tempo-reale.md): una scrittura per tavolo quando cambia qualcosa che conta (gioco, fase,
// persone collegate) e una per il conto del giorno quando cambia; nessuna sveglia; i collegamenti delle pagine dormono
// (hibernation) e il loro battito non sveglia l'oggetto.
//
// La console con gli account spenti: il piano gratuito di Cloudflare dà a un Worker 10 ms di calcolo, pochi per la
// passkey e il database. Il Worker passa qui /api/admin/* e solo quello; qui dentro l'API gira come se gli account
// fossero accesi. Account, registrazioni e accessi dei giocatori restano spenti (il Worker non li manda qui).
import { creaSala, ricevi, giro, visita, picco, adesso, aperti, ultimiGiorni, SALA_LIMITI } from './sala.js';
import { INTERNO } from './avviso.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const PAGINE_MAX = 2000;
/** Le pagine che guardano l'elenco dei tavoli aperti a tutti: oltre, il sito funziona uguale e l'elenco non si vede. */
export const ELENCHI_MAX = 3000;

export class Sala {
  constructor(ctx, env){
    this.ctx = ctx; this.env = env; this.sala = null; this.queue = Promise.resolve();
    if (typeof ctx.setWebSocketAutoResponse === 'function' && typeof globalThis.WebSocketRequestResponsePair === 'function')
      ctx.setWebSocketAutoResponse(new globalThis.WebSocketRequestResponsePair('ping', 'pong'));
  }
  serial(fn){ const run = this.queue.then(fn, fn); this.queue = run.catch(() => {}); return run; }
  async load(now = Date.now()){
    if (this.sala) return this.sala;
    const s = creaSala(now);
    const nata = await this.ctx.storage.get('nata');
    if (nata) s.nata = nata; else await this.ctx.storage.put('nata', now);
    const dal = await this.ctx.storage.get('ospitiDal');   // il conto degli ospiti è nato dopo (31/12/2026)
    if (dal) s.ospitiDal = dal; else await this.ctx.storage.put('ospitiDal', now);
    for (const [k, v] of await this.ctx.storage.list({ prefix: 't:' })) s.tavoli[k.slice(2)] = v;
    // servono solo i giorni che possono ancora cambiare: gli altri si leggono quando li chiede la console
    const usati = Object.values(s.tavoli).flatMap((v) => [v.giorno, v.partita?.giorno]).filter(Boolean);
    for (const g of new Set([...ultimiGiorni(2, now), ...usati])){ const v = await this.ctx.storage.get(`g:${g}`); if (v) s.giorni[g] = v; }
    return (this.sala = s);
  }
  /** Scrive solo ciò che è cambiato. */
  async save(){
    const s = this.sala, { tavoli, giorni } = s.toccati;
    s.toccati = { tavoli: new Set(), giorni: new Set() };
    for (const c of tavoli){
      if (s.tavoli[c]) await this.ctx.storage.put(`t:${c}`, s.tavoli[c]);
      else await this.ctx.storage.delete(`t:${c}`);
    }
    for (const g of giorni) await this.ctx.storage.put(`g:${g}`, s.giorni[g]);
  }
  pagine(){ return this.ctx.getWebSockets().filter((ws) => { const a = ws.deserializeAttachment() || {}; return !a.gone && !a.prova && !a.elenco; }).length; }
  elenchi(){ return this.ctx.getWebSockets().map((ws) => ({ ws, a: ws.deserializeAttachment() || {} })).filter((c) => c.a.elenco && !c.a.gone); }
  /** L'elenco dei tavoli aperti a tutti a chi lo sta guardando, solo quando è cambiato. Dalla memoria: nessuna scrittura. */
  mandaElenchi(){
    const fogli = [false, true].map((prova) => JSON.stringify({ t: 'aperti', tavoli: aperti(this.sala, { prova }) }));
    if (fogli.join() === this.elenco) return;
    this.elenco = fogli.join();
    for (const { ws, a } of this.elenchi()){ try { ws.send(fogli[a.prova ? 1 : 0]); } catch { /* caduto */ } }
  }

  async fetch(request){
    const url = new URL(request.url);
    if (url.origin === INTERNO) return this.interno(request, url);
    if (url.pathname === '/api/presenza') return this.presenza(url);
    if (url.pathname === '/api/aperti') return this.aperti(url);
    if (url.pathname.startsWith('/api/admin/')) return this.console(request);
    return json({ error: 'non-trovato' }, 404);
  }
  async interno(request, url){
    const now = Date.now();
    if (url.pathname === '/tavolo' && request.method === 'POST'){
      const r = await request.json().catch(() => null);
      return this.serial(async () => {
        const s = await this.load(now);
        const ok = ricevi(s, r, now);
        giro(s, now); picco(s, this.pagine(), now);
        await this.save();
        this.mandaElenchi();
        return json({ ok }, ok ? 200 : 400);
      });
    }
    if (url.pathname === '/visita' && request.method === 'POST') return this.serial(async () => {
      visita(await this.load(now), url.searchParams.get('a'), now);
      await this.save();
      return json({ ok: true });
    });
    if (url.pathname === '/adesso') return this.serial(async () => {
      const s = await this.load(now);
      giro(s, now); await this.save();
      return json(adesso(s, this.pagine(), now));
    });
    // i conti degli ultimi giorni, per l'analisi
    if (url.pathname === '/giorni') return this.serial(async () => {
      const n = Math.min(Math.max(Number(url.searchParams.get('n')) || 14, 1), SALA_LIMITI.giorni);
      const s = await this.load(now);
      giro(s, now); await this.save();
      const giorni = [];
      for (const g of ultimiGiorni(n, now)){ const v = s.giorni[g] || (await this.ctx.storage.get(`g:${g}`)); if (v) giorni.push(v); }
      return json({ ora: now, nata: s.nata, ospitiDal: s.ospitiDal, giorni });
    });
    return json({ error: 'non-trovato' }, 404);
  }
  /** Una pagina del sito aperta da chi ha accettato le statistiche (il Worker controlla origine, upgrade e limiti). Non
   *  si tiene niente di chi la apre: solo che c'è. */
  async presenza(url){
    const prova = url.searchParams.get('prova') === '1', now = Date.now();
    if (this.ctx.getWebSockets().length - this.elenchi().length >= PAGINE_MAX) return json({ error: 'troppi' }, 429);
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(prova ? { prova: true } : {});
    if (!prova) await this.serial(async () => {
      const s = await this.load(now);
      picco(s, this.pagine(), now);
      await this.save();
    }).catch(() => {});
    return new Response(null, { status: 101, webSocket: client });
  }
  /** Una pagina che mostra i tavoli aperti a tutti. Riceve l'elenco subito e a ogni cambio; non dice chi è e non si
   *  conta tra le persone sul sito (per quello serve «Accetta», presenza). */
  async aperti(url){
    const prova = url.searchParams.get('prova') === '1';
    if (this.elenchi().length >= ELENCHI_MAX) return json({ error: 'troppi' }, 429);
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ elenco: true, ...(prova ? { prova: true } : {}) });
    await this.serial(async () => { try { server.send(JSON.stringify({ t: 'aperti', tavoli: aperti(await this.load(), { prova }) })); } catch { /* caduto */ } });
    return new Response(null, { status: 101, webSocket: client });
  }
  async console(request){
    const { apiPer } = await import('../../api/src/index.js');
    // la Sala non chiama sé stessa dalla rete: chi legge i conti da qui dentro passa da interno()
    const qui = { idFromName: (n) => n, jurisdiction(){ return qui; }, get: () => ({ fetch: (r) => this.interno(r, new URL(r.url)) }) };
    this.apiEnv ??= { ...this.env, ACCOUNTS: 'accesi', TAVOLI_APERTURA: 'liberi', SALA: qui };   // sempre lo stesso oggetto: l'API ricorda la configurazione già controllata
    return apiPer('worker').fetch(request, this.apiEnv, { waitUntil: (p) => (this.ctx.waitUntil ? this.ctx.waitUntil(p) : void Promise.resolve(p).catch(() => {})) });
  }
  async webSocketMessage(ws, message){ if (message === 'ping'){ try { ws.send('pong'); } catch { /* caduto */ } } }
  async webSocketClose(ws){
    try { ws.serializeAttachment({ ...(ws.deserializeAttachment() || {}), gone: true }); } catch { /* */ }
    try { ws.close(1000, 'chiuso'); } catch { /* già chiuso */ }
  }
  async webSocketError(ws){ return this.webSocketClose(ws); }
}
