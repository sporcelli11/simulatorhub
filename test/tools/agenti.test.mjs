// Bacheca degli agenti (docs/agenti/, tools/agenti/): ogni messaggio ha l'intestazione giusta, la bacheca generata è
// aggiornata, e le funzioni che la compongono fanno quello che dicono (segnalazioni in testa, sovrapposizioni).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tutti, difetti, bacheca, sezioni, sovrapposizioni, leggiTesto, scriviTesto, oraItaliana, slug, CARTELLA, TIPI, STATI, AREE } from '../../tools/agenti/lib.mjs';
import { pagina } from '../../tools/agenti/pagina.mjs';

const m = (x) => ({ id: '20261210-1200-a-prova', titolo: 'Prova', agente: 'a', data: '2026-12-10 12:00', area: ['gioco'], tipo: 'aggiornamento', stato: 'completato',
  priorita: 'normale', per: 'tutti', corpo: 'Una descrizione abbastanza lunga.', file: 'docs/agenti/messaggi/2026-12/20261210-1200-a-prova.md', ...x });

test('bacheca: ogni messaggio del repository ha i campi giusti e un id suo', () => {
  const msg = tutti(), ids = new Set(msg.map((x) => x.id));
  assert.ok(msg.length >= 1, 'c’è almeno un messaggio');
  assert.equal(ids.size, msg.length, 'nessun id doppio');
  for (const x of msg) assert.deepEqual(difetti(x, ids), [], x.file);
});

test('bacheca: BACHECA.md è quella generata dai messaggi (npm run agenti:bacheca)', () => {
  const p = join(CARTELLA, 'BACHECA.md');
  assert.ok(existsSync(p));
  assert.equal(readFileSync(p, 'utf8'), bacheca(tutti()), 'bacheca vecchia: npm run agenti:bacheca');
  assert.ok(existsSync(join(CARTELLA, 'LEGGIMI.md')));
});

test('bacheca: un messaggio si scrive e si rilegge uguale; i difetti si dicono', () => {
  const x = m({});
  const { file, corpo, ...campi } = x;
  const letto = leggiTesto(scriviTesto(campi, corpo));
  assert.deepEqual(letto.campi.area, ['gioco']);
  assert.equal(letto.campi.titolo, 'Prova');
  assert.equal(letto.corpo, corpo);
  assert.deepEqual(difetti(x), []);
  assert.match(difetti(m({ tipo: 'boh' })).join(), /tipo/);
  assert.match(difetti(m({ stato: 'finito' })).join(), /stato/);
  assert.match(difetti(m({ area: ['cucina'] })).join(), /area/);
  assert.match(difetti(m({ data: '10/12/2026' })).join(), /data/);
  assert.match(difetti(m({ tipo: 'risposta' })).join(), /risponde-a/);
  assert.match(difetti(m({ 'risponde-a': 'non-esiste' }), new Set(['altro'])).join(), /non c’è/);
  assert.match(difetti(m({ corpo: 'la chiave: password = abcdefgh12345' })).join(), /segreto/);
  assert.match(difetti({ rotto: true }).join(), /intestazione/);
  assert.equal(slug('Scopa in quattro: è stretta!'), 'scopa-in-quattro-e-stretta');
  assert.match(oraItaliana(new Date('2026-12-10T11:05:00Z')).data, /^2026-12-10 12:05$/);
  assert.ok(TIPI.includes('presa') && STATI.includes('bloccato') && AREE.includes('database'));
});

test('bacheca: bloccanti e importanti aperti in testa; chiusi no; richieste, prese e problemi nelle loro sezioni', () => {
  const msg = [
    m({ id: '1', titolo: 'Serve un endpoint', tipo: 'richiesta', stato: 'aperto', priorita: 'bloccante', per: 'backend' }),
    m({ id: '2', titolo: 'Vecchio blocco', tipo: 'problema', stato: 'completato', priorita: 'bloccante' }),
    m({ id: '3', titolo: 'Lavoro sulla Scopa', tipo: 'presa', stato: 'in-corso', agente: 'b', riferimenti: ['games/scopa/ui.js'] }),
    m({ id: '4', titolo: 'Prova instabile', tipo: 'problema', stato: 'aperto' }),
    m({ id: '5', titolo: 'Registro con uscite', tipo: 'decisione' }),
    m({ id: '6', titolo: 'Fatto il giro', tipo: 'completamento', stato: 'da-verificare' }),
  ];
  const s = sezioni(msg);
  assert.deepEqual(s.subito.map((x) => x.id), ['1']);
  assert.deepEqual(s.richieste.map((x) => x.id), ['1']);
  assert.deepEqual(s.prese.map((x) => x.id), ['3']);
  assert.deepEqual(s.problemi.map((x) => x.id), ['4']);
  assert.deepEqual(s.verificare.map((x) => x.id), ['6']);
  assert.deepEqual(s.decisioni.map((x) => x.id), ['5']);
  const testo = bacheca(msg);
  assert.ok(testo.indexOf('Da leggere subito') < testo.indexOf('Ultimi messaggi'));
  assert.match(testo, /\*\*BLOCCANTE\*\* · \[Serve un endpoint\]/);
  assert.match(testo, /per \*\*backend\*\*/);
  // chi tocca gli stessi file di una presa in corso di un altro lo viene a sapere
  assert.equal(sovrapposizioni(msg, { agente: 'a', riferimenti: ['games/scopa/ui.js'] }).length, 1);
  assert.equal(sovrapposizioni(msg, { agente: 'a', riferimenti: ['games/scopa'] }).length, 1, 'anche la cartella');
  assert.equal(sovrapposizioni(msg, { agente: 'a', riferimenti: ['games/briscola/ui.js'] }).length, 0);
  assert.equal(sovrapposizioni(msg, { agente: 'b', riferimenti: ['games/scopa/ui.js'] }).length, 0, 'la propria presa non conta');
  assert.equal(sovrapposizioni(msg, { agente: 'a', area: ['gioco'] }).length, 1, 'senza file vale l’area');
});

test('bacheca: la pagina mostra i conti e non lascia passare HTML dei messaggi', () => {
  const html = pagina([m({ titolo: '<script>alert(1)</script>', corpo: 'Testo con <img src=x onerror=1> e `codice` e **forte**.\n- voce', priorita: 'importante', stato: 'aperto' })]);
  assert.ok(!html.includes('<script>alert(1)'));
  assert.ok(!html.includes('<img src=x'));
  assert.match(html, /<code>codice<\/code>/);
  assert.match(html, /<li>voce<\/li>/);
  assert.match(html, /da leggere subito/);
});
