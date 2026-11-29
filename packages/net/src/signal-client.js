// Rete · client della segnalazione (WebSocket) con riconnessione automatica (docs/MULTISPORT_ARCHITECTURE.md §5).
// A ogni apertura chiama onOpen: chi lo usa rimanda `host` (schermo) o `join` con la chiave di ripresa (telefono).
// Non si riconnette quando il servizio chiude per un motivo definitivo (sostituito, stanza chiusa, codice scaduto…).
// WebSocket e timer iniettabili per le prove.

import { MAX_SIGNAL_TEXT, WS_PING } from '../../protocol/src/signal.js';

export const BACKOFF_MS = Object.freeze([300, 1000, 2000, 4000, 8000]);
export const KEEPALIVE_MS = 25000;   // battito: le connessioni mute vengono chiuse in silenzio da NAT e proxy
// motivi di chiusura del servizio (rooms.js) dopo cui riprovare non serve
const FINAL = new Set(['replaced', 'closed', 'leave', 'taken', 'noroom', 'codice', 'chiave', 'pieno', 'versione', 'lento']);

/** URL del WebSocket della stanza a partire dall'indirizzo della pagina (https → wss). */
export function signalUrl(pageUrl, room, role){
  const u = new URL(pageUrl);
  u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
  u.pathname = `/ws/${room}`;
  u.search = `?role=${role}`;
  u.hash = '';
  return u.toString();
}

export function createSignalClient({ url, onOpen = () => {}, onMessage = () => {}, onState = () => {},
  WebSocketImpl = globalThis.WebSocket, timers = globalThis, backoff = BACKOFF_MS, keepaliveMs = KEEPALIVE_MS } = {}){
  let ws = null, state = 'idle', attempt = 0, timer = null, stopped = false, lastClose = null, beat = null;
  const beatOn = () => { timers.clearInterval?.(beat); beat = timers.setInterval?.(() => { try { if (state === 'open') ws?.send(WS_PING); } catch { /* */ } }, keepaliveMs); };
  const beatOff = () => { timers.clearInterval?.(beat); beat = null; };
  const set = s => { if (s !== state){ state = s; onState(s, lastClose); } };

  function connect(){
    if (stopped) return;
    set(attempt ? 'retrying' : 'connecting');
    const sock = new WebSocketImpl(url);
    ws = sock;
    sock.onopen = () => { if (ws !== sock) return; attempt = 0; set('open'); beatOn(); onOpen(); };
    sock.onmessage = ev => {
      if (ws !== sock || typeof ev.data !== 'string' || ev.data.length > MAX_SIGNAL_TEXT) return;
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      onMessage(m);
    };
    sock.onclose = ev => {
      if (ws !== sock) return;
      ws = null;
      beatOff();
      lastClose = { code: ev.code, reason: ev.reason || '' };
      if (stopped || FINAL.has(lastClose.reason)){ stopped = true; set('closed'); return; }
      const wait = backoff[Math.min(attempt, backoff.length - 1)];
      attempt++;
      set('waiting');
      timer = timers.setTimeout(connect, wait);
    };
    sock.onerror = () => { /* segue sempre onclose */ };
  }
  connect();

  return {
    get state(){ return state; },
    get lastClose(){ return lastClose; },
    send(msg){
      if (!ws || state !== 'open') return false;
      try { ws.send(JSON.stringify(msg)); return true; } catch { return false; }
    },
    /** riconnessione subito (es. la pagina torna visibile o la rete torna) */
    kick(){ if (!stopped && state === 'waiting'){ timers.clearTimeout(timer); attempt = 0; connect(); } },
    close(){ stopped = true; beatOff(); timers.clearTimeout(timer); try { ws?.close(1000, 'bye'); } catch { /* */ } ws = null; set('closed'); },
  };
}
