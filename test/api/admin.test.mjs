// Prove della console di amministrazione senza database: CSV sicuro, cookie, dispositivo, confronto a tempo costante,
// rotte (tutte sotto /api/admin/, permesso della console o pubbliche e sensibili).
import test from 'node:test';
import assert from 'node:assert/strict';
import { csv } from '../../services/api/src/admin/csv.js';
import { cookieSessione, cookieVia, cookieDi, dispositivoDi, uguali, casuale, COOKIE } from '../../services/api/src/admin/sessione.js';
import { ROTTE_ADMIN } from '../../services/api/src/admin/rotte.js';
import { AMMINISTRAZIONE, PUBBLICO } from '../../services/api/src/permessi.js';

test('csv: «;», BOM, virgolette, a capo e formule disinnescate', () => {
  const t = csv(['a', 'b'], [['=SOMMA(A1)', 'x;y'], ['+1', 'di "lui"'], ['@x', 'riga\nnuova'], [null, -3]]);
  assert.ok(t.startsWith('\uFEFFa;b\r\n'));
  assert.match(t, /'=SOMMA\(A1\);"x;y"/);
  assert.match(t, /'\+1;"di ""lui"""/);
  assert.match(t, /'@x;"riga\nnuova"/);
  assert.match(t, /\r\n;'-3\r\n$/);
});

test('cookie della console: __Host-, HttpOnly, Secure, SameSite=Strict; si legge solo il suo', () => {
  const tok = casuale(32);
  assert.match(tok, /^[A-Za-z0-9_-]{43}$/);
  assert.match(cookieSessione(tok), /^__Host-desco-admin=.+; Path=\/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800$/);
  assert.match(cookieVia(), /Max-Age=0/);
  const r = new Request('https://x.example/', { headers: { cookie: `tavolata.session_token=abc; ${COOKIE}=${tok}` } });
  assert.equal(cookieDi(r), tok);
  assert.equal(cookieDi(new Request('https://x.example/', { headers: { cookie: 'desco-admin=finto' } })), null);
});

test('dispositivo: solo famiglia di browser e sistema, mai lo user agent intero', () => {
  assert.equal(dispositivoDi('Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'), 'Chrome su Android');
  assert.equal(dispositivoDi('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'), 'Safari su iOS');
  assert.equal(dispositivoDi(''), 'altro su altro');
});

test('uguali: confronto delle chiavi', async () => {
  assert.equal(await uguali('una chiave lunga', 'una chiave lunga'), true);
  assert.equal(await uguali('una chiave lunga', 'una chiave lungA'), false);
  assert.equal(await uguali(undefined, ''), true);
});

test('rotte della console: sotto /api/admin/; le pubbliche sono solo stato, attivazione e accesso, con il limite sensibile', () => {
  for (const r of ROTTE_ADMIN){
    assert.match(r.percorso, /^\/api\/admin\//);
    assert.equal(r.account, true);
    if (r.permesso === PUBBLICO){
      assert.match(r.percorso, /^\/api\/admin\/(stato|attivazione(\/opzioni)?|accesso(\/opzioni)?)$/, r.percorso);
      if (r.metodo !== 'GET') assert.equal(r.limite, 'sensibile', r.percorso);
    } else assert.equal(r.permesso, AMMINISTRAZIONE, r.percorso);
  }
});
