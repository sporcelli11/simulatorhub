// La coda degli stati da mostrare (apps/hub/src/coda.js; 01-voce-degli-utenti.md, voci 19 «Lo schermo non resta
// indietro» e 28 «Ritmo calmo»): i fotogrammi si calcolano dall'ultimo stato in coda, le scene in mezzo si accorciano
// quando ne aspetta un'altra, il ritmo «calmo» raddoppia pause e scene. Orologio finto: niente attese vere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creaCoda, fotogrammi, attesaDi, fattoreRitmo, CORTA, RITMI, FATTORE_RITMO } from '../../apps/hub/src/coda.js';
import { RITMI as RITMI_TAVOLO } from '../../services/table/src/table.js';
import { tempi } from '../../apps/hub/src/scena.js';
import { GAMES } from '../../games/index.js';
import { createMatch } from '../../packages/engine/src/match.js';
import scopaUI from '../../games/scopa/ui.js';

function orologioFinto(){
  let t = 0, id = 0;
  const timer = new Map();
  return {
    adesso: () => t,
    dopo(fn, ms){ timer.set(++id, { fn, at: t + ms }); return id; },
    ferma(k){ timer.delete(k); },
    /** Fa passare ms, chiamando i timer scaduti nell'ordine. */
    avanza(ms){
      const fine = t + ms;
      for (;;){
        let prossimo = null;
        for (const [k, x] of timer) if (x.at <= fine && (!prossimo || x.at < prossimo[1].at)) prossimo = [k, x];
        if (!prossimo) break;
        timer.delete(prossimo[0]); t = prossimo[1].at; prossimo[1].fn();
      }
      t = fine;
    },
  };
}

// un gioco finto: ogni stato con presa: true chiede una scena di 1500 ms prima di sé (come la presa della Scopa)
const st = (n, { presa = false, ritmo } = {}) => ({ n, presa, table: { game: 'finto', ...(ritmo ? { ritmo } : {}) }, view: { n } });
const scena = (s) => ({ ...s, scena: true });
const finto = { frames: (prev, next) => (next.presa ? [{ state: scena(next), ms: 1500 }, { state: next, ms: 0 }] : [{ state: next, ms: 0 }]) };
const nome = (s) => `${s.scena ? 'scena' : 'stato'}${s.n}`;
function prepara(opz = {}){
  const o = orologioFinto(), visti = [];
  const coda = creaCoda({ uiDi: () => finto, mostra: (s) => visti.push(`${nome(s)}@${o.adesso()}`), orologio: o, ...opz });
  return { o, visti, coda };
}

test('coda: fattore del ritmo, attese e regole di base', () => {
  assert.deepEqual(RITMI, ['normale', 'calmo']);
  assert.deepEqual(FATTORE_RITMO, { normale: 1, calmo: 2 });
  assert.deepEqual(RITMI_TAVOLO, FATTORE_RITMO, 'il tavolo (table.js) e gli schermi (coda.js) raddoppiano allo stesso modo');
  assert.equal(fattoreRitmo({ table: { ritmo: 'calmo' } }), 2);
  assert.equal(fattoreRitmo({ ritmo: 'calmo' }), 2);
  assert.equal(fattoreRitmo({ table: { ritmo: 'normale' } }), 1);
  assert.equal(fattoreRitmo({ table: {} }), 1, 'i tavoli di prima, senza ritmo, vanno come prima');
  assert.equal(fattoreRitmo({ table: { ritmo: 'velocissimo' } }), 1);
  assert.equal(fattoreRitmo(null), 1);
  assert.equal(CORTA, 400);
  // una scena da sola resta tutta; con un'altra scena dietro, CORTA; il ritmo «calmo» raddoppia entrambe
  assert.equal(attesaDi({ ms: 1500 }, [{ ms: 0 }]), 1500);
  assert.equal(attesaDi({ ms: 1500 }, [{ ms: 0 }, { ms: 1500 }, { ms: 0 }]), CORTA);
  assert.equal(attesaDi({ ms: 1500 }, [{ ms: 0 }], 2), 3000);
  assert.equal(attesaDi({ ms: 1500 }, [{ ms: 2200 }], 2), CORTA * 2);
  assert.equal(attesaDi({ ms: 200 }, [{ ms: 1500 }]), 200, 'una pausa già corta non si allunga');
  assert.equal(attesaDi({ ms: 0 }, [{ ms: 1500 }], 2), 0);
});

test('coda: fotogrammi() con l\'ultimo stato; senza vista o con un altro gioco, lo stato e basta', () => {
  const a = st(1), b = st(2, { presa: true });
  assert.deepEqual(fotogrammi(finto, a, b).map((f) => nome(f.state)), ['scena2', 'stato2']);
  assert.deepEqual(fotogrammi(finto, null, b), [{ state: b, ms: 0 }]);
  assert.deepEqual(fotogrammi(finto, { ...a, table: { game: 'altro' } }, b), [{ state: b, ms: 0 }]);
  assert.deepEqual(fotogrammi(null, a, b), [{ state: b, ms: 0 }]);
});

test('coda (voce 19): con una scena sullo schermo arriva un\'altra presa: quella di adesso si accorcia a CORTA, l\'ultima resta intera', () => {
  const { o, visti, coda } = prepara();
  coda.accoda(st(0));
  coda.accoda(st(1, { presa: true }));
  o.avanza(100);
  coda.accoda(st(2, { presa: true }));
  assert.equal(coda.ultimo().n, 2, 'ultimo(): lo stato più nuovo, anche se non ancora disegnato');
  o.avanza(10000);
  // prima: la scena 1 restava 1500 ms e la scena 2 arrivava a 1500; adesso si vede a 400 e finisce a 1900
  assert.deepEqual(visti, ['stato0@0', 'scena1@0', 'stato1@400', 'scena2@400', 'stato2@1900']);
  assert.equal(coda.attiva(), false);
  assert.equal(coda.mostrato().n, 2);
});

test('coda (voce 19): più prese in coda insieme: ognuna si vede, CORTA ms, l\'ultima intera', () => {
  const fermi = { v: false };
  const { o, visti, coda } = prepara({ fermo: () => fermi.v });
  coda.accoda(st(0));
  // il dito trascina una carta: gli stati aspettano (fermo), poi ripartono tutti insieme
  fermi.v = true;
  coda.accoda(st(1));
  coda.accoda(st(2, { presa: true }));
  coda.accoda(st(3, { presa: true }));
  coda.accoda(st(4, { presa: true }));
  assert.deepEqual(visti, ['stato0@0'], 'durante il trascinamento non si disegna');
  assert.equal(coda.lunghezza(), 7);
  assert.equal(coda.ultimo().n, 4);
  fermi.v = false;
  o.avanza(50);
  assert.equal(coda.riprendi(), true);
  o.avanza(10000);
  assert.deepEqual(visti.slice(1), ['stato1@50', 'scena2@50', 'stato2@450', 'scena3@450', 'stato3@850', 'scena4@850', 'stato4@2350']);
  assert.equal(coda.riprendi(), false, 'niente in coda: non riparte');
});

test('coda: una scena seguita da uno stato senza scena resta intera (si accorcia solo per un\'altra scena)', () => {
  const { o, visti, coda } = prepara();
  coda.accoda(st(0));
  coda.accoda(st(1, { presa: true }));
  o.avanza(100);
  coda.accoda(st(2));
  o.avanza(10000);
  assert.deepEqual(visti, ['stato0@0', 'scena1@0', 'stato1@1500', 'stato2@1500']);
});

test('coda (voce 28): con il ritmo «calmo» le scene restano il doppio, e anche CORTA raddoppia', () => {
  const { o, visti, coda } = prepara();
  coda.accoda(st(0, { ritmo: 'calmo' }));
  coda.accoda(st(1, { presa: true, ritmo: 'calmo' }));
  o.avanza(100);
  coda.accoda(st(2, { presa: true, ritmo: 'calmo' }));
  o.avanza(10000);
  assert.deepEqual(visti, ['stato0@0', 'scena1@0', 'stato1@800', 'scena2@800', 'stato2@3800']);
});

test('coda: svuota() (cambio di pagina) toglie la coda e il timer; lo stato dopo si disegna subito', () => {
  const { o, visti, coda } = prepara();
  coda.accoda(st(0));
  coda.accoda(st(1, { presa: true }));
  coda.svuota();
  assert.equal(coda.ultimo(), null);
  assert.equal(coda.attiva(), false);
  o.avanza(5000);
  assert.deepEqual(visti, ['stato0@0', 'scena1@0'], 'il timer della scena non scatta più');
  coda.accoda(st(5, { presa: true }));
  assert.deepEqual(visti.at(-1), 'stato5@5000', 'senza uno stato prima niente scena: lo stato e basta');
});

// La Scopa vera: gli stati arrivano ogni 300 ms (il computer in un tavolo di prova, o più telefoni insieme), più in
// fretta delle scene. Prima del 06/12/2026 main.js calcolava le scene dallo stato sullo schermo (spesso la scena di una
// presa, uno stato finto con la tavola di prima): la presa dopo si perdeva o mostrava carte già prese.
test('coda (voce 19): Scopa vera, stati più veloci delle scene: ogni presa si vede, con la tavola giusta', () => {
  const statoDi = (m) => ({ table: { code: 'ABCDE', game: 'scopa', phase: 'partita', played: 0, members: [] }, view: m.view(null), legal: [], status: m.status() });
  let prese = 0, sbagliatePrima = 0;
  for (let s = 1; s <= 6; s++){
    const m = createMatch(GAMES.scopa.rules, { seats: 2, seed: s.toString(16).padStart(32, '0') });
    const stati = [statoDi(m)];
    let r = s;
    const rnd = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
    while (!m.status().over && stati.length < 60){
      const t = m.status().turn ?? [0, 1].find((x) => m.legal(x).length);
      if (t == null) break;
      const L = m.legal(t), conPresa = L.filter((a) => a.take?.length);
      const pool = conPresa.length && rnd() < 0.7 ? conPresa : L;
      m.act(t, pool[Math.floor(rnd() * pool.length)]);
      stati.push(statoDi(m));
    }
    const o = orologioFinto(), visti = [];
    const coda = creaCoda({ uiDi: () => scopaUI, mostra: (x) => visti.push(x), orologio: o });
    coda.accoda(stati[0]);
    for (let i = 1; i < stati.length; i++){
      // come main.js prima: le scene dallo stato sullo schermo
      const vecchi = scopaUI.frames(visti.at(-1), stati[i]);
      const giusti = scopaUI.frames(stati[i - 1], stati[i]);
      if (giusti.length > 1 && (vecchi.length < 2 || JSON.stringify(vecchi[0].state.view.table) !== JSON.stringify(giusti[0].state.view.table))) sbagliatePrima++;
      coda.accoda(stati[i]);
      o.avanza(300);
    }
    o.avanza(60000);
    // i fotogrammi di ogni stato vengono dall'ultimo in coda (che porta la disposizione della tavola, view.posti)
    const attesi = [stati[0]];
    for (const x of stati.slice(1)) attesi.push(...scopaUI.frames(attesi.at(-1), x).map((f) => f.state));
    prese += attesi.length - stati.length;
    assert.equal(visti.length, attesi.length, `seme ${s}: ogni fotogramma si vede una volta`);
    visti.forEach((x, i) => assert.deepEqual(x.view, attesi[i].view, `seme ${s}, fotogramma ${i}`));
    const { posti, ...resto } = visti.at(-1).view;
    assert.deepEqual({ ...visti.at(-1), view: resto }, stati.at(-1), 'alla fine lo schermo ha lo stato più nuovo');
  }
  assert.ok(prese > 20, `abbastanza prese per provare (${prese})`);
  assert.ok(sbagliatePrima > 0, `con le scene dallo schermo qualche presa si perdeva o era sbagliata (${sbagliatePrima})`);
});

test('scena.js, tempi (voce 28): il ritmo «calmo» raddoppia il tempo in vista, non i movimenti di entrata e uscita', () => {
  const t = { base: 200, ampio: 320, etichetta: 1200, scena: 1800 };
  assert.deepEqual(tempi(3, t, 2), { entra: 320, esce: 200, resta: 3600 - 520, totale: 3600 });
  assert.deepEqual(tempi(2, t, 2), { entra: 200, esce: 200, resta: 2000, totale: 2400 });
  assert.deepEqual(tempi(3, t, 1), tempi(3, t), 'senza ritmo come prima');
  assert.deepEqual(tempi(3, t, 0), tempi(3, t), 'un fattore non valido vale 1');
});
