// Testi dell'app · prove di tools/testi (npm run testi:estrai, npm run testi:applica).
// Lavorano su una copia temporanea dei sorgenti: qui non si cambia nessun testo dell'app.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { estrai, estraiJs, fileDaLeggere, giudica, impronta, leggiCsv, scriviCsv, scriviCrudo, scriviTesti, tokenizza } from '../../tools/testi/lib.mjs';
import { applica } from '../../tools/testi/applica.mjs';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let dati, copia;

/** Una copia dei soli file che lo strumento legge, in una cartella temporanea. */
function copiaSorgenti(){
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desco-testi-'));
  for (const { file } of fileDaLeggere(RADICE)){
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.copyFileSync(path.join(RADICE, file), path.join(dir, file));
  }
  return dir;
}
const impronte = (dir) => Object.fromEntries(fileDaLeggere(dir).map(({ file }) => [file, createHash('sha1').update(fs.readFileSync(path.join(dir, file))).digest('hex')]));
const cambiati = (prima, dir) => { const dopo = impronte(dir); return Object.keys(prima).filter((f) => prima[f] !== dopo[f]); };
const riga = (r, testo, sez = '') => { const g = [...r.gruppi.values()].find((x) => x.testo === testo && x.sezione.startsWith(sez)); assert.ok(g, `manca «${testo}»`); return g; };
const csv = (dir, righe) => { const f = path.join(dir, 'mio.csv'); fs.writeFileSync(f, scriviCsv(righe)); return f; };
const conNuovo = (g, nuovo) => ({ id: g.id, dove: g.dove, tipo: g.tipo, testo: g.testo, nuovo, note: g.note });

before(() => { dati = estrai(RADICE); copia = copiaSorgenti(); scriviTesti({ radice: copia, uscita: path.join(copia, 'testi') }); });
after(() => { fs.rmSync(copia, { recursive: true, force: true }); });

test('estrazione: trova i testi noti di menu, regole, opzioni ed errori del tavolo', () => {
  const testi = new Set([...dati.gruppi.values()].map((g) => g.testo));
  for (const t of ['Tutti i giochi', 'Il tuo tavolo da gioco.', 'Indietro', 'Hai già il tuo posto.', 'Scrivi il tuo nome.', 'Nonna Ada']) assert.ok(testi.has(t), `manca «${t}»`);
  // una regola di games/guide.js e la sua sezione
  const regola = riga(dati, 'Rispondere al seme non è obbligatorio: ognuno gioca la carta che vuole.');
  assert.equal(regola.sezione, '30-regole-briscola');
  assert.equal(regola.tipo, 'regola da ricordare');
  // label, names e help di una option di rules.js
  assert.equal(riga(dati, 'Quante smazzate?', '10-gioco-briscola').tipo, 'opzione (domanda)');
  assert.equal(riga(dati, 'Al meglio di 3', '10-gioco-briscola').tipo, 'opzione (scelta)');
  assert.match(riga(dati, 'In tre si gioca con 39 carte, così tutti ne hanno lo stesso numero. Qui scegli quale due togliere dal mazzo.').tipo, /spiegazione/);
  // un messaggio di RuleError e un errore di table.js
  assert.equal(riga(dati, 'Non è il tuo turno.', '10-gioco-briscola').tipo, 'errore');
  assert.equal(riga(dati, 'Hai già il tuo posto.', '90-').tipo, 'errore');
  // catalogo, pagina HTML, voce per il lettore di schermo, app Android
  assert.equal(riga(dati, 'Ognuno ha 3 carte in mano. La briscola batte tutti gli altri semi.').tipo, 'frase del gioco');
  assert.equal(riga(dati, 'Per giocare devi attivare JavaScript nel browser.').occ[0].file, 'apps/hub/index.html');
  assert.equal(riga(dati, 'Carte prese', '10-gioco-briscola').tipo, 'voce per lettore di schermo');
  assert.ok(riga(dati, 'Collega la TV', '50-'));
});

test('estrazione: ogni gioco di games/ ha il suo file di gioco e di regole, senza elenchi fissi', () => {
  const sezioni = new Set([...dati.gruppi.values()].map((g) => g.sezione));
  for (const g of fs.readdirSync(path.join(RADICE, 'games'), { withFileTypes: true }).filter((e) => e.isDirectory() && fs.existsSync(path.join(RADICE, 'games', e.name, 'rules.js')))){
    assert.ok(sezioni.has(`10-gioco-${g.name}`), `manca 10-gioco-${g.name}`);
  }
  assert.ok(sezioni.has('30-regole-briscola') && sezioni.has('30-regole-tombola'));
});

test('estrazione: un gioco nuovo si trova da solo', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desco-testi-nuovo-'));
  try {
    fs.mkdirSync(path.join(dir, 'games/asso-pigliatutto'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'games/asso-pigliatutto/rules.js'), "export default { id: 'asso-pigliatutto', name: 'Asso pigliatutto', options: { fine: { label: 'Si arriva a?', names: { 11: '11 punti' }, help: 'Chi arriva a 11 vince.' } } };\n");
    fs.writeFileSync(path.join(dir, 'games/asso-pigliatutto/ui.js'), "export const t = (n) => `<p class=\"ap-nota ${n ? 'sì' : 'no'}\" aria-label=\"Carte in tavola: ${n}\">Tocca a <b>${n}</b></p>`;\n");
    fs.writeFileSync(path.join(dir, 'games/asso-pigliatutto/domande.js'), "export const DOMANDE = [{ domanda: 'Quanto vale l’asso?', risposte: ['Prende tutto', 'Vale 11'] }];\n");
    const r = scriviTesti({ radice: dir, uscita: path.join(dir, 'testi') });
    const righe = leggiCsv(fs.readFileSync(path.join(dir, 'testi/10-gioco-asso-pigliatutto.csv'), 'utf8'));
    const testi = righe.map((x) => x.testo);
    for (const t of ['Asso pigliatutto', 'Si arriva a?', '11 punti', 'Chi arriva a 11 vince.', 'Carte in tavola: {1}', 'Tocca a <b>{1}</b>', 'Quanto vale l’asso?', 'Prende tutto', 'Vale 11']) assert.ok(testi.includes(t), `manca «${t}» in ${testi.join(' | ')}`);
    assert.ok(!testi.some((t) => /ap-nota|^sì$|^no$/.test(t)), 'le classi non sono testi');
    assert.match(righe.find((x) => x.testo === 'Carte in tavola: {1}').note, /\{1\} = n/);
    assert.match(fs.readFileSync(path.join(dir, 'testi/LEGGIMI.md'), 'utf8'), /10-gioco-asso-pigliatutto\.csv/);
    assert.equal(r.totale, righe.length);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('estrazione: niente selettori, classi, percorsi, chiavi o codici', () => {
  for (const g of dati.gruppi.values()){
    const t = g.testo;
    assert.ok(!/^[.#[][\w-]/.test(t), `selettore: ${t}`);
    assert.ok(!/class=|data-[\w-]+=|querySelector|^https?:|^\.{0,2}\/|^#\//.test(t), `codice: ${t}`);
    assert.ok(!/^[a-z]+(-[a-z0-9]+)+$/.test(t), `nome di classe: ${t}`);
    assert.ok(!/^desco\.|^tavolata[.:-]/.test(t), `chiave salvata: ${t}`);
    assert.ok(/\p{L}{2}/u.test(t), `senza parole: ${t}`);
  }
  const testi = new Set([...dati.gruppi.values()].map((g) => g.testo));
  for (const no of ['dialogo foglio', 'pedina avatar', '.caselle input', 'gioca', 'ferma', 'spareggio', 'B1', 'dorso', 'click', 'desco.conferma']) assert.ok(!testi.has(no), `«${no}» non è un testo`);
  // le parolacce del filtro dei nomi non si vedono: non devono uscire
  assert.ok(![...testi].some((t) => /^(merda|stronzo)$/i.test(t)));
});

test('estrazione: i pezzi di un template diventano segnaposto numerati, con la nota che dice che cosa sono', () => {
  const r = estraiJs('export const f = (nome, n) => `<p class="x ${n ? \'a\' : \'b\'}" title="Posto di ${nome}">${icona(\'x\')} Tocca a ${esc(nome)}: ${n} carte</p>`;', { file: 'x.js' });
  assert.deepEqual(r.unita.map((u) => u.testo), ['Posto di {1}', 'Tocca a {1}: {2} carte']);
  assert.deepEqual(r.unita[1].espr.map((e) => e.codice), ['esc(nome)', 'n']);
  assert.equal(r.unita[0].attr, 'title');
  const g = [...dati.gruppi.values()].find((x) => /\{1\}/.test(x.testo));
  assert.match(g.note, /^Lascia \{1\}/);
});

test('estrazione: il tokenizer separa testo, attributi che si leggono e il resto', () => {
  const E = '';
  const r = tokenizza(`<a class="b ${E}" href="#/x" aria-label="Apri ${E}">Entra<span class="solo-voce">nel tavolo</span></a><script>var a = "No";</script>`);
  assert.deepEqual(r.unita.map((u) => [u.tipo, u.b - u.a]), [['attr', 6], ['testo', 5], ['testo', 10]]);
  assert.deepEqual([...r.ctx.values()], ['salta', 'testo']);
  assert.equal(r.unita[2].tag.cls, 'solo-voce');
});

test('estrazione: il giudizio sulle stringhe sole', () => {
  for (const si of ['Tutti i giochi', 'Indietro', 'Non è il tuo turno.', 'carte prese', 'da 2 a 6', 'Scrivi un’email, come nome@esempio.it.']) assert.equal(giudica(si), 'si', si);
  for (const no of ['gioca', 'bt-posto turno', '.caselle input', '#/gioca', 'desco.conferma', 'translate(0px, 4px)', 'M0 0L10 10Z', 'text/plain; charset=utf-8', 'Enter', 'ArrowLeft', 'it-IT', '(pointer: coarse)']) assert.equal(giudica(no), 'no', no);
  assert.equal(giudica('carte', { chiaveTesto: true }), 'si');
});

test('id: sezione più impronta del testo, uno per riga, senza numeri di riga', () => {
  const visti = new Set();
  for (const g of dati.gruppi.values()){
    assert.equal(g.id, `${g.sezione}#${impronta(g.testo)}`);
    assert.match(g.id, /^\d\d-[\w-]+#[0-9a-f]{8}$/);
    assert.ok(!visti.has(g.id)); visti.add(g.id);
    assert.ok(g.occ.every((o) => o.testo === g.testo));
  }
  assert.deepEqual(dati.avvisi, []);
});

test('CSV: BOM, virgolette, a capo, e lettura anche con il punto e virgola di Excel', () => {
  const righe = [{ id: 'a#1', dove: 'x', tipo: 'frase', testo: 'Uno, "due"\ne tre', nuovo: '', note: 'n; m' }, { id: 'b#2', dove: 'y', tipo: 'titolo', testo: ' spazi ', nuovo: 'è così', note: '' }];
  const s = scriviCsv(righe);
  assert.ok(s.startsWith('﻿id,dove,tipo,testo,nuovo,note\n'));
  assert.deepEqual(leggiCsv(s), righe);
  assert.deepEqual(leggiCsv('id;dove;tipo;testo;nuovo;note\r\na#1;x;frase;"Uno; ""due""";Tre, quattro;\r\n'), [{ id: 'a#1', dove: 'x', tipo: 'frase', testo: 'Uno; "due"', nuovo: 'Tre, quattro', note: '' }]);
});

test('cartella testi/: un CSV per sezione, tutti.csv, LEGGIMI con l’indice; rifarla non cambia niente', () => {
  const dir = path.join(copia, 'testi');
  const nomi = fs.readdirSync(dir);
  for (const f of ['01-inizio-e-menu.csv', '02-tavolo-prima-del-via.csv', '03-partita.csv', '10-gioco-briscola.csv', '30-regole-briscola.csv', '90-errori-del-tavolo.csv', 'tutti.csv', 'LEGGIMI.md']) assert.ok(nomi.includes(f), `manca ${f}`);
  const tutti = leggiCsv(fs.readFileSync(path.join(dir, 'tutti.csv'), 'utf8'));
  assert.equal(tutti.length, dati.gruppi.size);
  assert.ok(tutti.every((r) => r.nuovo === ''));
  const somma = nomi.filter((f) => /^\d\d-.*\.csv$/.test(f)).reduce((n, f) => n + leggiCsv(fs.readFileSync(path.join(dir, f), 'utf8')).length, 0);
  assert.equal(somma, tutti.length);
  const leggimi = fs.readFileSync(path.join(dir, 'LEGGIMI.md'), 'utf8');
  assert.match(leggimi, new RegExp(`\\*\\*${tutti.length} testi\\*\\*`));
  assert.match(leggimi, /10-gioco-briscola\.csv/);
  const prima = Object.fromEntries(nomi.map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
  scriviTesti({ radice: copia, uscita: dir });
  for (const f of fs.readdirSync(dir)) assert.equal(fs.readFileSync(path.join(dir, f), 'utf8'), prima[f], f);
});

test('andata e ritorno: riscrivere ogni testo uguale a sé stesso ridà gli stessi caratteri del sorgente', () => {
  const sorgenti = new Map();
  for (const u of dati.unita){
    if (!sorgenti.has(u.file)) sorgenti.set(u.file, fs.readFileSync(path.join(RADICE, u.file), 'utf8'));
    const src = sorgenti.get(u.file);
    let con = '';
    for (const p of u.testo.split(/(\{\d+\})/)){ const m = /^\{(\d+)\}$/.exec(p); con += m ? src.slice(u.espr[m[1] - 1].start, u.espr[m[1] - 1].end) : scriviCrudo(p, u.q); }
    assert.equal(con, src.slice(u.start, u.end), `${u.file}:${u.riga}`);
  }
});

test('applica: i CSV senza modifiche non cambiano nessun file', () => {
  const prima = impronte(copia);
  const r = applica({ radice: copia });
  assert.equal(r.applicati.length, 0);
  assert.equal(r.saltati.length, 0);
  assert.deepEqual(cambiati(prima, copia), []);
  // anche «nuovo» uguale a «testo» non è una modifica
  const g = riga(dati, 'Tutti i giochi', '01-');
  const r2 = applica({ radice: copia, files: [csv(copia, [conNuovo(g, g.testo)])] });
  assert.equal(r2.uguali, 1);
  assert.deepEqual(cambiati(prima, copia), []);
});

test('applica --prova: elenca e non scrive', () => {
  const prima = impronte(copia);
  const r = applica({ radice: copia, files: [csv(copia, [conNuovo(riga(dati, 'Il tuo tavolo da gioco.'), 'Il tavolo è tuo.')])], prova: true });
  assert.equal(r.applicati.length, 1);
  assert.equal(r.cambi[0].file, 'apps/hub/src/menu.js');
  assert.deepEqual(cambiati(prima, copia), []);
});

test('applica: una modifica cambia solo quella stringa, e il file resta JavaScript valido', () => {
  const dir = copiaSorgenti();
  try {
    scriviTesti({ radice: dir, uscita: path.join(dir, 'testi') });
    const prima = impronte(dir);
    const f = 'apps/hub/src/menu.js';
    const vecchio = fs.readFileSync(path.join(dir, f), 'utf8');
    const r = applica({ radice: dir, files: [csv(dir, [conNuovo(riga(dati, 'Il tuo tavolo da gioco.'), "L'osteria `di` casa, \\ con 'amici'.")])] });
    assert.equal(r.applicati.length, 1);
    assert.deepEqual(cambiati(prima, dir), [f]);
    const nuovo = fs.readFileSync(path.join(dir, f), 'utf8');
    parseAst(nuovo);
    // tolta la stringa cambiata, il resto del file è identico carattere per carattere
    const o = riga(dati, 'Il tuo tavolo da gioco.').occ[0];
    const a = o.start, coda = vecchio.length - o.end;
    assert.equal(vecchio.slice(o.start, o.end), 'Il tuo tavolo da gioco.');
    assert.equal(nuovo.slice(0, a), vecchio.slice(0, a));
    assert.equal(nuovo.slice(nuovo.length - coda), vecchio.slice(vecchio.length - coda));
    // l'apostrofo dritto dopo una lettera diventa tipografico; il resto è scritto con gli escape giusti
    assert.equal(nuovo.slice(a, nuovo.length - coda), String.raw`L’osteria ` + '`di`' + String.raw` casa, \\ con \'amici\'.`);
    assert.ok(r.note.some((n) => /apostrofo/.test(n)));
    // i CSV sono rigenerati: la riga di prima non c'è più
    const righe = leggiCsv(fs.readFileSync(path.join(dir, 'testi/01-inizio-e-menu.csv'), 'utf8'));
    assert.ok(!righe.some((x) => x.testo === 'Il tuo tavolo da gioco.'));
    // e con un testo normale la riga nuova ha «testo» aggiornato e «nuovo» vuota
    const g2 = [...estrai(dir).gruppi.values()].find((x) => x.sezione === '01-inizio-e-menu' && x.testo === 'Hai un codice?');
    applica({ radice: dir, files: [csv(dir, [conNuovo(g2, 'Hai già un codice?')])] });
    const dopo = leggiCsv(fs.readFileSync(path.join(dir, 'testi/01-inizio-e-menu.csv'), 'utf8'));
    assert.equal(dopo.find((x) => x.testo === 'Hai già un codice?').nuovo, '');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('applica: segnaposto spostati sì; nei template, negli attributi, nelle regole e nelle frasi usate come chiave', () => {
  const dir = copiaSorgenti();
  try {
    scriviTesti({ radice: dir, uscita: path.join(dir, 'testi') });
    const prima = impronte(dir);
    const r = applica({ radice: dir, files: [csv(dir, [
      conNuovo(riga(dati, '{1} carte nel mazzo', '10-gioco-briscola'), 'Nel mazzo: {1} carte'),
      conNuovo(riga(dati, 'Tutte le regole di {1}'), 'Le "regole" di {1} per intero'),
      conNuovo(riga(dati, 'Rispondere al seme non è obbligatorio: ognuno gioca la carta che vuole.'), 'Gioca la carta che vuoi.'),
      conNuovo(riga(dati, 'Per chiudere serve almeno un burraco.', '10-gioco-burraco'), 'Senza burraco non chiudi.'),
      conNuovo(riga(dati, 'Per giocare devi attivare JavaScript nel browser.'), 'Attiva JavaScript per giocare.'),
    ])] });
    assert.equal(r.saltati.length, 0, JSON.stringify(r.saltati));
    assert.equal(r.applicati.length, 5);
    assert.deepEqual(cambiati(prima, dir).sort(), ['apps/hub/index.html', 'apps/hub/src/menu.js', 'games/briscola/ui.js', 'games/burraco/rules.js', 'games/burraco/ui.js', 'games/guide.js']);
    for (const f of cambiati(prima, dir).filter((x) => x.endsWith('.js'))) parseAst(fs.readFileSync(path.join(dir, f), 'utf8'));
    assert.ok(fs.readFileSync(path.join(dir, 'games/briscola/ui.js'), 'utf8').includes('`Nel mazzo: ${v.stockCount} carte`'));
    assert.ok(fs.readFileSync(path.join(dir, 'apps/hub/src/menu.js'), 'utf8').includes('aria-label="Le &quot;regole&quot; di ${g.name} per intero"'));
    // la frase del motore e la stessa frase usata come chiave nell'interfaccia cambiano insieme
    assert.ok(fs.readFileSync(path.join(dir, 'games/burraco/ui.js'), 'utf8').includes("'Senza burraco non chiudi.':"));
    assert.ok(fs.readFileSync(path.join(dir, 'apps/hub/index.html'), 'utf8').includes('<noscript>Attiva JavaScript per giocare.</noscript>'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('applica: rifiuta segnaposto mancanti o in più, segni cambiati, id non trovati, testi cambiati nel frattempo', () => {
  const dir = copiaSorgenti();
  try {
    const testi = path.join(dir, 'testi');
    scriviTesti({ radice: dir, uscita: testi });
    const prima = impronte(dir);
    const conDue = [...dati.gruppi.values()].find((g) => /\{2\}/.test(g.testo) && !/</.test(g.testo));
    const conSegni = [...dati.gruppi.values()].find((g) => /<b>/.test(g.testo));
    const cambiato = riga(dati, 'Hai già il tuo posto.', '90-');
    const r = applica({ radice: dir, testi, files: [csv(dir, [
      conNuovo(riga(dati, 'Gioca a {1}'), 'Gioca'),
      conNuovo(conDue, `${conDue.testo} {9}`),
      conNuovo(riga(dati, 'Posto {1}', '03-'), 'Posto {1} e {1}'),
      conNuovo(conSegni, conSegni.testo.replace(/<\/?b>/g, '')),
      { id: '03-partita#00000000', dove: '', tipo: '', testo: 'Mai esistito', nuovo: 'Boh', note: '' },
      { ...conNuovo(cambiato, 'Sei già seduto.'), testo: 'Hai già un posto.' },
      { id: `90-errori-del-tavolo#${impronta('Un testo di ieri.')}`, dove: '', tipo: '', testo: 'Un testo di ieri.', nuovo: 'Uno di oggi.', note: '' },
      conNuovo(riga(dati, 'Indietro', '01-'), '   '),
    ])] });
    assert.equal(r.applicati.length, 0);
    const motivi = r.saltati.map((s) => s.motivo);
    assert.equal(motivi.length, 7);
    assert.match(motivi[0], /segnaposto mancanti: \{1\}/);
    assert.match(motivi[1], /in più: \{9\}/);
    assert.match(motivi[2], /ripetuti: \{1\}/);
    assert.match(motivi[3], /segni fra < e >/);
    assert.match(motivi[4], /id o la colonna testo/);
    assert.match(motivi[5], /colonna (id o la colonna )?testo/);
    assert.match(motivi[6], /cambiato nel frattempo/);
    assert.deepEqual(cambiati(prima, dir), []);
    // i testi nuovi rifiutati non si perdono: restano nella colonna «nuovo» o in 99-non-trovati.csv
    const tutti = leggiCsv(fs.readFileSync(path.join(testi, 'tutti.csv'), 'utf8'));
    assert.ok(tutti.filter((x) => x.testo === 'Gioca a {1}').some((x) => x.nuovo === 'Gioca'), 'il testo nuovo resta nella sua riga');
    assert.ok(leggiCsv(fs.readFileSync(path.join(testi, '99-non-trovati.csv'), 'utf8')).some((x) => x.nuovo === 'Uno di oggi.'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('estrai di nuovo: i testi nuovi già scritti restano; due testi diversi per la stessa riga si rifiutano', () => {
  const dir = copiaSorgenti();
  try {
    const testi = path.join(dir, 'testi');
    scriviTesti({ radice: dir, uscita: testi });
    const f = path.join(testi, '01-inizio-e-menu.csv');
    const righe = leggiCsv(fs.readFileSync(f, 'utf8'));
    righe.find((x) => x.testo === 'Tutti i giochi').nuovo = 'Ogni gioco';
    fs.writeFileSync(f, scriviCsv(righe));
    scriviTesti({ radice: dir, uscita: testi });
    assert.equal(leggiCsv(fs.readFileSync(f, 'utf8')).find((x) => x.testo === 'Tutti i giochi').nuovo, 'Ogni gioco');
    const tutti = leggiCsv(fs.readFileSync(path.join(testi, 'tutti.csv'), 'utf8'));
    assert.equal(tutti.find((x) => x.testo === 'Tutti i giochi' && x.id.startsWith('01-')).nuovo, 'Ogni gioco');
    // stesso id, due testi nuovi diversi in due file
    tutti.find((x) => x.testo === 'Tutti i giochi' && x.id.startsWith('01-')).nuovo = 'I giochi';
    fs.writeFileSync(path.join(testi, 'tutti.csv'), scriviCsv(tutti));
    const prima = impronte(dir);
    const r = applica({ radice: dir, testi });
    assert.equal(r.applicati.length, 0);
    assert.match(r.saltati[0].motivo, /due testi nuovi diversi/);
    assert.deepEqual(cambiati(prima, dir), []);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
