// npm run qa:partite -- [--partite 200] [--giochi briscola,scopa] [--seme base] [--senza-disturbi] [--rapporto file.md]
// Gioca tante partite intere per ogni gioco (tools/qa/simula.mjs) e scrive il rapporto. Esce con 1 se trova difetti.
// Per rifare una partita sola: npm run qa:partite -- --giochi scala-40 --rifai <seme>
import { writeFileSync } from 'node:fs';
import { GAMES } from '../../games/index.js';
import { simula } from './simula.mjs';

const arg = (k, d = null) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const quante = Number(arg('partite', 100));
const giochi = (arg('giochi') ? String(arg('giochi')).split(',') : Object.keys(GAMES));
const base = String(arg('seme', 'a'));
const disturbi = !arg('senza-disturbi', false);
const rifai = arg('rifai');
const righe = [], difettosi = [];
const t0 = Date.now();
for (const gioco of giochi){
  if (!GAMES[gioco]){ console.error(`gioco sconosciuto: ${gioco}`); process.exit(2); }
  const semi = rifai ? [String(rifai)] : Array.from({ length: quante }, (_, i) => `${base}-${i}`);
  let ok = 0, passi = 0, mosse = 0, partite = 0, max = 0; const perPosti = {}, tipi = {}, varianti = new Set();
  const t1 = Date.now();
  for (const seme of semi){
    let x;
    try { x = await simula({ gioco, seme, disturbi }); }
    catch (e){ x = { ok: false, difetti: [{ tipo: 'errore', dove: 'simulatore', dettaglio: e?.stack?.split('\n').slice(0, 4).join(' | ') || String(e) }], passi: 0, mosse: 0, partite: 0 }; }
    if (x.ok) ok++; else { difettosi.push({ gioco, seme, posti: x.posti, opzioni: x.opzioni, difetti: x.difetti }); for (const d of x.difetti) tipi[d.tipo] = (tipi[d.tipo] || 0) + 1; }
    passi += x.passi; mosse += x.mosse; partite += x.partite; max = Math.max(max, x.mosse);
    perPosti[x.posti] = (perPosti[x.posti] || 0) + 1;
    for (const [k, v] of Object.entries(x.opzioni || {})) varianti.add(`${k}=${JSON.stringify(v)}`);
    if (rifai) console.log(JSON.stringify(x, null, 1).slice(0, 4000));
  }
  const riga = { gioco, simulazioni: semi.length, sane: ok, partite, mosse, media: partite ? Math.round(mosse / partite) : 0, max, posti: Object.keys(perPosti).join(' '), varianti: varianti.size, tipi, ms: Date.now() - t1 };
  righe.push(riga);
  console.log(`${ok === semi.length ? 'ok ' : 'NO '} ${gioco.padEnd(18)} ${String(ok).padStart(4)}/${semi.length} sane · ${partite} partite finite · ${mosse} mosse (media ${riga.media}, massimo ${max}) · posti ${riga.posti} · ${varianti.size} varianti provate · ${riga.ms} ms${Object.keys(tipi).length ? ' · ' + JSON.stringify(tipi) : ''}`);
}
for (const d of difettosi.slice(0, 40)) console.log(`  ${d.gioco} seme ${d.seme} in ${d.posti} ${JSON.stringify(d.opzioni)}\n    ${d.difetti.slice(0, 3).map((x) => `[${x.tipo}] ${x.dove}: ${x.dettaglio}`).join('\n    ')}`);
const rapporto = arg('rapporto');
if (rapporto && rapporto !== true){
  const tot = righe.reduce((a, r) => ({ s: a.s + r.simulazioni, o: a.o + r.sane, p: a.p + r.partite, m: a.m + r.mosse }), { s: 0, o: 0, p: 0, m: 0 });
  const md = [
    '# Partite simulate · rapporto', '',
    `Fatto il ${new Date().toISOString().slice(0, 10)} con \`npm run qa:partite -- --partite ${quante} --seme ${base}${disturbi ? '' : ' --senza-disturbi'}\`.`,
    `Tavolo vero (\`services/table/src/table.js\`), senza browser. ${disturbi ? 'Con i disturbi: mosse doppie, mosse rotte, mosse fuori turno, telefoni che si scollegano e tornano.' : 'Senza disturbi.'}`, '',
    `**Totale: ${tot.s} simulazioni, ${tot.o} sane, ${tot.p} partite finite, ${tot.m} mosse.**`, '',
    '| Gioco | Simulazioni | Sane | Partite finite | Mosse (media) | Massimo | Posti provati | Varianti provate | Difetti |', '|---|---|---|---|---|---|---|---|---|',
    ...righe.map((r) => `| ${r.gioco} | ${r.simulazioni} | ${r.sane} | ${r.partite} | ${r.media} | ${r.max} | ${r.posti} | ${r.varianti} | ${Object.entries(r.tipi).map(([k, v]) => `${k} ${v}`).join(', ') || 'nessuno'} |`), '',
    '## Difetti trovati', '',
    ...(difettosi.length ? difettosi.slice(0, 60).flatMap((d) => [`- **${d.gioco}**, seme \`${d.seme}\`, in ${d.posti}, varianti \`${JSON.stringify(d.opzioni)}\``, ...d.difetti.slice(0, 3).map((x) => `  - ${x.tipo} (${x.dove}): ${x.dettaglio.replace(/\|/g, '/')}`)]) : ['Nessuno.']), '',
    'Che cosa vuol dire ogni tipo di difetto: vedi la testa di `tools/qa/simula.mjs`. Per rifare una partita: `npm run qa:partite -- --giochi <gioco> --rifai <seme>`.', '',
  ].join('\n');
  writeFileSync(rapporto, md);
  console.log(`rapporto: ${rapporto}`);
}
console.log(`fine in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(difettosi.length ? 1 : 0);
