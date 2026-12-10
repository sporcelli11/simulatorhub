#!/usr/bin/env node
// npm run testi:estrai · trova tutti i testi italiani dell'app e li scrive in testi/ (un CSV per schermata o gioco,
// tutti.csv e LEGGIMI.md). I testi nuovi già scritti nella colonna «nuovo» restano. Come funziona: tools/testi/lib.mjs.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scriviTesti } from './lib.mjs';

const arg = (nome, base) => { const i = process.argv.indexOf(nome); return i > 0 ? path.resolve(process.argv[i + 1]) : base; };
const radice = arg('--radice', path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'));
const uscita = arg('--uscita', path.join(radice, 'testi'));

const r = scriviTesti({ radice, uscita });
for (const s of r.sezioni) console.log(`${String(s.righe).padStart(5)}  ${s.nome}.csv`);
console.log(`\n${r.totale} testi in ${r.sezioni.length} file (${r.occorrenze} punti dei sorgenti) → ${path.relative(process.cwd(), uscita) || '.'}/`);
for (const a of r.avvisi) console.log(`Avviso: ${a}`);
for (const c of r.conflitti) console.log(`Avviso: per ${c.id} ci sono due testi nuovi diversi (${path.basename(c.a.da)} e ${path.basename(c.b.da)}): tengo il primo.`);
if (r.orfani.length) console.log(`Attenzione: ${r.orfani.length} testi nuovi non trovano più la loro riga: sono in 99-non-trovati.csv.`);
