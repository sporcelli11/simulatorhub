// Adattatore Node ↔ Fetch API per il server di sviluppo: la stessa API del Worker dietro http.createServer.
import { Readable } from 'node:stream';

/** IncomingMessage → Request. L'origine è quella che il browser ha usato (intestazione Host). */
export function richiestaDaNode(req){
  const host = req.headers.host || '127.0.0.1';
  const url = new URL(req.url, `http://${host}`);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)){
    if (v == null) continue;
    // CF-Connecting-IP in locale lo scriverebbe il client: si ignora, l'indirizzo arriva dalla connessione
    if (k === 'cf-connecting-ip') continue;
    for (const x of Array.isArray(v) ? v : [v]) headers.append(k, x);
  }
  const conCorpo = !['GET', 'HEAD'].includes(req.method);
  return new Request(url, { method: req.method, headers, ...(conCorpo ? { body: Readable.toWeb(req), duplex: 'half' } : {}) });
}

/** Response → ServerResponse (più cookie su righe separate). */
export async function rispondiANode(res, risposta){
  const headers = {};
  risposta.headers.forEach((v, k) => { if (k !== 'set-cookie') headers[k] = v; });
  const cookie = risposta.headers.getSetCookie?.() || [];
  if (cookie.length) headers['set-cookie'] = cookie;
  res.writeHead(risposta.status, headers);
  if (risposta.body) for await (const pezzo of risposta.body) res.write(pezzo);
  res.end();
}

/** Serve una richiesta Node con un'API fetch: { fetch(request, env, ctx) }. */
export async function serviConApi(api, req, res, env){
  const attese = [];
  const r = await api.fetch(richiestaDaNode(req), env, { ip: req.socket.remoteAddress, waitUntil: (p) => attese.push(p) });
  await rispondiANode(res, r);
  await Promise.allSettled(attese);
}
