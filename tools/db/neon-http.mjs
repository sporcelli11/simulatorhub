#!/usr/bin/env node
// Neon senza TCP: per i contenitori (come le sessioni cloud degli agenti) dove il collegamento Postgres (porta 5432) e
// i WebSocket non passano, ma l'HTTPS sì. Usa l'API di Neon (chiave nell'intestazione Authorization: nelle sessioni
// cloud la mette il proxy, altrimenti NEON_API_KEY) e l'SQL su HTTPS di Neon (POST https://<endpoint>/sql).
// Le password non si stampano mai: quella del proprietario si legge dall'API e resta in memoria; quella del ruolo
// dell'app nasce qui e va solo a Neon e a Cloudflare.
//
//   node tools/db/neon-http.mjs stato <ramo> [database]          migrazioni fatte e da fare
//   node tools/db/neon-http.mjs migra <ramo> [database]          migrazioni (migraTutto) e catalogo dei giochi
//   node tools/db/neon-http.mjs hyperdrive <ramo> <nome>         ruolo tavolata_app_login con una password nuova e
//                                                                configurazione Hyperdrive SENZA cache verso il ramo
// Variabili: NEON_PROJECT_ID (obbligatoria), NEON_API_KEY (se il proxy non la mette), CLOUDFLARE_ACCOUNT_ID e
// CLOUDFLARE_API_TOKEN (solo per «hyperdrive»; nelle sessioni cloud il token lo mette il proxy). Node 22 dietro un
// proxy: NODE_USE_ENV_PROXY=1.
//
// ATTENZIONE: l'SQL su HTTPS manda una istruzione per richiesta e NON ha transazioni: le migrazioni si fanno una
// istruzione alla volta. Va bene su un database nuovo o già allineato; su un database con dati veri si usa
// `npm run db:migrate` con il collegamento diretto (docs/piattaforma/09-passi-dell-utente.md §1).
import { randomBytes } from 'node:crypto';
import { Kysely, PostgresAdapter, PostgresIntrospector, PostgresQueryCompiler } from 'kysely';
import { migraTutto, statoMigrazioni, versioneServer } from '../../services/db/src/migrazioni.js';

const PID = process.env.NEON_PROJECT_ID;
const chiaveNeon = process.env.NEON_API_KEY || 'proxy-injected';
const chiaveCf = process.env.CLOUDFLARE_API_TOKEN || 'proxy-injected';

async function api(path, { method = 'GET', body } = {}){
  const r = await fetch('https://console.neon.tech/api/v2' + path, { method, headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${chiaveNeon}` }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { testo: t.slice(0, 200) }; }
  if (!r.ok) throw new Error(`API di Neon ${method} ${path}: ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
  return j;
}
async function ramo(nome){
  const b = (await api(`/projects/${PID}/branches`)).branches.find((x) => x.name === nome);
  if (!b) throw new Error(`il ramo «${nome}» non c'è`);
  const e = (await api(`/projects/${PID}/endpoints`)).endpoints.find((x) => x.branch_id === b.id && x.type === 'read_write');
  if (!e) throw new Error(`il ramo «${nome}» non ha un endpoint di scrittura`);
  return { id: b.id, host: e.host };
}

/** Collegamento SQL su HTTPS con il proprietario del database. → { q(query, params), host, nascondi } */
async function collega(nomeRamo, database, ruolo = 'neondb_owner'){
  const { id, host } = await ramo(nomeRamo);
  const { password } = await api(`/projects/${PID}/branches/${id}/roles/${ruolo}/reveal_password`);
  const cs = `postgresql://${ruolo}:${encodeURIComponent(password)}@${host}/${database}?sslmode=require`;
  const segreti = [password];
  const nascondi = (s) => segreti.reduce((t, x) => t.replaceAll(x, '***'), String(s));
  async function q(query, params = []){
    const r = await fetch(`https://${host}/sql`, { method: 'POST', headers: { 'Neon-Connection-String': cs, 'Neon-Raw-Text-Output': 'true', 'Neon-Array-Mode': 'false', 'Content-Type': 'application/json' }, body: JSON.stringify({ query, params }) });
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { message: t.slice(0, 200) }; }
    if (!r.ok) throw new Error(`SQL ${r.status}: ${nascondi(j.message || '')}`);
    return j;
  }
  return { q, host, nascondi, segreti };
}

// i parametri come li prepara node-postgres
const prepara = (v) => {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString();
  if (Buffer.isBuffer(v)) return '\\x' + v.toString('hex');
  if (Array.isArray(v)) return '{' + v.map((x) => x === null ? 'NULL' : '"' + String(prepara(x)).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"').join(',') + '}';
  if (typeof v === 'object') return JSON.stringify(v);
  return v;
};
function kysely(q){
  const conn = { async executeQuery(c){ const r = await q(c.sql, c.parameters.map(prepara)); return { rows: r.rows || [], numAffectedRows: r.rowCount != null ? BigInt(r.rowCount) : undefined }; }, async *streamQuery(){ throw new Error('niente stream su HTTPS'); } };
  // transazioni vuote: ogni istruzione è una richiesta a sé (vedi ATTENZIONE in testa)
  const driver = { async init(){}, async acquireConnection(){ return conn; }, async beginTransaction(){}, async commitTransaction(){}, async rollbackTransaction(){}, async releaseConnection(){}, async destroy(){} };
  return new Kysely({ dialect: { createAdapter: () => new PostgresAdapter(), createDriver: () => driver, createIntrospector: (d) => new PostgresIntrospector(d), createQueryCompiler: () => new PostgresQueryCompiler() } });
}

async function hyperdrive(nomeRamo, nome){
  const conto = process.env.CLOUDFLARE_ACCOUNT_ID;
  if (!conto) throw new Error('manca CLOUDFLARE_ACCOUNT_ID');
  const CF = `https://api.cloudflare.com/client/v4/accounts/${conto}/hyperdrive/configs`;
  const cf = async (url, method = 'GET', body) => { const r = await fetch(url, { method, headers: { Authorization: `Bearer ${chiaveCf}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }); const j = await r.json(); if (!j.success) throw new Error(`Cloudflare ${method}: ${JSON.stringify(j.errors).slice(0, 200)}`); return j.result; };
  const { q, host, nascondi, segreti } = await collega(nomeRamo, 'tavolata');
  const pw = randomBytes(32).toString('base64url'); segreti.push(pw);
  try {
    const c = await q(`SELECT 1 FROM pg_roles WHERE rolname = 'tavolata_app_login'`);
    await q(c.rows.length ? `ALTER ROLE tavolata_app_login WITH LOGIN PASSWORD '${pw}'` : `CREATE ROLE tavolata_app_login LOGIN PASSWORD '${pw}' IN ROLE tavolata_app`);
    const origin = { host, port: 5432, database: 'tavolata', user: 'tavolata_app_login', password: pw, scheme: 'postgres' };
    const gia = (await cf(CF)).find((x) => x.name === nome);
    const r = gia ? await cf(`${CF}/${gia.id}`, 'PUT', { name: nome, origin, caching: { disabled: true } }) : await cf(CF, 'POST', { name: nome, origin, caching: { disabled: true } });
    console.log(`Hyperdrive «${r.name}»: ${r.id} · cache spenta: ${r.caching?.disabled === true} · ${r.origin?.host}/${r.origin?.database} come ${r.origin?.user}`);
    console.log('L\'id va in wrangler.jsonc (non è segreto); la password resta solo in Cloudflare.');
  } catch (e) { throw new Error(nascondi(e.message)); }
}

async function main(){
  const [comando, nomeRamo, terzo] = process.argv.slice(2);
  if (!PID || !comando || !nomeRamo){ console.error('Uso: NEON_PROJECT_ID=… node tools/db/neon-http.mjs stato|migra <ramo> [database] · hyperdrive <ramo> <nome>'); return 2; }
  if (comando === 'hyperdrive'){ if (!terzo) { console.error('manca il nome della configurazione'); return 2; } await hyperdrive(nomeRamo, terzo); return 0; }
  const { q } = await collega(nomeRamo, terzo || 'tavolata'); const db = kysely(q);
  console.log(`ramo ${nomeRamo} · database ${terzo || 'tavolata'} · Postgres ${Math.floor((await versioneServer(db)) / 10000)}`);
  if (comando === 'migra'){
    const { passi, giochi, prodotti } = await migraTutto(db);
    for (const p of passi) console.log(`  ${p.stato === 'Success' ? 'fatta' : p.stato}: ${p.nome}`);
    if (!passi.length) console.log('  nessuna migrazione da fare');
    console.log(`  giochi: ${giochi.giochi} · prodotti: ${prodotti.prodotti}`);
  } else if (comando !== 'stato'){ console.error(`comando sconosciuto: ${comando}`); return 2; }
  for (const m of await statoMigrazioni(db)) console.log(`  ${m.eseguita ? '✔' : '·'} ${m.nome}`);
  return 0;
}
main().then((c) => process.exit(c), (e) => { console.error('errore:', e.message); process.exit(1); });
