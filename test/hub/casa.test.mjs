// Il tavolo di casa (apps/hub/src/net.js, connectCasa): contro il computer senza rete. Lo stesso tavolo del server
// dentro la pagina: una partita intera arriva in fondo, la vista non mostra le carte del computer, una pagina
// ricaricata riprende la partita dov'era, e un tavolo nuovo non si porta dietro quello di prima.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../../games/index.js';
import { giocabili } from '../../games/catalog.js';
import { connectCasa, azzeraCasa, CODICE_CASA, senzaRete } from '../../apps/hub/src/net.js';
import { isCode } from '../../services/table/src/table.js';

/** Un dispositivo finto: archivio in memoria, orologio che avanza solo quando lo dice la prova. */
function dispositivo(){
  const dati = new Map();
  let ora = 1_800_000_000_000, n = 0;
  const sveglie = new Map();
  return {
    deposito: { get: (k) => dati.get(k) ?? null, set: (k, v) => dati.set(k, v) },
    adesso: () => ora,
    dopo: (fn, ms) => { sveglie.set(++n, { fn, at: ora + ms }); return n; },
    annulla: (id) => sveglie.delete(id),
    /** Fa suonare la prossima sveglia. → false se non ce n'è */
    suona(){
      const [id, s] = [...sveglie].sort((a, b) => a[1].at - b[1].at)[0] || [];
      if (!id) return false;
      sveglie.delete(id); ora = Math.max(ora, s.at); s.fn(); return true;
    },
    passa(ms){ ora += ms; },
    dati,
  };
}
/** Lascia finire il lavoro in corso del tavolo (le impronte delle chiavi sono asincrone: più di un giro). */
const fermo = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0)); };
/** Aspetta che una condizione diventi vera, fino a ms (con il computer carico sei giri di fermo() non bastavano: la
 *  ripresa del tavolo passa dal deposito e dal mazzo sigillato, che sono asincroni). */
const finche = async (cond, ms = 2000) => { const t0 = Date.now(); while (!cond() && Date.now() - t0 < ms) await new Promise((r) => setTimeout(r, 5)); };
/** Apre il tavolo di casa su un dispositivo e tiene l'ultimo stato e gli errori. */
function apri(d, nome = 'Anna'){
  const t = { st: null, errori: [], link: [] };
  t.conn = connectCasa({ games: GAMES, name: nome, adesso: d.adesso, deposito: d.deposito, dopo: d.dopo, annulla: d.annulla,
    onState: (st) => { t.st = st; }, onError: (e) => t.errori.push(e), onLink: (s) => t.link.push(s) });
  return t;
}
/** Gioca finché la condizione è vera o non c'è più niente da fare: la prima mossa valida, altrimenti la prossima sveglia. */
async function gioca(d, t, finche = () => false, max = 4000){
  for (let i = 0; i < max; i++){
    await fermo();
    if (finche(t.st)) return true;
    if (t.st?.table.phase === 'partita' && t.st.legal?.length){ t.conn.send({ t: 'mossa', action: t.st.legal[0] }); continue; }
    if (!d.suona()) { await fermo(); if (finche(t.st)) return true; if (!d.suona()) return false; }
  }
  return false;
}
async function prepara(d, gioco, posti = 2){
  const t = apri(d);
  await finche(() => t.st?.me);
  assert.ok(t.st?.me, 'chi apre il tavolo di casa è seduto');
  assert.ok(t.st.me.capo, 'ed è il capotavola');
  t.conn.send({ t: 'gioco', game: gioco });
  for (let i = 1; i < posti; i++) t.conn.send({ t: 'bot', level: 'normale' });
  t.conn.send({ t: 'via' });
  return t;
}

test('il codice del tavolo di casa non è un codice di tavolo', () => {
  assert.equal(isCode(CODICE_CASA), false);
  assert.equal(CODICE_CASA.length, 5);
});

test('senzaRete: un fetch che non arriva a nessun server, non un errore del server', () => {
  assert.equal(senzaRete(new TypeError('Failed to fetch')), true);
  assert.equal(senzaRete(new Error('Non riesco ad aprire il tavolo. Riprova tra poco.')), false);
});

test('una Briscola contro il computer arriva in fondo senza rete, e la vista non ha le carte del computer', async () => {
  const d = dispositivo();
  const t = await prepara(d, 'briscola');
  assert.deepEqual(t.link, ['ok']);
  let viste = 0;
  const finita = await gioca(d, t, (st) => {
    if (st?.table.phase === 'partita' && st.view){
      viste++;
      // la mano del computer non è mai nella vista: solo quante carte ha
      const testo = JSON.stringify(st.view);
      for (const c of st.view.hand || []) assert.ok(testo.includes(c));
      assert.equal(st.view.hands, undefined);
    }
    return st?.table.phase === 'fine';
  });
  assert.ok(finita, 'la partita finisce');
  assert.ok(viste > 20, 'e si è giocata davvero');
  assert.deepEqual(t.errori, []);
  assert.equal(t.st.table.code, CODICE_CASA);
});

test('una pagina ricaricata riprende la partita dov\'era', async () => {
  const d = dispositivo();
  const t = await prepara(d, 'briscola');
  await gioca(d, t, (st) => st?.table.phase === 'partita' && st.view?.hand?.length === 3 && st.legal?.length > 0 && st.table.played != null && (st.view.wonCounts || []).some((n) => n > 0));
  const prima = JSON.stringify(t.st.view);
  t.conn.close();
  assert.equal(t.conn.send({ t: 'mossa', action: t.st.legal[0] }), false, 'chiuso: niente più mosse');
  d.passa(3 * 3600 * 1000);   // tre ore dopo
  const u = apri(d);
  await finche(() => u.st?.me);
  assert.ok(u.st?.me, 'il posto è ancora suo');
  assert.equal(u.st.table.phase, 'partita');
  assert.equal(JSON.stringify(u.st.view), prima, 'stessa mano, stesso tavolo');
  assert.ok(await gioca(d, u, (st) => st?.table.phase === 'fine'), 'e la partita si finisce');
});

test('azzeraCasa: il tavolo nuovo non si porta dietro quello di prima', async () => {
  const d = dispositivo();
  const t = await prepara(d, 'briscola');
  await gioca(d, t, (st) => st?.table.phase === 'partita');
  t.conn.close();
  azzeraCasa(d.deposito);
  const u = apri(d);
  await fermo();
  assert.equal(u.st.table.phase, 'salotto');
  assert.equal(u.st.table.game, null);
});

test('ogni gioco con il computer parte e muove sul tavolo di casa', async () => {
  for (const g of giocabili().filter((x) => x.computer && GAMES[x.id]?.bot)){
    const d = dispositivo();
    const t = await prepara(d, g.id, g.computer.posti);
    // nella Tombola i numeri escono da soli (rules.automatica): chi gioca non ha mosse, basta che esca un numero
    const partita = await gioca(d, t, (st) => st?.table.phase === 'partita' && st.table.played != null && (st.legal?.length > 0 || (g.id === 'tombola' && st.view?.drawn?.length > 0)), 400);
    assert.ok(partita, `${g.id}: si arriva a una mossa da fare`);
    assert.deepEqual(t.errori, [], g.id);
    t.conn.close();
  }
});
