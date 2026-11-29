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

const ROOT = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

export function startDevServer({ port = 8787, host = '127.0.0.1', dist = join(ROOT, 'dist'), log = () => {}, roomOpts = {} } = {}){
  const rooms = new Map();          // id → { room, conns: Set, serial }
  const roomOf = id => {
    let r = rooms.get(id);
    if (!r){ r = { room: createRoom(), conns: new Set(), serial: createSerial() }; rooms.set(id, r); }
    return r;
  };

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      if (url.pathname === '/health'){ res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
      let path = url.pathname === '/' ? '/screen/' : decodeURIComponent(url.pathname);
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
  }, Math.min(60e3, ROOM_DEFAULTS.idleTtlMs));
  sweep.unref();

  return new Promise(ok => server.listen(port, host, () => {
    const a = server.address();
    ok({ url: `http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${a.port}`, rooms,
      close: () => new Promise(done => { clearInterval(sweep); for (const c of wss.clients) c.terminate(); wss.close(); server.close(() => done()); }) });
  }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)){
  const port = Number(process.env.PORT) || 8787;
  const host = process.env.HOST || '127.0.0.1';
  startDevServer({ port, host, log: (...a) => console.log(...a) }).then(s => console.log(`SimulatorHub in locale: ${s.url}`));
}
