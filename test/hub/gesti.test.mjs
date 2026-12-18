// Gesti sulle carte (10 §2, apps/hub/src/gesti.js): la logica pura del livello dei gesti. Il comportamento nella
// pagina (il dito, la copia in volo, i punti d'arrivo, il ritorno, il lancio) lo prova tools/e2e/hub-gesti.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avvio, bersaglioSotto, ritaglia, velocita, lancio, carteDi, daTrascinare, ventaglio, misuraSopra, conGesti, carteDellaMossa, gemelle, SOGLIA, LANCIO, LANCIO_SALITA, FERMO, MARGINE, RITORNO, TAVOLO } from '../../apps/hub/src/gesti.js';
import { snapshot, partenza } from '../../apps/hub/src/motion.js';

test('soglia: sotto gli 8 px non parte niente, né per tocco né per trascinamento', () => {
  assert.equal(SOGLIA, 8);
  assert.equal(avvio(0, 0), 'attesa');
  assert.equal(avvio(5, -5), 'attesa');          // 7,07 px
  assert.equal(avvio(0, -7.9), 'attesa');
  assert.equal(avvio(0, -8), 'trascina');
  assert.equal(avvio(6, -6), 'trascina');        // 8,49 px, 45° esatti: ancora verso l'alto
});

test('direzione: dalla mano si parte solo verso l\'alto; di lato la mano scorre, verso il basso niente', () => {
  assert.equal(avvio(3, -20), 'trascina');
  assert.equal(avvio(-19, -20), 'trascina');
  assert.equal(avvio(21, -20), 'lascia');         // più di lato che in su: scorre la mano
  assert.equal(avvio(-30, 2), 'lascia');
  assert.equal(avvio(0, 20), 'lascia');           // verso il basso
  // il mazzo, gli scarti (data-trascina): ogni verso
  assert.equal(avvio(0, 20, { direzione: 'tutte' }), 'trascina');
  assert.equal(avvio(-30, 2, { direzione: 'tutte' }), 'trascina');
  assert.equal(avvio(4, 4, { direzione: 'tutte' }), 'attesa');
});

test('bersaglio sotto il dito: il più piccolo che lo contiene, poi il più vicino entro il margine', () => {
  const tavolo = { chiave: TAVOLO, left: 0, top: 0, right: 400, bottom: 300 };
  const carta = { chiave: 't:C3', left: 100, top: 100, right: 160, bottom: 200 };
  const pozzo = { chiave: 'pozzo', left: 300, top: 400, right: 360, bottom: 500 };
  const rs = [tavolo, carta, pozzo];
  assert.equal(bersaglioSotto(rs, 130, 150), 't:C3');          // la carta in tavola vince sul tavolo
  assert.equal(bersaglioSotto(rs, 20, 20), TAVOLO);
  assert.equal(bersaglioSotto(rs, 330, 450), 'pozzo');
  assert.equal(MARGINE, 16);
  assert.equal(bersaglioSotto(rs, 330, 390), 'pozzo');          // 10 px sopra il pozzo: preso
  assert.equal(bersaglioSotto(rs, 330, 380), null);             // 20 px sopra: fuori (e sotto il tavolo di 80)
  assert.equal(bersaglioSotto(rs, 200, 310), TAVOLO);           // 10 px sotto il tavolo
  assert.equal(bersaglioSotto(rs, 330, 360, 50), 'pozzo');      // il più vicino: pozzo a 40, tavolo a 60
  assert.equal(bersaglioSotto([], 10, 10), null);
});

test('punti d\'arrivo ritagliati alla parte che si vede: fuori dallo schermo o dal contenitore che scorre non valgono', () => {
  const schermo = { left: 0, top: 0, right: 390, bottom: 844 };
  const tavola = { left: 0, top: 60, right: 390, bottom: 500 };     // la tavola del telefono, che scorre
  const r = (left, top, right, bottom) => ({ left, top, right, bottom });
  assert.deepEqual(ritaglia(r(10, 100, 70, 200), [schermo, tavola]), r(10, 100, 70, 200));     // tutto in vista
  assert.deepEqual(ritaglia(r(10, 450, 70, 560), [schermo, tavola]), r(10, 450, 70, 500));     // metà sotto la tavola
  assert.deepEqual(ritaglia(r(-30, 100, 30, 200), [schermo, tavola]), r(0, 100, 30, 200));     // metà fuori a sinistra
  assert.equal(ritaglia(r(10, 520, 70, 620), [schermo, tavola]), null);                         // scorso sotto: non si vede
  assert.equal(ritaglia(r(10, 0, 70, 60), [schermo, tavola]), null);                            // tocca solo il bordo
  assert.equal(ritaglia(r(400, 100, 460, 200), [schermo]), null);                               // fuori dallo schermo
  assert.deepEqual(ritaglia(r(5, 5, 6, 6)), r(5, 5, 6, 6));                                    // senza ritagli: com'è
  assert.equal(ritaglia(r(5, 5, 5, 9), [schermo]), null);                                       // largo zero
  // il dito sopra la parte nascosta di un punto d'arrivo non lo prende: si cerca solo fra le parti visibili
  const gioco = { chiave: 'm:m1', ...ritaglia(r(10, 450, 70, 560), [schermo, tavola]) };
  assert.equal(bersaglioSotto([gioco], 40, 540), null);
  assert.equal(bersaglioSotto([gioco], 40, 510), 'm:m1');                                       // entro il margine
});

test('velocità: dagli ultimi 100 ms; chi si ferma prima di alzare il dito non ha velocità', () => {
  const c = [{ t: 0, x: 0, y: 500 }, { t: 50, x: 0, y: 490 }, { t: 100, x: 2, y: 440 }, { t: 130, x: 4, y: 380 }, { t: 150, x: 4, y: 340 }];
  const v = velocita(c);
  assert.equal(v.vy, (340 - 490) / 100);   // dal campione a 50 ms (il più vecchio nella finestra) all'ultimo
  assert.equal(v.vx, 4 / 100);
  const fermo = [...c, { t: 400, x: 4, y: 340 }];
  assert.deepEqual(velocita(fermo), { vx: 0, vy: 0 });
  assert.deepEqual(velocita([{ t: 0, x: 0, y: 0 }]), { vx: 0, vy: 0 });
  assert.deepEqual(velocita([{ t: 5, x: 0, y: 0 }, { t: 5, x: 0, y: -50 }]), { vx: 0, vy: 0 });
});

test('lancio verso l\'alto: veloce, più in su che di lato, salito almeno 40 px, dito alzato senza fermarsi', () => {
  assert.equal(LANCIO, 1); assert.equal(LANCIO_SALITA, 40); assert.equal(FERMO, 50);
  // posato, due movimenti, alzato dove era l'ultimo movimento dopo `poi` ms
  const su = (dy, ms, dx = 0, poi = 8) => [{ t: 0, x: 0, y: 600 }, { t: ms / 2, x: dx / 2, y: 600 - dy / 2 }, { t: ms, x: dx, y: 600 - dy }, { t: ms + poi, x: dx, y: 600 - dy }];
  assert.equal(lancio(su(120, 60)), true);         // 2 px/ms
  assert.equal(lancio(su(80, 60)), true);          // 1,33 px/ms, 80 px
  assert.equal(lancio(su(30, 15)), false);         // veloce ma salito solo 30 px
  assert.equal(lancio(su(120, 200)), false);       // 0,6 px/ms: è un trascinamento lento
  assert.equal(lancio(su(120, 60, 200)), false);   // più di lato che in su
  assert.equal(lancio(su(120, 60, 0, 30)), true);  // alzato 30 ms dopo l'ultimo movimento: ancora un lancio
  assert.equal(lancio(su(120, 60, 0, 200)), false);// fermo 200 ms prima di alzarsi: no
  const giu = [{ t: 0, x: 0, y: 400 }, { t: 40, x: 0, y: 480 }, { t: 45, x: 0, y: 480 }];
  assert.equal(lancio(giu), false);
  // il dito alzato più in alto dell'ultimo movimento: conta anche lui
  assert.equal(lancio([{ t: 0, x: 0, y: 600 }, { t: 40, x: 0, y: 590 }, { t: 60, x: 0, y: 520 }]), true);
  assert.equal(lancio([{ t: 0, x: 0, y: 0 }, { t: 10, x: 0, y: -50 }]), false);
});

test('carte alzate dalla scelta: una, più, oggetti; da trascinare: tutte le alzate se si prende una di loro', () => {
  assert.deepEqual(carteDi(null), []);
  assert.deepEqual(carteDi(''), []);
  assert.deepEqual(carteDi('D7'), ['D7']);
  assert.deepEqual(carteDi(['D7', 'C3']), ['D7', 'C3']);
  assert.deepEqual(carteDi({ carte: ['H13#2'] }), ['H13#2']);
  assert.deepEqual(carteDi({ cards: ['P1'] }), ['P1']);
  assert.deepEqual(carteDi({ fase: 'pesca' }), []);
  assert.deepEqual(carteDi([1, 'S5', null]), ['S5']);
  assert.deepEqual(daTrascinare('C3', ['C3', 'S3']), ['C3', 'S3']);
  assert.deepEqual(daTrascinare('B5', ['C3', 'S3']), ['B5']);
  assert.deepEqual(daTrascinare('B5', []), ['B5']);
});

test('ventaglio: le carte trascinate insieme si aprono attorno al centro', () => {
  assert.deepEqual(ventaglio(0, 1), { dx: 0, rot: 0 });
  assert.deepEqual(ventaglio(0, 2), { dx: -0.15, rot: -3 });
  assert.deepEqual(ventaglio(1, 2), { dx: 0.15, rot: 3 });
  assert.deepEqual(ventaglio(1, 3), { dx: 0, rot: 0 });
  assert.ok(ventaglio(0, 3).rot < 0 && ventaglio(2, 3).rot > 0);
});

test('la carta in volo sopra una carta in tavola si stringe alla sua misura; sopra il tavolo resta grande', () => {
  assert.equal(misuraSopra(120, 400), 1.08);        // il tavolo
  assert.equal(misuraSopra(120, 130), 1.08);        // poco più grande della carta: niente
  assert.equal(misuraSopra(120, 78), 0.65);         // una carta in tavola da 78 px
  assert.equal(misuraSopra(120, 30), 0.5);          // mai sotto metà
  assert.equal(misuraSopra(0, 78), 1.08);
});

test('un gioco senza bersagli e lascia resta al solo tocco', () => {
  assert.equal(conGesti(null), false);
  assert.equal(conGesti({ tap(){} }), false);
  assert.equal(conGesti({ tap(){}, bersagli(){} }), false);
  assert.equal(conGesti({ tap(){}, bersagli(){}, lascia(){} }), true);
});

test('ritorno in mano 260 ms (10 §2)', () => { assert.equal(RITORNO, 260); });

test('motion.js: la carta lasciata dal dito parte da dove l\'ha lasciata (partenza), finché non la si toglie', () => {
  // snapshot su una radice finta: niente carte, solo la partenza imposta. Le durate vengono dai token CSS (P3):
  // qui getComputedStyle finto dà 280ms a ogni token, come con il movimento acceso.
  const g = globalThis;
  const prima = { matchMedia: g.matchMedia, getComputedStyle: g.getComputedStyle, document: g.document };
  g.matchMedia = () => ({ matches: false });
  g.getComputedStyle = () => ({ getPropertyValue: () => '280ms' });
  g.document = { documentElement: {} };
  try {
    const radice = { querySelectorAll: () => [], querySelector: () => null };
    const r = { left: 10, top: 20, width: 60, height: 100 };
    partenza('D7', r);
    const o = snapshot(radice).get('D7');
    assert.deepEqual(o.r, r);
    assert.equal(o.mano, true, 'una carta che non era sul tavolo parte come carta della mano');
    partenza('D7', null);
    assert.equal(snapshot(radice).has('D7'), false);
    // con meno movimento non si anima niente: nessuna partenza
    g.matchMedia = () => ({ matches: true });
    partenza('D7', r);
    assert.equal(snapshot(radice).size, 0);
    partenza('D7', null);
  } finally { Object.assign(g, prima); }
});

test('motion.js: la partenza può essere una funzione, letta all\'istantanea (la carta toccata è ancora in volo, 01 voce 19)', () => {
  const g = globalThis;
  const prima = { matchMedia: g.matchMedia, getComputedStyle: g.getComputedStyle, document: g.document };
  g.matchMedia = () => ({ matches: false });
  g.getComputedStyle = () => ({ getPropertyValue: () => '280ms' });
  g.document = { documentElement: {} };
  try {
    const radice = { querySelectorAll: () => [], querySelector: () => null };
    let dove = { left: 10, top: 300, width: 60, height: 100 };
    partenza('B5', () => dove);
    assert.deepEqual(snapshot(radice).get('B5').r, dove);
    dove = { left: 40, top: 120, width: 60, height: 100 };   // la copia è salita verso il tavolo
    assert.deepEqual(snapshot(radice).get('B5').r, dove, 'si legge dov\'è adesso, non dov\'era quando è partita');
    dove = null;   // la copia non c'è più: nessuna partenza
    assert.equal(snapshot(radice).has('B5'), false);
    partenza('B5', null);
  } finally { Object.assign(g, prima); }
});

// Segnalazione del 18/12/2026 (Burraco): «se ho due carte uguali e ne scarto una, mi fa vedere la partenza di entrambe e poi
// una torna nella mia mano». Il tavolo vuole la copia della forma canonica, che può non essere quella toccata: gesti.js
// scambia il nome delle due copie in mano, così parte quella toccata e la gemella resta ferma.
test('carteDellaMossa: le carte che il gioco dice (carte), altrimenti quelle della mossa', () => {
  assert.deepEqual(carteDellaMossa({ action: { type: 'scarta', card: 'H13#2' }, carte: ['H13#1'] }), ['H13#1'], 'vale quello che dice il gioco');
  assert.deepEqual(carteDellaMossa({ action: { type: 'scarta', card: 'H13#1' } }), ['H13#1']);
  assert.deepEqual(carteDellaMossa({ action: { type: 'cala', cards: ['H5#1', 'H6#1', 'H7#1'] } }), ['H5#1', 'H6#1', 'H7#1']);
  assert.deepEqual(carteDellaMossa({ action: { type: 'gioca', card: 'D7', altra: 'C7' } }), ['D7', 'C7']);
  assert.deepEqual(carteDellaMossa({ action: { type: 'pesca' } }), []);
  assert.deepEqual(carteDellaMossa(null), []);
  assert.deepEqual(carteDellaMossa({ action: { type: 'gioca', card: 3, cards: [null, 'B1'] } }), ['B1'], 'solo i nomi delle carte');
});

test('gemelle: fra due copie della stessa carta parte quella toccata, anche se il tavolo vuole l’altra', () => {
  assert.deepEqual(gemelle(['H13#2'], ['H13#1']), [['H13#2', 'H13#1']], 'il re di cuori: tocchi la seconda copia, il tavolo vuole la prima');
  assert.deepEqual(gemelle(['H13#1'], ['H13#1']), [], 'la copia giusta: niente da scambiare');
  assert.deepEqual(gemelle(['D7'], ['D7']), [], 'un mazzo solo: niente da scambiare');
  assert.deepEqual(gemelle(['J3'], ['J1']), [['J3', 'J1']], 'i jolly sono tutti uguali');
  assert.deepEqual(gemelle(['H2#2'], ['J1']), [], 'una matta non è un jolly');
  assert.deepEqual(gemelle(['H7#1', 'H5#2', 'H6#1'], ['H5#1', 'H6#1', 'H7#1']), [['H5#2', 'H5#1']], 'in una calata si scambia solo la gemella');
  assert.deepEqual(gemelle(['H5#2', 'H5#1'], ['H5#1', 'H5#2']), [], 'tutte e due le copie partono');
  assert.deepEqual(gemelle(['Q9#2', 'F9#2'], ['F9#1', 'Q9#1']), [['Q9#2', 'Q9#1'], ['F9#2', 'F9#1']], 'ogni carta con la sua gemella');
  assert.deepEqual(gemelle(['B7'], ['D3', 'C4']), [], 'le carte prese in tavola (la Scopa) non sono gemelle');
});
