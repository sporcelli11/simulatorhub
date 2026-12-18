// Password: impronta scrypt e controllo delle password compromesse.
//
// scrypt con un profilo OWASP che sta nella memoria di un Worker (128 MB per isolato, condivisi fra le richieste):
// N=2^14, r=8, p=5 → 16 MiB per impronta, lavoro equivalente al profilo OWASP più forte con meno memoria (OWASP
// Password Storage Cheat Sheet: N=2^17 r=8 p=1 · 2^16/8/2 · 2^15/8/3 · 2^14/8/5 · 2^13/8/10). Il profilo da 128 MiB
// non entra; quello da 32 MiB lascia posto a soli 3 accessi insieme. Misure in docs/piattaforma/05-sicurezza.md.
// node:crypto: in Node e in workerd (nodejs_compat) scrypt è nativo (C++), non JavaScript.
//
// Formato salvato: scrypt$N$r$p$sale$chiave (sale e chiave in base64url). I parametri stanno nella stringa: se un
// giorno cambiano, le impronte vecchie restano leggibili.
//
// Regole (G27, 18/12/2026: «come ci si aspetta da qualsiasi piattaforma»): minimo 8 caratteri e massimo 128, come
// chiede OWASP ASVS 5.0 (6.2.1, 6.2.9), nessuna regola di composizione (niente «una maiuscola e un numero»); la
// password si normalizza in NFKC; si rifiutano quelle già uscite in violazioni note (Have I Been Pwned), e dopo 10
// tentativi sbagliati l'account si ferma per 15 minuti (blocco-accessi.js). Prima di G27 il minimo era 15 (NIST SP
// 800-63B rev. 4 per una password senza secondo fattore): Sergio ha chiesto la registrazione che le persone conoscono.
// I limiti stanno in packages/giocatore/src/anagrafica.js, gli stessi del modulo nel telefono.
import { scrypt, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { PASSWORD_MIN, PASSWORD_MAX } from '../../../packages/giocatore/src/anagrafica.js';

export { PASSWORD_MIN, PASSWORD_MAX };
export const PROFILO_SCRYPT = Object.freeze({ N: 2 ** 14, r: 8, p: 5, lunghezza: 32, sale: 16 });

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const memoria = (N, r) => 128 * N * r + 1024 * 1024;

function chiaveScrypt(password, sale, { N, r, p, lunghezza }){
  return new Promise((ok, ko) => scrypt(password.normalize('NFKC'), sale, lunghezza, { N, r, p, maxmem: memoria(N, r) }, (e, k) => (e ? ko(e) : ok(k))));
}

/** Impronta nuova di una password, con sale casuale. */
export async function improntaPassword(password, profilo = PROFILO_SCRYPT){
  const sale = randomBytes(profilo.sale);
  const k = await chiaveScrypt(password, sale, profilo);
  return `scrypt$${profilo.N}$${profilo.r}$${profilo.p}$${b64(sale)}$${b64(k)}`;
}

/** La password corrisponde all'impronta? Confronto a tempo costante; un'impronta illeggibile è un «no». */
export async function verificaPassword(impronta, password){
  const parti = String(impronta || '').split('$');
  if (parti.length !== 6 || parti[0] !== 'scrypt') return false;
  const [N, r, p] = parti.slice(1, 4).map(Number);
  // limiti: un'impronta manomessa non deve poter chiedere memoria o lavoro senza fine
  if (![N, r, p].every(Number.isInteger) || N < 2 ** 10 || N > 2 ** 16 || (N & (N - 1)) || r < 1 || r > 16 || p < 1 || p > 16) return false;
  const sale = Buffer.from(parti[4], 'base64url'), attesa = Buffer.from(parti[5], 'base64url');
  if (sale.length < 8 || attesa.length < 16 || attesa.length > 64) return false;
  const k = await chiaveScrypt(password, sale, { N, r, p, lunghezza: attesa.length });
  return timingSafeEqual(k, attesa);
}

/** L'impronta usa un profilo diverso da quello di oggi (da rifare al prossimo accesso: oggi non serve). */
export const profiloVecchio = (impronta) => !String(impronta).startsWith(`scrypt$${PROFILO_SCRYPT.N}$${PROFILO_SCRYPT.r}$${PROFILO_SCRYPT.p}$`);

/**
 * Have I Been Pwned, «range API» con k-anonimità: esce solo l'inizio (5 cifre) dello SHA-1 della password, mai la
 * password, l'email o altro di chi si registra. Risposta riempita (Add-Padding) perché la lunghezza non dica nulla.
 * @returns {Promise<number>} quante volte compare nelle violazioni note (0 = mai)
 */
export async function volteCompromessa(password, { fetch = globalThis.fetch, timeoutMs = 3000 } = {}){
  const sha1 = createHash('sha1').update(password.normalize('NFKC'), 'utf8').digest('hex').toUpperCase();
  const r = await fetch(`https://api.pwnedpasswords.com/range/${sha1.slice(0, 5)}`, {
    headers: { 'add-padding': 'true', 'user-agent': 'desco-controllo-password' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!r.ok) throw new Error(`Pwned Passwords ha risposto ${r.status}`);
  const coda = sha1.slice(5);
  for (const riga of (await r.text()).split('\n')){
    const [suffisso, n] = riga.trim().split(':');
    if (suffisso === coda) return Number(n) || 0;          // le righe di riempimento hanno 0
  }
  return 0;
}
