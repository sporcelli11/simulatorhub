// I documenti che descrivono i testi e i punteggi dicono quello che c'è nel codice: docs/gaming-hub/redesign/12-testi.md
// (registro delle scritte) e docs/gaming-hub/leghe/01-progetto.md §3 (formati di punteggio). Un documento che cita una
// scritta come presente in un file, o una regola da ricordare, deve trovarla lì com'è oggi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { GUIDE } from '../../games/guide.js';
import { piazzamenti, puntiPartita } from '../../packages/leghe/src/punti.js';

const radice = new URL('../../', import.meta.url);
const leggi = (percorso) => readFileSync(new URL(percorso, radice), 'utf8');
const virgolettati = (t) => [...t.matchAll(/«([^»]+)»/g)].map((m) => m[1]);
const doc12 = leggi('docs/gaming-hub/redesign/12-testi.md');

test('12-testi.md: le scritte che il documento dice ancora presenti in un file ci sono davvero', () => {
  const paragrafi = doc12.split(/\n\s*\n/).filter((p) => !p.trimStart().startsWith('|'));
  const frasi = paragrafi.flatMap((p) => p.replace(/\n/g, ' ').split(/(?<=\.)\s+(?=[A-Z*`])/));
  for (const f of frasi.filter((x) => /\brest(a|ano)\b/.test(x))){
    const file = [...f.matchAll(/`([^`]+\.js)`/g)].map((m) => m[1]).filter((p) => existsSync(new URL(p, radice)));
    for (const p of file) for (const q of virgolettati(f)){
      assert.ok(leggi(p).includes(q), `12-testi.md dice che in ${p} resta «${q}», ma non c'è`);
    }
  }
});

test('12-testi.md: il registro del secondo giro ha la riga del Burraco con le scritte di oggi', () => {
  const riga = doc12.split('\n').find((r) => r.startsWith('| `games/burraco/ui.js` |'));
  assert.ok(riga, 'riga di games/burraco/ui.js nella tabella del §5');
  const ui = leggi('games/burraco/ui.js');
  const scritte = virgolettati(riga);
  // le scritte cambiate all'unione ci sono tutte; la riga può dirne altre, purché siano in ui.js
  for (const q of ['Servono almeno 3 carte', 'Né scala né tris', 'Stai guardando la partita', 'Non scartare la carta presa']) assert.ok(scritte.includes(q), `la riga cita «${q}»`);
  // «Guardi la partita» dal 06/12/2026 è una sola, comune a tutti i giochi (GUARDI in apps/hub/src/frasi.js, con
  // l'icona dell'occhio: 14 §2); il Burraco la usa
  const comuni = { 'Stai guardando la partita': () => leggi('apps/hub/src/frasi.js').includes('>Stai guardando la partita</span>') && /momento\(GUARDI\b/.test(ui) };
  for (const q of scritte) assert.ok(ui.includes(`'${q}'`) || comuni[q]?.(), `«${q}» in games/burraco/ui.js`);
  for (const vecchia of ['Servono tre carte', 'Non è un gioco', 'Stai guardando la partita.']) assert.ok(!ui.includes(`'${vecchia}'`), vecchia);
});

// CLAUDE.md: le regole seguono la tradizione. Se testo e motore non tornano, si guarda la fonte: si corregge il testo
// o il motore. Il documento non deve dire che i motori non si toccano mai.
test('12-testi.md, §7: il terzo giro non ha toccato i motori, ma non ne fa una regola', () => {
  const s7 = doc12.slice(doc12.indexOf('## 7.'));
  const intro = s7.split(/\n\s*\n/)[1].replace(/\n/g, ' ');
  assert.doesNotMatch(doc12, /motori non si toccano/i, 'nessuna regola «i motori non si toccano»');
  assert.match(intro, /In questo giro i motori non sono stati toccati/);
  assert.match(intro, /se un motore si allontana dalle fonti, si corregge il motore/);
  assert.match(s7, /Dubbi rimasti/);
});

test('12-testi.md: ogni «Da ricordare» citato è la regola da ricordare di oggi in games/guide.js', () => {
  const chiavi = Object.values(GUIDE).map((g) => g.chiave.toLowerCase());
  const citate = virgolettati(doc12).filter((q) => q.startsWith('Da ricordare: ')).map((q) => q.slice('Da ricordare: '.length));
  assert.ok(citate.length >= 1);
  for (const c of citate) assert.ok(chiavi.includes(c.toLowerCase()), `«${c}» non è più una regola da ricordare`);
});

test('leghe, formato Vittorie: 3 a ogni posto della parte che vince (compagni compresi), 1 ai primi pari; il progetto lo dice', () => {
  // in 4 a coppie: vince la coppia 0 (posti 0 e 2) → 3 punti a tutti e due i compagni
  const coppie = piazzamenti({ points: [70, 50], winners: [0] }, 4);
  assert.deepEqual(coppie.posti.map((r) => puntiPartita(r, coppie.lati)), [3, 0, 3, 0]);
  // in 3, due primi pari: 1 a testa
  const pari = piazzamenti({ points: [50, 50, 20], winners: [], draw: true }, 3);
  assert.deepEqual(pari.posti.map((r) => puntiPartita(r, pari.lati)), [1, 1, 0]);
  const riga = leggi('docs/gaming-hub/leghe/01-progetto.md').split('\n').find((r) => r.startsWith('| Vittorie'));
  assert.ok(riga, 'riga del formato Vittorie nella tabella del §3');
  assert.ok(!/da solo/.test(riga), `«da solo» si legge «senza compagno»: ${riga}`);
  assert.match(riga, /3 a chi vince \(nei giochi a coppie, a tutti e due i compagni\)/);
  assert.match(riga, /1 a testa a chi finisce pari al primo posto/);
});
