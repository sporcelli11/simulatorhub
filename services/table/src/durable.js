// Tavolo online · Durable Object «Table»: un oggetto per tavolo, stato autorevole nello storage, WebSocket in
// hibernation. La logica è in table.js (la stessa del server di sviluppo e del gioco in solitaria nel browser).
// Un solo allarme serve tre scopi: far giocare il computer (botAt), chiudere i tavoli abbandonati e riprovare a
// scrivere nel database le partite finite (table.daScrivere, quando ci sono utenti: services/api/src/partite.js).
// Chi è l'utente di un collegamento lo dice SOLO il Worker, con le intestazioni INTESTAZIONE_UTENTE e
// INTESTAZIONE_SESSIONE (impronta della sessione) lette dalla sessione (services/api/src/sessione-tavolo.js); il
// Worker toglie sempre quelle mandate dal browser e il Durable Object non è raggiungibile direttamente dai browser.
// A fine partita di lega il tavolo consegna il rapporto alla lega (leghePoi, services/lega/src/lega.js).
// G26: alla nascita (/crea) il Worker dice chi è il proprietario (INTESTAZIONE_PROPRIETARIO, l'id dell'utente letto dalla
// sessione) e se il tavolo è «da solo» (INTESTAZIONE_SOLO); la richiesta /crea la scrive solo il Worker, e le stesse
// intestazioni mandate dal browser si tolgono sempre. Per collegare la TV il tavolo chiama l'oggetto «Schermo» del
// codice di abbinamento (env.SCHERMI, services/table/src/schermo.js).
// Ogni scrittura nello storage conta nel limite giornaliero di Cloudflare: il tavolo scrive solo ciò che è cambiato,
// la sveglia è sempre nel futuro (prossimaSveglia, table.js) e, se suona troppo spesso senza che nessuno scriva,
// smette di riprogrammarsi (SVEGLIA.maxPerFinestra, incidente del 15/12/2026).
import { createTable, handle, stateFor, tick, presence, riprendiDaSola, prossimaSveglia, isExpired, consegnaLeghe, rifiutaCollegamento, schermoDi, liberaPosti, uscita, segnaPresenti, avvisaFermi, arrivoDi, nonSiSiede, ospitiConAccount, FUORI, SVEGLIA, PENDING } from './table.js';
import { legheDa } from '../../lega/src/lega.js';
import { GAMES as GIOCHI } from '../../../games/index.js';
import { conParole } from '../../parole/src/guarda.js';

const PAUSA_SERVE = new Set(['gioco', 'via', 'ancora', 'sfida']);
import { conta, campagnaDa, testoCampagna } from '../../api/src/statistiche.js';
import { riassuntoSala, improntaSala, mandaAllaSala } from '../../sala/src/avviso.js';

/** I giochi del tavolo: con gli elenchi di parole, che stanno solo qui sul server. */
const GAMES = conParole(GIOCHI);

export const INTESTAZIONE_UTENTE = 'x-desco-utente';
export const INTESTAZIONE_SESSIONE = 'x-desco-sessione';
export const INTESTAZIONE_PROPRIETARIO = 'x-desco-proprietario';
export const INTESTAZIONE_SOLO = 'x-desco-solo';
/** La campagna da cui è arrivata la pagina di chi apre il tavolo (statistiche, services/api/src/statistiche.js). */
export const INTESTAZIONE_CAMPAGNA = 'x-desco-campagna';
/** Il tavolo è una prova nostra o di un browser automatico: non entra nelle statistiche (services/sala/src/sala.js). */
export const INTESTAZIONE_PROVA = 'x-desco-prova';
/** Il primo tavolo di una visita contata dalla Sala (chi ha accettato le statistiche). */
export const INTESTAZIONE_VISITA = 'x-desco-visita';
/** Il tavolo è aperto per giocare con gli amici ('1') o contro il computer ('0'): per contare gli ospiti. */
export const INTESTAZIONE_AMICI = 'x-desco-amici';
/** Al più tanti avvisi alla Sala in dieci minuti: una connessione che cade di continuo non consuma il piano gratuito. */
export const SALA_AVVISI = Object.freeze({ max: 60, ogniMs: 10 * 60_000 });
/** Le intestazioni che mette solo il server: il Worker le toglie sempre dalla richiesta del browser. */
export const INTESTAZIONI_DEL_SERVER = Object.freeze([INTESTAZIONE_UTENTE, INTESTAZIONE_SESSIONE, INTESTAZIONE_PROPRIETARIO, INTESTAZIONE_SOLO, INTESTAZIONE_CAMPAGNA, INTESTAZIONE_PROVA, INTESTAZIONE_VISITA, INTESTAZIONE_AMICI]);

/** Il tavolo dove nessuno gioca più si è chiuso da solo (table.js, chiusuraDi). */
export const CHIUSO_FERMO = 'Abbiamo chiuso il tavolo perché nessuno stava più giocando.';

/** Il tavolo appena nato con proprietario e «da solo» dalle intestazioni del Worker (G26). Un id storto non vale. */
export const CHIUSO = 'Questo tavolo è stato chiuso. Aprine uno nuovo per giocare ancora.';

export function nascita(table, headers){
  const proprietario = headers?.get?.(INTESTAZIONE_PROPRIETARIO);
  if (ID_UTENTE.test(proprietario || '')) table.proprietario = proprietario;
  if (headers?.get?.(INTESTAZIONE_SOLO) === '1') table.solo = true;
  const campagna = testoCampagna(campagnaDa(headers?.get?.(INTESTAZIONE_CAMPAGNA) || ''));
  if (campagna) table.campagna = campagna;
  if (headers?.get?.(INTESTAZIONE_PROVA) === '1') table.prova = true;
  if (headers?.get?.(INTESTAZIONE_VISITA) === '1') table.visita = true;
  const amici = headers?.get?.(INTESTAZIONE_AMICI);
  if (amici === '1' || amici === '0') table.amici = amici === '1';
  return table;
}

/** Statistiche (services/api/src/statistiche.js): una partita comincia quando il tavolo passa a 'partita', finisce
 *  quando cresce il numero delle partite giocate. prima: { fase, giocate } dell'ultimo stato visto. tvs: le TV
 *  collegate. → gli eventi da contare, [{ evento, dati }] (nessun nome, nessun codice: gioco, modo, quanti).
 *  dati.prima: la prima partita del primo tavolo aperto dalla pagina (campagna con p=1), una volta sola
 *  (table.primaContata, la segna osserva). */
export function eventiStatistiche(prima, table, { tvs = 0 } = {}){
  if (!prima || !table || table.prova) return [];
  const umani = (table.members || []).filter((m) => !m.bot).length;
  const computer = (table.members || []).filter((m) => m.bot).length;
  const dati = { campagna: campagnaDa(table.campagna || ''), gioco: table.game || '', umani, computer,
    modo: umani <= 1 ? 'da-soli' : tvs > 0 ? 'tv' : 'telefoni', account: !!table.proprietario, ospitiAccount: ospitiConAccount(table) };
  const out = [];
  if (table.phase === 'partita' && prima.fase !== 'partita') out.push({ evento: 'partita', dati: { ...dati, prima: dati.campagna.primo && !table.primaContata } });
  if ((table.played || 0) > (prima.giocate || 0)) out.push({ evento: 'fine', dati: { ...dati, prima: false } });
  return out;
}
const fotografia = (t) => (t ? { fase: t.phase, giocate: t.played || 0 } : undefined);

/** Gli schermi in attesa di abbinamento, per il tavolo: l'oggetto «Schermo» del codice (G26). */
export function schermiDa(env){
  if (!env?.SCHERMI) return null;
  return {
    async collega(codice, tavolo){
      const r = await env.SCHERMI.get(env.SCHERMI.idFromName(codice)).fetch(new Request('https://schermo.interno/collega', { method: 'POST', body: JSON.stringify({ tavolo }) }));
      if (r.status === 200) return 'fatto';
      if (r.status === 404) return 'non-trovato';
      if (r.status === 409) return 'nessuna-tv';
      throw new Error(`schermo: ${r.status}`);
    },
  };
}
const ID_UTENTE = /^[A-Za-z0-9_-]{8,64}$/, IMPRONTA = /^[0-9a-f]{64}$/;

const PING = 'ping', PONG = 'pong';
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export class Table {
  constructor(ctx, env){
    this.ctx = ctx; this.env = env; this.table = undefined; this.queue = Promise.resolve(); this.leghe = legheDa(env); this.schermi = schermiDa(env); this.scrivendo = null;
    // ultimo stato scritto e ultima sveglia messa (per non riscriverli uguali); allarmi recenti e rete di sicurezza
    this.salvato = undefined; this.sveglia = undefined; this.allarmi = []; this.fermo = false;
    if (typeof ctx.setWebSocketAutoResponse === 'function' && typeof globalThis.WebSocketRequestResponsePair === 'function')
      ctx.setWebSocketAutoResponse(new globalThis.WebSocketRequestResponsePair(PING, PONG));
  }
  serial(fn){ const run = this.queue.then(fn, fn); this.queue = run.catch(() => {}); return run; }
  async load(){
    if (this.table === undefined){ this.table = (await this.ctx.storage.get('table')) || null; this.salvato = this.table ? JSON.stringify(this.table) : undefined; this.visto = fotografia(this.table); riprendiDaSola(this.table, { games: GAMES }); }
    return this.table;
  }
  /** Arriva qualcosa da un telefono o da una TV: la rete di sicurezza della sveglia riparte da zero. */
  attivo(){ this.allarmi = []; this.fermo = false; }
  /** Chi c'è adesso (table.js, segnaPresenti): da qui il tavolo sa quando chiudersi. */
  presenti(now = Date.now()){
    const all = this.sockets();
    segnaPresenti(this.table, { telefoni: all.filter((c) => c.att.role === 'p').length, tvs: all.filter((c) => c.att.role === 'tv').length, now });
  }
  /** Tutti gli schermi leggono perché il tavolo non c'è più, poi il tavolo si cancella. */
  async chiudi(fine, msg){
    for (const c of this.sockets()){
      nonSiSiede(this.table, c.att);
      try { c.ws.send(JSON.stringify({ t: 'errore', code: 'chiuso', msg })); c.ws.serializeAttachment({ ...c.att, gone: true }); c.ws.close(4002, 'chiuso'); } catch { /* già chiuso */ }
    }
    this.salutaSala(fine);
    await this.registra(fine);
    await this.ctx.storage.deleteAll(); this.table = null; this.salvato = undefined; this.sveglia = undefined;
  }
  async save(){
    this.osserva();
    this.presenti();
    const avviso = this.perLaSala();
    const ora = JSON.stringify(this.table);
    if (ora !== this.salvato){ await this.ctx.storage.put('table', this.table); this.salvato = ora; }
    const now = Date.now();
    // mossa del computer, scadenze, partite da scrivere (l'allarme fa da riserva) e chiusura: sempre nel futuro
    if (!this.fermo){
      const quando = prossimaSveglia(this.table, now);
      if (quando !== this.sveglia){ await this.ctx.storage.setAlarm(quando); this.sveglia = quando; }
    }
    if (this.table.daScrivere?.length > 0 && (this.table.scriviDopo ?? 0) <= now) this.scriviPartite();
    this.registra();
    if (avviso) this.avvisaSala(avviso);
  }
  /** Console (backoffice, fase 5): il riassunto del tavolo nel registro dei tavoli, solo quando cambia qualcosa che
   *  conta. Fuori dalla coda dei messaggi: il tavolo non aspetta il database e un errore non lo ferma. */
  registra(fine = null){
    try {
      const tvs = this.sockets().filter((c) => c.att.role === 'tv').length;
      const p = import('../../api/src/tavoli-registro.js').then(async (m) => {
        const r = m.riassunto(this.table, { tvs, finito: !!fine });
        const k = m.impronta(r) + (fine || '');
        if (!r || (!fine && (k === this.registrato || Date.now() < (this.registroDopo || 0)))) return;
        this.registrato = k;
        // senza database (o con gli account spenti) si riprova tra un minuto, non a ogni mossa
        if (!(await m.segnaTavolo(this.env, r, { fine }))){ this.registrato = undefined; this.registroDopo = Date.now() + 60_000; }
      }).catch(() => {});
      return fine ? p : undefined;
    } catch { return undefined; }
  }
  /** Il riassunto per la Sala, se è cambiato qualcosa che conta (l'impronta resta nel tavolo: chi si sveglia dal
   *  riposo non lo rimanda uguale). Anche da fetch(), quando si collega o si scollega una TV. */
  perLaSala(){
    try {
      if (!this.env?.SALA || !this.table) return null;
      const r = riassuntoSala(this.table, this.sockets().map((c) => c.att)), k = improntaSala(r), now = Date.now();
      if (k === this.table.sala) return null;
      this.avvisi = (this.avvisi || []).filter((t) => now - t < SALA_AVVISI.ogniMs);
      if (this.avvisi.length >= SALA_AVVISI.max) return null;
      this.avvisi.push(now);
      this.table.sala = k;
      return r;
    } catch { return null; }
  }
  /** Manda il riassunto senza aspettare: il tavolo va avanti anche se la Sala non risponde (si riprova alla prossima). */
  avvisaSala(r){
    const p = mandaAllaSala(this.env, r).catch(() => false).then((ok) => { if (!ok && this.table) this.table.sala = undefined; });
    try { this.ctx.waitUntil?.(p); } catch { /* */ }
    return p;
  }
  /** Il tavolo finisce: l'ultimo avviso, poi la Sala lo dimentica. */
  salutaSala(fine){
    try { if (this.env?.SALA && this.table) return this.avvisaSala(riassuntoSala(this.table, this.sockets().map((c) => c.att), fine)); } catch { /* */ }
    return undefined;
  }
  /** Statistiche: partite cominciate e finite dall'ultimo salvataggio (mai un errore che ferma il tavolo). */
  osserva(){
    try {
      const prima = this.visto ?? fotografia(this.table);
      if (this.env?.STATISTICHE){
        const tvs = eventiStatistiche(prima, this.table).length ? this.sockets().filter((c) => c.att.role === 'tv').length : 0;
        for (const e of eventiStatistiche(prima, this.table, { tvs })){
          conta(this.env, e.evento, e.dati);
          if (e.dati.prima) this.table.primaContata = true;
        }
      }
    } catch { /* una statistica persa non ferma il tavolo */ }
    this.visto = fotografia(this.table);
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
  /** Chi non è più al tavolo: i suoi collegamenti ancora aperti (un'altra scheda) non sono più di quel posto. */
  scollega(ids){ for (const c of this.sockets()) if (ids.includes(c.att.id)) try { c.ws.serializeAttachment({ ...c.att, id: null }); } catch { /* già chiuso */ } }
  /** Chi è stato tolto da un tavolo aperto a tutti legge perché, e il suo collegamento si chiude. */
  saluta(ids){
    for (const c of this.sockets()) if (ids.includes(c.att.id)) try {
      c.ws.send(JSON.stringify({ t: 'errore', code: 'fuori', msg: FUORI })); c.ws.serializeAttachment({ ...c.att, id: null, gone: true }); c.ws.close(4003, 'fuori');
    } catch { /* già chiuso */ }
  }
  broadcast(){
    const all = this.sockets();
    const online = new Set(all.map((c) => c.att.id).filter(Boolean));
    const tvs = all.filter((c) => c.att.role === 'tv').length;
    // collegati, senza nome: «Sta entrando»; al tavolo da soli (G26) nessuno entra: chi resta collegato è stato rifiutato
    const entrando = this.table.solo ? 0 : all.filter((c) => c.att.role === 'p' && !c.att.id).length;
    for (const c of all){ try { c.ws.send(JSON.stringify(stateFor(this.table, c.att, { games: GAMES, online, tvs, entrando }))); } catch { /* collegamento caduto */ } }
  }
  async fetch(request){
    const url = new URL(request.url);
    this.attivo();
    if (url.pathname.endsWith('/crea')) return this.serial(async () => {
      if (await this.load()) return json({ error: 'occupato' }, 409);
      this.table = nascita(createTable(url.searchParams.get('code')), request.headers);
      await this.save();
      return json({ code: this.table.code }, 201);
    });
    if (!(await this.load())) return json({ error: 'non-trovato' }, 404);
    // POST /chiudi: solo dal Worker (la console, services/api/src/admin/tavoli.js); nessuna rotta pubblica porta qui
    if (url.pathname.endsWith('/chiudi') && request.method === 'POST') return this.serial(async () => {
      await this.chiudi('chiuso', CHIUSO);
      return json({ chiuso: true });
    });
    // POST /api/tavoli/CODICE/uscita: la pagina si chiude, o la persona è uscita dall'account (table.js, uscita)
    if (url.pathname.endsWith('/uscita') && request.method === 'POST') return this.serial(async () => {
      if (!(await this.load())) return json({ error: 'non-trovato' }, 404);
      const now = Date.now(), msg = await request.json().catch(() => null);
      const r = await uscita(this.table, msg, { games: GAMES, online: this.online(), now });
      if (!r.ok) return json({ error: r.error }, 400);
      if (!r.changed && !r.segnato) return json({ ok: true });
      if (r.id) this.scollega([r.id]);
      presence(this.table, this.online(), now);
      await this.save();
      if (r.changed) this.broadcast();
      await this.leghePoi();
      return json({ ok: true });
    });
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
    server.serializeAttachment({ role, ...(schermo ? { schermo } : {}), ...arrivoDi(role, url.searchParams.get('arrivo')), ...(ID_UTENTE.test(utente || '') && IMPRONTA.test(sessione || '') ? { utente, sessione } : {}) });
    this.broadcast();   // i telefoni sanno subito che la TV c'è (table.tv) e chi sta entrando (table.entrando)
    const avviso = role === 'tv' ? this.perLaSala() : null;   // i telefoni si contano al saluto, quando hanno un posto
    if (avviso) this.avvisaSala(avviso);
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, message){
    if (typeof message !== 'string' || message.length > 4096){ ws.close(4000, 'messaggio non valido'); return; }
    if (message === PING){ ws.send(PONG); return; }
    this.attivo();
    return this.serial(async () => {
      if (!(await this.load())) return;
      let msg; try { msg = JSON.parse(message); } catch { return; }
      const att = ws.deserializeAttachment() || {};
      // giochi in pausa dalla console (backoffice, fase 3): si leggono solo quando si sceglie un gioco o si dà il via
      const pausa = PAUSA_SERVE.has(msg?.t) ? await (await import('../../api/src/catalogo.js')).giochiInPausa(this.env).catch(() => null) : null;
      const r = await handle(this.table, att, msg, { games: GAMES, online: this.online(), leghe: this.leghe, schermi: this.schermi, segretoSfida: this.env?.SFIDA_SEGRETO || '', pausa });
      ws.serializeAttachment(att);
      if (!r.ok){ try { ws.send(JSON.stringify({ t: 'errore', code: r.error, msg: r.msg })); } catch { /* */ } }
      if (r.risposta){ try { ws.send(JSON.stringify(r.risposta)); } catch { /* */ } }
      if (r.fuori) this.saluta(r.fuori);
      const moved = presence(this.table, this.online(), Date.now());   // chi rientra ferma l'orologio del capotavola
      await this.save();
      if (r.changed || moved) this.broadcast();
      await this.leghePoi();
    });
  }
  async webSocketClose(ws){
    this.attivo();
    const att = ws.deserializeAttachment() || {};
    try { ws.serializeAttachment({ ...att, gone: true }); } catch { /* */ }
    try { ws.close(1000, 'chiuso'); } catch { /* già chiuso */ }
    return this.serial(async () => {
      if (!(await this.load())) return;
      nonSiSiede(this.table, att);
      presence(this.table, this.online(), Date.now());               // da adesso conta l'assenza del capotavola
      await this.save();
      this.broadcast();
    });
  }
  async webSocketError(ws){ return this.webSocketClose(ws); }
  async alarm(){
    return this.serial(async () => {
      this.sveglia = undefined;                      // la sveglia è suonata: non ce n'è più una in programma
      if (!(await this.load())){ await this.ctx.storage.deleteAlarm(); return; }
      const now = Date.now();
      this.presenti(now);
      if (isExpired(this.table, now, this.sockets().length) && !this.table.daScrivere?.length) return this.chiudi('scaduto', CHIUSO_FERMO);
      // rete di sicurezza: troppe sveglie in poco tempo senza messaggi dai collegamenti → il tavolo si ferma
      this.allarmi = this.allarmi.filter((t) => now - t < SVEGLIA.finestraMs);
      this.allarmi.push(now);
      if (!this.fermo && this.allarmi.length > SVEGLIA.maxPerFinestra){
        this.fermo = true;
        console.warn(`tavolo ${this.table.code}: ${this.allarmi.length} sveglie in ${SVEGLIA.finestraMs / 1000} secondi, la sveglia si ferma fino al prossimo messaggio`);
        await this.ctx.storage.deleteAlarm();
      }
      const changed = tick(this.table, { games: GAMES, now });
      const moved = presence(this.table, this.online(), now);
      const via = liberaPosti(this.table, { games: GAMES, online: this.online(), now });   // chi ha chiuso la pagina e non è tornato
      if (via){ this.scollega(via); presence(this.table, this.online(), now); }
      const avviso = avvisaFermi(this.table, now);
      await this.save();
      if (changed || moved || via || avviso) this.broadcast();
      await this.leghePoi();
    });
  }
}
