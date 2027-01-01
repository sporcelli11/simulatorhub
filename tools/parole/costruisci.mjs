// Costruisce gli elenchi di parole di «Nomi, cose, città» (services/parole/dati/it.js e en.js) dai pacchetti con licenza libera e
// dagli elenchi scritti da noi (tools/parole/aggiunte/). Fonti, licenze e come si scaricano: services/parole/LEGGIMI.md.
// Uso: node tools/parole/costruisci.mjs <cartella-delle-fonti>
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { chiave, LETTERE } from '../../games/nomi-cose-citta/rules.js';

const F = resolve(process.argv[2] || '');
if (!process.argv[2]) throw new Error('Serve la cartella delle fonti: vedi services/parole/LEGGIMI.md');
const leggi = (p) => readFileSync(resolve(F, p), 'utf8');
const json = (p) => JSON.parse(leggi(p));
const nostre = (f) => readFileSync(new URL(`./aggiunte/${f}.txt`, import.meta.url), 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).flatMap((l) => l.split(',')).map((x) => x.trim()).filter(Boolean);

// ---------- WordNet 3.0 (inglese) e MultiWordNet (italiano), con gli stessi codici ----------
const WN = 'nltk/lib/nltk_data/corpora';
const figli = new Map(), inglese = new Map(), campo = new Map(), esempi = new Set();
for (const l of leggi(`${WN}/wordnet/data.noun`).split('\n')){
  if (!l || l.startsWith(' ')) continue;
  const f = l.split('|')[0].trim().split(/\s+/), id = f[0], n = parseInt(f[3], 16);
  campo.set(id, Number(f[1]));
  inglese.set(id, Array.from({ length: n }, (_, i) => f[4 + 2 * i].replaceAll('_', ' ')));
  const p = 5 + 2 * n;
  for (let i = 0; i < Number(f[p - 1]); i++){
    const [segno, sopra, tipo] = f.slice(p + 4 * i);
    if (tipo !== 'n' || (segno !== '@' && segno !== '@i')) continue;
    if (segno === '@i') esempi.add(id);               // un esemplare (Annibale, il Titanic), non un tipo di cosa
    if (!figli.has(sopra)) figli.set(sopra, []);
    figli.get(sopra).push(id);
  }
}
const italiano = new Map();
for (const l of leggi(`${WN}/omw/ita/wn-data-ita.tab`).split('\n')){
  const [id, tipo, parola] = l.split('\t');
  if (tipo !== 'ita:lemma' || !id.endsWith('-n') || /GAP!|PSEUDOGAP/.test(parola)) continue;
  const k = id.slice(0, 8);
  if (!italiano.has(k)) italiano.set(k, []);
  italiano.get(k).push(parola);
}
const TIPI = Object.freeze({ animale: 5, oggetto: 6, corpo: 8, cibo: 13, natura: 17, persona: 18, pianta: 20, sostanza: 27 });
const delCampo = (...c) => [...campo].filter(([id, x]) => c.includes(x) && !esempi.has(id)).map(([id]) => id);
function sotto(...radici){
  const visti = new Set(), coda = radici.slice();
  while (coda.length){ const x = coda.pop(); if (visti.has(x)) continue; if (!campo.has(x)) throw new Error(`manca ${x}`); visti.add(x); coda.push(...(figli.get(x) || [])); }
  return [...visti];
}
/** Il codice di un significato: la parola inglese e il campo. */
const codice = (parola, c, n = 0) => { const x = [...inglese].filter(([id, w]) => campo.get(id) === c && w[0] === parola).map(([id]) => id); if (!x[n]) throw new Error(`manca ${parola}`); return x[n]; };
const P = TIPI.persona;
const lavori = sotto(...['worker', 'skilled worker', 'professional', 'entertainer', 'athlete', 'artist', 'scientist', 'health professional', 'educator', 'merchant', 'communicator', 'official'].map((w) => codice(w, P)))
  .filter((id) => !esempi.has(id));
const frutti = sotto(codice('edible fruit', TIPI.cibo), codice('vegetable', TIPI.cibo), codice('edible nut', TIPI.cibo), codice('herb', TIPI.cibo));
const stoviglie = sotto(codice('tableware', TIPI.oggetto), codice('kitchen utensil', TIPI.oggetto));
const paroleDi = (lingua, ids) => ids.flatMap((id) => (lingua === 'it' ? italiano : inglese).get(id) || []);

// ---------- nomi di persona ----------
const { allLocales } = await import(resolve(F, 'faker-jsfaker/package/dist/index.js'));
const nomi = [...json('random-italian-names/package/src/nomi-italiani.json'),
  ...Object.values(allLocales).flatMap((l) => { const f = l.person?.first_name || {}; return [...(f.generic || []), ...(f.male || []), ...(f.female || [])]; }).filter((x) => typeof x === 'string')]
  .filter((x) => /^[\p{Script=Latin} '’.-]+$/u.test(x));

// ---------- città ----------
const mondo = createRequire(import.meta.url)(resolve(F, 'all-the-cities/package/index.js'));
const comuni = json('comuni-json/package/comuni.json').map((c) => c.nome);
// «Reggio nell'Emilia» si dice anche «Reggio», «Castellammare di Stabia» anche «Castellammare»
const brevi = comuni.map((c) => c.match(/^(\S{5,}) (?:di|del|della|dei|delle|dell'|nell'|in|sul|sulla|al|a|d'|degli) ?\S/i)?.[1]).filter(Boolean);
const bilingui = comuni.filter((c) => c.includes('/')).flatMap((c) => c.split('/'));
// uno stato o una regione non è una città, anche se qualche paese nel mondo si chiama così (in Italia c'è una frazione «Lombardia»)
const stati = new Set(nostre('stati').map(chiave));
const luoghi = { tutti: [...mondo.filter((c) => c.country === 'IT' || c.population >= 5000).map((c) => c.name).filter((x) => !stati.has(chiave(x))), ...comuni, ...brevi, ...bilingui, ...nostre('citta')],
  note: [...mondo.filter((c) => c.population >= 300000).map((c) => c.name), ...comuni, ...nostre('citta')] };

// ---------- gli elenchi ----------
/** Un elenco come si tiene: per ogni lettera del gioco le chiavi in ordine, tra barre: «|abaco|abate|». */
function scrivi(parole){
  const k = new Set(parole.map(chiave).filter((x) => x.length >= 2 && !/^\d/.test(x)));
  return Object.fromEntries(LETTERE.map((l) => { const s = [...k].filter((x) => x[0] === l.toLowerCase()).sort(); return [l.toLowerCase(), s.length ? `|${s.join('|')}|` : '|']; }));
}
const lunghe = (x) => x.filter((w) => chiave(w).length > 2 || /^[a-zà-ù]+$/.test(w));   // «BA», «BO»: sigle
function lingua(l){
  const it = l === 'it', n = (f) => (it ? nostre(f) : []);
  const w = (ids) => lunghe(paroleDi(l, ids));
  const animali = [...w(delCampo(TIPI.animale)), ...n('animali')];
  const frutta = [...w(frutti), ...n('frutta')];
  const cibi = [...w(delCampo(TIPI.cibo)), ...frutta, ...n('cibi')];
  const tavola = [...cibi, ...w(stoviglie), ...n('tavola')];
  const mestieri = [...w(lavori), ...n('mestieri')];
  // «gatto» nei dizionari è anche un attrezzo: tra le cose non passa per questo (le nostre, come la gru, restano)
  const bestie = new Set([...animali, ...n('mestieri')].map(chiave));
  const cose = [...w(delCampo(TIPI.oggetto, TIPI.natura, TIPI.sostanza, TIPI.pianta)).filter((x) => !bestie.has(chiave(x))), ...tavola, ...n('cose')];
  const resto = [...w([...campo.keys()].filter((id) => !esempi.has(id))), ...n('stati')];
  // le persone e gli animali non sono cose: restano fuori dai nomi comuni che valgono tra le cose
  const vivi = new Set([...w(delCampo(TIPI.persona, TIPI.animale)), ...animali, ...mestieri].map(chiave)), sicure = new Set(cose.map(chiave));
  const astratte = resto.filter((x) => !vivi.has(chiave(x)) && !sicure.has(chiave(x)));
  return { animali, frutta, cibi: cibi, tavola: [...w(stoviglie), ...n('tavola')], mestieri, cose: cose.filter(((c) => (x) => !c.has(chiave(x)))(new Set(cibi.map(chiave)))), astratte, vivi: resto.filter((x) => vivi.has(chiave(x))) };
}
const elenchi = { it: lingua('it'), en: lingua('en'), luoghi: { nomi, citta: luoghi.tutti, note: luoghi.note } };
// il file «comune» vale per tutte le lingue; le città del mondo in inglese sono già nei nomi di GeoNames
elenchi.luoghi.citta = [...elenchi.luoghi.citta, ...paroleDi('it', sotto(codice('city', 15))), ...paroleDi('en', sotto(codice('city', 15)))].filter((x) => x.length > 2);
const testa = '// Scritto da tools/parole/costruisci.mjs: non si cambia a mano. Fonti e licenze in services/parole/LEGGIMI.md.\n';
for (const [nome, x] of Object.entries(elenchi)){
  const dati = Object.fromEntries(Object.entries(x).map(([c, p]) => [c, scrivi(p)]));
  writeFileSync(new URL(`../../services/parole/dati/${nome === 'luoghi' ? 'comune' : nome}.js`, import.meta.url), `${testa}export default ${JSON.stringify(dati, null, 1)};\n`);
  console.log(nome, Object.entries(dati).map(([c, s]) => `${c} ${Object.values(s).reduce((a, y) => a + y.split('|').length - 2, 0)}`).join(' · '));
}
