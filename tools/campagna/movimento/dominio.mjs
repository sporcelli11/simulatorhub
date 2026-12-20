// Il sito in locale con il nome del vecchio indirizzo della produzione («simulatorhub.esempio.workers.dev»), così QR e
// link d'invito delle catture dicono desco.games come sul sito vero (apps/hub/src/indirizzo.js). I nomi .dev vanno solo
// in https (sono nella lista HSTS di Chromium): qui un TLS con un certificato fatto al momento passa i byte al server di
// sviluppo, WebSocket compresi. Il browser va lanciato con argomenti() e il contesto con ignoreHTTPSErrors.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import tls from 'node:tls';
import net from 'node:net';
export const HOST = 'simulatorhub.esempio.workers.dev';
export async function apri(porta){
  const d = mkdtempSync(join(tmpdir(), 'dominio-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', `/CN=${HOST}`, '-keyout', join(d, 'k.pem'), '-out', join(d, 'c.pem')], { stdio: 'ignore' });
  const srv = tls.createServer({ key: readFileSync(join(d, 'k.pem')), cert: readFileSync(join(d, 'c.pem')) }, (s) => {
    const c = net.connect(porta, '127.0.0.1'); s.pipe(c).pipe(s); s.on('error', () => c.destroy()); c.on('error', () => s.destroy());
  });
  await new Promise((r) => srv.listen(443, '127.0.0.1', r));
  return { base: `https://${HOST}`, chiudi: () => srv.close() };
}
export const argomenti = () => [`--host-resolver-rules=MAP ${HOST} 127.0.0.1`, '--ignore-certificate-errors'];
