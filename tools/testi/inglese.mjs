// Desco in inglese · dai sorgenti italiani si genera una copia in inglese (docs/gaming-hub/inglese.md).
//
//   node tools/testi/inglese.mjs            controlla: testi senza inglese, toppe che non combaciano più
//   node tools/testi/inglese.mjs --genera   scrive la copia in .inglese/ (la fa da sola la build, vite.config.js)
//
// L'italiano resta la lingua dei sorgenti: nessuno scrive due volte lo stesso codice. Qui si copia ciò che serve alla
// pagina, si cambiano i testi con quelli di testi/inglese/*.json (italiano → inglese) e si applicano le poche toppe di
// testi/inglese/codice.txt, dove l'inglese ha un altro ordine delle parole. Un testo senza inglese resta in italiano e
// viene elencato; la prova test/testi/inglese.test.mjs non lo lascia passare.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { estraiJs, estraiHtml, fileDaLeggere, scriviCrudo } from './lib.mjs';

export const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIZIONARI = 'testi/inglese';
/** Che cosa finisce nella copia: la pagina dell'hub e ciò che importa, con gli stessi percorsi. */
const CARTELLE = ['apps/hub', 'apps/shared', 'games', 'packages', 'services/table/src', 'services/lega/src', 'services/api/src'];
const FILE = ['pagine.js', 'package.json'];
/** File con testi per le persone che testi:estrai non legge (il motore ha un solo file con frasi). */
const IN_PIU = ['packages/engine/src/match.js', 'pagine.js', 'services/api/src/consensi.js', 'services/api/src/http.js', 'services/api/src/rotte-auth.js', 'services/api/src/password.js'];
/** Da dove arrivano le frasi che il tavolo, le leghe e l'account mandano già scritte: la pagina inglese le traduce lei. */
const DAL_SERVER = /^(services\/(table|lega|api)\/src\/|packages\/giocatore\/src\/anagrafica|packages\/(engine|leghe)\/src\/|games\/[^/]+\/(?!ui\.js))/;

/** I testi inglesi: Map italiano → inglese. La chiave «testo ⟦file⟧» vale solo per quel file. */
export function dizionario(radice = RADICE){
  const d = new Map(), doppi = [];
  const dir = path.join(radice, DIZIONARI);
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()){
    for (const [it, en] of Object.entries(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))){
      if (d.has(it) && d.get(it) !== en) doppi.push(`«${it}» ha due inglesi diversi (${f})`);
      d.set(it, en);
    }
  }
  return { d, doppi };
}
/**
 * Le toppe di testi/inglese/codice.txt: «@@ file», poi coppie «- com'è» «+ come diventa» (pezzi di una riga, senza
 * virgolette in più); «* com'è» al posto di «-» quando il pezzo compare più volte. → [{ file, da, a, tutti }]
 */
export function toppe(radice = RADICE){
  const out = []; let file = null, da = null, tutti = false;
  for (const r of fs.readFileSync(path.join(radice, DIZIONARI, 'codice.txt'), 'utf8').split('\n')){
    if (r.startsWith('@@ ')) file = r.slice(3).trim();
    else if (r.startsWith('- ') || r.startsWith('* ')){ da = r.slice(2); tutti = r[0] === '*'; }
    else if (r.startsWith('+ ') || r === '+'){ if (da == null || !file) throw new Error(`codice.txt: «+» senza «-»: ${r}`); out.push({ file, da, a: r.slice(2), tutti }); da = null; }
    else if (r.trim() && !r.startsWith('#')) throw new Error(`codice.txt: riga non capita: ${r}`);
  }
  return out;
}
/** Le parole che uniscono due valori e che da sole non sono un testo: `${a} e ${b}`, join(' e '), `${n} di ${tot}`. */
const UNIONI = { e: 'and', o: 'or', di: 'of', su: 'of' };
const unioni = (src) => src.replace(/\}((?:<\/\w+>)?) (e|o|di|su) (?=(?:<\w+[^<>]*>)?\$\{)/g, (m, tag, p) => `}${tag} ${UNIONI[p]} `)
  .replace(/\.join\(' (e|o) '\)/g, (m, p) => `.join(' ${UNIONI[p]} ')`);

/** «${n} punti»: una parola sola attaccata a un numero, che l'estrattore non prende per un testo. Solo nei modelli `…`
 *  e solo se dopo la parola il testo finisce o continua (mai una classe o un attributo: «} carte"» resta). */
const CONTATE = { punti: 'points', carte: 'cards', vite: 'lives', mani: 'hands', gettoni: 'chips', tessere: 'tiles', giochi: 'games', parole: 'words', passi: 'passes', coppie: 'pairs', stazioni: 'stations' };
const contate = (src) => src.replace(new RegExp(`\\} (${Object.keys(CONTATE).join('|')})(?=[\`<.,:]| ?\\$\\{)`, 'g'), (m, p) => `} ${CONTATE[p]}`);

const cerca = (d, testo, file) => d.get(`${testo} ⟦${file}⟧`) ?? d.get(testo);

/** Riscrive un sorgente: ogni unità con il suo inglese, anche quelle dentro le espressioni ${…} di un'altra. */
export function traduci(src, unita, trova){
  const ord = unita.slice().sort((a, b) => a.start - b.start || b.end - a.end);
  function pezzo(da, a, us){
    let out = '', qui = da;
    for (let i = 0; i < us.length; i++){
      const u = us[i];
      if (u.start < qui) continue;                       // già riscritta dentro quella che la contiene
      const en = trova(u);
      if (en == null || en === u.testo) continue;        // resta: quelle dentro le sue espressioni si guardano una per una
      const dentro = us.slice(i + 1).filter((x) => x.end <= u.end);
      out += src.slice(qui, u.start);
      out += en.split(/(\{\d+\})/).map((p) => {
        const m = /^\{(\d+)\}$/.exec(p);
        if (!m) return scriviCrudo(p, u.q === 'json' ? '"' : u.q === 'html' && u.espr.length ? 'html' : u.q);
        const e = u.espr[m[1] - 1];
        return pezzo(e.start, e.end, dentro.filter((x) => x.start >= e.start && x.end <= e.end));
      }).join('');
      qui = u.end;
    }
    return out + src.slice(qui, a);
  }
  return pezzo(0, src.length, ord);
}

const unitaDi = (src, file, modo) => (modo === 'json' ? estraiJs(src, { file, json: true }) : modo === 'html' ? estraiHtml(src, file) : estraiJs(src, { file })).unita;

/**
 * La copia in inglese, in memoria. → { file: Map percorso → testo, copie: [percorsi da copiare com'è], mancanti:
 * [{ file, riga, testo }], errori: [toppe che non combaciano, doppioni], server: [[italiano, inglese]] }
 */
export async function inglese(radice = RADICE){
  const { d, doppi } = dizionario(radice);
  const toppate = toppe(radice);
  const errori = [...doppi], mancanti = [], file = new Map(), copie = [], server = new Map(), usati = new Set();
  const modi = new Map(fileDaLeggere(radice).filter((x) => /^(apps\/hub|games|packages|services)\//.test(x.file)).map((x) => [x.file, x.modo]));
  for (const f of IN_PIU) modi.set(f, 'js');
  const perFile = new Map();
  for (const t of toppate){ if (!perFile.has(t.file)) perFile.set(t.file, []); perFile.get(t.file).push(t); }

  const tutti = [...FILE];
  const giro = (dir) => { for (const e of fs.readdirSync(path.join(radice, dir), { withFileTypes: true })){
    if (e.name === 'node_modules' || e.name === 'build' || e.name.startsWith('.')) continue;
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) giro(p); else tutti.push(p);
  } };
  CARTELLE.filter((c) => fs.existsSync(path.join(radice, c))).forEach(giro);

  for (const f of tutti){
    const modo = modi.get(f), mie = perFile.get(f);
    if (!modo && !mie){ copie.push(f); continue; }
    const originale = fs.readFileSync(path.join(radice, f), 'utf8');
    let src = originale;
    for (const t of mie || []){
      const n = src.split(t.da).length - 1;
      if (n === 0 || (n > 1 && !t.tutti)){ errori.push(`toppa di ${f}: ${n === 0 ? 'non c’è più' : `compare ${n} volte`} «${t.da.slice(0, 90)}»`); continue; }
      src = src.split(t.da).join(t.a);
    }
    perFile.delete(f);
    if (modo){
      const italiani = src === originale ? null : new Set(unitaDi(originale, f, modo).map((u) => u.testo));
      const unita = unitaDi(src, f, modo);
      for (const u of unita){
        const en = cerca(d, u.testo, f);
        if (en == null){ if (!italiani || italiani.has(u.testo)) mancanti.push({ file: f, riga: u.riga, testo: u.testo }); }
        else { usati.add(u.testo); if (DAL_SERVER.test(f)) server.set(u.testo, en); }
      }
      src = traduci(src, unita, (u) => cerca(d, u.testo, f));
      if (modo === 'js') src = contate(unioni(src));
    }
    file.set(f, src);
  }
  for (const f of perFile.keys()) errori.push(`toppa di un file che non c’è: ${f}`);
  const avanzi = [...d.keys()].filter((k) => !usati.has(k) && !/ ⟦[^⟧]+⟧$/.test(k));
  return { file, copie, mancanti, errori, server: [...server].filter(([a, b]) => a !== b), avanzi };
}

/** Scrive la copia in `verso` (di solito .inglese/) e restituisce il resoconto. */
export async function genera(verso = path.join(RADICE, '.inglese'), radice = RADICE){
  const r = await inglese(radice);
  fs.rmSync(verso, { recursive: true, force: true });
  const scrivi = (f, testo) => { const p = path.join(verso, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, testo); };
  for (const [f, testo] of r.file) scrivi(f, testo);
  for (const f of r.copie){ const p = path.join(verso, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.copyFileSync(path.join(radice, f), p); }
  // gli stili prendono i caratteri da node_modules con un percorso relativo
  if (fs.existsSync(path.join(radice, 'node_modules'))) fs.symlinkSync(path.join(radice, 'node_modules'), path.join(verso, 'node_modules'), 'junction');
  // le frasi del tavolo online: quelle con {1} diventano un modello
  scrivi('apps/hub/src/dal-server.js', `// scritto da tools/testi/inglese.mjs: le frasi che il tavolo online manda in italiano\nexport default ${JSON.stringify(r.server)};\n`);
  // l'informativa in inglese, scritta da noi (quella di Iubenda è solo in italiano)
  scrivi('apps/hub/src/privacy-inglese.js', fs.readFileSync(path.join(radice, DIZIONARI, 'privacy.js'), 'utf8'));
  return r;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)){
  const r = process.argv.includes('--genera') ? await genera() : await inglese();
  for (const m of r.mancanti) console.log(`${m.file}:${m.riga}  ${JSON.stringify(m.testo)}`);
  for (const e of r.errori) console.log(`✗ ${e}`);
  if (process.argv.includes('--avanzi')) for (const a of r.avanzi) console.log(`· non serve più: ${JSON.stringify(a)}`);
  console.log(`${r.file.size} file riscritti, ${r.copie.length} copiati, ${r.server.length} frasi del tavolo; senza inglese: ${r.mancanti.length}; errori: ${r.errori.length}; non usati: ${r.avanzi.length}`);
  if (r.mancanti.length || r.errori.length) process.exitCode = 1;
}
