// Scene degli eventi (redesign/13-movimento-e-feedback.md §5): la logica pura di apps/hub/src/scena.js (livelli, chiavi,
// segni nell'HTML, scelta della scena e del posto, tempi) e gli eventi che i giochi annunciano. Le misure nel browser
// (scena che non copre le carte, tocco che la chiude) sono nelle prove e2e.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIVELLI, livelloDi, chiaveScena, scena, scegliScena, scegliPosto, scegliForma, formeDi, tempi, spazioScene, dopoDisegno, azzeraScene } from '../../apps/hub/src/scena.js';
import { evento } from '../../apps/hub/src/frasi.js';
import { readFileSync } from 'node:fs';
import { GAMES } from '../../games/index.js';
import { createMatch, resolveOptions } from '../../packages/engine/src/match.js';
import scopaUI from '../../games/scopa/ui.js';
import tressetteUI from '../../games/tressette/ui.js';

const UI = { scopa: scopaUI, tressette: tressetteUI };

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

test('forma: una targa più alta del tavolo (tavolo basso) lascia il posto all\'etichetta, che sta dentro', () => {
  const area = R(0, 100, 400, 70);   // un tavolo alto 70 px
  const forme = [{ misura: { w: 200, h: 100 }, verso: null }, { misura: { w: 160, h: 50 }, verso: null }];
  const p = scegliForma({ area, forme });
  assert.equal(p.i, 1, JSON.stringify(p));
  assert.equal(p.coperto, 0);
  assert.ok(p.top >= 100 && p.top + 50 <= 170, `dentro il tavolo: ${p.top}`);
  // se non sta nessuna, la parte che esce conta: vince quella che esce meno
  const q = scegliForma({ area, forme: [{ misura: { w: 200, h: 100 } }, { misura: { w: 200, h: 80 } }] });
  assert.equal(q.i, 1, JSON.stringify(q));
  assert.equal(q.coperto, 200 * 80 - 200 * 54);
});

test('forma: una targa più larga del tavolo (titolo lungo, telefono stretto) lascia il posto all\'etichetta', () => {
  const area = R(0, 80, 360, 560);
  const forme = [{ misura: { w: 372, h: 92 }, verso: null }, { misura: { w: 250, h: 50 }, verso: null }];
  const p = scegliForma({ area, forme });
  assert.equal(p.i, 1, JSON.stringify(p));
  assert.equal(p.coperto, 0);
});

// ---------- lo spazio delle chiavi: una partita nuova, scene nuove ----------
// Un browser finto, quanto basta a dopoDisegno e mostraScena (la scena si apre in uno strato che nessuno guarda): così
// si prova il percorso vero, dai segni nell'HTML del gioco alla scena mostrata o no.
function browserFinto(){
  const el = () => ({ style: {}, className: '', innerHTML: '', isConnected: true, append(){}, setAttribute(){}, remove(){}, querySelector: () => null,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 200, bottom: 60, width: 200, height: 60 }) });
  Object.assign(globalThis, { document: { createElement: el, body: el(), documentElement: {}, addEventListener(){} }, innerWidth: 400, innerHeight: 800,
    getComputedStyle: () => ({ getPropertyValue: () => '' }) });
}
function viaBrowser(){ azzeraScene(); for (const k of ['document', 'innerWidth', 'innerHeight', 'getComputedStyle']) delete globalThis[k]; }
/** I segni di scena nell'HTML di un gioco, come elementi finti (data-k e dataset). */
const segniDi = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)].map(([, a]) => {
  const at = Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
  return { getAttribute: (n) => (n === 'data-k' ? at.k : null), dataset: { ...at }, parentElement: null };
});
/** Una scheda del browser come main.js: lo spazio si conta a ogni stato mostrato (step), poi il disegno; la schermata è
 *  nuova quando si passa dal salotto al gioco. → (stato, ui) → la scena mostrata («titolo chiave»), o null */
function scheda(){
  const conta = spazioScene();
  let prima = null;
  return (st, ui) => {
    const spazio = conta(st);
    const html = st.view ? ui.table(st) : '';
    const nuova = !prima || !prima.view !== !st.view;
    prima = st;
    const sc = dopoDisegno({ querySelectorAll: (sel) => (sel === '.scena-segno' ? segniDi(html) : []), querySelector: () => null }, { spazio, nuova });
    return sc ? `${sc.titolo} ${sc.chiave}` : null;
  };
}
const gente = (n) => Array.from({ length: n }, (_, i) => ({ id: `g${i}`, name: ['Ada', 'Bruno', 'Carla', 'Dario'][i], seat: i }));
const tavolo = (game, phase, played, n) => ({ code: 'ABCDE', game, phase, played, members: gente(n) });

test('spazio delle scene: cambia a ogni partita che comincia, anche dopo «Interrompi» o un cambio di regole', () => {
  const sp = spazioScene();
  const st = (phase, played = 0, game = 'scopa', code = 'ABCDE') => ({ table: { code, game, phase, played } });
  const a = sp(st('partita'));
  assert.equal(sp(st('partita')), a, 'un altro stato della stessa partita: stesso spazio');
  assert.equal(sp(st('salotto')), a, '«Interrompi»: si torna al salotto, played non cambia');
  const b = sp(st('partita'));
  assert.notEqual(b, a, 'la partita dopo «Interrompi» ha un altro spazio');
  sp(st('salotto')); const c = sp(st('partita'));   // regole cambiate: il messaggio «gioco» passa dal salotto
  assert.notEqual(c, b);
  // il fotogramma dell'ultima presa: fase 'partita' imposta su uno stato già finito (status.over), played già cresciuto
  assert.equal(sp({ table: { code: 'ABCDE', game: 'scopa', phase: 'partita', played: 1 }, status: { over: true } }), c, 'il fotogramma dell\'ultima presa: la stessa partita');
  assert.equal(sp(st('fine', 1)), c, 'la fine resta nello spazio della partita appena finita');
  const d = sp(st('partita', 1));
  assert.notEqual(d, c, '«Ancora»');
  assert.match(sp(st('partita', 1, 'briscola')), /^briscola:/, 'il gioco nello spazio');
  assert.notEqual(sp(st('partita', 0, 'scopa', 'FGHJK')), d, 'un altro tavolo già in partita: una partita nuova');
  assert.equal(sp(null), '', 'senza stato nessuno spazio');
});

test('spazio delle scene: ricollegandosi dopo «Ancora» (fine e via non visti) è una partita nuova', () => {
  const sp = spazioScene();
  const st = (phase, played, over = false) => ({ table: { code: 'ABCDE', game: 'mercante-in-rete', phase, played }, status: { over } });
  const a = sp(st('partita', 0));
  assert.equal(sp(st('partita', 0)), a, 'ricollegandosi nella stessa partita: lo stesso spazio');
  // la scheda perde il collegamento; la partita finisce (played 1) e il capotavola tocca «Ancora». Al rientro il primo
  // stato è già la partita dopo: fase 'partita' come prima, played cresciuto, partita non finita
  const b = sp(st('partita', 1));
  assert.notEqual(b, a, 'la partita dopo «Ancora», vista solo al rientro, ha un altro spazio');
  assert.equal(sp(st('partita', 1)), b, 'gli stati dopo restano nello stesso spazio');
  assert.equal(sp(st('partita', 2, true)), b, 'il fotogramma dell\'ultima presa (già finita, played cresciuto) no');
  assert.equal(sp(st('fine', 2, true)), b, 'la fine nemmeno');
  assert.notEqual(sp(st('partita', 3)), b, 'due partite perse durante il rientro: un altro spazio');
});

/** Una partita di Scopa in due, sempre la stessa (stesso seme, stesse mosse: le chiavi delle scene sono le stesse),
 *  vista da una scheda (vedi) fino alla prima Scopa! o a `mosse` mosse. played: le partite finite prima; dopo: lo stato
 *  mostrato prima del primo stato di questa partita (al rientro passa dai fotogrammi, come in main.js).
 *  → { mosse, viste: le scene mostrate, ultimo: l'ultimo stato mostrato } */
function partitaScopa(vedi, { mosse = Infinity, played = 0, dopo = null } = {}){
  const ui = UI.scopa, g = GAMES.scopa;
  const m = createMatch(g.rules, { seats: 2, seed: '5c09a5c09a5c09a5c09a5c09a5c09a5c', options: resolveOptions(g.rules, {}) });
  const st = () => ({ table: tavolo('scopa', 'partita', played, 2), me: { id: 'g0', seat: 0 }, view: m.view(0), legal: m.legal(0), status: m.status() });
  const viste = [];
  for (const f of dopo?.view ? ui.frames(dopo, st()) : [{ state: st() }]) viste.push(vedi(f.state, ui));
  let k = 0, ultimo = st();
  for (; k < mosse && !m.status().over && !viste.some((x) => x?.startsWith('Scopa!')); k++){
    const prima = st(), t = m.status().turn;
    if (t == null) m.act(0, { type: 'avanti' }); else { const l = m.legal(t); m.act(t, l.find((a) => a.take?.length) || l[0]); }
    for (const f of ui.frames(prima, st())) viste.push(vedi(f.state, ui));
    ultimo = st();
  }
  return { mosse: k, viste: viste.filter(Boolean), ultimo };
}

test('spazio delle scene: dopo «Interrompi» la stessa Scopa! della partita nuova si vede di nuovo', () => {
  browserFinto();
  try {
    const vedi = scheda();
    // si gioca fino alla prima Scopa!, poi «Interrompi», poi da capo le stesse mosse
    const prima = partitaScopa(vedi);
    assert.ok(prima.viste.some((x) => x.startsWith('Scopa!')), `nella prima partita si vede la Scopa!: ${prima.viste}`);
    vedi({ table: tavolo('scopa', 'salotto', 0, 2), me: { id: 'g0', seat: null } }, UI.scopa);   // «Interrompi»: played resta 0
    assert.deepEqual(partitaScopa(vedi, { mosse: prima.mosse }).viste, prima.viste, 'la partita dopo «Interrompi» mostra le stesse scene, con le stesse chiavi');
  } finally { viaBrowser(); }
});

test('spazio delle scene: ricollegandosi dopo «Ancora» la stessa Scopa! della partita nuova si vede di nuovo', () => {
  browserFinto();
  try {
    const vedi = scheda();
    const prima = partitaScopa(vedi);
    assert.ok(prima.viste.some((x) => x.startsWith('Scopa!')), `nella prima partita si vede la Scopa!: ${prima.viste}`);
    // il collegamento cade: la partita finisce (played 1) e il capotavola tocca «Ancora» senza che la scheda lo veda.
    // net.js si ricollega da solo (niente enter(), niente schermata nuova): il primo stato è la partita dopo, già iniziata
    const dopo = partitaScopa(vedi, { mosse: prima.mosse, played: 1, dopo: prima.ultimo });
    // l'avvio della smazzata (regia del 13/12): nella prima partita è sulla schermata appena aperta (si segna come visto),
    // al rientro no, quindi lì si vede; le altre scene sono le stesse
    const senzaAvvio = (v) => v.filter((x) => !/-avvio-/.test(x));
    assert.deepEqual(senzaAvvio(dopo.viste), senzaAvvio(prima.viste), 'la partita dopo il rientro mostra le stesse scene, con le stesse chiavi');
  } finally { viaBrowser(); }
});

test('spazio delle scene: il fotogramma dell\'ultima presa del Tressette non ripete le accuse della smazzata decisiva', () => {
  const ui = UI.tressette;
  const g = GAMES.tressette;
  browserFinto();
  try {
    const vedi = scheda();
    let provate = 0;
    for (let k = 1; k < 60 && provate < 3; k++){
      const m = createMatch(g.rules, { seats: 2, seed: k.toString(16).padStart(32, '0'), options: resolveOptions(g.rules, { punti: 21 }) });
      const st = () => ({ table: tavolo('tressette', m.status().over ? 'fine' : 'partita', m.status().over ? 1 : 0, 2), me: { id: 'g0', seat: 0 }, view: m.view(0), legal: m.legal(0), status: m.status() });
      // la partita intera, stato per stato e fotogramma per fotogramma, come la vede il telefono
      vedi({ table: tavolo('tressette', 'salotto', 0, 2), me: { id: 'g0', seat: null } }, ui);
      vedi(st(), ui);
      let ultimi = [];
      while (!m.status().over){
        const prima = st(), t = m.status().turn;
        if (t == null) m.act(0, { type: 'avanti' }); else { const l = m.legal(t); m.act(t, l.find((a) => a.type === 'accusa') || l[0]); }
        const fr = ui.frames(prima, st());
        ultimi = fr.map((f) => ({ f, titolo: vedi(f.state, ui) }));
      }
      // l'ultima presa: il fotogramma (fase 'partita' imposta su uno stato già finito) e la fine
      const [presa] = ultimi;
      if (ultimi.length < 2 || !segniDi(ui.table(presa.f.state)).length) continue;
      provate++;
      assert.equal(presa.f.state.table.phase, 'partita');
      assert.equal(presa.f.state.table.played, 1, 'played è già cresciuto');
      assert.deepEqual(ultimi.map((x) => x.titolo), [null, null], `seme ${k}: le accuse già annunciate non ripartono`);
    }
    assert.ok(provate > 0, 'almeno una partita con accuse nella smazzata decisiva');
  } finally { viaBrowser(); }
});

test('la scena non ferma mai un tocco né un trascinamento: strato e scena senza eventi del puntatore', () => {
  const css = readFileSync(new URL('../../apps/hub/src/scena.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const regola = (sel) => css.match(new RegExp(`(?:^|\\})\\s*${sel.replace(/[.]/g, '\\.')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  for (const sel of ['.scene-strato', '.scena']) assert.match(regola(sel), /pointer-events:\s*none/, `${sel}: pointer-events none`);
  // nessuna parte della scena riprende i tocchi (gesti.js li ascolta su #app, il clic cerca [data-act] sotto il dito)
  assert.doesNotMatch(css, /pointer-events:\s*(auto|all|visible)/, 'nessun pointer-events che riprende i tocchi');
  assert.doesNotMatch(css, /cursor:\s*pointer/, 'la scena non si tocca: niente manina');
});

test('segno con il disegno del gioco (il pezzo della promozione): un <svg> fisso al posto dell\'icona; altro HTML non passa', (t) => {
  const svg = '<svg class="sk-p sk-b" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="3"/></svg>';
  const h = scena({ livello: 2, titolo: 'Promozione a donna', disegno: svg, chiave: 'd1' }) + scena({ livello: 2, titolo: 'Furbo', disegno: '<img src=x onerror=alert(1)>', chiave: 'd2' });
  assert.match(h, /data-disegno="&lt;svg class=&quot;sk-p sk-b&quot;/, 'nel segno il disegno è testo sicuro');
  // il browser legge gli attributi già decodificati (dataset)
  const dec = (x) => x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const segni = segniDi(h).map((e) => ({ ...e, dataset: Object.fromEntries(Object.entries(e.dataset).map(([k, v]) => [k, dec(v)])) }));
  browserFinto();
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const viste = [];
  const crea = document.createElement;
  document.createElement = () => { const e = crea(); viste.push(e); return e; };
  try {
    const radice = { querySelectorAll: (sel) => (sel === '.scena-segno' ? segni : []), querySelector: () => null };
    dopoDisegno(radice, { spazio: 'disegno' });
    assert.ok(viste.some((e) => e.innerHTML.includes(`<span class="scena-icona scena-disegno">${svg}</span>`)), 'il pezzo nella targa');
    t.mock.timers.tick(2500);
    const furbo = viste.find((e) => e.innerHTML.includes('Furbo'));
    assert.ok(furbo, 'la seconda scena si vede');
    assert.doesNotMatch(furbo.innerHTML, /<img|scena-disegno/, 'senza il disegno che non è un svg');
  } finally { document.createElement = crea; viaBrowser(); }
});

test('scene in fila: due eventi nello stesso disegno si vedono tutti e due, il più importante prima', (t) => {
  browserFinto();
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const viste = [];
  const crea = document.createElement;
  document.createElement = () => { const e = crea(); viste.push(e); return e; };
  try {
    const html = scena({ livello: 2, titolo: 'Pozzetto', chiave: 'p1' }) + scena({ livello: 3, titolo: 'Burraco pulito', chiave: 'b1' });
    const radice = { querySelectorAll: (sel) => (sel === '.scena-segno' ? segniDi(html) : []), querySelector: () => null };
    const sc = dopoDisegno(radice, { spazio: 'fila' });
    assert.equal(sc.titolo, 'Burraco pulito', 'prima la targa');
    assert.ok(!viste.some((e) => e.innerHTML.includes('Pozzetto')), 'l\'etichetta aspetta');
    t.mock.timers.tick(2500);
    assert.ok(viste.some((e) => e.innerHTML.includes('Pozzetto')), 'finita la targa, tocca all\'etichetta');
    // un evento rimasto in coda troppo a lungo non si mostra più
    const h2 = scena({ livello: 3, titolo: 'Chiusura', chiave: 'c1' }) + scena({ livello: 2, titolo: 'Tardi', chiave: 't1' });
    const r2 = { querySelectorAll: (sel) => (sel === '.scena-segno' ? segniDi(h2) : []), querySelector: () => null };
    t.mock.timers.tick(5000);
    dopoDisegno(r2, { spazio: 'fila' });
    t.mock.timers.setTime(Date.now() + 10000);
    t.mock.timers.tick(2500);
    assert.ok(!viste.some((e) => e.innerHTML.includes('Tardi')), 'dopo 4 s di attesa l\'etichetta si lascia perdere');
  } finally { document.createElement = crea; viaBrowser(); }
});

test('il gioco passa sotto la scena aperta (una carta giocata dove si era posata): la scena si chiude prima del tempo', (t) => {
  browserFinto();
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const tolte = [];
  const crea = document.createElement;
  document.createElement = () => { const e = crea(); e.remove = () => tolte.push(e); return e; };
  try {
    const html = scena({ livello: 3, titolo: 'Chiama Anna', sotto: '81 punti da fare', chiave: 'chiama-1' });
    let carte = [];
    const radice = { querySelectorAll: (sel) => (sel === '.scena-segno' ? segniDi(html) : sel.includes('[data-card]') ? carte : []), querySelector: () => null };
    assert.equal(dopoDisegno(radice, { spazio: 'sotto' }).titolo, 'Chiama Anna');
    // un disegno con niente di nuovo sotto (il browser finto mette la scena in 0,0-200,60): la scena resta
    dopoDisegno(radice, { spazio: 'sotto' });
    assert.equal(tolte.length, 0, 'niente sotto: la scena resta');
    // una carta lontana dalla scena non la chiude
    carte = [{ getBoundingClientRect: () => ({ left: 250, top: 300, right: 310, bottom: 390, width: 60, height: 90 }) }];
    dopoDisegno(radice, { spazio: 'sotto' });
    assert.equal(tolte.length, 0, 'una carta altrove: la scena resta');
    // la prima carta giocata finisce sotto la scena: la scena lascia il posto al gioco
    carte.push({ getBoundingClientRect: () => ({ left: 20, top: 10, right: 80, bottom: 100, width: 60, height: 90 }) });
    dopoDisegno(radice, { spazio: 'sotto' });
    assert.equal(tolte.length, 1, 'la carta sotto la scena: la scena si chiude');
  } finally { document.createElement = crea; viaBrowser(); }
});

test('la partita finisce con una scena aperta: la scena si chiude e il foglio del risultato resta libero', (t) => {
  browserFinto();
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const tolte = [];
  const crea = document.createElement;
  document.createElement = () => { const e = crea(); e.remove = () => tolte.push(e); return e; };
  try {
    const html = scena({ livello: 3, titolo: 'Quanti punti?', chiave: 'finale-1' }) + scena({ livello: 2, titolo: 'Poi', chiave: 'finale-2' });
    let finita = false;
    const radice = { querySelectorAll: (sel) => (sel === '.scena-segno' ? segniDi(html) : []), querySelector: (sel) => (finita && sel.includes('.tv-fine') ? {} : null) };
    assert.equal(dopoDisegno(radice, { spazio: 'finale' }).titolo, 'Quanti punti?');
    finita = true;
    assert.equal(dopoDisegno(radice, { spazio: 'finale' }), null);
    t.mock.timers.tick(6000);
    assert.ok(tolte.length >= 1, 'la scena aperta si chiude');
    assert.ok(!tolte.some((e) => String(e.innerHTML).includes('>Poi<')), 'quella in coda non si mostra più');
  } finally { document.createElement = crea; viaBrowser(); }
});
