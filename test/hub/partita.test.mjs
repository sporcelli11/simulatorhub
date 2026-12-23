// Prove del guscio della partita (apps/hub/src/partita.js, tv.js): le zone del §6.1 in ogni gioco, la fine con il
// piede fisso, la TV senza mani. Si gioca ogni gioco con mosse valide a caso fino a metà e fino alla fine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../../games/index.js';
import { createMatch, resolveOptions } from '../../packages/engine/src/match.js';

const { phoneGameHTML, finePiede, ULTIMA_PRESA, SENZA_FONTE, chipUltimaPresa, carteUltimaPresa, ESSENZIALE_CON_TV, essenziale } = await import('../../apps/hub/src/partita.js');
const { tvScreen } = await import('../../apps/hub/src/tv.js');
const UI = {};
for (const id of Object.keys(GAMES)) UI[id] = (await import(`../../games/${id}/ui.js`)).default;
const UI_ESC = await import('../../apps/hub/src/cards.js');
const { vincoloBreve } = await import('../../games/burraco/ui.js');

const NAMES = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco'];
const SEATS = { briscola: 2, scopa: 2, scopone: 4, rubamazzo: 2, tressette: 2, 'sette-e-mezzo': 3, cucu: 3, 'mercante-in-rete': 3, 'scala-40': 2, burraco: 4, tombola: 2, oca: 3, quiz: 3, 'nomi-cose-citta': 3 };
const OPTS = { tressette: { punti: 21 }, 'scala-40': { uscita: 'una mano sola' }, burraco: { punti: 0 }, 'sette-e-mezzo': { monete: 10 }, 'mercante-in-rete': { monete: 30 }, tombola: { cartelle: 1 }, 'nomi-cose-citta': { manche: 3, categorie: 3 } };
const rng = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

/** Lo stato come lo manda il tavolo (stateFor) a chi siede al posto seat (null: la TV). */
function stateFor(id, m, seat, phase){
  const n = SEATS[id];
  const members = Array.from({ length: n }, (_, i) => ({ id: `g${i}`, name: NAMES[i], bot: null, capo: i === 0, on: true, seat: i }));
  return { t: 'stato', table: { code: 'ABCDE', phase, game: id, options: m.options, members },
    me: seat == null ? null : { id: `g${seat}`, name: NAMES[seat], capo: seat === 0, seat },
    view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() };
}
// mazzo fisso: con un mazzo a caso una Scala 40 giocata a mosse casuali a volte non finiva entro max mosse (la prova
// «fine in modo TV» cadeva circa una volta su cinque); le mosse restano quelle scelte da rng(17)
const SEME_PROVA = '00000000000000000000000000000011';
function play(id, { until = () => false, max = 20000 } = {}){
  const g = GAMES[id], n = SEATS[id];
  const m = createMatch(g.rules, { seats: n, seed: SEME_PROVA, options: resolveOptions(g.rules, OPTS[id] || {}) });
  const rnd = rng(17);
  for (let k = 0; k < max && !m.status().over && !until(m, k); k++){
    const who = Array.from({ length: n }, (_, s) => s).filter((s) => m.legal(s).length);
    if (!who.length) break;
    const s = who[Math.floor(rnd() * who.length)], legal = m.legal(s);
    m.act(s, legal[Math.floor(rnd() * legal.length)]);
  }
  return m;
}

for (const id of Object.keys(SEATS)){
  test(`${id}: il guscio della partita ha barra, tavolo e cassetto`, () => {
    const m = play(id, { until: (mm, k) => k > 12 && mm.legal(0).length > 0 });
    const html = phoneGameHTML({ code: 'ABCDE' }, stateFor(id, m, 0, 'partita'), UI[id], null);
    assert.match(html, /<header class="tel-barra">\s*<button class="tel-menu" type="button" data-act="menu-tavolo"/);
    // la barra ha «⋯», il nome del gioco e i tuoi conti (09 §4): il codice sta nel menu «⋯»; «Come giocate» si sceglie
    // prima, in partita niente pulsante TV
    const barra = html.match(/<header class="tel-barra">[\s\S]*?<\/header>/)[0];
    assert.match(barra, /<span class="tel-gioco(?: lungo)?">[^<]+<\/span>/);
    assert.doesNotMatch(barra, /<small>|>Tavolo|ABCDE</, 'niente codice scritto nella barra');
    assert.match(barra, /aria-label="Menu del tavolo ABCDE"/);
    assert.doesNotMatch(html, /tel-tv|data-act="(cast|ferma-tv)"/);
    assert.match(html, /<section class="tel-tavolo"/);
    assert.match(html, /<section class="tel-mano cassetto"/);
  });

  test(`${id}: un solo momento con aria-live in ogni momento della partita, mai «a lui» né «a» davanti a vocale`, () => {
    const seen = new Set();
    play(id, { max: 4000, until: (mm, k) => {
      if (k % 3) return false;
      for (const seat of [0, 1]){
        const st = stateFor(id, mm, seat, mm.status().over ? 'fine' : 'partita');
        if (st.table.phase === 'fine') return true;
        const html = phoneGameHTML({ code: 'ABCDE' }, st, UI[id], null);
        assert.equal((html.match(/class="momento[ "]/g) || []).length, 1, `un .momento: ${html.match(/class="momento[^>]*>.{0,60}/g)}`);
        assert.equal((html.match(/aria-live=/g) || []).length, 1, 'una sola zona aria-live sul telefono');
        assert.doesNotMatch(html, /role="status"|mano-avviso/);
        const testo = html.match(/class="momento[^"]*" aria-live="polite"><span[^>]*>(.*?)<\/span><\/p>/s)?.[1].replace(/<[^>]+>/g, ' ') || '';
        seen.add(testo.split(' ')[0]);
        assert.doesNotMatch(testo, /a lui|a lei|\ba [AEIOUÈ]/, testo);
        assert.doesNotMatch(html, /tocca a (lui|lei)|tocca al mazziere/i, 'niente «tocca a» nei posti');
      }
      const tv = tvScreen({ code: 'ABCDE' }, stateFor(id, mm, null, 'partita'), UI[id]).html;
      assert.ok((tv.match(/aria-live=/g) || []).length <= 1, 'al massimo una zona aria-live sulla TV');
      assert.doesNotMatch(tv, /\ba [AEIOUÈ]|a lui/);
      return false;
    } });
    assert.ok(seen.size > 0);
  });

  test(`${id}: la fine ha il pannello che scorre e il piede con le due azioni giuste`, () => {
    const m = play(id);
    assert.ok(m.status().over, 'la partita finisce');
    const capo = phoneGameHTML({ code: 'ABCDE' }, stateFor(id, m, 0, 'fine'), UI[id], null);
    assert.match(capo, /<div class="tel-fine-corpo fine">/);
    assert.match(capo, /<div class="tel-fine-piede"><button class="btn ancora-una" type="button" data-act="ancora"><svg[^]*?<\/svg>Un’altra partita<\/button><button class="btn chiaro" type="button" data-act="cambia-gioco"><svg[^]*?<\/svg>Cambia gioco<\/button><\/div>/);
    const ospite = phoneGameHTML({ code: 'ABCDE' }, stateFor(id, m, 1, 'fine'), UI[id], null);
    assert.match(ospite, /data-act="reazione" data-r="ancora"><svg[^]*?<\/svg>Un’altra partita\?<\/button><button class="btn chiaro" type="button" data-act="esci"><svg[^]*?<\/svg>Esci<\/button>/, 'G14: chi non decide chiede «Un’altra partita?» al tavolo');
    // chi decide: la corona, «Decide», la pedina e il nome del capotavola scritti; al lettore di schermo la frase intera
    assert.match(ospite, /class="tel-fine-nota"><svg[^>]*data-ico="corona"[^]*?<\/svg><span aria-hidden="true">Decide<\/span><span class="pedina avatar g1" aria-hidden="true">A<\/span><span aria-hidden="true">Anna<\/span><span class="solo-voce">Anna decide se continuare a giocare\.<\/span><\/p>/, 'chi decide: la corona e il nome del capotavola');
    assert.doesNotMatch(ospite, /data-act="ancora"/);
  });

  test(`${id}: chi arriva senza posto (seat null, legal vuoto) vede il tavolo e la fine, nessuna mano`, () => {
    const senzaPosto = (m, phase) => ({ ...stateFor(id, m, null, phase), me: { id: 'g9', name: 'Zoe', capo: false, seat: null }, legal: [] });
    const m = play(id, { until: (mm, k) => k > 12 });
    const html = phoneGameHTML({ code: 'ABCDE' }, senzaPosto(m, 'partita'), UI[id], null);
    assert.match(html, /<section class="tel-tavolo"/);
    assert.doesNotMatch(html, /data-play=/, 'nessuna carta da toccare');
    assert.match(html, /class="momento"[^>]*>.*Stai guardando la partita/);
    const end = play(id);
    const fin = phoneGameHTML({ code: 'ABCDE' }, senzaPosto(end, 'fine'), UI[id], null);
    assert.match(fin, /data-r="ancora"><svg[^]*?<\/svg>Un’altra partita\?<\/button><button class="btn chiaro" type="button" data-act="esci"><svg[^]*?<\/svg>Esci/);
    assert.match(fin, /Entrerai alla prossima mano./);
  });

  test(`${id}: la TV disegna il tavolo e la fine, mai una mano`, () => {
    const m = play(id, { until: (mm, k) => k > 12 });
    const st = stateFor(id, m, null, 'partita');
    const { html } = tvScreen({ code: 'ABCDE' }, st, UI[id]);
    assert.match(html, /<main class="tv-tavolo">/);
    assert.doesNotMatch(html, /tel-mano|data-play=/);
    // il codice nella barra: il dato del codice (le lettere sole; la voce le legge una per una), senza «Tavolo»
    assert.match(html, /<span class="dato dato-codice tv-codicino"><span aria-hidden="true">ABCDE<\/span><span class="solo-voce">codice del tavolo A B C D E<\/span><\/span>/);
    // «Tocca ad Anna»: il momento ha la pedina di chi ha il turno, nel colore del suo posto (tocca() di frasi.js), una sola
    const mom = html.match(/<p class="momento tv-momento"[^>]*><span>([\s\S]*?)<\/p>/)?.[1] || '';
    if (/Tocca a/.test(mom)){
      assert.match(mom, /^<span class="chi-fa"><span class="pedina avatar g\d turno" aria-hidden="true">[^<]+<\/span><span class="chi-fa-testo">Tocca a/, mom);
      assert.equal((mom.match(/class="pedina/g) || []).length, 1, `una pedina sola: ${mom}`);
    }
    const end = play(id);
    const fin = tvScreen({ code: 'ABCDE' }, stateFor(id, end, null, 'fine'), UI[id]).html;
    assert.match(fin, /class="tv-fine( fascia)?"/);
    // chi decide se si gioca ancora: la corona, le parole, la sua pedina e il nome
    assert.match(fin, /class="tv-fine-nota"><svg[^>]*data-ico="corona"[^]*?<\/svg><span>Un’altra partita\? Decide<\/span><span class="pedina avatar g\d" aria-hidden="true">[^<]+<\/span><b>[^<]+<\/b><\/p>/);
    // con i dettagli: due colonne, i dettagli aperti tutti a destra (la TV non si scorre)
    const fine = fin.slice(fin.indexOf('class="tv-fine'));
    if (fine.startsWith('class="tv-fine fascia"')){
      // il tavolo mostra il conto dell'ultima smazzata (la tabella e le prese, backlog #7): la fine è una fascia in alto
      // con titolo, classifica e chi decide; la tabella non si ripete nella fascia (ogni dato una volta)
      assert.match(fine, /^class="tv-fine fascia"><div class="fine">(?:<p class="fine-figura">[\s\S]*?<\/p>)?<h2 class="fine-titolo">[^<]+<\/h2>[\s\S]*?<ol class="fine-punti">/);
      assert.doesNotMatch(fine, /class="dettagli"|<table/);
      assert.match(fin, /<div class="tv tv-gioco gioco-[a-z-]+ con-fascia">/);
      const tavolo = fin.slice(fin.indexOf('<main class="tv-tavolo">'), fin.indexOf('</main>'));
      // la Scopa (R1, studio «Dove e contro chi»): chi ha preso i punti al posto della tabella, accanto le prese
      if (id === 'scopa') assert.match(tavolo, /con-prese[\s\S]*<ul class="sc-parti[\s\S]*class="prese prese-tv/);
      else assert.match(tavolo, /con-prese[\s\S]*<details class="dettagli" open>[\s\S]*<table[\s\S]*class="prese prese-tv/);
      assert.equal((fin.match(/<table/g) || []).length, id === 'scopa' ? 0 : 1, 'una tabella al più sullo schermo');
    } else if (fine.includes('class="dettagli"')){
      assert.match(fine, /<div class="fine due( con-prese)?">(?:<div class="fine-festa" aria-hidden="true">[\s\S]*?<\/div>)?<h2 class="fine-titolo">[\s\S]*?<\/h2><div class="fine-colonne"><div class="fine-col">/);
      const destra = fine.slice(fine.indexOf('fine-col-dettagli'));
      assert.equal((fine.match(/<details class="dettagli" open>/g) || []).length, (destra.match(/<details class="dettagli" open>/g) || []).length);
    } else assert.match(fine, /<div class="fine">(?:<div class="fine-festa" aria-hidden="true">[\s\S]*?<\/div>)?(?:<p class="fine-figura">[\s\S]*?<\/p>)?<h2 class="fine-titolo">/);
  });
}

// view.vincolo (PL-C, C8): perché qualcosa è fermo lo scrivono le regole; il momento lo mostra senza riscriverlo.
for (const id of ['tressette', 'scala-40', 'burraco']){
  test(`${id}: il momento mostra view.vincolo a chi è di turno, e solo a lui`, () => {
    const { esc } = UI_ESC;
    let visti = 0;
    play(id, { max: 4000, until: (mm) => {
      for (let seat = 0; seat < SEATS[id]; seat++){
        const st = stateFor(id, mm, seat, 'partita');
        const v = st.view.vincolo;
        if (!v) continue;
        assert.ok(st.legal.length > 0, 'il vincolo c\'è solo nel proprio turno');
        const h = UI[id].hand(st, null);
        // Tressette: «Prima accusa, poi gioca» viene prima (le accuse si fanno giocando la prima carta)
        if (id === 'tressette' && st.legal.some((a) => a.type === 'accusa')) continue;
        // Burraco: la frase in cinque parole al più (sul telefono in partita le parole sono dodici in tutto, 09 §2.5)
        const frase = id === 'burraco' ? vincoloBreve(v) : v;
        if (id === 'burraco') assert.ok(frase.split(/\s+/).length <= 5, `«${frase}»: al più cinque parole`);
        assert.ok(h.includes(esc(frase)), `${seat}: «${frase}» nel momento`);
        visti++;
        if (id === 'scala-40' && st.view.phase === 'pesca' && !st.legal.some((a) => a.da === 'pozzo')){
          // lo scarto fermo: la frase è nell'etichetta di «Prendi»; il tocco la fa dire al momento, un altro la toglie
          assert.ok(h.includes(`data-play="pozzo"`) && !h.includes(`<small>${esc(v)}</small>`));
          assert.deepEqual(UI[id].tap(st, 'pozzo', null), { sel: 'pozzo' });
          assert.ok(UI[id].hand(st, 'pozzo').includes(`<small>${esc(v)}</small>`));
          assert.deepEqual(UI[id].tap(st, 'pozzo', 'pozzo'), { sel: null });
        }
        if (id === 'tressette'){
          // il tocco su una carta ferma la alza e il momento ripete il vincolo
          const ferma = st.view.hand.find((c) => !st.legal.some((a) => a.card === c));
          assert.ok(ferma, 'con il vincolo c\'è almeno una carta ferma');
          assert.deepEqual(UI[id].tap(st, ferma, null), { sel: ferma });
          assert.ok(UI[id].hand(st, ferma).includes(esc(v)));
        }
      }
      return false;
    } });
    assert.ok(visti > 0, 'almeno un vincolo visto in partita');
  });
}

// B-11: gettoni di gioco, mai parole di denaro in ciò che si legge (testo e aria-label), su telefoni, TV e fine
const DENARO = /monet|puntat|soldi|scommess|vincit/i;
const leggibile = (html) => `${html.replace(/<[^>]*>/g, ' ')} ${[...html.matchAll(/aria-label="([^"]*)"/g)].map((x) => x[1]).join(' ')}`;
for (const id of Object.keys(SEATS)){
  test(`${id}: nessuna parola di denaro nel testo visibile (B-11)`, () => {
    const visto = (html, dove) => assert.doesNotMatch(leggibile(html), DENARO, `${dove}: ${leggibile(html).match(new RegExp(`.{0,30}(${DENARO.source}).{0,20}`, 'i'))?.[0]}`);
    const m = play(id, { max: 3000, until: (mm, k) => {
      if (k % 5) return false;
      for (let seat = 0; seat < SEATS[id]; seat++) visto(phoneGameHTML({ code: 'ABCDE' }, stateFor(id, mm, seat, 'partita'), UI[id], null), `telefono ${seat}`);
      visto(tvScreen({ code: 'ABCDE' }, stateFor(id, mm, null, 'partita'), UI[id]).html, 'TV');
      return false;
    } });
    if (!m.status().over) return;
    for (const seat of [0, 1]) visto(phoneGameHTML({ code: 'ABCDE' }, stateFor(id, m, seat, 'fine'), UI[id], null), `fine ${seat}`);
    visto(tvScreen({ code: 'ABCDE' }, stateFor(id, m, null, 'fine'), UI[id]).html, 'fine sulla TV');
  });
}

// B-10: «Chiudi la partita» del Sette e mezzo chiede conferma; senza conferma non si manda nulla
test('sette e mezzo: «Chiudi la partita» apre la conferma, solo «Chiudi» manda la mossa (B-10)', () => {
  const ui = UI['sette-e-mezzo'];
  const m = play('sette-e-mezzo', { until: (mm) => mm.view(0).phase === 'riepilogo' && !mm.view(0).last && mm.legal(0).some((a) => a.type === 'chiudi') });
  const st = stateFor('sette-e-mezzo', m, 0, 'partita');
  assert.equal(st.view.phase, 'riepilogo');
  assert.match(ui.hand(st, null), /data-act="chiudi" aria-label="Chiudi la partita">Chiudi</);
  assert.deepEqual(ui.act(st, 'chiudi', null), { sel: 'chiudi' }, 'il primo tocco apre la conferma, nessuna mossa');
  const conferma = phoneGameHTML({ code: 'ABCDE' }, st, ui, 'chiudi');
  assert.match(conferma, /class="momento tocca"[^>]*><span[^>]*>Vuoi chiudere la partita per tutti\?<\/span>/);
  assert.match(conferma, /<div class="barra-azioni"><button class="btn sm-btn-chiudi-si" type="button" data-act="chiudi">Chiudi<\/button><button class="btn chiaro sm-btn-chiudi-no" type="button" data-act="chiudi-no">Continua a giocare<\/button><\/div>/);
  assert.doesNotMatch(conferma, /data-act="avanti"/, 'con la conferma aperta non c’è altro da toccare');
  assert.deepEqual(ui.act(st, 'chiudi-no', 'chiudi'), { sel: null }, '«Continua» chiude la conferma');
  assert.deepEqual(ui.act(st, 'chiudi', 'chiudi'), { action: { type: 'chiudi' }, sel: null }, '«Chiudi» manda la mossa');
  assert.equal(ui.keep(st, 'chiudi'), 'chiudi', 'la conferma resta aperta se arriva uno stato nuovo');
  // chi non può chiudere: nessuna conferma e nessuna mossa
  const altro = stateFor('sette-e-mezzo', m, 2, 'partita');
  if (!altro.legal.some((a) => a.type === 'chiudi')){
    assert.equal(ui.act(altro, 'chiudi', 'chiudi'), null);
    assert.equal(ui.keep(altro, 'chiudi'), null);
  }
  // la mano dopo: chiudere ora non si può, la scelta si perde
  m.act(m.view(0).banco, { type: 'avanti' });
  const dopo = stateFor('sette-e-mezzo', m, 0, 'partita');
  if (!dopo.legal.some((a) => a.type === 'chiudi')) assert.equal(ui.keep(dopo, 'chiudi'), null);
});

test('striscia del contesto: il posto è sopra il momento, vuoto se nessuno la passa', () => {
  const m = play('briscola', { until: (mm, k) => k > 4 && mm.legal(0).length > 0 });
  const st = stateFor('briscola', m, 0, 'partita');
  const vuota = phoneGameHTML({ code: 'ABCDE' }, st, UI.briscola, null);
  assert.doesNotMatch(vuota, /tel-striscia/);
  const s = '<p class="tel-striscia"><span class="tel-striscia-stato">TV scollegata</span><button class="btn-testo" type="button">Ricollega</button></p>';
  const html = phoneGameHTML({ code: 'ABCDE' }, st, UI.briscola, null, { striscia: s });
  assert.ok(html.indexOf('tel-striscia') < html.indexOf('class="momento'), 'la striscia sta sopra il momento');
  assert.ok(html.indexOf('tel-mano cassetto') < html.indexOf('tel-striscia'), 'dentro il cassetto');
  assert.equal((html.match(/aria-live=/g) || []).length, 1, 'resta una sola zona aria-live');
});

// S21: «La TV si è scollegata · Ricollega» solo al capotavola, in modo TV, quando table.tv passa da più di 0 a 0
test('S21: la striscia della TV scollegata compare e sparisce con table.tv, solo per il capotavola in modo TV', () => {
  const memoria = {};
  globalThis.sessionStorage = { getItem: (k) => (k in memoria ? memoria[k] : null) };
  try {
    const m = play('briscola', { until: (mm, k) => k > 4 && mm.legal(0).length > 0 });
    const end = play('briscola');
    const html = (code, seat, tv, phase = 'partita') => {
      const st = stateFor('briscola', phase === 'fine' ? end : m, seat, phase);
      return phoneGameHTML({ code }, { ...st, table: { ...st.table, code, tv } }, UI.briscola, null);
    };
    // l'icona della TV e lo stato in due parole, poi l'azione
    const striscia = (h) => /class="tel-striscia"><span class="tel-striscia-stato"><svg[^>]*data-ico="tv"[^]*?<\/svg><span>TV scollegata<\/span><\/span><button class="btn-testo" type="button" data-act="cast">Ricollega<\/button><\/p>/.test(h);
    memoria['desco.modo.TVTVA'] = 'tv';
    assert.ok(!striscia(html('TVTVA', 0, 0)), 'nessuna TV vista ancora: niente striscia');
    assert.ok(!striscia(html('TVTVA', 0, 1)), 'TV collegata: niente striscia');
    const giu = html('TVTVA', 0, 0);
    assert.ok(striscia(giu), 'la TV si è scollegata: la striscia c’è');
    assert.ok(giu.indexOf('tel-striscia') < giu.indexOf('class="momento'), 'sopra il momento');
    assert.equal((giu.match(/data-act="cast"/g) || []).length, 1, 'un solo «cast», nella striscia');
    assert.ok(!striscia(html('TVTVA', 1, 0)), 'gli ospiti non la vedono');
    assert.ok(striscia(html('TVTVA', 0, 0, 'fine')), 'anche a fine partita');
    assert.ok(!striscia(html('TVTVA', 0, 2)), 'la TV è tornata: la striscia sparisce');
    // modo telefoni (o modo sconosciuto): mai
    memoria['desco.modo.TELEF'] = 'telefoni';
    html('TELEF', 0, 1);
    assert.ok(!striscia(html('TELEF', 0, 0)), 'modo telefoni: niente striscia');
    html('NOMOD', 0, 1);
    assert.ok(!striscia(html('NOMOD', 0, 0)), 'modo non scritto: niente striscia');
    // senza table.tv (server vecchio): niente
    const st = stateFor('briscola', m, 0, 'partita');
    assert.ok(!striscia(phoneGameHTML({ code: 'TVTVA' }, { ...st, table: { ...st.table, code: 'TVTVA' } }, UI.briscola, null)));
  } finally { delete globalThis.sessionStorage; }
});

// S28: in modo TV, con la TV collegata, il telefono mostra il tuo risultato in una riga e le azioni; la TV la classifica
const { rigaRisultato } = await import('../../apps/hub/src/partita.js');
for (const id of Object.keys(SEATS)){
  test(`${id}: fine in modo TV, una riga sul telefono e la classifica sulla TV (S28); riga di chi vince (M10)`, () => {
    const memoria = { 'desco.modo.FINTV': 'tv', 'desco.modo.FINTE': 'telefoni' };
    globalThis.sessionStorage = { getItem: (k) => (k in memoria ? memoria[k] : null) };
    try {
      const m = play(id);
      assert.ok(m.status().over);
      const st = (code, seat, tv) => { const s = stateFor(id, m, seat, 'fine'); return { ...s, table: { ...s.table, code, tv } }; };
      for (const seat of [0, 1]){
        const corta = phoneGameHTML({ code: 'FINTV' }, st('FINTV', seat, 1), UI[id], null);
        assert.match(corta, /<section class="tel-fine corta"[^>]*>\s*<div class="tel-fine-corpo fine">(?:<p class="fine-figura">[\s\S]*?<\/p>)?<h2 class="fine-titolo">[^<]+<\/h2>(<p class="fine-segna">[^]*?<\/p>)?<\/div>\s*<div class="tel-fine-piede">/, 'una riga (con i punti, se le righe sono due) e le azioni');
        assert.doesNotMatch(corta.slice(corta.indexOf('<section class="tel-fine')), /fine-punti|<table/, 'niente classifica nella fine del telefono');
        assert.match(corta, /class="tel [^"]*fine-corta/);
        const riga = corta.match(/<h2 class="fine-titolo">([^<]+)<\/h2>/)[1];
        assert.ok(riga.split(/\s+/).length <= 8, `una riga corta: «${riga}»`);
        // TV scollegata, modo telefoni o modo non scritto: il telefono mostra tutto
        for (const [code, tv] of [['FINTV', 0], ['FINTE', 1], ['NOMOD', 1]]) assert.match(phoneGameHTML({ code }, st(code, seat, tv), UI[id], null), /<div class="tel-fine-corpo fine">[\s\S]*fine-punti/);
      }
      const tv = tvScreen({ code: 'FINTV' }, st('FINTV', null, 1), UI[id]).html;
      assert.match(tv, /class="tv-fine( fascia)?"[\s\S]*fine-punti/, 'la TV mostra la classifica completa');
      // M10: c'è una riga che si accende (salvo la patta), e al più una riga «mio» per lista
      const full = UI[id].result(stateFor(id, m, 0, 'fine'));
      const r = m.status().result;
      if (!r.draw && id !== 'tombola') assert.match(full, /<li class="vince/, 'la riga di chi vince');
      for (const [, lista] of full.matchAll(/<ol class="fine-punti[^"]*">([\s\S]*?)<\/ol>/g)) if (id !== 'tombola') assert.ok((lista.match(/\bmio\b/g) || []).length <= 1);
    } finally { delete globalThis.sessionStorage; }
  });
}

// backlog #13: alla fine il computer si riconosce, con la parola scritta e nel nome della riga per il lettore di schermo
test('fine: il computer ha «Computer» nella riga e «(computer)» nel nome della riga, in ogni gioco con il computer', () => {
  for (const id of Object.keys(SEATS).filter((x) => GAMES[x].bot)){
    const m = play(id);
    const st = stateFor(id, m, 0, 'fine');
    st.table.members[1] = { ...st.table.members[1], bot: 'normale' };   // Bruno è il computer
    const righe = [...UI[id].result(st).matchAll(/<ol class="fine-punti[^"]*"[^>]*>([\s\S]*?)<\/ol>/g)].flatMap((l) => [...l[1].matchAll(/<li[^>]*aria-label="([^"]*)"[^>]*>([\s\S]*?)<\/li>/g)]);
    const sue = righe.filter((x) => x[1].includes('Bruno'));
    assert.ok(sue.length, `${id}: la riga di Bruno`);
    for (const [, nome, corpo] of sue){
      assert.match(nome, /Bruno \(computer\)/, `${id}: il nome della riga dice che è il computer («${nome}»)`);
      assert.match(corpo, /<span class="persona-segno segno-bot segno-posto segno-computer"><span>Computer<\/span><\/span>/, `${id}: «Computer» scritto`);
    }
  }
});

test('S28: la riga del risultato con i punti quando le righe sono due', async () => {
  const { valoreFine } = await import('../../apps/hub/src/frasi.js');
  const ico = valoreFine(1).match(/<svg[^]*?<\/svg>/)[0];
  assert.deepEqual(rigaRisultato(`<h2 class="fine-titolo">Avete perso</h2><ol class="fine-punti"><li class="vince"><span>Loro</span>${valoreFine(89)}</li><li class="mio"><span>Noi</span>${valoreFine(31)}</li></ol>`),
    { titolo: 'Avete perso', punti: `<p class="fine-segna">${ico}<b>31</b> a <b>89</b> punti</p>` }, 'sotto il nastro i tuoi punti e i loro, con l\'icona e la parola');
  assert.deepEqual(rigaRisultato(`<h2 class="fine-titolo">Hai vinto</h2><ol class="fine-punti"><li class="vince mio"><span>Anna</span>${valoreFine(3, { ico: 'vita' })}</li><li><span>Bruno</span><b>fuori</b></li></ol>`), { titolo: 'Hai vinto', punti: '' });
  assert.deepEqual(rigaRisultato(`<h2 class="fine-titolo">Parità: 60 punti a testa</h2><ol class="fine-punti"><li class="mio">${valoreFine(60)}</li><li>${valoreFine(60)}</li></ol>`), { titolo: 'Parità: 60 punti a testa', punti: '' }, 'il titolo dice già i numeri');
  // Briscola in 3: i primi pari sotto 60, il titolo dice già i punti e la riga resta quella
  assert.deepEqual(rigaRisultato(`<h2 class="fine-titolo">Parità: 50 punti a testa</h2><ol class="fine-punti"><li>${valoreFine(50)}</li><li>${valoreFine(50)}</li><li class="mio">${valoreFine(20)}</li></ol>`), { titolo: 'Parità: 50 punti a testa', punti: '' }, 'in 3 il titolo dice già i punti dei primi');
  assert.deepEqual(rigaRisultato(`<h2 class="fine-titolo">Vince Bruno</h2><ol class="fine-punti"><li class="vince">${valoreFine(9)}</li><li class="mio">${valoreFine(5)}</li><li>${valoreFine(2)}</li></ol>`), { titolo: 'Vince Bruno', punti: '' }, 'tre righe: solo il titolo');
});

// R12 rivisto (valutazione «informazioni come entità», 46): nelle liste dei posti la pillola c'è sempre, anche a 0,
// così le righe hanno la stessa forma; mai «nessuna presa» in parole
test('46: i contatori dei posti ci sono sempre, anche a 0, con la parola; mai «nessuna presa»', () => {
  for (const id of ['briscola', 'scopa', 'scopone', 'tressette', 'rubamazzo', 'scala-40', 'burraco']){
    const m = createMatch(GAMES[id].rules, { seats: SEATS[id], options: resolveOptions(GAMES[id].rules, OPTS[id] || {}) });
    for (const seat of [0, null]){
      const html = UI[id].table(stateFor(id, m, seat, 'partita'));
      assert.doesNotMatch(html, /nessuna presa/, id);
    }
  }
  const m = play('scopa', { until: (mm) => mm.view(0).wonCounts[1] > 0 });
  const html = UI.scopa.table(stateFor('scopa', m, 0, 'partita'));
  // 09 §2.3: i conti sono pillole icona + numero + parola, con il testo intero per chi non vede l'icona; la chiave
  // data-k tiene la pillola la stessa da un disegno all'altro (morph, L1)
  assert.match(html, /class="sc-prese conti-riga">.*?<span class="conta piccola(?: conta-lunga)?" data-k="conta-prese" role="img" aria-label="\d+ (carta presa|carte prese)"><svg/s);
  assert.match(html, /aria-label="\d+ scop[ae]"/, 'le scope ci sono anche a 0');
  assert.match(html, /<span class="conta-parola">(carta presa|carte prese)<\/span>/, 'la parola delle carte prese si vede');
});

test('piede della fine: capotavola e ospite', () => {
  assert.match(finePiede({ me: { capo: true } }), /data-act="ancora".*data-act="cambia-gioco"/);
  assert.match(finePiede({ me: { capo: false }, table: {} }), /data-r="ancora".*data-act="esci"/);
  assert.doesNotMatch(finePiede({ me: { capo: false }, table: { reazioni: false } }), /data-r="ancora"/, 'con le reazioni spente niente «Un’altra partita?»');
});

test('10 §2: le mani lunghe di Burraco e Scala 40 stanno in due file al massimo (poi scorrono di lato)', async () => {
  const { rowsOf, ROW_MAX } = await import('../../games/burraco/ui.js');
  const m = createMatch(GAMES.burraco.rules, { seats: 2, seed: '00000000000000000000000000000005' });
  const s = m.state(), mazzo = [...s.stock, ...s.hands.flat()];
  for (const n of [5, 11, 14, 18, 24, 30, 40]) for (const o of ['seme', 'valore']) for (let k = 0; k < 10; k++){
    const hand = mazzo.slice(k * 4, k * 4 + n);
    const { rows, gaps } = rowsOf(hand, o);
    assert.ok(rows.length <= 2, `burraco, ${n} carte per ${o}: ${rows.map((r) => r.length).join('+')}`);
    assert.deepEqual(rows.flat().slice().sort(), hand.slice().sort(), 'nessuna carta persa o doppia');
    if (n <= ROW_MAX) assert.equal(rows.length, 1, `${n} carte: una fila`);
    for (const r of rows) assert.ok(!gaps.has(r[0]), 'lo stacco non apre mai una fila');
  }
  // Scala 40: oltre 7 carte due file (metà per fila), fino a 7 una
  const s4 = createMatch(GAMES['scala-40'].rules, { seats: 2, seed: '00000000000000000000000000000005', options: resolveOptions(GAMES['scala-40'].rules, OPTS['scala-40']) });
  const html = UI['scala-40'].hand(stateFor('scala-40', s4, 1, 'partita'));
  assert.equal((html.match(/class="s4-fila"/g) || []).length, 2, '13 carte in due file');
  assert.match(html, /<div class="s4-mano"><div class="s4-righe"><div class="s4-fila">/);
});

// 01-voce-degli-utenti.md, voci 19 e 28: il chip «Ultima presa» solo dove la regola tradizionale permette di guardare
// l'ultima presa, con la fonte in docs/gaming-hub/ricerca/. Il 06/12/2026 nessuna ricerca lo dice (per lo Scopone dice
// il contrario): il chip non c'è in nessun gioco, e i giochi con le prese sono elencati con quello che dice la ricerca.
test('ultima presa: il chip solo nei giochi ammessi dalla ricerca (oggi nessuno); con un elenco finto compare, con le carte', async () => {
  const { readFileSync } = await import('node:fs');
  assert.deepEqual(Object.keys(ULTIMA_PRESA), [], 'nessun gioco ha una fonte che lo permetta');
  const ricerca = (f) => readFileSync(new URL(`../../docs/gaming-hub/ricerca/${f}`, import.meta.url), 'utf8');
  assert.match(ricerca('carte-italiane.md'), /Le prese già fatte restano \*\*coperte\*\* \(la memoria è il gioco: non offrire lo storico\)/, 'Scopone: la fonte citata in SENZA_FONTE');
  for (const id of ['briscola', 'tressette', 'scopa', 'scopone', 'rubamazzo']){
    assert.ok(SENZA_FONTE[id], `${id}: che cosa dice la ricerca`);
    // a metà partita, con un'ultima presa nella vista: il chip non compare né nel guscio né da solo
    const m = play(id, { until: (mm, k) => k > 6 && mm.legal(0).length > 0 && carteUltimaPresa(mm.view(0)).length > 0 });
    const st = stateFor(id, m, 0, 'partita');
    assert.ok(carteUltimaPresa(st.view).length >= 2, `${id}: c'è un'ultima presa`);
    assert.equal(chipUltimaPresa(st), '');
    assert.doesNotMatch(phoneGameHTML({ code: 'ABCDE' }, st, UI[id], null), /ultima-presa/);
    // con il gioco ammesso (un elenco finto, come se la ricerca lo dicesse): il chip con le carte, senza data-card
    const chip = chipUltimaPresa(st, { ammessi: { [id]: 'prova' } });
    assert.match(chip, /<details class="ultima-presa" data-k="ultima-presa"><summary class="chip"><svg[^>]*>[\s\S]*?<\/svg><span>Ultima presa<\/span><\/summary>/);
    for (const c of carteUltimaPresa(st.view)) assert.ok(chip.includes(`data-faccia="${c}"`), `${id}: la carta ${c}`);
    assert.doesNotMatch(chip, /data-card=/, 'ogni carta una volta sola per disegno: niente data-card nel chip');
  }
  for (const id of ['tombola', 'sette-e-mezzo', 'burraco']) assert.equal(chipUltimaPresa(stateFor(id, play(id, { until: (mm, k) => k > 4 }), 0, 'partita'), { ammessi: { [id]: 'prova' } }), '', `${id}: niente prese, niente chip`);
});

test('serata a fine partita (scelta D5): da due partite in poi, chi ne ha vinte di più sta sopra; con una sola niente', async () => {
  const { serataHTML } = await import('../../apps/hub/src/partita.js');
  const st = { table: { members: [{ id: 'g1', name: 'Anna' }, { id: 'g2', name: 'Bruno' }, { id: 'c1', name: 'Nonna Ada' }], serata: { partite: 1, voci: [{ id: 'g1', n: 1 }, { id: 'g2', n: 0 }, { id: 'c1', n: 0 }] } } };
  assert.equal(serataHTML(st), '', 'una sola partita: niente da sommare');
  st.table.serata = { partite: 3, voci: [{ id: 'g1', n: 0 }, { id: 'g2', n: 2 }, { id: 'c1', n: 1 }] };
  const html = serataHTML(st);
  assert.match(html, /aria-label="La serata: 3 partite"/);
  assert.deepEqual([...html.matchAll(/<span class="fine-serata-nome">([^<]+)<\/span><b>(\d+)<\/b>/g)].map((m) => m[1] + m[2]), ['Bruno2', 'Nonna Ada1', 'Anna0']);
  assert.equal(serataHTML({ table: { members: [], serata: null } }), '');
});

// Ridondanze, scelta A dell'08/12: con la TV collegata il telefono tiene tavola, momento e mano; i conti della barra
// spariscono e la classe «essenziale» toglie i posti (partita.css). Senza TV e negli altri giochi non cambia niente.
for (const id of Object.keys(SEATS)){
  test(`${id}: telefono essenziale solo con la TV collegata e solo nei giochi con le prese`, () => {
    const m = play(id, { until: (mm, k) => k > 12 && mm.legal(0).length > 0 });
    const st = stateFor(id, m, 0, 'partita');
    const senza = phoneGameHTML({ code: 'ABCDE' }, { ...st, table: { ...st.table, tv: 0 } }, UI[id], null);
    const con = phoneGameHTML({ code: 'ABCDE' }, { ...st, table: { ...st.table, tv: 1 } }, UI[id], null);
    assert.doesNotMatch(senza, /\bessenziale\b/, 'senza TV non cambia niente');
    if (ESSENZIALE_CON_TV.includes(id)){
      assert.match(con, /<div class="tel [^"]*\bessenziale\b/);
      assert.doesNotMatch(con, /class="tel-conti"/, 'i conti stanno sulla TV');
      assert.match(con, /class="tel-tavolo"/, 'le carte in tavola restano');
      assert.match(con, /class="tel-mano cassetto"/, 'la mano resta');
    } else {
      assert.doesNotMatch(con, /\bessenziale\b/, 'qui i posti sono il gioco');
      assert.equal(/class="tel-conti"/.test(con), /class="tel-conti"/.test(senza));
    }
    // chi guarda senza posto e la fine partita restano come sono
    assert.equal(essenziale({ ...st, table: { ...st.table, phase: 'fine', tv: 1 } }), false);
    assert.equal(essenziale({ ...st, me: { ...st.me, seat: null }, table: { ...st.table, tv: 1 } }), false);
  });
}
