// Informazioni come entità (docs/gaming-hub/redesign/14-informazioni-come-entita.md): il registro delle icone (un
// significato per icona, icona + numero solo per persone e orologio, meno di 12 icone accanto a un valore), i formati
// del tempo all'ora di Roma (scadenze da fine - 1, mai «mezzanotte», «ieri» anche col cambio dell'ora), i pezzi di
// dati.js (la parola sempre visibile, la frase intera al lettore di schermo, etichette che non si toccano), i
// controlli delle misure e2e e i conteggi di tools/e2e/lib/da-convertire.mjs che non possono crescere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { ICON, SIGNIFICATI, CON_NUMERO, CON_VALORE, VICINE, SOMIGLIANZA_MAX } from '../../apps/hub/src/icons.js';
import { grigi, somiglianzaSpostata } from './icone-grigio.mjs';
import * as F from '../../apps/hub/src/formati.js';
import * as D from '../../apps/hub/src/dati.js';
import { pedina } from '../../apps/hub/src/frasi.js';
import { menuScreen } from '../../apps/hub/src/menu.js';
import { ricordo } from '../../apps/hub/src/store.js';
import { gameInfo } from '../../games/catalog.js';
import { creaLega } from '../../packages/leghe/src/privata.js';
import { mezzanotte } from '../../packages/leghe/src/tempo.js';
import { problemiEntita, TESTO_TV_MIN } from '../../tools/e2e/lib/misure.mjs';
import { DA_CONVERTIRE, STATICI, ECCEZIONI } from '../../tools/e2e/lib/da-convertire.mjs';

const ROOT = new URL('../../', import.meta.url);
const leggi = (f) => readFileSync(new URL(f, ROOT), 'utf8');
const HUB = readdirSync(new URL('apps/hub/src/', ROOT)).filter((f) => f.endsWith('.js')).map((f) => `apps/hub/src/${f}`);
const GIOCHI_UI = readdirSync(new URL('games/', ROOT), { withFileTypes: true }).filter((d) => d.isDirectory())
  .map((d) => `games/${d.name}/ui.js`).filter((f) => existsSync(new URL(f, ROOT)));
const SORGENTI = [...HUB, ...GIOCHI_UI];
const senzaCommenti = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const ORA = (y, m, d, h = 0, min = 0) => mezzanotte(y, m, d) + (h * 60 + min) * 60e3;   // un'ora di Roma
const H = (c) => c.repeat(64);
const lega = (durata, now) => creaLega({ code: 'RFRSCA', nome: 'Giovedì', giochi: ['briscola'], durata, adminHash: H('a'), adminNome: 'Anna', now });

// ---------- registro delle icone ----------
test('icone: un significato per icona, e mai due icone per lo stesso significato', () => {
  assert.deepEqual(Object.keys(ICON).sort(), Object.keys(SIGNIFICATI).sort(), 'ogni icona ha la sua riga nel registro');
  const visti = new Map();
  for (const [k, s] of Object.entries(SIGNIFICATI)){
    assert.ok(s.length > 3, k);
    assert.ok(!visti.has(s), `${k} e ${visti.get(s)} dicono la stessa cosa`);
    visti.set(s, k);
  }
  // disegni tutti diversi: la stella dei punti non è la stellina delle feste, le carte prese non sono il mazzo
  const disegno = (k) => ICON[k].replace(/ data-ico="[^"]*"/, '');
  const disegni = new Map();
  for (const k of Object.keys(ICON)){
    assert.ok(!disegni.has(disegno(k)), `${k} ha lo stesso disegno di ${disegni.get(disegno(k))}`);
    disegni.set(disegno(k), k);
  }
  assert.ok(!('stella' in ICON), 'la stella è diventata «feste» (e «punti» resta la stella a cinque punte)');
  for (const [k, svg] of Object.entries(ICON)){
    assert.match(svg, new RegExp(`^<svg class="ico" data-ico="${k}" viewBox="0 0 24 24" [^>]*stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`), k);
  }
});

test('icone: due icone della stessa schermata si distinguono a 24 px in scala di grigi (VICINE)', () => {
  const g = (k) => grigi(ICON[k]);
  for (const [a, b] of VICINE){
    assert.ok(ICON[a] && ICON[b], `${a}, ${b}`);
    const s = somiglianzaSpostata(g(a), g(b));
    assert.ok(s < SOMIGLIANZA_MAX, `${a} e ${b} si somigliano troppo a 24 px in grigio: ${s.toFixed(2)} (al massimo ${SOMIGLIANZA_MAX})`);
  }
  // la misura vede il difetto che la revisione del 06/12 ha visto a occhio: il vecchio mazzo (due carte sfalsate) era
  // le carte in mano spostate
  const vecchio = ICON.mazzo.replace(/>.*<\/svg>$/, '><rect x="5" y="7" width="11" height="14" rx="2"/><path d="M8 4h9a2 2 0 0 1 2 2v12"/></svg>');
  assert.ok(somiglianzaSpostata(grigi(vecchio), g('carte')) >= SOMIGLIANZA_MAX, 'la prova riconosce il vecchio mazzo come uguale alle carte');
  // le carte in mano (due carte sfalsate), il mazzo (una carta con lo spessore della pila) e le carte prese (il mazzetto
  // steso) sono nelle coppie
  for (const [a, b] of [['carte', 'mazzo'], ['carte', 'prese'], ['prese', 'mazzo']]) assert.ok(VICINE.some(([x, y]) => (x === a && y === b) || (x === b && y === a)), `${a}/${b}`);
});

test('icone: icona + numero solo per persone e orologio; meno di 12 icone accanto a un valore', () => {
  assert.deepEqual([...CON_NUMERO], ['persone', 'orologio']);
  assert.ok(CON_VALORE.length < 12, `vocabolario dei valori: ${CON_VALORE.length}`);
  for (const k of [...CON_NUMERO, ...CON_VALORE]) assert.ok(ICON[k], k);
  for (const k of CON_NUMERO) assert.ok(CON_VALORE.includes(k), k);
  assert.ok(!CON_VALORE.includes('corona') && !CON_VALORE.includes('feste'));
});

test('icone: ogni icona chiamata nel codice esiste nel registro', () => {
  const chiamate = /ICON\.([a-zA-Z]+)|ICON\[['"]([a-z-]+)['"]\]|icona\(['"]([a-z-]+)['"]|conta\(['"]([a-z-]+)['"]|ico: ['"]([a-z-]+)['"]/g;
  for (const f of SORGENTI){
    for (const m of leggi(f).matchAll(chiamate)){
      const k = m.slice(1).find(Boolean);
      assert.ok(ICON[k], `${f}: l'icona «${k}» non c'è in icons.js`);
    }
  }
});

test('icone: la corona è solo di chi decide (capotavola, chi organizza); i giochi non la usano', () => {
  for (const f of GIOCHI_UI) assert.ok(!/icona\(['"]corona['"]\)|ICON\.corona|icona: ['"]corona['"]/.test(leggi(f)), `${f}: corona`);
  const leghe = leggi('apps/hub/src/leghe.js');
  assert.ok(!/cl-corona/.test(leghe), 'il primo in classifica non ha la corona (non decide niente)');
  assert.match(leggi('apps/hub/src/partita.js'), /seduto \? ICON\.corona : ICON\.clessidra/, 'chi aspetta di sedersi ha la clessidra');
  // le carte prese hanno la loro icona, diversa dal mazzo e dalle carte in mano
  for (const g of ['briscola', 'scopa', 'tressette', 'rubamazzo']) assert.match(leggi(`games/${g}/ui.js`), /conta\('prese'/, g);
});

// ---------- formati del tempo ----------
test('formati: giorni, date e ore all\'ora di Roma, a 24 ore', () => {
  const t = ORA(2026, 12, 18, 21, 30);
  assert.equal(F.giornoRoma(t), '2026-12-18');
  assert.equal(F.giornoBreve(t), 'ven 18 dic');
  assert.equal(F.giornoLungo(t), 'venerdì 18 dicembre');
  assert.equal(F.data(t), '18 dic');
  assert.equal(F.data(t, { anno: true }), '18 dic 2026');
  assert.equal(F.dataLunga(t), '18 dicembre');
  assert.equal(F.ora(t), '21:30');
  assert.equal(F.ora(ORA(2026, 12, 18, 23, 59)), '23:59');
  assert.equal(F.ora(ORA(2026, 12, 19)), '00:00', 'il primo minuto del giorno');
  assert.equal(F.ora(ORA(2026, 7, 1, 9, 5)), '09:05', 'd\'estate (ora legale)');
  assert.equal(F.mese('2026-12'), 'dic 2026');
  assert.equal(F.meseLungo('2026-12'), 'dicembre 2026');
  assert.equal(F.meseLungo(t), 'dicembre 2026');
  assert.equal(F.nomeMese(t), 'dicembre');
  assert.equal(F.minuti([10, 10]), "10'");
  assert.equal(F.minuti([15, 25]), "15-25'");
  assert.equal(F.minutiVoce([15, 25]), 'circa 15-25 minuti');
  assert.equal(F.minuti(undefined), '');
});

test('formati: «oggi», «ieri», la data; «ieri» con i giorni di calendario anche col cambio dell\'ora', () => {
  const now = ORA(2026, 12, 5, 10);
  assert.equal(F.quando(ORA(2026, 12, 5, 9, 30), now), 'oggi, 09:30');
  assert.equal(F.quando(ORA(2026, 12, 4, 23, 59), now), 'ieri, 23:59');
  assert.equal(F.quando(ORA(2026, 12, 3, 21, 30), now), '3 dic, 21:30');
  assert.equal(F.quando(ORA(2025, 12, 3, 21, 30), now), '3 dic 2025, 21:30', 'di un altro anno');
  assert.equal(F.quandoVoce(ORA(2026, 12, 3, 21, 30), now), '3 dicembre alle 21:30');
  assert.equal(F.quandoVoce(ORA(2026, 12, 5, 9, 30), now), 'oggi alle 09:30');
  // domenica 28 marzo 2027 dura 23 ore: lunedì alle 00:30, 24 ore prima è ancora sabato. «ieri» è domenica
  const lun = ORA(2027, 3, 29, 0, 30);
  assert.equal(F.quando(ORA(2027, 3, 28, 0, 10), lun), 'ieri, 00:10');
  assert.equal(F.quando(ORA(2027, 3, 27, 23, 50), lun), '27 mar, 23:50');
  // domenica 25 ottobre 2026 dura 25 ore
  assert.equal(F.quando(ORA(2026, 10, 25, 0, 10), ORA(2026, 10, 26, 23, 50)), 'ieri, 00:10');
});

test('formati: la scadenza di una lega ha sempre il verso («fino a», «ultimo giorno») e non dice mai «mezzanotte»', () => {
  // una settimana, creata martedì 20 ottobre 2026: conta fino a lunedì 26 (il 25 dura 25 ore)
  const l = lega('s1', ORA(2026, 10, 20, 0, 30));
  assert.equal(l.fine, mezzanotte(2026, 10, 27));
  let s = F.scadenza(l, ORA(2026, 10, 25, 12));
  assert.equal(s.breve, 'fino a lun 26 ott');
  assert.equal(s.voce, 'fino a lunedì 26 ottobre');
  assert.equal(s.esatta, 'fino alle 23:59 di lunedì 26 ottobre');
  assert.equal(s.ultimoGiorno, false);
  s = F.scadenza(l, ORA(2026, 10, 26, 20));
  assert.equal(s.breve, 'ultimo giorno');
  assert.equal(s.voce, 'ultimo giorno: fino alle 23:59 di lunedì 26 ottobre');
  assert.equal(F.scadenza(l, ORA(2026, 10, 26, 23, 59)).breve, 'ultimo giorno', 'alle 23:59 conta ancora');
  assert.equal(F.scadenza(l, l.fine), null, 'a mezzanotte la lega non conta più');
  assert.equal(F.scadenza({ ...l, stato: 'finita' }, ORA(2026, 10, 21)), null, 'finita: lo dice l\'etichetta di stato');
  // sempre aperta: la classifica del mese
  s = F.scadenza(lega('sempre', ORA(2026, 12, 5, 10)), ORA(2026, 12, 5, 11));
  assert.equal(s.mese, 'dicembre');
  assert.equal(s.esatta, 'fino alle 23:59 di giovedì 31 dicembre');
  assert.equal(s.breve, 'fino a gio 31 dic');
  // una serata: 24 ore dalla creazione (venerdì 18 dicembre alle 23:30 e qualche secondo)
  const sera = lega('serata', ORA(2026, 12, 18, 23, 30) + 12345);
  assert.equal(F.scadenza(sera, ORA(2026, 12, 18, 23, 40)).breve, 'fino a domani, 23:30');
  s = F.scadenza(sera, ORA(2026, 12, 19, 10));
  assert.equal(s.breve, 'fino alle 23:30');
  assert.equal(s.esatta, 'fino alle 23:30 di sabato 19 dicembre');
  for (const [durata, quando] of [['s1', ORA(2026, 12, 7, 20)], ['s2', ORA(2026, 12, 7, 20)], ['s4', ORA(2026, 12, 7, 20)], ['sempre', ORA(2026, 12, 7, 20)], ['serata', ORA(2026, 12, 7, 20)]]){
    const x = lega(durata, quando);
    for (const now of [quando + 60e3, x.fine - 3600e3, x.fine - 1]){
      const y = F.scadenza(x, now);
      assert.match(y.breve, /^(fino a|fino alle|ultimo giorno)/, `${durata}: ${y.breve}`);
      for (const t of [y.breve, y.voce, y.esatta]) assert.ok(!/mezzanotte/.test(t), `${durata}: ${t}`);
    }
  }
});

test('formati: nessun\'altra parte dell\'hub e dei giochi formatta date e ore a mano', () => {
  for (const f of SORGENTI){
    if (f === 'apps/hub/src/formati.js') continue;
    const s = senzaCommenti(leggi(f));
    assert.ok(!/toLocale(Date|Time)?String\(|Intl\.DateTimeFormat|\.get(UTC)?(Hours|Minutes)\(/.test(s), `${f}: le date e le ore si scrivono con formati.js`);
    assert.ok(!/mezzanotte/.test(s), `${f}: «mezzanotte» (una scadenza dice «fino alle 23:59 di …» o «ultimo giorno»)`);
  }
});

// ---------- dati.js ----------
test('dati: il valore resta scritto, l\'icona lo accompagna, la frase intera va al lettore di schermo', () => {
  const g = gameInfo('briscola');
  assert.equal(D.giocatoriCifre(g), '2-4');
  assert.equal(D.giocatoriTesto(g), '2, 3 o 4 giocatori');
  const d = D.dato(D.giocatori(g));
  assert.match(d, /^<span class="dato"><svg class="ico" data-ico="persone"[^>]*>.*<\/svg><span aria-hidden="true">2-4<\/span><span class="solo-voce">2, 3 o 4 giocatori<\/span><\/span>$/);
  // nella scheda del catalogo la fila è solo per l'occhio: la frase intera è nel nome del collegamento
  const fila = D.datiHTML([D.giocatori(g), D.durata(g)], { classe: 'gioco-dati', nascosta: true });
  assert.match(fila, /^<span class="dati-riga gioco-dati" aria-hidden="true">/);
  assert.ok(!/solo-voce/.test(fila));
  assert.equal(D.datiHTML([null, false]), '', 'niente dati, niente fila');
  // un dato senza voce: il valore si legge com'è
  assert.equal(D.dato({ valore: '5 iscritti' }), '<span class="dato"><span>5 iscritti</span></span>');
  assert.equal(D.iscritti(1).valore, '1 iscritto');
  assert.equal(D.punti(3).valore, '3 punti');
  assert.equal(D.punti(1).valore, '1 punto');
  // codice: lettere spaziate per la voce
  assert.match(D.dato(D.codice('ABCDE')), /<span aria-hidden="true">ABCDE<\/span><span class="solo-voce">codice del tavolo A B C D E<\/span>/);
  // scadenza: icona calendario, valore breve con il verso
  const sc = D.scadenzaLega(lega('s1', ORA(2026, 12, 7, 20)), ORA(2026, 12, 8, 10));
  assert.deepEqual(sc, { ico: 'calendario', valore: 'fino a dom 13 dic', voce: 'fino a domenica 13 dicembre' });
  assert.equal(D.scadenzaLega({ stato: 'finita' }), null);
  assert.deepEqual(D.quandoDato(ORA(2026, 12, 5, 9, 30), ORA(2026, 12, 5, 10)), { valore: 'oggi, 09:30', voce: 'oggi alle 09:30', classe: 'dato-quando' });
  // mai aria-label su un'etichetta: il testo nascosto è una .solo-voce
  for (const html of [d, fila, D.stato('finita', { voce: 'Lega finita' }), D.persona({ nome: 'Anna', capo: true, ospite: true, bot: 'bravo', assente: true, turno: true })]){
    assert.ok(!/aria-label|tabindex|<button|<a /.test(html), html);
  }
});

test('dati: le icone accanto a un valore stanno nel vocabolario; icona + numero nudo solo per persone e orologio', () => {
  const g = gameInfo('scopa');
  for (const x of [D.giocatori(g), D.durata(g), D.iscritti(4), D.punti(2), D.scadenzaLega(lega('s2', ORA(2026, 12, 7, 20)), ORA(2026, 12, 8)), D.ritmoTavolo('calmo')]){
    if (x.ico) assert.ok(CON_VALORE.includes(x.ico), x.ico);
    if (/^[\d\-–'+ ]+$/.test(x.valore)) assert.ok(CON_NUMERO.includes(x.ico), `${x.ico} «${x.valore}»: serve la parola`);
  }
});

test('dati: il ritmo del tavolo è un dato con la parola, non uno stato, e solo quando è «calmo» (backlog 28)', () => {
  // un'impostazione del tavolo come il mazzo: il tono «ok» degli stati vuol dire «va, è aperto»
  assert.deepEqual(D.ritmoTavolo('calmo'), { valore: 'Ritmo calmo', classe: 'dato-ritmo' });
  for (const r of ['normale', undefined, 'toString']) assert.equal(D.ritmoTavolo(r), null, String(r));
  assert.ok(!Object.keys(D.STATI).some((k) => /ritmo/.test(k)) && !Object.values(D.STATI).some((s) => /ritmo/i.test(s.testo) || s.ico === 'ritmo'));
  // senza icona: CON_VALORE è pieno (regola 6); il metronomo sta solo accanto alla parola «Ritmo», dove si sceglie
  assert.ok(!CON_VALORE.includes('ritmo'));
  assert.equal(D.dato(D.ritmoTavolo('calmo')), '<span class="dato dato-ritmo"><span>Ritmo calmo</span></span>');
});

test('dati: la persona ha la pedina di sempre, il nome scritto e i segni con la parola', () => {
  // la pedina di frasi.js è quella di dati.js, uguale a prima
  const st = { table: { members: [{ seat: 'p1', name: 'anna' }, { seat: 'p2', name: 'Bruno' }] } };
  assert.equal(pedina(st, 'p2'), '<span class="pedina avatar g2" aria-hidden="true">B</span>');
  assert.equal(pedina(st, 'p1', { classe: 'turno' }), '<span class="pedina avatar g1 turno" aria-hidden="true">A</span>');
  const p = D.persona({ nome: 'Anna', colore: 2, capo: true, io: true });
  assert.match(p, /<span class="persona-nome">Anna <span class="persona-tu">tu<\/span><\/span>/);
  assert.match(p, /segno-capo"><svg class="ico" data-ico="corona"[^>]*>.*<\/svg><span>Capotavola<\/span>/);
  const tutti = D.persona({ nome: 'Carla', ospite: true, assente: true, turno: true, capo: 'organizza' });
  for (const w of ['Ospite', 'Scollegato', 'Di turno', 'Organizza']) assert.match(tutti, new RegExp(`<span>${w}</span>`), w);
  assert.match(tutti, /<span class="pedina avatar g1 assente" aria-hidden="true">C<\/span>/, 'chi è scollegato ha la pedina spenta');
  assert.match(D.persona({ nome: 'Elena', io: true, turno: true }), /<span>Tocca a te<\/span>/);
  assert.match(D.persona({ nome: 'Computer', bot: 'facile' }), /<span>Computer facile<\/span>/);
  assert.match(D.persona({ nome: 'Computer', bot: 'normale' }), /<span>Computer<\/span>/);
  // nel disegno (l'ovale) i segni vanno al lettore di schermo, la corona resta sopra la pedina grande
  const ovale = D.persona({ nome: 'Dario', capo: true, ospite: true }, { parole: false, grande: true });
  assert.match(ovale, /<span class="pedina-tondo g1" aria-hidden="true"><span class="corona" aria-hidden="true">/);
  assert.match(ovale, /<span class="solo-voce">capotavola, ospite<\/span>/);
  assert.match(D.persona({ nome: '<b>' }), /&lt;b&gt;/, 'il nome è protetto');
});

test('dati: lo stato è un aggettivo di una o due parole, con il suo tono fisso', () => {
  const toni = new Set(['ok', 'attenzione', 'spento', 'errore']);
  for (const [k, s] of Object.entries(D.STATI)){
    assert.ok(s.testo.split(' ').length <= 2, `${k}: «${s.testo}»`);
    assert.ok(toni.has(s.tono), k);
    if (s.ico) assert.ok(ICON[s.ico] && !CON_NUMERO.includes(s.ico), `${k}: ${s.ico}`);
    const html = D.stato(k);
    assert.match(html, new RegExp(`^<span class="stato-etichetta tono-${s.tono}" data-stato="${k}">`));
    assert.ok(html.includes(`<span>${s.testo}</span>`), 'la parola si vede');
  }
  assert.equal(D.stato('nessuno'), '');
  assert.match(D.stato('finita', { voce: 'Lega finita' }), /<span aria-hidden="true">Finita<\/span><span class="solo-voce">Lega finita<\/span>/);
});

test('dati: lo storico resta una frase, con al massimo tre categorie e un\'icona per categoria', () => {
  const cat = Object.keys(D.CATEGORIE_EVENTO);
  assert.ok(cat.length <= 3, `${cat.length} categorie`);
  const icone = Object.values(D.CATEGORIE_EVENTO).map((c) => c.ico);
  assert.equal(new Set(icone).size, icone.length, 'un\'icona per categoria');
  for (const k of icone) assert.ok(ICON[k], k);
  // ogni voce che il server scrive nello storico della lega ha la sua categoria
  const storico = leggi('apps/hub/src/leghe.js').match(/const STORICO = \{([\s\S]*?)\};/)[1];
  const voci = [...storico.matchAll(/(\w+): '/g)].map((m) => m[1]);
  assert.ok(voci.length >= 13);
  assert.deepEqual(voci.slice().sort(), Object.keys(D.CATEGORIA_STORICO_LEGA).sort());
  for (const c of Object.values(D.CATEGORIA_STORICO_LEGA)) assert.ok(cat.includes(c), c);
  const now = ORA(2026, 12, 5, 21);
  const riga = D.eventoHTML({ categoria: 'persone', frase: 'Bruno entra nella lega', at: ORA(2026, 12, 5, 20, 15), now });
  assert.match(riga, /^<li class="storia" data-categoria="persone"><span class="storia-cat"><svg class="ico" data-ico="persone"/);
  assert.match(riga, /<small class="storia-quando"><span aria-hidden="true">oggi, 20:15<\/span><span class="solo-voce">oggi alle 20:15:<\/span><\/small><span class="storia-frase">Bruno entra nella lega<\/span><\/li>$/);
  assert.ok(!/class="evento"/.test(riga), '.evento è il segno nascosto delle scene');
});

test('dati: il CSS delle etichette regge le TV e non sembra da toccare', () => {
  const css = leggi('apps/hub/src/componenti.css');
  const parte = css.slice(css.indexOf('informazioni come entità'));
  assert.ok(parte.length > 500);
  for (const [re, cosa] of [[/:has\(/, ':has'], [/color-mix\(/, 'color-mix'], [/@container/, 'container query'], [/&\s*[.:]/, 'annidamento']]) assert.ok(!re.test(parte), cosa);
  assert.ok(!/cursor:\s*pointer/.test(parte), 'nessun cursore a mano');
  assert.ok(!/box-shadow/.test(parte.match(/\.stato-etichetta \{[^}]*\}/)[0]), 'niente filo d\'oro né spessore (sono dei chip e dei pulsanti)');
  assert.match(parte, /\.dati-riga \{[^}]*var\(--fs-2\)/, 'dati a --fs-2: 15 px sul telefono, 28 sulla TV');
  assert.match(parte, /\.stato-etichetta \{[^}]*var\(--fs-2\)/);
  assert.match(parte, /\.solo-voce \{[^}]*clip: rect\(0 0 0 0\)/);
});

// ---------- difetti corretti (punto 6) ----------
test('menu: «Torna al tavolo» comincia con la parola che si vede; la scheda legge i giocatori per intero', () => {
  const html = menuScreen({ view: 'gioca' }, { oggi: new Date('2026-12-04T10:00:00') }).html;
  assert.match(html, /<span class="nastrino" role="img" aria-label="È tempo di feste"><svg class="ico" data-ico="feste"/);
  assert.match(html, /aria-label="Briscola: 2, 3 o 4 giocatori, circa 20-30 minuti, anche da soli"[\s\S]*?<span class="dati-riga gioco-dati" aria-hidden="true">/);
  const scheda = menuScreen({ view: 'gioco', id: 'briscola' }).html;
  // i dati della scheda sono etichette corte (redesign/17): «2-4» e «20-30'» per l'occhio, la frase intera al lettore di schermo
  assert.match(scheda, /<ul class="dati-riga dati dati-etichette"><li><span class="dato"><svg class="ico" data-ico="persone"[^>]*>.*?<\/svg><span aria-hidden="true">2-4<\/span><span class="solo-voce">2, 3 o 4 giocatori<\/span>/);
  assert.match(scheda, /<span class="solo-voce">circa 20-30 minuti<\/span>/);
  assert.match(scheda, /data-ico="carte"[^>]*>.*?<\/svg><span>Mazzo napoletano<\/span>/);
});

test('leghe: il codice grande si legge lettera per lettera senza aria-label su <p>', () => {
  const s = leggi('apps/hub/src/leghe.js');
  assert.match(s, /<p class="codice-grande" aria-hidden="true">\$\{l\.code\}<\/p>\$\{soloVoce\(`Codice della lega: \$\{\[\.\.\.l\.code\]\.join\(' '\)\}`\)\}/);
  assert.ok(!/class="chip chip-codice"/.test(s), 'il codice nella barra è un dato, non un chip');
  assert.ok(!/<span class="chip chip-gioco">/.test(leggi('apps/hub/src/salotto.js')), 'chi non è capotavola vede il gioco come etichetta');
});

// ---------- controlli e2e e conteggi da convertire ----------
test('misure: i controlli delle informazioni come entità e i posti da convertire', () => {
  const m = {
    texts: [{ el: 'div.tv-x > p.nota', text: 'Piccolo', size: 25 }, { el: 'p.grande', text: 'Grande', size: 30 }, { el: 'span.carta > b', text: 'A', size: 20 }],
    entita: [
      { regola: 'numero', ico: 'punti', testo: '3', el: 'span.dato.prova' },
      { regola: 'numero', ico: 'gettone', testo: '25', el: 'header.tel-barra > span.tel-conti > span.conta' },
      { regola: 'numero', ico: 'persone', testo: '2-4', el: 'span.dato' },
      { regola: 'valore', ico: 'corona', testo: 'Anna', el: 'span.dato' },
      { regola: 'aria-label', testo: 'Codice A B C', el: 'p.codice-grande' },
      { regola: 'nome', testo: 'Telefoni', nome: 'Ognuno dal suo telefono: cambia modo', el: 'a.chip.chip-modo' },
      { regola: 'chip', testo: 'Briscola', el: 'span.chip.chip-gioco' },
      { regola: 'etichetta', testo: 'Finita', el: 'span.stato-etichetta' },
      { regola: 'pallino', el: 'i.tondo-segno' },
      { regola: 'mezzanotte', testo: 'Finisce venerdì a mezzanotte', el: 'p.lega-sotto' },
    ],
  };
  const tv = problemiEntita(m, { schermo: 'tv' });
  assert.equal(TESTO_TV_MIN, 28);
  assert.ok(tv.some((x) => /^testo TV di 25 px < 28: «Piccolo»/.test(x)));
  assert.ok(!tv.some((x) => /Grande|«A»/.test(x)), 'i testi grandi e le carte vanno bene');
  assert.ok(!problemiEntita(m).some((x) => /^testo TV/.test(x)), 'sul telefono la soglia della TV non vale');
  const tutti = problemiEntita(m).join('\n');
  for (const re of [/^icona e numero nudo: punti «3»/m, /^icona fuori dal vocabolario dei valori: corona/m, /^aria-label senza ruolo: «Codice A B C»/m,
    /^nome che non comincia dal testo visibile: «Telefoni» → «Ognuno dal suo telefono: cambia modo»/m, /^chip che non si tocca: «Briscola»/m,
    /^etichetta che si tocca: «Finita»/m, /^pallino senza parola \(i\.tondo-segno\)/m, /^«mezzanotte» in un testo/m]) assert.match(tutti, re);
  assert.ok(!/persone «2-4»/.test(tutti), 'persone e orologio possono stare con il numero');
  // scelta dell'utente dell'11/12: nei conti della partita (le pillole .conta) icona e numero valgono senza la parola
  assert.doesNotMatch(tutti, /^icona e numero nudo: gettone «25»/m, 'una pillola dei conti con il solo numero non si segnala (eccezione voluta)');
  // i conti della partita (.conta di frasi.js) hanno sempre la parola: una pillola con il numero nudo si segnala
  assert.ok(!DA_CONVERTIRE['icona e numero nudo'].includes('span.conta'), 'span.conta è convertito: non torna nella lista');
  // ogni regola di problemiEntita ha la sua voce nella lista da convertire, e viceversa
  const regole = [...leggi('tools/e2e/lib/misure.mjs').matchAll(/segnala\('([^']+)'/g)].map((x) => x[1]);
  assert.deepEqual([...new Set(regole)].sort(), Object.keys(DA_CONVERTIRE).sort());
  for (const r of Object.keys(ECCEZIONI)) assert.ok(r in DA_CONVERTIRE, r);
  for (const [r, lista] of Object.entries(DA_CONVERTIRE)) assert.equal(new Set(lista).size, lista.length, `${r}: righe doppie`);
});

test('da convertire: i conteggi nei file non crescono (chi converte li abbassa)', () => {
  // aria-label su p, span, div… senza role (14 §7: mai; ARIA vieta il nome a generic e paragraph). Si conta il tag di
  // apertura scritto nel sorgente
  const apre = /<(p|span|div|small|b|i|strong|em)\b([^<>]*?)>/g;
  const conti = {};
  for (const f of SORGENTI){
    let n = 0;
    for (const m of leggi(f).matchAll(apre)) if (/aria-label=/.test(m[2]) && !/\brole=/.test(m[2])) n++;
    if (n) conti[f] = n;
  }
  const atteso = STATICI['aria-label senza ruolo'];
  for (const f of new Set([...Object.keys(conti), ...Object.keys(atteso)])){
    const ora = conti[f] || 0, prima = atteso[f] || 0;
    assert.ok(ora <= prima, `${f}: ${ora} aria-label senza ruolo (erano ${prima}): non se ne aggiungono, si usa testo nascosto (.solo-voce) o un ruolo`);
    assert.ok(ora >= prima, `${f}: ${ora} aria-label senza ruolo, la lista ne aspetta ${prima}: abbassa il numero in tools/e2e/lib/da-convertire.mjs`);
  }
});
