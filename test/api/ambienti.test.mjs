// Prove degli ambienti di wrangler.jsonc (docs/piattaforma/06-ambienti-e-rilascio.md): la produzione che Workers
// Builds pubblica a ogni push resta pubblicabile senza risorse da creare nell'account; staging e sviluppo ripetono
// tutti i Durable Object del Worker (i binding non si ereditano, le migrazioni sì). Prove pure, senza rete.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as worker from '../../services/signal/src/worker.js';

/** wrangler.jsonc senza commenti di riga e virgole finali (le stringhe del file non contengono « //»). */
function leggiWrangler(){
  const testo = readFileSync(new URL('../../wrangler.jsonc', import.meta.url), 'utf8');
  return JSON.parse(testo.split(/\r?\n/).map((r) => r.replace(/(^|\s)\/\/.*$/, '')).join('\n').replace(/,(\s*[}\]])/g, '$1'));
}
const conf = leggiWrangler();
const AMBIENTI = ['staging', 'sviluppo'];
/** Le classi che il Worker esporta per Cloudflare: i suoi Durable Object. */
const classi = Object.entries(worker).filter(([nome, v]) => nome !== 'default' && typeof v === 'function' && /^class\b/.test(Function.prototype.toString.call(v))).map(([nome]) => nome).sort();

test('il Worker esporta Room, Table, Lega e Schermo: ognuna ha il suo binding e la sua migrazione al livello principale', () => {
  assert.deepEqual(classi, ['Lega', 'Room', 'Schermo', 'Table']);
  const legate = conf.durable_objects.bindings.map((b) => b.class_name).sort();
  assert.deepEqual(legate, classi, 'ogni classe esportata ha un binding, e nessun binding punta a una classe che non c’è');
  const tag = conf.migrations.map((m) => m.tag);
  assert.deepEqual(tag, tag.map((_, i) => `v${i + 1}`), 'migrazioni v1, v2, v3… in ordine, senza buchi né doppioni');
  const create = conf.migrations.flatMap((m) => [...(m.new_sqlite_classes || []), ...(m.new_classes || [])]);
  for (const c of classi) assert.equal(create.filter((x) => x === c).length, 1, `${c} nasce in una sola migrazione`);
  assert.ok(conf.migrations.every((m) => !m.deleted_classes && !m.renamed_classes), 'nessuna classe tolta o rinominata');
});

test('staging e sviluppo ripetono tutti i Durable Object (nomi e classi) e non riscrivono le migrazioni', () => {
  for (const e of AMBIENTI){
    const env = conf.env[e];
    assert.ok(env, `manca env.${e}`);
    assert.deepEqual(env.durable_objects, conf.durable_objects, `env.${e}: i binding dei Durable Object non si ereditano`);
    // le migrazioni si ereditano dal livello principale: se un ambiente le scrivesse, dovrebbero essere le stesse
    if (env.migrations) assert.deepEqual(env.migrations, conf.migrations, `env.${e}: migrazioni diverse dalla produzione`);
  }
});

test('anteprime (wrangler preview): ripetono tutti i Durable Object, propri e non quelli della produzione, con gli account spenti', () => {
  const p = conf.previews;
  assert.ok(p, 'manca il blocco previews: wrangler preview fallisce sui rami che non sono quello di produzione');
  assert.deepEqual(p.durable_objects, conf.durable_objects, 'previews: i binding dei Durable Object non si ereditano');
  assert.ok(p.durable_objects.bindings.every((b) => !b.script_name), 'senza script_name ogni anteprima ha Durable Object suoi');
  assert.ok(['staging', 'prova'].includes(p.vars?.APP_ENV), 'un\'anteprima non si dichiara produzione');
  assert.equal(p.vars?.ACCOUNTS, 'spenti', 'niente database né segreti nelle anteprime');
  assert.ok(!p.hyperdrive && !p.migrations, 'nelle anteprime niente database e niente migrazioni diverse');
});

test('produzione: solo i binding delle risorse che esistono (il deploy automatico non può fallire)', () => {
  // dal 19/12/2026 gli account sono accesi: Hyperdrive, email e limiti di frequenza; niente altro
  for (const k of ['d1_databases', 'kv_namespaces', 'r2_buckets', 'queues', 'services', 'vectorize'])
    assert.equal(conf[k], undefined, `livello principale: ${k} non va qui finché la risorsa non esiste`);
  // Analytics Engine (statistiche, dal 19/12/2026): il dataset nasce da sé alla prima scrittura, niente da creare prima.
  // Produzione e staging contano in dataset diversi; sviluppo e anteprime non contano niente.
  assert.deepEqual(conf.analytics_engine_datasets, [{ binding: 'STATISTICHE', dataset: 'desco_statistiche' }]);
  assert.deepEqual(conf.env.staging.analytics_engine_datasets, [{ binding: 'STATISTICHE', dataset: 'desco_statistiche_staging' }]);
  assert.equal(conf.env.sviluppo.analytics_engine_datasets, undefined);
  assert.equal(conf.observability.redact_query_string, true, 'Workers Logs senza i valori della query');
  assert.equal(conf.observability.logs?.invocation_logs, false, 'niente registro delle chiamate con IP e città (G28)');
  assert.deepEqual(conf.hyperdrive.map((h) => h.binding), ['HYPERDRIVE']);
  assert.match(conf.hyperdrive[0].id, /^[0-9a-f]{32}$/);
  assert.notEqual(conf.hyperdrive[0].id, conf.env.staging.hyperdrive[0].id, 'produzione e staging hanno database diversi');
  assert.deepEqual(conf.send_email, [{ name: 'EMAIL' }]);
  assert.deepEqual(conf.ratelimits.map((r) => r.name).sort(), ['RL_API', 'RL_SENSIBILE']);
  const ns = [conf, conf.env.staging, conf.env.sviluppo].flatMap((c) => c.ratelimits.map((r) => r.namespace_id));
  assert.equal(new Set(ns).size, ns.length, 'ogni ambiente ha i suoi namespace dei limiti');
  assert.equal(conf.vars.ACCOUNTS, 'spenti', 'piano gratuito di Cloudflare (G39)');
  assert.equal(conf.vars.APP_ENV, 'produzione');
  assert.equal(conf.name, 'simulatorhub');
  assert.equal(conf.assets.directory, './dist');
});

test('ogni ambiente: con ACCOUNTS=accesi serve il database (Hyperdrive); accesi solo nello staging', () => {
  // lo staging li ha accesi dal 18/12/2026; la produzione li ha avuti dal 19/12/2026 al piano gratuito (G39)
  const ATTESI = { produzione: 'spenti', staging: 'accesi', sviluppo: 'spenti' };
  for (const [nome, c] of [['produzione', conf], ...AMBIENTI.map((e) => [e, conf.env[e]])]){
    assert.equal(c.vars?.ACCOUNTS, ATTESI[nome] ?? 'spenti', `${nome}: gli account si accendono solo dopo i passi dell’utente (09-passi-dell-utente.md)`);
    if (c.vars?.ACCOUNTS === 'accesi') assert.ok(c.hyperdrive?.some((h) => h.binding === 'HYPERDRIVE'), `${nome}: account accesi senza database`);
  }
  assert.equal(conf.env.staging.vars.APP_ENV, 'staging');
  assert.equal(conf.env.sviluppo.vars.APP_ENV, 'sviluppo');
});
