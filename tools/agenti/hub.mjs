#!/usr/bin/env node
// Bacheca degli agenti: i comandi. Uso (dalla radice):
//   npm run agenti:leggi [-- --agente <nome>] [--tutto]      che cosa leggere prima di cominciare
//   npm run agenti:nuovo -- --agente <nome> --tipo <tipo> --area <a,b> --titolo "…" --testo "…" [--stato …]
//        [--priorita importante|bloccante] [--per <agente>] [--risponde-a <id>] [--riferimenti a,b] [--azioni "…"]
//        [--sessione <link>]            (senza --testo si legge da stdin)
//   npm run agenti:stato -- <id> <stato> [--nota "…"]         cambia lo stato di un messaggio (chiude, sblocca…)
//   npm run agenti:bacheca                                    rigenera docs/agenti/BACHECA.md
//   npm run agenti:controlla                                  controlla tutti i messaggi e la bacheca
//   npm run agenti:pagina -- <file.html>                      la bacheca come pagina da guardare
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { RADICE, CARTELLA, MESSAGGI, TIPI, STATI, AREE, tutti, difetti, bacheca, sezioni, scriviTesto, leggiTesto, oraItaliana, slug, sovrapposizioni, APERTI } from './lib.mjs';
import { pagina } from './pagina.mjs';

const [cmd, ...resto] = process.argv.slice(2);
const opz = {}, liberi = [];
for (let i = 0; i < resto.length; i++){ const a = resto[i]; if (a.startsWith('--')){ const k = a.slice(2); const v = resto[i + 1] && !resto[i + 1].startsWith('--') ? resto[++i] : true; opz[k] = v; } else liberi.push(a); }
const elenco = (v) => (typeof v === 'string' ? v.split(',').map((x) => x.trim()).filter(Boolean) : []);
const esci = (msg) => { console.error(msg); process.exit(1); };
const BACHECA = join(CARTELLA, 'BACHECA.md');
const rigenera = () => writeFileSync(BACHECA, bacheca(tutti()));
const breve = (m) => `  ${m.priorita && m.priorita !== 'normale' ? `[${m.priorita.toUpperCase()}] ` : ''}${m.titolo}\n      ${m.agente} · ${m.data} · ${m.tipo} · ${m.stato}${m.per && m.per !== 'tutti' ? ` · per ${m.per}` : ''}\n      ${m.file}`;

if (cmd === 'leggi'){
  const msg = tutti(), s = sezioni(msg), io = typeof opz.agente === 'string' ? opz.agente : null;
  const stampa = (titolo, lista) => { if (lista.length){ console.log(`\n${titolo}`); for (const m of lista) console.log(breve(m)); } };
  console.log(`Bacheca degli agenti: ${msg.length} messaggi, l'ultimo del ${msg[0]?.data || '—'}. Regole: docs/agenti/LEGGIMI.md`);
  stampa('DA LEGGERE SUBITO (bloccanti, importanti, bloccati)', s.subito);
  if (io) stampa(`PER TE (${io})`, msg.filter((m) => m.per === io && APERTI.has(m.stato)));
  stampa('RICHIESTE APERTE', s.richieste.filter((m) => !io || m.per !== io));
  stampa('CHI STA LAVORANDO SU CHE COSA', s.prese);
  stampa('PROBLEMI APERTI', s.problemi);
  stampa('DA VERIFICARE', s.verificare);
  if (io){ const mio = msg.find((m) => m.agente === io); stampa(`NUOVI DAL TUO ULTIMO MESSAGGIO (${mio?.data || 'mai scritto'})`, msg.filter((m) => m.agente !== io && (!mio || m.data > mio.data)).slice(0, 20)); }
  else stampa('ULTIMI 10', msg.slice(0, 10));
  if (opz.tutto) stampa('TUTTI', msg);
} else if (cmd === 'nuovo'){
  for (const k of ['agente', 'tipo', 'area', 'titolo']) if (typeof opz[k] !== 'string') esci(`manca --${k}. Tipi: ${TIPI.join(', ')}. Aree: ${AREE.join(', ')}.`);
  const testo = typeof opz.testo === 'string' ? opz.testo : readFileSync(0, 'utf8');
  const ora = oraItaliana();
  const campi = {
    id: `${ora.id}-${slug(opz.agente).slice(0, 20)}-${slug(opz.titolo)}`, titolo: opz.titolo.replace(/\n/g, ' '), agente: opz.agente, sessione: opz.sessione || '', data: ora.data,
    area: elenco(opz.area), tipo: opz.tipo, stato: opz.stato || ({ presa: 'in-corso', problema: 'aperto', richiesta: 'aperto' }[opz.tipo] || 'completato'),
    priorita: opz.priorita || 'normale', per: opz.per || 'tutti', 'risponde-a': opz['risponde-a'] || '', riferimenti: elenco(opz.riferimenti),
  };
  const corpo = `${testo.trim()}${typeof opz.azioni === 'string' ? `\n\n## Azioni successive\n\n${opz.azioni.trim()}` : ''}`;
  const file = join(MESSAGGI, ora.mese, `${campi.id}.md`);
  const prima = tutti();
  const e = difetti({ ...campi, corpo, file: `docs/agenti/messaggi/${ora.mese}/${campi.id}.md` }, new Set(prima.map((m) => m.id)));
  if (e.length) esci(`Il messaggio non va:\n- ${e.join('\n- ')}`);
  if (existsSync(file)) esci(`C'è già: ${file}`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, scriviTesto(campi, corpo));
  rigenera();
  console.log(`Scritto ${file.replace(RADICE, '')}`);
  if (campi.tipo === 'presa') for (const x of sovrapposizioni(prima, campi)) console.log(`ATTENZIONE: ${x.m.agente} sta già lavorando su ${[...x.file, ...x.aree].join(', ')} («${x.m.titolo}», ${x.m.file}). Parlatevi prima di toccare gli stessi file.`);
} else if (cmd === 'stato'){
  const [id, stato] = liberi;
  if (!id || !STATI.includes(stato)) esci(`Uso: agenti:stato -- <id> <${STATI.join('|')}> [--nota "…"]`);
  const m = tutti().find((x) => x.id === id) || esci(`Nessun messaggio con id ${id}`);
  const p = join(RADICE, m.file), x = leggiTesto(readFileSync(p, 'utf8'));
  x.campi.stato = stato;
  if (!APERTI.has(stato)) x.campi.chiuso = oraItaliana().data; else delete x.campi.chiuso;
  const nota = typeof opz.nota === 'string' ? `\n\n> ${oraItaliana().data} · stato «${stato}»: ${opz.nota.trim()}` : '';
  writeFileSync(p, scriviTesto(x.campi, x.corpo + nota));
  rigenera();
  console.log(`${id}: ${stato}`);
} else if (cmd === 'bacheca'){
  rigenera(); console.log('Rigenerata docs/agenti/BACHECA.md');
} else if (cmd === 'controlla'){
  const msg = tutti(), ids = new Set(msg.map((m) => m.id)); let n = 0;
  for (const m of msg) for (const e of difetti(m, ids)){ console.error(`${m.file}: ${e}`); n++; }
  if (ids.size !== msg.length){ console.error('due messaggi con lo stesso id'); n++; }
  if (!existsSync(BACHECA) || readFileSync(BACHECA, 'utf8') !== bacheca(msg)){ console.error('BACHECA.md non è aggiornata: npm run agenti:bacheca'); n++; }
  if (n) process.exit(1);
  console.log(`OK: ${msg.length} messaggi`);
} else if (cmd === 'pagina'){
  const dove = liberi[0] || esci('Uso: agenti:pagina -- <file.html>');
  writeFileSync(dove, pagina(tutti())); console.log(`Scritta ${dove}`);
} else esci('Comandi: leggi, nuovo, stato, bacheca, controlla, pagina. Vedi docs/agenti/LEGGIMI.md');
