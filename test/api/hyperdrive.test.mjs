// Hyperdrive tiene in cache le letture per 60 secondi e non le invalida dopo una scrittura. Sessioni, account e
// statistiche devono passare SOLO dal binding HYPERDRIVE, creato senza cache (--caching-disabled, controllo con
// tools/db/controlla-hyperdrive.mjs). Queste prove impediscono di usare per sbaglio un binding con cache.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { bindingHyperdrive, problemaCache } from '../../tools/db/controlla-hyperdrive.mjs';

const radice = new URL('../../', import.meta.url);
const sorgenti = (cartella) => readdirSync(new URL(cartella, radice), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => ({ f: `${cartella}${f}`, testo: readFileSync(new URL(`${cartella}${f}`, radice), 'utf8') }));

test('Hyperdrive: in wrangler.jsonc solo HYPERDRIVE (senza cache) ed eventualmente HYPERDRIVE_CLASSIFICHE', () => {
  const b = bindingHyperdrive(readFileSync(new URL('wrangler.jsonc', radice), 'utf8'));
  for (const x of b) assert.ok(['HYPERDRIVE', 'HYPERDRIVE_CLASSIFICHE'].includes(x.binding), `${x.ambiente}: binding «${x.binding}»`);
  // dal 19/12/2026 la produzione ha il suo database (Hyperdrive «tavolata-produzione», account accesi), diverso dallo staging
  const prod = b.filter((x) => x.ambiente === 'produzione');
  assert.deepEqual(prod.map((x) => x.binding), ['HYPERDRIVE'], 'in produzione un database solo');
  const staging = b.filter((x) => x.ambiente === 'staging');
  for (const x of staging) assert.notEqual(x.id, prod[0].id, 'staging e produzione non condividono il database');
});

test('Hyperdrive: solo config.js legge i binding; il binding con cache non arriva mai a sessioni, account, statistiche', () => {
  const tutti = [...sorgenti('services/api/src/'), ...sorgenti('services/db/src/'), ...sorgenti('services/table/src/'), ...sorgenti('services/signal/src/')];
  const leggono = tutti.filter((x) => /\bHYPERDRIVE\b/.test(x.testo) && /env\.HYPERDRIVE|env\[['"]HYPERDRIVE/.test(x.testo)).map((x) => x.f);
  assert.deepEqual(leggono, ['services/api/src/config.js']);
  const conCache = tutti.filter((x) => /HYPERDRIVE_CLASSIFICHE/.test(x.testo)).map((x) => x.f);
  // quando arriveranno le classifiche: il binding con cache solo nel loro modulo, mai in auth/servizi/rotte-io
  assert.ok(conCache.every((f) => /classifiche/.test(f)), `binding con cache fuori dalle classifiche: ${conCache.join(', ')}`);
  const config = readFileSync(new URL('services/api/src/config.js', radice), 'utf8');
  assert.match(config, /const cs = env\.HYPERDRIVE\?\.connectionString;/);
});

test('controlla-hyperdrive: la cache accesa su HYPERDRIVE è un problema, su HYPERDRIVE_CLASSIFICHE no', () => {
  assert.equal(problemaCache('HYPERDRIVE', { caching: { disabled: true } }), null);
  assert.match(problemaCache('HYPERDRIVE', { caching: { disabled: false, max_age: 60 } }), /caching-disabled/);
  assert.match(problemaCache('HYPERDRIVE', {}), /cache accesa/);
  assert.equal(problemaCache('HYPERDRIVE_CLASSIFICHE', { caching: { max_age: 60 } }), null);
});
