// Segnalazione · server di sviluppo e di prova (Node). Stesso protocollo del Durable Object online (rooms.js):
// serve le pagine costruite in dist/ e le stanze su /ws/<stanza>?role=screen|ctl.
// Uso: `npm run serve` (dopo `npm run build`), oppure startDevServer() dalle prove nel browser.
// Le pagine e i file ricevono le intestazioni di dist/_headers (da apps/public/_headers) come dagli «static assets» di
// Cloudflare: le prove nel browser girano con la stessa Content-Security-Policy della produzione. Chromium scrive le
// violazioni della sola segnalazione come «info»: con DESCO_CSP=applica la CSP si applica davvero, una violazione
// diventa un errore nella console e le prove in tools/e2e la vedono (prova per il giorno in cui la si applica).
// Solo HTTP: in locale (localhost) il browser considera la pagina sicura; il telefono vero usa il sito online (HTTPS).

import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { rimandoGioco } from '../../../games/indirizzi.js';
import { join, normalize, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { isRoomId, ROLES, WS_PING, WS_PONG } from '../../../packages/protocol/src/signal.js';
import { createRoom, handleMessage, handleClose, isExpired, deliver, liveOf, createSerial, ROOM_DEFAULTS } from './rooms.js';
import { createTable, handle as tableHandle, stateFor, tick, presence, wakeAt, newCode, isCode, isExpired as tableExpired, consegnaLeghe, rifiutaCollegamento, schermoDi, isCodiceSchermo, nuovoCodiceSchermo, liberaPosti, uscita, segnaPresenti, chiusuraDi, avvisaFermi, arrivoDi, nonSiSiede, FUORI, SCHERMO_DURATA_MS, TABLE_LIMITS } from '../../table/src/table.js';
import { leggiModo, decidiTavolo, CORPO_TAVOLO_MAX, CORPO_USCITA_MAX } from '../../table/src/apertura.js';
import { SCHERMO_TV } from '../../table/src/schermo.js';
import { creaSala, ricevi, giro, visita, picco, aperti, adesso as salaAdesso } from '../../sala/src/sala.js';
import { riassuntoSala, improntaSala } from '../../sala/src/avviso.js';
import { aperturaTavoli } from '../../api/src/config.js';
import { limitatori } from '../../api/src/limiti.js';
import { crea as legaCrea, azione as legaAzione, info as legaInfo, risultato as legaRisultato, CORPO_MAX } from '../../lega/src/lega.js';
import { isCodiceLega, nuovoCodiceLega } from '../../../packages/leghe/src/privata.js';
import { GAMES as GIOCHI } from '../../../games/index.js';
import { conParole } from '../../parole/src/guarda.js';

/** I giochi del tavolo: con gli elenchi di parole, che stanno solo qui sul server. */
const GAMES = conParole(GIOCHI);

const ROOT = resolve(fileURLToPath(new URL('../../../', import.meta.url)));

/** Le regole di un file _headers di Cloudflare: una riga senza rientro è un percorso (* = qualunque seguito, :nome = un
 *  pezzo), le righe rientrate «Nome: valore» sono le sue intestazioni, # commento. → [{ re, intestazioni: [[n, v]] }] */
export function leggiIntestazioni(testo){
  const regole = [];
  for (const riga of String(testo).split(/\r?\n/)){
    if (!riga.trim() || riga.trim().startsWith('#')) continue;
    if (!/^\s/.test(riga)){
      const re = new RegExp(`^${riga.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/:\w+/g, '[^/]+')}$`);
      regole.push({ re, intestazioni: [] });
    } else if (regole.length){
      const i = riga.indexOf(':');
      if (i > 0) regole.at(-1).intestazioni.push([riga.slice(0, i).trim(), riga.slice(i + 1).trim()]);
    }
  }
  return regole;
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json' };

/**
 * limiti: i limiti di frequenza dei tavoli e degli schermi come online (worker.js). true = in memoria, con i numeri del
 * Worker; { sensibile, api } = limitatori dati (le prove); false = nessuno. Di base spenti (accesi con
 * DESCO_LIMITI=accesi): le prove nel browser aprono decine di tavoli al minuto dallo stesso indirizzo.
 */
export function startDevServer({ port = 8787, host = '127.0.0.1', dist = join(ROOT, 'dist'), log = () => {}, roomOpts = {}, apiEnv = process.env, csp = process.env.DESCO_CSP, limiti = process.env.DESCO_LIMITI === 'accesi' } = {}){
  const lim = limiti === true ? limitatori({ ambiente: 'sviluppo', limiti: {} }, { adesso: () => Date.now() }) : limiti || null;
  /** true se si può; altrimenti si risponde 429 { error: 'troppe-richieste' }, come online */
  const entro = async (req, gruppo, nome) => !lim || await lim[gruppo].prova(`${nome}:${req.socket.remoteAddress || 'sconosciuto'}`);
  const troppe = (res) => { res.writeHead(429, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '60' }); res.end(JSON.stringify({ error: 'troppe-richieste' })); };
  const troppeWs = (socket) => { const b = JSON.stringify({ error: 'troppe-richieste' }); socket.write(`HTTP/1.1 429 Too Many Requests\r\ncontent-type: application/json; charset=utf-8\r\nretry-after: 60\r\ncontent-length: ${b.length}\r\n\r\n${b}`); socket.destroy(); };
  const cookieSessione = (headers) => /tavolata\.session_token=/.test(headers.cookie || '');
  // abbinamento della TV (G26), come il Durable Object «Schermo» (services/table/src/schermo.js)
  const schermi = new Map();        // codice → { codice, scade, conns: Set, timer }
  const chiudiSchermo = (codice, msg, why) => {
    const s = schermi.get(codice); if (!s) return;
    schermi.delete(codice); clearTimeout(s.timer);
    for (const c of s.conns){ try { c.ws.send(JSON.stringify(msg)); c.ws.close(1000, why); } catch { /* caduto */ } }
  };
  const schermiTavolo = {
    async collega(codice, tavolo){
      const s = schermi.get(codice);
      if (!s || s.scade <= Date.now()) return 'non-trovato';
      if (!s.conns.size) return 'nessuna-tv';
      chiudiSchermo(codice, { t: 'vai', tavolo }, 'abbinato');
      return 'fatto';
    },
  };
  // API della piattaforma (services/api) sotto /api/, tranne i tavoli qui sotto. Configurazione controllata all'avvio:
  // se non è valida l'API risponde 503 (fallisce chiusa) e il resto del server funziona come prima.
  const api = import('../../api/src/index.js').then((m) => m.apiPer('node'));
  import('../../api/src/config.js').then(({ statoConfig }) => {
    const s = statoConfig(apiEnv, { runtime: 'node' });
    if (!s.ok) log('API: configurazione non valida, risponde 503:', s.problemi.join(' · '));
  }).catch((e) => log('errore', e));
  // intestazioni delle pagine (dist/_headers); senza il file, nessuna (le prove con una cartella finta)
  const applica = (r) => ({ ...r, intestazioni: r.intestazioni.map(([n, v]) => [/^content-security-policy-report-only$/i.test(n) ? 'Content-Security-Policy' : n, v]) });
  // Qui le pagine sono in HTTP e il caricatore di Google Cast prende i suoi file con lo schema della pagina
  // (http://www.gstatic.com/…): «https://www.gstatic.com» li bloccherebbe solo in locale. Nella CSP del server di prova
  // le fonti «https://host» diventano «host», che su una pagina HTTP vale per http e https e su HTTPS solo per https.
  const suHttp = (r) => ({ ...r, intestazioni: r.intestazioni.map(([n, v]) => [n, /^content-security-policy/i.test(n) ? v.replace(/(^|\s)https:\/\/(?=[a-z0-9.-]+(\s|;|$))/gi, '$1') : v]) });
  const intestazioni = readFile(join(dist, '_headers'), 'utf8').then(leggiIntestazioni, () => []).then((rr) => (csp === 'applica' ? rr.map(applica) : rr).map(suHttp));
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
  const entrandoOf = (t) => (t.table.solo ? 0 : [...t.conns].filter((c) => c.att.role === 'p' && !c.att.id).length);   // collegati, senza nome; al tavolo da soli nessuno entra (G26)
  /** Come il Durable Object: chi entra con questo ruolo, i collegamenti di cui prende il posto (la stessa pagina della
   *  TV che si ricollega) e il rifiuto ('troppe-tv', 'troppi' o null). */
  const ingresso = (t, url) => {
    const role = url.searchParams.get('role') === 'tv' ? 'tv' : 'p';
    const schermo = schermoDi(role, url.searchParams.get('schermo'));
    const vecchi = schermo ? [...t.conns].filter((c) => c.att.role === 'tv' && c.att.schermo === schermo) : [];
    return { role, schermo, vecchi, pieno: rifiutaCollegamento(role, [...t.conns].filter((c) => !vecchi.includes(c)).map((c) => c.att.role)) };
  };
  // registro dei tavoli per la console (backoffice, fase 5), come registra() del Durable Object
  const tableRegistra = (t, fine = null) => import('../../api/src/tavoli-registro.js').then(async (m) => {
    const r = m.riassunto(t.table, { tvs: tvsOf(t), finito: !!fine }), k = m.impronta(r);
    if (!r || (!fine && k === t.registrato)) return;
    t.registrato = k;
    if (!(await m.segnaTavolo(apiEnv, r, { fine, runtime: 'node' }))) t.registrato = undefined;
  }).catch(() => {});
  // «Chiudi il tavolo» della console: in sviluppo i tavoli sono qui, non in un Durable Object
  import('../../api/src/tavoli-registro.js').then((m) => m.chiusuraInSviluppo(async (code) => {
    const t = tables.get(code);
    if (!t) return false;
    await tableChiudi(t, 'chiuso', 'Questo tavolo è stato chiuso. Aprine uno nuovo per giocare ancora.');
    return true;
  })).catch(() => {});
  // la Sala (services/sala): qui in memoria, con la stessa logica del Durable Object
  const sala = creaSala(), pagine = new Set();
  const quantePagine = () => [...pagine].filter((p) => !p.prova).length;
  const avvisaSala = (t, fine = null) => {
    const r = riassuntoSala(t.table, [...t.conns].map((c) => c.att), fine), k = improntaSala(r);
    if (!fine && k === t.sala) return;
    t.sala = k;
    ricevi(sala, r); giro(sala); picco(sala, quantePagine(), Date.now());
    mandaElenchi();
  };
  const elenchi = new Set();
  const fogliElenco = () => [false, true].map((prova) => JSON.stringify({ t: 'aperti', tavoli: aperti(sala, { prova }) }));
  let elenco = fogliElenco().join();
  const mandaElenchi = () => {
    const fogli = fogliElenco();
    if (fogli.join() === elenco) return;
    elenco = fogli.join();
    for (const e of elenchi) try { e.ws.send(fogli[e.prova ? 1 : 0]); } catch { /* caduto */ }
  };
  import('../../api/src/admin/adesso.js').then((m) => m.salaInSviluppo(async (percorso) => {
    giro(sala);
    return structuredClone(percorso === '/adesso' ? salaAdesso(sala, quantePagine()) : { ora: Date.now(), nata: sala.nata, ospitiDal: sala.ospitiDal, giorni: Object.values(sala.giorni) });
  })).catch(() => {});
  const tableChiudi = async (t, fine, msg) => {
    for (const c of t.conns){ nonSiSiede(t.table, c.att); try { c.ws.send(JSON.stringify({ t: 'errore', code: 'chiuso', msg })); c.ws.close(4002, 'chiuso'); } catch { /* */ } }
    t.chiuso = true; clearTimeout(t.timer); tables.delete(t.table.code); avvisaSala(t, fine);
    await tableRegistra(t, fine);
  };
  const tablePresenti = (t, now = Date.now()) => segnaPresenti(t.table, { telefoni: [...t.conns].filter((c) => c.att.role === 'p').length, tvs: tvsOf(t), now });
  const tableSend = (t) => {
    if (t.chiuso) return;
    tablePresenti(t);
    tableRegistra(t);
    avvisaSala(t);
    const online = onlineOf(t), tvs = tvsOf(t), entrando = entrandoOf(t);
    presence(t.table, online, Date.now());          // il capotavola scollegato da troppo passa il ruolo
    for (const c of t.conns){ try { c.ws.send(JSON.stringify(stateFor(t.table, c.att, { games: GAMES, online, tvs, entrando }))); } catch { /* caduto */ } }
  };
  // Leghe tra amici in memoria, con la stessa logica del Durable Object «Lega» (services/lega/src/lega.js)
  const leghe = new Map();          // codice → stato della lega
  const legheTavolo = {
    async info(code, keyHash){ const l = leghe.get(code); if (!l) return null; const r = legaInfo(l, { keyHash }); return r.status === 200 ? r.data : null; },
    async registra(code, rapporto){ const l = leghe.get(code); if (!l) throw new Error('lega non trovata'); const r = legaRisultato(l, rapporto); if (r.status !== 200) throw new Error(r.data.msg); return r.data; },
  };
  const leghePoi = async (t) => { if (t.table.uscita?.length && await consegnaLeghe(t.table, legheTavolo)) tableSend(t); };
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
  const scollega = (t, ids) => { for (const c of t.conns) if (ids.includes(c.att.id)) c.att.id = null; };
  const tableWake = (t) => {
    clearTimeout(t.timer);
    if (t.chiuso) return;
    tablePresenti(t);
    const chiusura = chiusuraDi(t.table);
    const at = Math.min(wakeAt(t.table, Date.now()) ?? Infinity, t.table.daScrivere?.length ? Infinity : chiusura);
    if (at === Infinity) return;
    t.timer = setTimeout(() => { t.queue = t.queue.then(() => {
      const now = Date.now();
      tablePresenti(t, now);
      if (tableExpired(t.table, now, t.conns.size) && !t.table.daScrivere?.length) return tableChiudi(t, 'scaduto', 'Abbiamo chiuso il tavolo perché nessuno stava più giocando.');
      const moved = tick(t.table, { games: GAMES, now });
      const altro = presence(t.table, onlineOf(t), now), via = liberaPosti(t.table, { games: GAMES, online: onlineOf(t), now });
      if (via) scollega(t, via);
      const avviso = avvisaFermi(t.table, now);
      if (moved || altro || via || avviso) tableSend(t);
      tableWrite(t);
      tableWake(t);
      return leghePoi(t);
    }).catch((e) => log('errore', e)); }, Math.max(0, at - Date.now()));
    t.timer.unref?.();
  };

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      const sendJson = (status, data) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(data)); };
      // G26: come online (worker.js), con il modo, l'apertura (TAVOLI_APERTURA), il proprietario e il tavolo da solo
      if (url.pathname === '/api/tavoli' && req.method === 'POST'){
        if (!(await entro(req, 'sensibile', 'tavoli'))) return troppe(res);
        let text = '';
        for await (const chunk of req){ text += chunk; if (text.length > CORPO_TAVOLO_MAX) return sendJson(413, { error: 'troppo-grande' }); }
        const m = leggiModo(text);
        if (m.error) return sendJson(m.status, { error: m.error });
        if (String(apiEnv.ACCOUNTS || '').trim() === 'accesi' && (await import('../../api/src/impostazioni.js').then((x) => x.impostazioniDelSito(apiEnv, { runtime: 'node' })).catch(() => ({}))).manutenzione === true) return sendJson(503, { error: 'manutenzione' });
        const { apertura } = aperturaTavoli(apiEnv);
        const chi = cookieSessione(req.headers)
          ? await import('../../api/src/sessione-tavolo.js').then((x) => x.utenteDelTavolo(new Request(`http://${req.headers.host}${req.url}`, { headers: new Headers(Object.entries(req.headers).filter(([, v]) => typeof v === 'string')) }), apiEnv, { runtime: 'node', consensi: true })).catch(() => null)
          : null;
        const d = decidiTavolo({ apertura, modo: m.modo, utente: chi?.id || null });
        if (d.error) return sendJson(d.status, { error: d.error });
        let code; do { code = newCode(); } while (tables.has(code));
        const table = createTable(code);
        if (d.proprietario) table.proprietario = d.proprietario;
        if (d.solo) table.solo = true;
        table.amici = m.modo === 'amici';
        // in locale il browser delle prove è sempre automatico: conta solo quello che dice la pagina
        if (m.prova) table.prova = true;
        if (m.visita) table.visita = true;
        tables.set(code, { table, conns: new Set(), queue: Promise.resolve(), timer: null });
        avvisaSala(tables.get(code)); tableWake(tables.get(code));
        return sendJson(201, { code });
      }
      if (url.pathname === '/api/schermi' && req.method === 'POST'){
        const origin = req.headers.origin;
        if (!origin || new URL(origin).host !== req.headers.host) return sendJson(403, { error: 'origine' });
        if (!(await entro(req, 'sensibile', 'schermi'))) return troppe(res);
        let codice; do { codice = nuovoCodiceSchermo(); } while (schermi.has(codice));
        const s = { codice, scade: Date.now() + SCHERMO_DURATA_MS, conns: new Set(), timer: null };
        s.timer = setTimeout(() => chiudiSchermo(codice, { t: 'scaduto' }, 'scaduto'), SCHERMO_DURATA_MS); s.timer.unref?.();
        schermi.set(codice, s);
        return sendJson(201, { codice, scadeTra: Math.round(SCHERMO_DURATA_MS / 1000) });
      }
      // il tavolo c'è ancora? come online (worker.js): 200 { code } (con { pieno } se un collegamento nuovo di quel
      // ruolo resterebbe fuori) oppure 404 { error: 'non-trovato' }
      const tg = url.pathname.match(/^\/api\/tavoli\/([A-Z]{5})$/);
      if (tg && req.method === 'GET'){
        if (!(await entro(req, 'api', 'tavoli'))) return troppe(res);
        const t = isCode(tg[1]) && tables.get(tg[1]);
        const pieno = t && ingresso(t, url).pieno;
        res.writeHead(t ? 200 : 404, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
        return res.end(JSON.stringify(!t ? { error: 'non-trovato' } : pieno ? { code: tg[1], pieno } : { code: tg[1] }));
      }
      // chi chiude la pagina o esce dall'account, come online (worker.js e durable.js)
      const tu = url.pathname.match(/^\/api\/tavoli\/([A-Z]{5})\/uscita$/);
      if (tu){
        const origin = req.headers.origin;
        if (req.method !== 'POST') return sendJson(405, { error: 'metodo' });
        if (!origin || new URL(origin).host !== req.headers.host) return sendJson(403, { error: 'origine' });
        if (!(await entro(req, 'api', 'tavoli'))) return troppe(res);
        let text = '';
        for await (const chunk of req){ text += chunk; if (text.length > CORPO_USCITA_MAX) return sendJson(413, { error: 'troppo-grande' }); }
        const t = isCode(tu[1]) && tables.get(tu[1]);
        if (!t) return sendJson(404, { error: 'non-trovato' });
        let msg = null; try { msg = JSON.parse(text); } catch { /* */ }
        await (t.queue = t.queue.then(async () => {
          const r = await uscita(t.table, msg, { games: GAMES, online: onlineOf(t) });
          if (!r.ok) return sendJson(400, { error: r.error });
          if (r.id) scollega(t, [r.id]);
          if (r.changed) tableSend(t);
          tableWake(t);
          await leghePoi(t);
          sendJson(200, { ok: true });
        }).catch((e) => log('errore', e)));
        return;
      }
      if ((url.pathname === '/api/leghe' || /^\/api\/leghe\/[A-Z0-9]{6}$/.test(url.pathname)) && req.method === 'POST'){
        const origin = req.headers.origin;
        const send = (status, data) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(data)); };
        if (!origin || new URL(origin).host !== req.headers.host) return send(403, { error: 'origine' });
        let text = '';
        for await (const chunk of req){ text += chunk; if (text.length > CORPO_MAX) return send(413, { error: 'grande' }); }
        let body = null; try { body = JSON.parse(text); } catch { /* */ }
        if (!body || typeof body !== 'object') body = null;
        if (url.pathname === '/api/leghe'){
          let code; do { code = nuovoCodiceLega(); } while (leghe.has(code));
          const r = await legaCrea(code, body);
          if (r.lega) leghe.set(code, r.lega);
          return send(r.status, r.data);
        }
        const code = url.pathname.slice(-6);
        const l = isCodiceLega(code) && leghe.get(code);
        if (!l) return send(404, { error: 'non-trovata', msg: 'Non abbiamo trovato questa lega. Controlla il codice.' });
        const r = await legaAzione(l, body);
        if (r.cancella) leghe.delete(code);
        return send(r.status, r.data);
      }
      if (url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/tavoli/') && !url.pathname.startsWith('/api/schermi/')){
        if (url.pathname === '/api/stato' && url.searchParams.get('v') === '1') visita(sala, url.searchParams.get('a'));
        const { serviConApi } = await import('../../api/src/node.js');
        return await serviConApi(await api, req, res, apiEnv);
      }
      if (url.pathname === '/health'){ res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
      const rimando = rimandoGioco(url.pathname);
      if (rimando){ res.writeHead(301, { location: `${rimando}${url.search}` }); return res.end(); }
      let path = url.pathname === '/' ? '/hub/' : decodeURIComponent(url.pathname);
      if (path.endsWith('/')) path += 'index.html';
      // come gli «static assets» di Cloudflare: /tombola serve tombola.html
      if (!extname(path) && (await stat(join(dist, `${path}.html`)).catch(() => null))) path += '.html';
      const file = normalize(join(dist, path));
      if (!file.startsWith(dist + sep)){ res.writeHead(403); return res.end(); }
      let s = await stat(file).catch(() => null);
      let target = file;
      if (s?.isDirectory()){ target = join(file, 'index.html'); s = await stat(target).catch(() => null); }
      if (!s){ res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('non trovato'); }
      const extra = Object.fromEntries((await intestazioni).filter((r) => r.re.test(url.pathname)).flatMap((r) => r.intestazioni));
      res.writeHead(200, { ...extra, 'content-type': TYPES[extname(target)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(await readFile(target));
    } catch (e){ res.writeHead(500); res.end(String(e)); }
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: 64*1024 });
  server.on('upgrade', async (req, socket, head) => {
    const url = new URL(req.url, 'http://x');
    const sw = url.pathname.match(/^\/api\/schermi\/([A-Z]{4})\/ws$/);
    if (sw){
      const origin = req.headers.origin;
      if (!origin || new URL(origin).host !== req.headers.host){ socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return; }
      if (!(await entro(req, 'api', 'schermi'))) return troppeWs(socket);
      const s = isCodiceSchermo(sw[1]) && schermi.get(sw[1]);
      if (!s || s.scade <= Date.now()){ socket.write('HTTP/1.1 404 Not Found\r\n\r\n'); socket.destroy(); return; }
      const segno = schermoDi('tv', url.searchParams.get('schermo'));
      const vecchi = segno ? [...s.conns].filter((c) => c.segno === segno) : [];
      if (s.conns.size - vecchi.length >= SCHERMO_TV){ socket.write('HTTP/1.1 429 Too Many Requests\r\n\r\n'); socket.destroy(); return; }
      for (const c of vecchi){ s.conns.delete(c); c.ws.terminate(); }
      wss.handleUpgrade(req, socket, head, (ws) => {
        const conn = { ws, segno };
        s.conns.add(conn);
        ws.on('error', (e) => log('errore del WebSocket', e.code || e.message));
        ws.on('message', (d) => { if (d.toString() === 'ping') ws.send('pong'); });
        ws.on('close', () => s.conns.delete(conn));
        ws.send(JSON.stringify({ t: 'attesa', codice: s.codice, scadeTra: Math.max(0, s.scade - Date.now()) }));
      });
      return;
    }
    if (url.pathname === '/api/presenza'){
      const origin = req.headers.origin;
      if (!origin || new URL(origin).host !== req.headers.host){ socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return; }
      if (!(await entro(req, 'api', 'presenza'))) return troppeWs(socket);
      wss.handleUpgrade(req, socket, head, (ws) => {
        const p = { prova: url.searchParams.get('prova') === '1' };
        pagine.add(p);
        picco(sala, quantePagine(), Date.now());
        ws.on('error', (e) => log('errore del WebSocket', e.code || e.message));
        ws.on('message', (d) => { if (d.toString() === 'ping') ws.send('pong'); });
        ws.on('close', () => pagine.delete(p));
      });
      return;
    }
    if (url.pathname === '/api/aperti'){
      const origin = req.headers.origin;
      if (!origin || new URL(origin).host !== req.headers.host){ socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return; }
      if (!(await entro(req, 'api', 'aperti'))) return troppeWs(socket);
      wss.handleUpgrade(req, socket, head, (ws) => {
        const e = { ws, prova: url.searchParams.get('prova') === '1' };
        elenchi.add(e);
        ws.on('error', (x) => log('errore del WebSocket', x.code || x.message));
        ws.on('message', (d) => { if (d.toString() === 'ping') ws.send('pong'); });
        ws.on('close', () => elenchi.delete(e));
        ws.send(JSON.stringify({ t: 'aperti', tavoli: aperti(sala, { prova: e.prova }) }));
      });
      return;
    }
    const tm = url.pathname.match(/^\/api\/tavoli\/([A-Z]{5})\/ws$/);
    if (tm){
      const t = isCode(tm[1]) && tables.get(tm[1]);
      const origin = req.headers.origin;
      if (!origin || new URL(origin).host !== req.headers.host){ socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return; }
      if (!(await entro(req, 'api', 'tavoli'))) return troppeWs(socket);
      if (!t){ socket.write('HTTP/1.1 404 Not Found\r\n\r\n'); socket.destroy(); return; }
      const { role, schermo, vecchi, pieno } = ingresso(t, url);   // come il Durable Object: al più 4 TV
      if (pieno){ socket.write('HTTP/1.1 429 Too Many Requests\r\n\r\n'); socket.destroy(); return; }
      for (const c of vecchi){ t.conns.delete(c); c.ws.terminate(); }
      // l'account di chi apre (come online: dalla sessione, mai da un'intestazione del client)
      const headers = new Headers(Object.entries(req.headers).filter(([, v]) => typeof v === 'string'));
      const utente = role === 'p' && /tavolata\.session_token=/.test(headers.get('cookie') || '')
        ? import('../../api/src/sessione-tavolo.js').then((m) => m.utenteDelTavolo(new Request(`http://${req.headers.host}${req.url}`, { headers }), apiEnv, { runtime: 'node' })).catch(() => null)
        : Promise.resolve(null);
      utente.then((chi) => wss.handleUpgrade(req, socket, head, (ws) => {
        const conn = { ws, att: { role, ...(schermo ? { schermo } : {}), ...arrivoDi(role, url.searchParams.get('arrivo')), ...(chi ? { utente: chi.id, sessione: chi.sessione } : {}) } };
        t.conns.add(conn);
        ws.on('error', (e) => log('errore del WebSocket', e.code || e.message));
        tableSend(t);   // i telefoni sanno subito che la TV c'è (table.tv) e chi sta entrando (table.entrando)
        ws.on('message', (data, isBinary) => {
          const text = data.toString();
          if (isBinary || text.length > 4096){ ws.close(4000, 'messaggio non valido'); return; }
          if (text === 'ping'){ ws.send('pong'); return; }
          t.queue = t.queue.then(async () => {
            let msg; try { msg = JSON.parse(text); } catch { return; }
            const r = await tableHandle(t.table, conn.att, msg, { games: GAMES, online: onlineOf(t), leghe: legheTavolo, schermi: schermiTavolo, segretoSfida: apiEnv?.SFIDA_SEGRETO || '' });
            if (!r.ok) ws.send(JSON.stringify({ t: 'errore', code: r.error, msg: r.msg }));
            if (r.risposta) ws.send(JSON.stringify(r.risposta));
            if (r.fuori) for (const c of [...t.conns]) if (r.fuori.includes(c.att.id)){ t.conns.delete(c); c.att.id = null; c.ws.send(JSON.stringify({ t: 'errore', code: 'fuori', msg: FUORI })); c.ws.close(4003, 'fuori'); }
            if (r.changed){ tableSend(t); tableWrite(t); }
            tableWake(t);
            await leghePoi(t);
          }).catch((e) => log('errore', e));
        });
        ws.on('close', () => { t.conns.delete(conn); t.queue = t.queue.then(() => { nonSiSiede(t.table, conn.att); tableSend(t); tableWake(t); }).catch((e) => log('errore', e)); });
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
    for (const t of tables.values()) tableWake(t);   // chi c'è e quando si chiude (chiusuraDi)
  }, Math.min(60e3, ROOM_DEFAULTS.idleTtlMs));
  sweep.unref();

  return new Promise(ok => server.listen(port, host, () => {
    const a = server.address();
    ok({ url: `http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${a.port}`, rooms, tables, leghe, schermi, sala, pagine, svegliaTavolo: tableWake,
      close: () => new Promise(done => { clearInterval(sweep); for (const t of tables.values()) clearTimeout(t.timer); for (const s of schermi.values()) clearTimeout(s.timer); for (const c of wss.clients) c.terminate(); wss.close(); server.close(() => done()); }) });
  }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)){
  const port = Number(process.env.PORT) || 8787;
  const host = process.env.HOST || '127.0.0.1';
  startDevServer({ port, host, log: (...a) => console.log(...a) }).then(s => console.log(`SimulatorHub in locale: ${s.url}`));
}
