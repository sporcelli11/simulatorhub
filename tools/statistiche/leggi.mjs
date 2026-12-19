#!/usr/bin/env node
// Legge le statistiche del lancio (docs/piattaforma/11-statistiche.md) dall'API SQL di Workers Analytics Engine e le
// stampa in tabelle: eventi per giorno, provenienza delle visite, campagne con la conversione da visita a partita,
// giochi e modi. Solo numeri complessivi: nel dataset non ci sono persone.
//
//   npm run statistiche                      # ultimi 7 giorni, produzione
//   npm run statistiche -- --giorni 30       # ultimi 30 giorni (al massimo 90: Cloudflare tiene i punti 3 mesi)
//   npm run statistiche -- --staging         # il dataset dello staging
//   npm run statistiche -- --json            # i numeri grezzi
//
// Servono CLOUDFLARE_API_TOKEN (permesso «Account Analytics: Read») e, se il token vede più account,
// CLOUDFLARE_ACCOUNT_ID. Nell'ambiente degli agenti il token lo aggiunge il proxy (basta un valore qualsiasi) e fetch
// deve passare dal proxy: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt npm run statistiche
// Le ore sono in UTC (in Italia, d'inverno, un'ora in più).

const API = 'https://api.cloudflare.com/client/v4';
const args = process.argv.slice(2);
const giorni = Math.min(Math.max(Number(args[args.indexOf('--giorni') + 1]) || 7, 1), 90);
const dataset = args.includes('--staging') ? 'desco_statistiche_staging' : 'desco_statistiche';
const token = process.env.CLOUDFLARE_API_TOKEN || 'dal-proxy';
const intestazioni = { authorization: `Bearer ${token}` };

async function account(){
  if (process.env.CLOUDFLARE_ACCOUNT_ID) return process.env.CLOUDFLARE_ACCOUNT_ID;
  const r = await (await fetch(`${API}/accounts`, { headers: intestazioni })).json();
  if (!r.success || !r.result?.length) throw new Error('Non vedo nessun account Cloudflare: controlla CLOUDFLARE_API_TOKEN.');
  return r.result[0].id;
}
async function chiedi(id, sql){
  const r = await fetch(`${API}/accounts/${id}/analytics_engine/sql`, { method: 'POST', headers: intestazioni, body: sql });
  const testo = await r.text();
  if (!r.ok){
    if (/unknown table|does not exist|UNKNOWN_TABLE/i.test(testo)) return null;   // nessun punto ancora scritto
    throw new Error(`API SQL ${r.status}: ${testo.slice(0, 300)}`);
  }
  return JSON.parse(testo).data || [];
}

const dove = `FROM ${dataset} WHERE timestamp > NOW() - INTERVAL '${giorni}' DAY`;
const DOMANDE = {
  giorni: `SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY) AS giorno, blob1 AS evento, SUM(_sample_interval) AS volte ${dove} GROUP BY giorno, evento ORDER BY giorno, evento`,
  arrivi: `SELECT blob7 AS arrivo, blob2 AS fonte, blob3 AS mezzo, SUM(_sample_interval) AS volte ${dove} AND blob1 = 'visita' GROUP BY arrivo, fonte, mezzo ORDER BY volte DESC`,
  campagne: `SELECT blob2 AS fonte, blob4 AS campagna, blob1 AS evento, SUM(_sample_interval) AS volte, SUM(_sample_interval * double5) AS prime ${dove} GROUP BY fonte, campagna, evento`,
  dispositivi: `SELECT blob8 AS dispositivo, SUM(_sample_interval) AS volte ${dove} AND blob1 = 'visita' GROUP BY dispositivo ORDER BY volte DESC`,
  giochi: `SELECT blob6 AS gioco, blob7 AS modo, blob1 AS evento, SUM(_sample_interval) AS volte, SUM(_sample_interval * double2) AS persone, SUM(_sample_interval * double3) AS computer ${dove} AND blob1 IN ('partita', 'fine') GROUP BY gioco, modo, evento ORDER BY volte DESC`,
};

const tabella = (titolo, colonne, righe) => {
  console.log(`\n## ${titolo}\n`);
  if (!righe.length){ console.log('(nessun dato)'); return; }
  console.log(`| ${colonne.join(' | ')} |\n|${colonne.map(() => '---').join('|')}|`);
  for (const r of righe) console.log(`| ${colonne.map((c) => (r[c] === '' || r[c] == null ? '—' : r[c])).join(' | ')} |`);
};
const perc = (a, b) => (b > 0 ? `${Math.round((100 * a) / b)}%` : '—');

const id = await account();
const dati = {};
for (const [k, sql] of Object.entries(DOMANDE)){
  dati[k] = await chiedi(id, sql);
  if (dati[k] === null){ console.log(`Il dataset ${dataset} non ha ancora nessun punto (si crea alla prima visita contata).`); process.exit(0); }
}
if (args.includes('--json')){ console.log(JSON.stringify(dati, null, 2)); process.exit(0); }

console.log(`# Statistiche di Desco · ultimi ${giorni} giorni · ${dataset}`);
const EVENTI = ['visita', 'tavolo', 'partita', 'fine', 'registrazione', 'conferma'];
const perGiorno = new Map();
for (const r of dati.giorni){ const g = String(r.giorno).slice(0, 10); if (!perGiorno.has(g)) perGiorno.set(g, { giorno: g }); perGiorno.get(g)[r.evento] = Number(r.volte); }
tabella('Ogni giorno (UTC)', ['giorno', ...EVENTI], [...perGiorno.values()]);
tabella('Da dove arrivano le visite', ['arrivo', 'fonte', 'mezzo', 'volte'], dati.arrivi);
const campagne = new Map();
for (const r of dati.campagne){
  const k = `${r.fonte}|${r.campagna}`;
  if (!campagne.has(k)) campagne.set(k, { fonte: r.fonte, campagna: r.campagna });
  campagne.get(k)[r.evento] = Number(r.volte);
  if (r.evento === 'partita') campagne.get(k).prime = Math.round(Number(r.prime) || 0);
}
tabella('Campagne: dalla visita alla partita', ['fonte', 'campagna', 'visita', 'tavolo', 'partita', 'prime', 'fine', 'visita→prima partita', 'partite finite'],
  [...campagne.values()].map((c) => ({ ...c, 'visita→prima partita': perc(c.prime || 0, c.visita || 0), 'partite finite': perc(c.fine || 0, c.partita || 0) }))
    .sort((a, b) => (b.visita || 0) - (a.visita || 0)));
tabella('Dispositivi delle visite (dal 20/12; prima: vuoto)', ['dispositivo', 'volte'], dati.dispositivi);
tabella('Giochi e modi', ['gioco', 'modo', 'evento', 'volte', 'persone', 'computer'], dati.giochi.map((r) => ({ ...r, persone: Math.round(r.persone), computer: Math.round(r.computer) })));
console.log('\nNote: «prime» sono le prime partite di ogni pagina (la prima partita del primo tavolo aperto da quella pagina); «visita→prima partita» le divide per le visite arrivate con la stessa campagna: dice quante visite arrivano almeno a una partita, con numeri complessivi e senza seguire nessuna persona. «partita» conta tutte le partite, anche la seconda allo stesso tavolo. Chi entra con un invito gioca al tavolo di chi l’ha aperto e conta lì.');
