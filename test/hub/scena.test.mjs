// Scene degli eventi (redesign/13-movimento-e-feedback.md §5): la logica pura di apps/hub/src/scena.js (livelli, chiavi,
// segni nell'HTML, scelta della scena e del posto, tempi) e gli eventi che i giochi annunciano. Le misure nel browser
// (scena che non copre le carte, tocco che la chiude) sono nelle prove e2e.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIVELLI, livelloDi, chiaveScena, scena, scegliScena, scegliPosto, scegliForma, formeDi, tempi } from '../../apps/hub/src/scena.js';
import { evento } from '../../apps/hub/src/frasi.js';

test('livelli: 1 segno, 2 etichetta, 3 scena, 4 fine; numeri e nomi; il resto vale 2', () => {
  assert.deepEqual(LIVELLI, { segno: 1, etichetta: 2, scena: 3, fine: 4 });
  assert.equal(livelloDi(3), 3);
  assert.equal(livelloDi('scena'), 3);
  assert.equal(livelloDi('etichetta'), 2);
  assert.equal(livelloDi('3'), 3);
  for (const x of [0, 5, -1, 'boh', null, undefined, NaN]) assert.equal(livelloDi(x), 2, String(x));
});

test('chiavi: dalle parti dell\'evento, solo lettere, cifre, - e _; parti vuote saltate', () => {
  assert.equal(chiaveScena('sc', 3, 17), 'sc-3-17');
  assert.equal(chiaveScena('bu', 'm#4', 'pulito'), 'bu-m_4-pulito');
  assert.equal(chiaveScena('to', null, '', 12), 'to-12');
  assert.equal(chiaveScena('a b"c<d'), 'a_b_c_d');
});

test('segno: nascosto, con chiave, livello, titolo e carte; il testo è sicuro', () => {
  const h = scena({ livello: 3, titolo: 'Scopa!', sotto: 'Bruno <b>', carte: ['D7', 'C1', 'S3', 'B4'], chiave: ['sc', 1, 5].join('-') });
  assert.match(h, /^<i class="scena-segno" hidden aria-hidden="true" /);
  assert.match(h, /data-k="scena-sc-1-5"/);
  assert.match(h, /data-livello="3"/);
  assert.match(h, /data-titolo="Scopa!"/);
  assert.match(h, /data-sotto="Bruno &lt;b&gt;"/);
  assert.match(h, /data-carte="D7 C1 S3"/, 'al più tre carte');
  assert.doesNotMatch(h, /data-card=/, 'il segno non è una carta (motion.js e gesti.js contano su data-card)');
  // evento() di prima: livello 2, classe .evento in più
  const e = evento('Cucù!', 'cu-1-2');
  assert.match(e, /class="scena-segno evento"/);
  assert.match(e, /data-livello="2"/);
  assert.match(e, /data-k="scena-cu-1-2"/);
});

test('scelta della scena: vince il livello più alto; i segni non hanno scena; al telefono con la TV al più 2', () => {
  const ev = [{ livello: 2, titolo: 'Settebello' }, { livello: 3, titolo: 'Scopa!' }, { livello: 1, titolo: 'Presa' }];
  assert.equal(scegliScena(ev).titolo, 'Scopa!');
  assert.equal(scegliScena(ev).livello, 3);
  assert.equal(scegliScena(ev, { ridotta: true }).livello, 2, 'ridotta');
  assert.equal(scegliScena(ev, { ridotta: true }).titolo, 'Scopa!', 'si vede lo stesso evento, più piccolo');
  assert.equal(scegliScena([{ livello: 1, titolo: 'Presa' }]), null, 'livello 1: nessuna scena');
  assert.equal(scegliScena([{ livello: 4, titolo: 'Fine' }]).livello, 3, 'il 4 è il pannello della fine: qui vale 3');
  assert.equal(scegliScena([{ livello: 2, titolo: '' }]), null, 'senza titolo niente scena');
  assert.equal(scegliScena([{ livello: 2, titolo: 'A' }, { livello: 2, titolo: 'B' }]).titolo, 'A', 'a pari livello il primo');
  assert.equal(scegliScena([]), null);
});

test('tempi: livello 2 --dur-etichetta, livello 3 --dur-scena; con meno movimento ferma (entra ed esce a 0)', () => {
  const t = { base: 200, ampio: 320, etichetta: 1200, scena: 1800 };
  assert.deepEqual(tempi(2, t), { entra: 200, esce: 200, resta: 800, totale: 1200 });
  assert.deepEqual(tempi(3, t), { entra: 320, esce: 200, resta: 1280, totale: 1800 });
  assert.deepEqual(tempi(3, { base: 0, ampio: 0, etichetta: 1000, scena: 1400 }), { entra: 0, esce: 0, resta: 1400, totale: 1400 });
  // sulla TV tutto ×1,25
  assert.equal(tempi(3, { base: 250, ampio: 400, etichetta: 1500, scena: 2250 }).totale, 2250);
});

const R = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h });

test('posto: tavolo libero → al centro (o vicino a dove è successo)', () => {
  const area = R(0, 0, 400, 300);
  const p = scegliPosto({ area, misura: { w: 200, h: 60 } });
  assert.deepEqual({ left: p.left, top: p.top, coperto: p.coperto }, { left: 100, top: 120, coperto: 0 });
  const q = scegliPosto({ area, misura: { w: 100, h: 40 }, verso: { x: 330, y: 50 } });
  assert.ok(q.left + 100 <= 392 && q.left >= 230 && q.top <= 40, JSON.stringify(q));
});

test('posto: le carte in mezzo al tavolo non si coprono (la scena va sopra o sotto)', () => {
  const area = R(0, 0, 400, 400);
  const carte = [R(60, 150, 80, 120), R(160, 150, 80, 120), R(260, 150, 80, 120)];
  const p = scegliPosto({ area, misura: { w: 220, h: 60 }, evita: carte });
  assert.equal(p.coperto, 0, JSON.stringify(p));
  assert.ok(p.top + 60 <= 150 || p.top >= 270, `fuori dalla fila delle carte: ${p.top}`);
  // fra sopra e sotto, il più vicino al centro
  assert.ok(Math.abs(p.top + 30 - 200) <= 130, JSON.stringify(p));
});

test('posto: senza spazio libero, quello che copre meno; mai fuori dal tavolo', () => {
  const area = R(10, 20, 300, 100);
  const tutto = [R(10, 20, 300, 70)];
  const p = scegliPosto({ area, misura: { w: 200, h: 40 }, evita: tutto });
  assert.ok(p.top >= 28 && p.top + 40 <= 112, JSON.stringify(p));
  assert.ok(p.left >= 18 && p.left + 200 <= 302, JSON.stringify(p));
  assert.equal(p.top, 72, 'il più in basso possibile: copre meno');
  // più larga del tavolo: si stringe dentro i margini
  const q = scegliPosto({ area, misura: { w: 900, h: 40 } });
  assert.equal(q.left, 18);
});

test('posto: sulla TV, con le carte al centro e i posti sopra e sotto, la scena va di fianco alle carte', () => {
  const area = R(0, 160, 1920, 560);
  const carte = [R(780, 300, 160, 270), R(960, 300, 160, 270), R(640, 330, 120, 200)];
  // i posti (pedina, nome, conti) in una riga sopra e una sotto le carte, senza spazio per la scena fra righe e carte
  const posti = [R(700, 170, 520, 60), R(700, 580, 520, 60)];
  const p = scegliPosto({ area, misura: { w: 620, h: 130 }, evita: [...carte, ...posti] });
  assert.equal(p.coperto, 0, JSON.stringify(p));
  assert.ok(p.left + 620 <= 640 || p.left >= 1120, `di fianco alle carte: ${p.left}`);
});

test('posto: senza un posto libero, meglio coprire un nome (peso basso) che una carta', () => {
  const area = R(0, 0, 360, 300);
  const nome = { ...R(0, 0, 360, 60), peso: .3 };
  const carte = [R(0, 70, 360, 230)];
  const p = scegliPosto({ area, misura: { w: 240, h: 60 }, evita: [nome, carte[0]] });
  assert.ok(p.top < 30, `sopra il nome, non sulle carte: ${JSON.stringify(p)}`);
});

test('posto: la mano del telefono (sotto il tavolo) non si copre mai', () => {
  const area = R(0, 60, 412, 300);
  const mano = R(0, 360, 412, 500);
  const carte = [R(100, 150, 90, 140), R(220, 150, 90, 140)];
  const p = scegliPosto({ area, misura: { w: 240, h: 70 }, evita: [...carte, mano] });
  assert.equal(p.coperto, 0, JSON.stringify(p));
  assert.ok(p.top + 70 <= 360, 'sopra la mano');
});

test('forme: dalla targa all\'etichetta, poi senza carte; il livello 2 non diventa mai 3', () => {
  assert.deepEqual(formeDi(3, { carte: true }), [{ livello: 3, carte: true }, { livello: 2, carte: true }, { livello: 2, carte: false }]);
  assert.deepEqual(formeDi(3), [{ livello: 3, carte: false }, { livello: 2, carte: false }]);
  assert.deepEqual(formeDi(2, { carte: true }), [{ livello: 2, carte: true }, { livello: 2, carte: false }]);
});

test('forma: al telefono stretto la targa che non sta diventa etichetta, nel posto libero, senza coprire', () => {
  // 360×740 senza TV: il nome di Bruno in alto, le carte prese, la carta giocata; fra l'una e l'altra meno di 96 px
  const area = R(0, 90, 360, 510);
  const evita = [{ ...R(20, 100, 200, 26), peso: .3 }, R(70, 190, 70, 116), R(150, 190, 70, 116), R(110, 400, 60, 100), { ...R(0, 600, 360, 140), peso: 4 }];
  const forme = [{ livello: 3, misura: { w: 240, h: 96 }, verso: null }, { livello: 2, misura: { w: 200, h: 52 }, verso: { x: 140, y: 450 } }, { livello: 2, misura: { w: 150, h: 46 }, verso: { x: 140, y: 450 } }];
  const p = scegliForma({ area, forme, evita });
  assert.equal(p.i, 1, JSON.stringify(p));
  assert.equal(p.coperto, 0);
  // con spazio la targa resta targa
  const largo = scegliForma({ area: R(0, 0, 1920, 1080), forme, evita: [R(800, 400, 300, 200)] });
  assert.equal(largo.i, 0);
});

test('forma: se nessuna sta, quella che copre meno (a parità la più grande)', () => {
  const area = R(0, 0, 300, 100);
  const tutto = [R(0, 0, 300, 100)];
  const p = scegliForma({ area, forme: [{ misura: { w: 200, h: 80 } }, { misura: { w: 100, h: 40 } }], evita: tutto });
  assert.equal(p.i, 1);
  const q = scegliForma({ area, forme: [{ misura: { w: 100, h: 40 } }, { misura: { w: 100, h: 40 } }], evita: tutto });
  assert.equal(q.i, 0);
});

test('forma: una targa più larga del tavolo (titolo lungo, telefono stretto) lascia il posto all\'etichetta', () => {
  const area = R(0, 80, 360, 560);
  const forme = [{ misura: { w: 372, h: 92 }, verso: null }, { misura: { w: 250, h: 50 }, verso: null }];
  const p = scegliForma({ area, forme });
  assert.equal(p.i, 1, JSON.stringify(p));
  assert.equal(p.coperto, 0);
});
