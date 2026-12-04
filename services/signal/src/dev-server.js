// Segnalazione · server di sviluppo e di prova (Node). Stesso protocollo del Durable Object online (rooms.js):
// serve le pagine costruite in dist/ e le stanze su /ws/<stanza>?role=screen|ctl.
// Uso: `npm run serve` (dopo `npm run build`), oppure startDevServer() dalle prove nel browser.
// Solo HTTP: in locale (localhost) il browser considera la pagina sicura; il telefono vero usa il sito online (HTTPS).

import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { isRoomId, ROLES, WS_PING, WS_PONG } from '../../../packages/protocol/src/signal.js';
import { createRoom, handleMessage, handleClose, isExpired, deliver, liveOf, createSerial, ROOM_DEFAULTS } from './rooms.js';
import { createTable, handle as tableHandle, stateFor, tick, presence, wakeAt, newCode, isCode, isExpired as tableExpired, TABLE_LIMITS } from '../../table/src/table.js';
import { GAMES } from '../../../games/index.js';

const ROOT = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

export function startDevServer({ port = 8787, host = '127.0.0.1', dist = join(ROOT, 'dist'), log = () => {}, roomOpts = {}, apiEnv = process.env } = {}){
  // API della piattaforma (services/api) sotto /api/, tranne i tavoli qui sotto. Configurazione controllata all'avvio:
  // se non è valida l'API risponde 503 (fallisce chiusa) e il resto del server funziona come prima.
  const api = import('../../api/src/index.js').then((m) => m.apiPer('node'));
  import('../../api/src/config.js').then(({ statoConfig }) => {
    const s = statoConfig(apiEnv, { runtime: 'node' });
    if (!s.ok) log('API: configurazione non valida, risponde 503:', s.problemi.join(' · '));
  }).catch((e) => log('errore', e));
  const rooms = new Map();          // id → { room, conns: Set, serial }
  const roomOf = id => {
    let r = rooms.get(id);
    if (!r){ r = { room: createRoom(), conns: new Set(), serial: createSerial() }; rooms.set(id, r); }
    return r;
  };

  // Gaming Hub: tavoli di gioco in memoria, con la stessa logica del Durable Object «Table»
  const tables = new Map();         // codice → { table, conns: Set, queue, timer }
  const onlineOf = (t) => new Set([...t.conns].map((c) => c.att.id).filter(Boolean));
  const tvsOf = (t) => [...t.conns].filter((c) => c.att.role === 'tv').length;
  const tableSend = (t) => {
    const online = onlineOf(t), tvs = tvsOf(t);
    presence(t.table, online, Date.now());          // il capotavola scollegato da troppo passa il ruolo
    for (const c of t.conns){ try { c.ws.send(JSON.stringify(stateFor(t.table, c.att, { games: GAMES, online, tvs }))); } catch { /* caduto */ } }
  };
  // partite finite con almeno un utente: le scrive il tavolo (services/api/src/partite-tavolo.js), mai il client
  const tableWrite = (t) => {
    if (t.writing || !t.table.daScrivere?.length) return;
    const coda = t.table.daScrivere.slice();
    t.writing = import('../../api/src/partite-tavolo.js').then((m) => m.scriviCoda(coda, apiEnv, { runtime: 'node' }))
      .catch((e) => { log('errore', e); return coda.map(() => 'riprova'); })
      .then((esiti) => {
        const fatte = new Set(coda.filter((_, i) => esiti[i] === 'fatto').map((p) => p.id));
        t.table.daScrivere = t.table.daScrivere.filter((p) => !fatte.has(p.id));
      })
      .finally(() => { t.writing = null; });
  };
  const tableWake = (t) => {
    clearTimeout(t.timer);
    const at = wakeAt(t.table, Date.now());
    if (at == null) return;
    t.timer = setTimeout(() => { t.queue = t.queue.then(() => {
      const now = Date.now();
      const moved = tick(t.table, { games: GAMES, now });
      if (moved || presence(t.table, onlineOf(t), now)) tableSend(t);
      tableWrite(t);
      tableWake(t);
    }).catch((e) => log('errore', e)); }, Math.max(0, at - Date.now()));
    t.timer.unref?.();
  };

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      if (url.pathname === '/api/tavoli' && req.method === 'POST'){
        let code; do { code = newCode(); } while (tables.has(code));
        tables.set(code, { table: createTable(code), conns: new Set(), queue: Promise.resolve(), timer: null });
        res.writeHead(201, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); return res.end(JSON.stringify({ code }));
      }
      if (url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/tavoli/')){
        const { serviConApi } = await import('../../api/src/node.js');
        return await serviConApi(await api, req, res, apiEnv);
      }
      if (url.pathname === '/health'){ res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
      let path = url.pathname === '/' ? '/hub/' : decodeURIComponent(url.pathname);
      if (path.endsWith('/')) path += 'index.html';
      const file = normalize(join(dist, path));
      if (!file.startsWith(dist + sep)){ res.writeHead(403); return res.end(); }
      let s = await stat(file).catch(() => null);
      let target = file;
      if (s?.isDirectory()){ target = join(file, 'index.html'); s = await stat(target).catch(() => null); }
      if (!s){ res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('non trovato'); }
      res.writeHead(200, { 'content-type': TYPES[extname(target)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(await readFile(target));
    } catch (e){ res.writeHead(500); res.end(String(e)); }
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: 64*1024 });
  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url, 'http://x');
    const tm = url.pathname.match(/^\/api\/tavoli\/([A-Z]{5})\/ws$/);
    if (tm){
      const t = isCode(tm[1]) && tables.get(tm[1]);
      const origin = req.headers.origin;
      if (!origin || new URL(origin).host !== req.headers.host){ socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return; }
      if (!t){ socket.write('HTTP/1.1 404 Not Found\r\n\r\n'); socket.destroy(); return; }
      const role = url.searchParams.get('role') === 'tv' ? 'tv' : 'p';
      // l'account di chi apre (come online: dalla sessione, mai da un'intestazione del client)
      const headers = new Headers(Object.entries(req.headers).filter(([, v]) => typeof v === 'string'));
      const utente = role === 'p' && /tavolata\.session_token=/.test(headers.get('cookie') || '')
        ? import('../../api/src/sessione-tavolo.js').then((m) => m.utenteDelTavolo(new Request(`http://${req.headers.host}${req.url}`, { headers }), apiEnv, { runtime: 'node' })).catch(() => null)
        : Promise.resolve(null);
      utente.then((chi) => wss.handleUpgrade(req, socket, head, (ws) => {
        const conn = { ws, att: { role, ...(chi ? { utente: chi.id, sessione: chi.sessione } : {}) } };
        t.conns.add(conn);
        ws.on('error', (e) => log('errore del WebSocket', e.code || e.message));
        if (conn.att.role === 'tv') tableSend(t);   // i telefoni sanno subito che la TV c'è (table.tv)
        else ws.send(JSON.stringify(stateFor(t.table, conn.att, { games: GAMES, online: onlineOf(t), tvs: tvsOf(t) })));
        ws.on('message', (data, isBinary) => {
          const text = data.toString();
          if (isBinary || text.length > 4096){ ws.close(4000, 'messaggio non valido'); return; }
          if (text === 'ping'){ ws.send('pong'); return; }
          t.queue = t.queue.then(async () => {
            let msg; try { msg = JSON.parse(text); } catch { return; }
            const r = await tableHandle(t.table, conn.att, msg, { games: GAMES, online: onlineOf(t) });
            if (!r.ok) ws.send(JSON.stringify({ t: 'errore', code: r.error, msg: r.msg }));
            if (r.changed){ tableSend(t); tableWake(t); tableWrite(t); }
          }).catch((e) => log('errore', e));
        });
        ws.on('close', () => { t.conns.delete(conn); t.queue = t.queue.then(() => { tableSend(t); tableWake(t); }).catch((e) => log('errore', e)); });
      }));
      return;
    }
    const m = url.pathname.match(/^\/ws\/([A-Za-z0-9_-]{22})$/);
    const role = url.searchParams.get('role');
    if (!m || !isRoomId(m[1]) || !ROLES.includes(role)){ socket.destroy(); return; }
    // come online: solo le pagine servite da qui (Origin uguale all'host della richiesta)
    const origin = req.headers.origin;
    if (!origin || new URL(origin).host !== req.headers.host){ socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return; }
    const existing = rooms.get(m[1]);
    if (existing && [...existing.conns].filter(c => !c.att.gone).length >= (roomOpts.maxConns ?? ROOM_DEFAULTS.maxConns)){
      socket.write('HTTP/1.1 429 Too Many Requests\r\n\r\n'); socket.destroy(); return;
    }
    wss.handleUpgrade(req, socket, head, ws => {
      const r = roomOf(m[1]);
      const conn = { ws, att: { role }, send: t => ws.send(t), close: (code, why) => ws.close(code, why) };
      r.conns.add(conn);
      ws.on('error', e => log('errore del WebSocket', e.code || e.message));   // messaggio troppo grande o non valido: niente crash
      ws.on('message', (data, isBinary) => {
        if (isBinary){ ws.close(4000, 'binario'); return; }
        if (data.toString() === WS_PING){ ws.send(WS_PONG); return; }
        r.serial(async () => {
          try {
            const conns = [...r.conns];
            const result = await handleMessage(r.room, conn.att, data.toString(), liveOf(conns, conn), undefined, roomOpts);
            log(m[1].slice(0, 6), role, conn.att.seat || '', '→', result.out.map(o => `${o.to}:${o.msg.t}`).join(' '));
            if (result.reset) r.room = createRoom();
            deliver(result, conn, conns);
          } catch (e){ log('errore', e); }
        });
      });
      ws.on('close', () => {
        r.serial(async () => {
          r.conns.delete(conn);
          try {
            const conns = [...r.conns];
            deliver(handleClose(r.room, conn.att, liveOf(conns), Date.now()), conn, conns);
            if (isExpired(r.room, Date.now(), r.conns.size, roomOpts)) rooms.delete(m[1]);
          } catch (e){ log('errore', e); }
        });
      });
    });
  });

  // stanze dimenticate: pulizia ogni minuto
  const sweep = setInterval(() => {
    for (const [id, r] of rooms) if (isExpired(r.room, Date.now(), r.conns.size, roomOpts)) rooms.delete(id);
    for (const [code, t] of tables) if (tableExpired(t.table, Date.now(), t.conns.size)){ clearTimeout(t.timer); tables.delete(code); }
  }, Math.min(60e3, ROOM_DEFAULTS.idleTtlMs));
  sweep.unref();

  return new Promise(ok => server.listen(port, host, () => {
    const a = server.address();
    ok({ url: `http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${a.port}`, rooms, tables,
      close: () => new Promise(done => { clearInterval(sweep); for (const t of tables.values()) clearTimeout(t.timer); for (const c of wss.clients) c.terminate(); wss.close(); server.close(() => done()); }) });
  }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)){
  const port = Number(process.env.PORT) || 8787;
  const host = process.env.HOST || '127.0.0.1';
  startDevServer({ port, host, log: (...a) => console.log(...a) }).then(s => console.log(`SimulatorHub in locale: ${s.url}`));
}
