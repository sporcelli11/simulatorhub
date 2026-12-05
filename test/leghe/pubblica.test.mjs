// Lega Tavolata (pubblica) · livello nascosto (Weng-Lin, Plackett-Luce), gironi, 10 migliori partite, promozioni e
// retrocessioni protette, calendario all'ora di Roma.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nuovoRating, aggiornaRating, ordinale, fasciaDi, RATING } from '../../packages/leghe/src/rating.js';
import { DIVISIONI, PUBBLICA, nuovoGirone, scegliGirone, entraGirone, aggiungiRisultato, classificaGirone, chiudiGirone,
  puntiSettimana, stagioneDi, divisioneNuovaStagione } from '../../packages/leghe/src/pubblica.js';
import { settimanaDi, mezzanotte, inizioSettimana } from '../../packages/leghe/src/tempo.js';

const vicino = (a, b, eps = 1e-3) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('rating: chi vince sale, chi perde scende, l’incertezza cala; il pari tra uguali non sposta il livello', () => {
  const [[a], [b]] = aggiornaRating([[nuovoRating()], [nuovoRating()]], [1, 2]);
  assert.ok(a.mu > RATING.mu && b.mu < RATING.mu);
  vicino(a.mu - RATING.mu, RATING.mu - b.mu);
  assert.ok(a.sigma < RATING.sigma && b.sigma < RATING.sigma);
  assert.equal(a.partite, 1);
  const [[c], [d]] = aggiornaRating([[nuovoRating()], [nuovoRating()]], [1, 1]);
  vicino(c.mu, RATING.mu); vicino(d.mu, RATING.mu);
  // valori di riferimento della libreria OpenSkill (Plackett-Luce, 1 contro 1, partenza 25 / 8.333)
  vicino(a.mu, 27.6352, 1e-3); vicino(a.sigma, 8.0656, 1e-3);
});

test('rating: battere uno più forte vale di più; a coppie i compagni salgono insieme', () => {
  const forte = { mu: 35, sigma: 3, partite: 50 }, debole = { mu: 20, sigma: 3, partite: 50 };
  const [[x]] = aggiornaRating([[{ ...debole }], [{ ...forte }]], [1, 2]);
  const [[y]] = aggiornaRating([[{ ...debole }], [{ ...debole }]], [1, 2]);
  assert.ok(x.mu - debole.mu > y.mu - debole.mu);
  const [[p1, p2], [q1, q2]] = aggiornaRating([[nuovoRating(), nuovoRating()], [nuovoRating(), nuovoRating()]], [1, 2]);
  vicino(p1.mu, p2.mu); assert.ok(p1.mu > RATING.mu && q1.mu < RATING.mu && q2.mu < RATING.mu);
  const quattro = aggiornaRating([[nuovoRating()], [nuovoRating()], [nuovoRating()], [nuovoRating()]], [1, 2, 3, 4]);
  const mus = quattro.map(([r]) => r.mu);
  assert.deepEqual([...mus].sort((m, n) => n - m), mus, 'a più giocatori l’ordine dei livelli segue l’ordine di arrivo');
});

test('fasce: Principiante fino alla prima vittoria, poi per valore prudente, con il punto interrogativo all’inizio', () => {
  assert.equal(fasciaDi(nuovoRating(), { vinte: 0 }).nome, 'Principiante');
  const f = fasciaDi(nuovoRating());
  assert.equal(f.nome, 'Apprendista'); assert.equal(f.provvisoria, true);
  assert.equal(fasciaDi({ mu: 30, sigma: 1 }).nome, 'Maestro');
  assert.equal(ordinale({ mu: 25, sigma: 25 / 3 }), 0);
});

test('punti della settimana: contano le 10 partite migliori, al massimo 30 punti', () => {
  assert.equal(puntiSettimana(Array.from({ length: 25 }, () => ({ punti: 3 }))), 30);
  assert.equal(puntiSettimana([{ punti: 1 }, { punti: 3 }, { punti: 2 }]), 6);
});

test('girone: gli stessi avversari contano al massimo 2 volte a settimana; la stessa partita una volta sola', () => {
  const g = nuovoGirone('g1', '2026-W50', 3);
  entraGirone(g, { id: 'u1', nome: 'Anna', rating: nuovoRating() });
  assert.equal(aggiungiRisultato(g, { id: 'u1', punti: 3, avversari: ['u9'], partita: 'p1' }), 3);
  assert.equal(aggiungiRisultato(g, { id: 'u1', punti: 3, avversari: ['u9'], partita: 'p1' }), 0);
  assert.equal(aggiungiRisultato(g, { id: 'u1', punti: 3, avversari: ['u9'], partita: 'p2' }), 3);
  assert.equal(aggiungiRisultato(g, { id: 'u1', punti: 3, avversari: ['u9'], partita: 'p3' }), 0);
  assert.equal(aggiungiRisultato(g, { id: 'u1', punti: 3, avversari: ['u8'], partita: 'p4' }), 3);
  assert.equal(classificaGirone(g)[0].punti, 9);
});

test('gironi: si entra nel girone della propria divisione con il livello più vicino; pieno a 20', () => {
  const basso = nuovoGirone('g1', 'W', 2), alto = nuovoGirone('g2', 'W', 2), altra = nuovoGirone('g3', 'W', 3);
  entraGirone(basso, { id: 'x', nome: 'X', rating: { mu: 10, sigma: 2 } });
  entraGirone(alto, { id: 'y', nome: 'Y', rating: { mu: 30, sigma: 2 } });
  assert.equal(scegliGirone([basso, alto, altra], { div: 2, rating: { mu: 28, sigma: 2 } }).id, 'g2');
  for (let i = 0; i < PUBBLICA.girone - 1; i++) entraGirone(alto, { id: `z${i}`, nome: 'Z', rating: nuovoRating() });
  assert.equal(scegliGirone([basso, alto, altra], { div: 2, rating: { mu: 28, sigma: 2 } }).id, 'g1', 'il girone pieno non si sceglie');
  assert.equal(scegliGirone([altra], { div: 5, rating: nuovoRating() }), null);
});

function gironePieno(div, { partite = 6 } = {}){
  const g = nuovoGirone('g', 'W', div);
  for (let i = 0; i < 20; i++){
    entraGirone(g, { id: `u${i}`, nome: `P${i}`, rating: nuovoRating(), protetto: i === 19, now: i });
    for (let k = 0; k < partite; k++) aggiungiRisultato(g, { id: `u${i}`, punti: k < Math.ceil((20 - i) / 4) ? 3 : 1, avversari: [`a${k}`], partita: `u${i}-${k}`, now: 100 + i });
  }
  return g;
}

test('fine settimana: in basso salgono in tanti e non scende nessuno; in alto scendono gli ultimi tre, non i protetti', () => {
  const uno = chiudiGirone(gironePieno(1));
  assert.equal(uno.filter((r) => r.esito === 'sale').length, 8);
  assert.equal(uno.filter((r) => r.esito === 'scende').length, 0);
  const sei = chiudiGirone(gironePieno(6));
  assert.equal(sei.filter((r) => r.esito === 'sale').length, 3);
  const giu = sei.filter((r) => r.esito === 'scende');
  assert.equal(giu.length, 3);
  assert.ok(!giu.some((r) => r.id === 'u19'), 'chi è appena salito non scende');
  assert.ok(giu.every((r) => r.a === 5), 'si scende di una divisione');
  const vertice = chiudiGirone(gironePieno(7));
  assert.equal(vertice.filter((r) => r.esito === 'sale').length, 0);
  assert.equal(DIVISIONI.length, 7);
});

test('fine settimana: per salire servono almeno 5 partite; nei gironi piccoli si scende in proporzione', () => {
  const pochi = chiudiGirone(gironePieno(2, { partite: 4 }));
  assert.equal(pochi.filter((r) => r.esito === 'sale').length, 0);
  const g = nuovoGirone('g', 'W', 5);
  for (let i = 0; i < 6; i++) entraGirone(g, { id: `u${i}`, nome: `P${i}`, rating: nuovoRating() });
  assert.equal(chiudiGirone(g).filter((r) => r.esito === 'scende').length, 0, 'in sei non scende nessuno (3 × 6 / 20 < 1)');
});

test('calendario: settimana da lunedì a domenica all’ora di Roma; 4 stagioni; ripartenza di due divisioni', () => {
  const dom = mezzanotte(2026, 12, 13) + 23.5 * 3600e3;    // domenica 13 dicembre, 23:30 a Roma
  assert.equal(settimanaDi(dom), '2026-W50');
  assert.equal(settimanaDi(dom + 3600e3), '2026-W51', 'a mezzanotte di Roma inizia la settimana dopo');
  assert.equal(inizioSettimana(dom), mezzanotte(2026, 12, 7));
  assert.equal(stagioneDi(dom), '2026-S4');
  assert.equal(stagioneDi(mezzanotte(2026, 1, 5)), '2026-S1');
  assert.deepEqual([1, 2, 3, 7].map(divisioneNuovaStagione), [1, 1, 1, 5]);
});
