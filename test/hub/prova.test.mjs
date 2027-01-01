// «Fai un giro di prova» (apps/hub/src/prova.js, prova-tavolo.js, games/prove.js): ogni gioco ha il suo giro, il giro
// arriva in fondo facendo solo le mosse accese, i punti da toccare si ricavano dall'interfaccia vera del gioco,
// «Ricomincia» e «Indietro» riportano il tavolo com'era, e niente di tutto questo tocca i ricordi del telefono.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../../games/index.js';
import { giocabili } from '../../games/catalog.js';
import { PROVE, haProva } from '../../games/prove.js';
import { creaTavoloProva, CODICE_PROVA, semeDa } from '../../apps/hub/src/prova-tavolo.js';
import { creaGuida, strada } from '../../apps/hub/src/prova.js';
import { isCode } from '../../services/table/src/table.js';
import { isSeed } from '../../packages/engine/src/rng.js';

const uiDi = async (id) => (await import(`../../games/${id}/ui.js`)).default;
async function giro(id){
  const pr = PROVE[id], ui = await uiDi(id);
  const tavolo = await creaTavoloProva({ games: GAMES, gioco: id, posti: pr.posti, opzioni: pr.opzioni || {}, seme: pr.seme, altri: pr.altri || null, prepara: pr.prepara || null });
  const coda = [];
  const guida = creaGuida({ tavolo, passi: pr.passi, zitte: pr.zitte || [], ui, dopo: (fn) => coda.push(fn) });
  const scarica = () => { let n = 0; while (coda.length && n++ < 2000) coda.shift()(); };
  return { pr, ui, tavolo, guida, scarica };
}
/** Fa tutto il giro come una persona che segue la guida. → i passi visti: [{ i, testo, bersagli, attesa }] */
/** La mossa da mandare: quella del passo, o l'esempio dove il passo accetta un testo libero. */
const mossaDi = (pr, p, tavolo) => pr.passi[p.i].esempio?.(tavolo.stato()) || p.attesa;
async function percorri({ pr, guida, scarica, tavolo, ui }, fino = Infinity){
  const visti = [];
  for (let k = 0; k < 200; k++){
    scarica();
    const p = guida.passo();
    if (!visti.some((v) => v.i === p.i && v.testo === p.testo)) visti.push({ i: p.i, testo: p.testo, bersagli: p.bersagli, attesa: p.attesa, strada: p.attesa ? strada(ui, tavolo.stato(), p.attesa) : null });
    if (p.fine || p.i >= fino) return visti;
    if (p.puoAvanti){ guida.avanti(); continue; }
    if (p.attesa){ assert.deepEqual(await guida.manda({ t: 'mossa', action: mossaDi(pr, p, tavolo) }), { ok: true }); continue; }
    assert.fail(`il giro si ferma al passo ${p.i + 1}: ${p.testo}`);
  }
  assert.fail('il giro non finisce');
}

test('ogni gioco che si gioca ha il suo giro di prova', () => {
  for (const g of giocabili()) assert.ok(haProva(g.id), `manca il giro di prova di ${g.id}`);
  for (const id of Object.keys(PROVE)) assert.ok(GAMES[id], `giro di prova di un gioco che non c'è: ${id}`);
});

test('il tavolo di prova non è un tavolo vero e parte sempre dalle stesse carte', async () => {
  assert.equal(isCode(CODICE_PROVA), false, 'il codice di prova non può essere il codice di un tavolo');
  assert.ok(isSeed(semeDa('briscola-1')));
  assert.notEqual(semeDa('a'), semeDa('b'));
  const a = await creaTavoloProva({ games: GAMES, gioco: 'briscola', posti: 2, seme: 'x' });
  const b = await creaTavoloProva({ games: GAMES, gioco: 'briscola', posti: 2, seme: 'x' });
  assert.deepEqual(a.stato().view, b.stato().view);
  assert.equal(a.stato().me.seat, 0);
  assert.equal(a.stato().table.code, CODICE_PROVA);
});

// nella Tombola i numeri escono da soli e si segnano da soli (rules.automatica, 20/12): chi prova guarda soltanto
const SENZA_MOSSE = new Set(['tombola']);
for (const id of Object.keys(PROVE)){
  test(`${id}: il giro arriva in fondo, con un punto da toccare per ogni mossa`, async () => {
    const g = await giro(id);
    const visti = await percorri(g);
    const ultimo = g.guida.passo();
    assert.ok(ultimo.fine, 'si arriva all’ultimo passo');
    assert.equal(ultimo.i, g.pr.passi.length - 1);
    const mosse = visti.filter((v) => v.attesa);
    if (SENZA_MOSSE.has(id)) assert.equal(mosse.length, 0, 'qui chi prova non fa mosse');
    else assert.ok(mosse.length >= 1, 'almeno una mossa la fa chi prova');
    for (const v of visti){
      assert.ok(v.testo && v.testo.length > 3, `passo ${v.i + 1} senza testo`);
      assert.ok(v.testo.split(/\s+/).length <= 28, `passo ${v.i + 1} troppo lungo: ${v.testo}`);
      assert.doesNotMatch(v.testo, /soldi|scommess|vincit/i, v.testo);
      assert.doesNotMatch(v.testo, /undefined|\bnull\b|NaN|\[object/, v.testo);
      if (v.attesa) assert.ok(v.bersagli.length >= 1, `passo ${v.i + 1}: nessun punto acceso per la mossa`);
    }
    // la partita non è finita: il giro è un assaggio, non scrive risultati
    assert.equal(g.tavolo.finita(), false);
  });

  test(`${id}: passa solo la mossa del passo; «Ricomincia» e «Indietro» riportano il tavolo com’era`, { skip: SENZA_MOSSE.has(id) && 'nessuna mossa da fare' }, async () => {
    const g = await giro(id);
    const inizio = JSON.stringify(g.tavolo.stato().view);
    const primoTesto = g.guida.passo().testo;
    // fino alla prima mossa
    let p;
    for (let k = 0; k < 50; k++){ g.scarica(); p = g.guida.passo(); if (p.attesa) break; assert.ok(p.puoAvanti, `fermo prima della prima mossa (passo ${p.i + 1})`); g.guida.avanti(); }
    assert.ok(p.attesa);
    const prima = JSON.stringify(g.tavolo.stato().view);
    const altra = (g.tavolo.stato().legal || []).find((a) => JSON.stringify(a) !== JSON.stringify(p.attesa));
    if (altra){
      const r = await g.guida.manda({ t: 'mossa', action: altra });
      assert.equal(r.ok, false, 'una mossa diversa non passa');
      assert.equal(JSON.stringify(g.tavolo.stato().view), prima, 'e il tavolo non cambia');
    }
    const passoMossa = p.i;
    assert.deepEqual(await g.guida.manda({ t: 'mossa', action: mossaDi(g.pr, p, g.tavolo) }), { ok: true });
    g.scarica();
    assert.notEqual(JSON.stringify(g.tavolo.stato().view), prima);
    // indietro: di nuovo alla mossa, con il tavolo di prima
    for (let k = 0; k < 20 && g.guida.passo().i > passoMossa; k++){ g.guida.indietro(); g.scarica(); }
    assert.equal(g.guida.passo().i, passoMossa);
    assert.equal(JSON.stringify(g.tavolo.stato().view), prima, 'Indietro rimette il tavolo com’era');
    assert.deepEqual(g.guida.passo().attesa, p.attesa);
    // di nuovo fino in fondo, poi ricomincia
    await percorri(g);
    g.guida.ricomincia(); g.scarica();
    assert.equal(g.guida.passo().i, 0);
    assert.equal(g.guida.passo().testo, primoTesto);
    assert.equal(JSON.stringify(g.tavolo.stato().view), inizio, 'Ricomincia rimette le carte di partenza');
    // e il secondo giro è uguale al primo
    const due = await percorri(g);
    assert.ok(due.at(-1).testo);
  });
}

test('le mosse con le carte hanno una strada nell’interfaccia vera (tocchi su carta e punto d’arrivo)', async () => {
  for (const id of ['briscola', 'scopa', 'rubamazzo', 'scopone', 'tressette', 'burraco']){
    const g = await giro(id);
    const visti = await percorri(g);
    for (const v of visti.filter((x) => x.attesa?.card || x.attesa?.cards)) assert.ok(v.strada?.length, `${id}, passo ${v.i + 1}: nessuna strada per ${JSON.stringify(v.attesa)}`);
  }
});

test('mimi: il tempo che scade da solo non dà avvisi e non cambia il tavolo', async () => {
  const g = await giro('mimi');
  for (let k = 0; k < 20; k++){ g.scarica(); const p = g.guida.passo(); if (p.attesa?.type === 'indovinata') break; if (p.puoAvanti) g.guida.avanti(); else if (p.attesa) await g.guida.manda({ t: 'mossa', action: p.attesa }); }
  const prima = JSON.stringify(g.tavolo.stato().view);
  assert.deepEqual(await g.guida.manda({ t: 'mossa', action: { type: 'tempo' } }), { ok: true, ignorato: true });
  assert.equal(JSON.stringify(g.tavolo.stato().view), prima);
});

test('nel giro di prova il tempo non corre: nessuna clessidra e nessun conto, in nessun gioco', async () => {
  for (const id of Object.keys(PROVE)){
    const g = await giro(id), stato = g.tavolo.stato;
    g.tavolo.stato = () => { const st = stato(); assert.equal(st.table.scade, undefined, `${id}: tempo per mossa`); assert.equal(st.table.orologio, undefined, `${id}: orologio`); return st; };
    await percorri(g);
  }
});
