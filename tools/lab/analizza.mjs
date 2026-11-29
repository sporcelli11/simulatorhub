#!/usr/bin/env node
// Uso: node tools/lab/analizza.mjs <registrazione.jsonl> [--parametri=minPeak=200,on=120] [--confronta=minPeak=260]
import { readFile } from 'node:fs/promises';
import { analyze, report, parseParams } from './analisi.js';

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--'));
const opt = name => args.find(a => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
if (!file){ console.error('uso: node tools/lab/analizza.mjs <registrazione.jsonl> [--parametri=k=v,…] [--confronta=k=v,…]'); process.exit(2); }
try {
  const a = analyze(await readFile(file, 'utf8'), { params: parseParams(opt('parametri')), compare: opt('confronta') ? parseParams(opt('confronta')) : null });
  console.log(report(a));
} catch (e){ console.error(`errore: ${e.message}`); process.exit(1); }
