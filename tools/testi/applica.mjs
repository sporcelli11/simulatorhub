#!/usr/bin/env node
// npm run testi:applica [-- --prova] [file.csv …] · porta nell'app i testi scritti nella colonna «nuovo» dei CSV.
//
// Per ogni riga con «nuovo» pieno e diverso da «testo»: ritrova il testo nei sorgenti con l'id (sezione + impronta del
// testo) e con la posizione esatta che dà il parser, e sostituisce solo quei caratteri. I segnaposto {1}, {2} tornano
// a essere le espressioni ${…} di prima. Rifiuta, dicendo perché: segnaposto mancanti o in più, segni <…> cambiati,
// id non trovati, testi cambiati nel frattempo. Con --prova elenca e non scrive. Alla fine rigenera i CSV.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAst } from 'rolldown/parseAst';
import { estrai, impronta, leggiNuovi, scriviCrudo, scriviTesti } from './lib.mjs';

const pulito = (s) => String(s ?? '').replace(/\r\n?/g, '\n').normalize('NFC');
const segnaposto = (t) => (t.match(/\{\d+\}/g) || []).sort();
const segni = (t) => (t.match(/<\/?[a-zA-Z][^>]*>/g) || []).map((x) => x.replace(/\s+/g, ' ')).sort();
const corto = (s, n = 60) => { const t = s.replace(/\s+/g, ' '); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

/**
 * @param opz { radice, testi (cartella dei CSV), files (CSV da leggere; vuoto = tutti), prova, rigenera }
 * @returns { applicati, saltati: [{ id, testo, motivo }], uguali, cambi: [{ file, riga, prima, dopo }], files: [percorsi cambiati] }
 */
export function applica({ radice, testi = path.join(radice, 'testi'), files = [], prova = false, rigenera = true }){
  const elenco = files.length ? files : fs.existsSync(testi) ? fs.readdirSync(testi).filter((f) => f.endsWith('.csv')).sort().map((f) => path.join(testi, f)) : [];
  const mancano = elenco.filter((f) => !fs.existsSync(f));
  const { nuovi, conflitti } = leggiNuovi(elenco.filter((f) => fs.existsSync(f)));
  const dati = estrai(radice);
  const saltati = [], cambi = [], applicati = [], note = [];
  let uguali = 0;
  for (const f of mancano) note.push(`File non trovato: ${f}`);
  const inConflitto = new Set();
  for (const c of conflitti){
    inConflitto.add(c.id);
    saltati.push({ id: c.id, testo: c.a.testo, motivo: `due testi nuovi diversi per la stessa riga (${path.basename(c.a.da)}: «${corto(c.a.nuovo, 30)}»; ${path.basename(c.b.da)}: «${corto(c.b.nuovo, 30)}»)` });
  }

  const pronti = [];
  for (const [id, r] of nuovi){
    if (inConflitto.has(id)) continue;
    const testo = pulito(r.testo);
    let nuovo = pulito(r.nuovo).trim();
    if (nuovo === testo){ uguali++; continue; }
    const salta = (motivo) => saltati.push({ id, testo, nuovo, motivo });
    const g = dati.gruppi.get(id);
    if (!g){
      const [sez, imp] = id.split('#');
      if (!sez || !/^[0-9a-f]{8}$/.test(imp || '')) salta('id non valido: la colonna id non va toccata');
      else if (impronta(testo) !== imp) salta('la colonna id o la colonna testo è stata modificata: non corrispondono più');
      else salta('testo non trovato nell’app: è cambiato nel frattempo o è stato tolto (rilancia npm run testi:estrai)');
      continue;
    }
    if (pulito(g.testo) !== testo){ salta('la colonna testo è stata modificata: non è più il testo dell’app'); continue; }
    const a = segnaposto(testo), b = segnaposto(nuovo);
    const mancanti = a.filter((x) => !b.includes(x)), inPiu = b.filter((x) => !a.includes(x)), doppi = b.filter((x, i) => b.indexOf(x) !== i);
    if (mancanti.length || inPiu.length || doppi.length){
      salta(`segnaposto ${[mancanti.length && `mancanti: ${mancanti.join(' ')}`, inPiu.length && `in più: ${[...new Set(inPiu)].join(' ')}`, doppi.length && `ripetuti: ${[...new Set(doppi)].join(' ')}`].filter(Boolean).join('; ')}`);
      continue;
    }
    if (segni(testo).join('|') !== segni(nuovo).join('|')){ salta(`i segni fra < e > non sono gli stessi di prima (prima: ${segni(testo).join(' ') || 'nessuno'}; ora: ${segni(nuovo).join(' ') || 'nessuno'})`); continue; }
    if (!/[\p{L}\d]/u.test(nuovo.replace(/\{\d+\}/g, ''))){ salta('il testo nuovo è vuoto: per togliere un testo serve un cambio al programma'); continue; }
    // l'apostrofo dritto diventa quello tipografico, se il testo di prima non usava quello dritto
    if (!testo.includes("'") && /\p{L}'/u.test(nuovo)){
      nuovo = nuovo.replace(/(\p{L})'(?=[\p{L}\s]|$)/gu, '$1’');
      note.push(`${id}: apostrofo dritto ' corretto in ’`);
    }
    if (g.occ.some((o) => o.attr && o.qAttr === '' && /\s/.test(nuovo))){ salta('questo testo sta in un attributo senza virgolette: non può contenere spazi'); continue; }
    pronti.push({ id, g, testo, nuovo });
  }

  // Si prepara tutto in memoria. Un file si scrive solo se dopo resta leggibile dal parser; se una riga lo rompe,
  // quella riga esce da tutti i file e si rifà il conto: una riga entra dappertutto o da nessuna parte.
  const falliti = new Set();
  let uscite = new Map();
  for (let giro = 0; giro < 50; giro++){
    const modifiche = new Map();   // file → [{ start, end, con, id }]
    cambi.length = 0;
    for (const p of pronti){
      if (falliti.has(p.id)) continue;
      for (const o of p.g.occ){
        const src = leggi(radice, o.file);
        let con = '';
        for (const pezzo of p.nuovo.split(/(\{\d+\})/)){
          const m = /^\{(\d+)\}$/.exec(pezzo);
          if (m){ const e = o.espr[Number(m[1]) - 1]; con += src.slice(e.start, e.end); continue; }
          let t = pezzo;
          if (o.attr){   // dentro un attributo le virgolette che lo chiudono si scrivono come codice HTML
            if (o.qAttr === '"' || o.qAttr === '\\"') t = t.replace(/"/g, '&quot;');
            if (o.qAttr === "'" || o.qAttr === "\\'") t = t.replace(/'/g, '&#39;');
          }
          if ((o.html && o.q !== 'html' && o.q !== '`') || o.q === 'java') t = t.replace(/\n/g, ' ');
          con += scriviCrudo(t, o.q);
        }
        if (!modifiche.has(o.file)) modifiche.set(o.file, []);
        modifiche.get(o.file).push({ start: o.start, end: o.end, con, id: p.id });
        cambi.push({ id: p.id, file: o.file, riga: o.riga, col: o.col, prima: src.slice(o.start, o.end), dopo: con });
      }
    }
    uscite = new Map();
    let rotto = false;
    for (const [file, lista] of modifiche){
      const src = leggi(radice, file);
      lista.sort((x, y) => y.start - x.start);
      let out = src, sopra = Infinity, ok = true;
      for (const m of lista){
        if (m.end > sopra){ ok = false; break; }
        out = out.slice(0, m.start) + m.con + out.slice(m.end);
        sopra = m.start;
      }
      if (ok && valido(file, out)){ uscite.set(file, out); continue; }
      // quale riga rompe il file? si provano una alla volta
      rotto = true;
      let trovata = false;
      for (const m of lista){
        if (!valido(file, src.slice(0, m.start) + m.con + src.slice(m.end))){ falliti.add(m.id); trovata = true; }
      }
      if (!trovata) for (const m of lista) falliti.add(m.id);
    }
    if (!rotto) break;
  }
  const scritti = [...uscite.keys()];
  if (!prova) for (const [file, out] of uscite) fs.writeFileSync(path.join(radice, file), out);
  cache.clear();
  for (const p of pronti){
    if (falliti.has(p.id)) saltati.push({ id: p.id, testo: p.testo, nuovo: p.nuovo, motivo: 'con questo testo un file dell’app non sarebbe più valido' });
    else applicati.push({ id: p.id, testo: p.testo, nuovo: p.nuovo, punti: p.g.occ.length });
  }

  let rigenerati = null;
  if (!prova && rigenera && (applicati.length || files.length)){
    // i testi nuovi rifiutati non si perdono: restano nella colonna «nuovo» (o in 99-non-trovati.csv)
    const extra = new Map(saltati.filter((x) => x.nuovo != null && !inConflitto.has(x.id)).map((x) => [x.id, { ...nuovi.get(x.id) }]));
    rigenerati = scriviTesti({ radice, uscita: testi, tolti: new Set(applicati.map((x) => x.id)), extra });
    // un testo applicato che lo strumento non ritrova più (per esempio tutto in minuscolo, senza spazi)
    const piano = (t) => pulito(t).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ');
    const dopo = new Set(rigenerati.dati.unita.map((u) => piano(u.testo)));
    for (const x of applicati) if (!dopo.has(piano(x.nuovo))) note.push(`${x.id}: applicato, ma «${corto(x.nuovo, 40)}» non compare più nell'elenco dei testi (controlla il sorgente)`);
  }
  return { applicati, saltati, uguali, cambi, files: scritti, note, prova };
}

const cache = new Map();
function leggi(radice, file){
  const k = path.join(radice, file);
  if (!cache.has(k)) cache.set(k, fs.readFileSync(k, 'utf8'));
  return cache.get(k);
}

function valido(file, src){
  try {
    if (/\.(js|mjs)$/.test(file)) parseAst(src);
    else if (/\.(json|webmanifest)$/.test(file)) JSON.parse(src);
    return true;
  } catch { return false; }
}

// ---- da riga di comando ----
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)){
  const args = process.argv.slice(2);
  const prova = args.includes('--prova');
  const val = (nome) => { const i = args.indexOf(nome); return i >= 0 ? path.resolve(args[i + 1]) : null; };
  const radice = val('--radice') || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const testi = val('--testi') || path.join(radice, 'testi');
  const files = args.filter((a, i) => !a.startsWith('--') && !['--radice', '--testi'].includes(args[i - 1])).map((f) => path.resolve(f));
  const r = applica({ radice, testi, files, prova });

  for (const c of r.cambi) console.log(`${prova ? 'cambierebbe' : 'cambiato'}  ${c.file}:${c.riga}\n    - ${corto(c.prima, 150)}\n    + ${corto(c.dopo, 150)}`);
  if (r.saltati.length){
    console.log('\nRighe saltate:');
    for (const s of r.saltati) console.log(`  ${s.id}  «${corto(s.testo, 50)}»\n      ${s.motivo}`);
  }
  for (const n of r.note) console.log(`Nota: ${n}`);
  const punti = r.applicati.reduce((n, x) => n + x.punti, 0);
  console.log(`\n${prova ? 'PROVA (niente scritto) · ' : ''}${r.applicati.length} ${prova ? 'da applicare' : 'applicati'} (${punti} punti in ${r.files.length} file) · ${r.saltati.length} saltati · ${r.uguali} uguali a prima`);
  if (!prova && r.applicati.length) console.log('I CSV in testi/ sono stati rigenerati. Ora: npm test (alcune prove controllano testi esatti), poi git diff.');
  if (r.saltati.length) process.exitCode = 2;
}
