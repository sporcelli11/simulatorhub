// Controlla che le configurazioni Hyperdrive usate per sessioni, account e statistiche (binding HYPERDRIVE in
// wrangler.jsonc) abbiano la cache DISATTIVATA. Con la cache, Hyperdrive risponde per 60 secondi con letture vecchie
// anche dopo una scrittura: una sessione chiusa resterebbe valida, un account cancellato sembrerebbe ancora lì.
//
//   CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node tools/db/controlla-hyperdrive.mjs
//
// Legge gli id da wrangler.jsonc (tutti gli ambienti) e chiede a Cloudflare la configurazione di ognuno
// (GET /accounts/{account}/hyperdrive/configs/{id}). Esce con 1 se una ha la cache accesa o non si può leggere.
// L'id finto di env.sviluppo (solo wrangler dev) si salta. Il token serve con il permesso «Hyperdrive: Read».
import { readFileSync } from 'node:fs';

export function bindingHyperdrive(testoWrangler){
  const conf = JSON.parse(testoWrangler.split(/\r?\n/).map((r) => r.replace(/(^|\s)\/\/.*$/, '')).join('\n').replace(/,(\s*[}\]])/g, '$1'));
  const out = [];
  const leggi = (ambiente, livello) => { for (const h of livello.hyperdrive || []) out.push({ ambiente, binding: h.binding, id: h.id }); };
  leggi('produzione', conf);
  for (const [nome, e] of Object.entries(conf.env || {})) leggi(nome, e);
  return out;
}

/** Senza cache: per HYPERDRIVE la cache deve essere spenta; HYPERDRIVE_CLASSIFICHE può averla. */
export function problemaCache(binding, config){
  if (binding !== 'HYPERDRIVE') return null;
  return config?.caching?.disabled === true ? null : 'cache accesa (serve --caching-disabled)';
}

if (import.meta.url === `file://${process.argv[1]}`){
  const token = process.env.CLOUDFLARE_API_TOKEN, account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const elenco = bindingHyperdrive(readFileSync(new URL('../../wrangler.jsonc', import.meta.url), 'utf8')).filter((b) => !/^0+$/.test(b.id));
  if (!elenco.length){ console.log('Nessuna configurazione Hyperdrive vera in wrangler.jsonc: niente da controllare.'); process.exit(0); }
  if (!token || !account){ console.error('Servono CLOUDFLARE_API_TOKEN e CLOUDFLARE_ACCOUNT_ID.'); process.exit(1); }
  let male = 0;
  for (const b of elenco){
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/hyperdrive/configs/${b.id}`, { headers: { authorization: `Bearer ${token}` } });
    const j = await r.json().catch(() => null);
    const p = r.ok && j?.success ? problemaCache(b.binding, j.result) : `non leggibile (${r.status})`;
    console.log(`${b.ambiente} · ${b.binding} · ${b.id}: ${p || 'cache spenta, va bene'}`);
    if (p) male++;
  }
  process.exit(male ? 1 : 0);
}
