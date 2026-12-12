// Leghe tra amici · le pagine nel browser (apps/hub/src/leghe.js) con le leghe vere di privata.js: la pagina si
// richiede a ogni visita, lo storico dice i nomi dei giochi, i testi dicono solo ciò che il codice fa (albo d'oro,
// invito con le iscrizioni chiuse, uscita, nome nella lega, punti oltre il limite, spiegazioni dei formati), il foglio
// «Lega» del capotavola nuovo e la riga del codice che non esce dallo schermo a 360 px.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { creaLega, entra, iscrizioni, annulla, nuovaEdizione, registra, vista, aggiorna, togli, riammetti } from '../../packages/leghe/src/privata.js';
import { FORMATI, piazzamenti, puntiPartita } from '../../packages/leghe/src/punti.js';
import { mezzanotte } from '../../packages/leghe/src/tempo.js';
import { scadenza, fusoLocale } from '../../apps/hub/src/formati.js';

// il browser che serve a leghe.js: location, i cambi di pagina (hashchange) e la rete finta
const pagine = new EventTarget();
globalThis.addEventListener ??= pagine.addEventListener.bind(pagine);
globalThis.dispatchEvent ??= pagine.dispatchEvent.bind(pagine);
globalThis.location ??= { host: 'desco.example', origin: 'https://desco.example', pathname: '/', hash: '' };
let rete = () => { throw new Error('nessuna risposta preparata'); };
let richieste = 0;
globalThis.fetch = async (path, init) => { richieste++; return rete(path, JSON.parse(init.body)); };
const risponde = (lega) => () => ({ ok: true, status: 200, json: async () => ({ lega }) });

const { schermoLeghe, rigaLegaHTML, esitoLegaHTML, foglioLegaHTML, testoEsci, testoInterrompi, INTERROMPI, INTERROMPI_LEGA } = await import('../../apps/hub/src/leghe.js');
const { ricordo } = await import('../../apps/hub/src/store.js');

const H = (c) => c.repeat(64);
const T0 = mezzanotte(2026, 12, 7) + 20 * 3600e3;   // lunedì 7 dicembre 2026, ore 20 a Roma
let seq = 0;
const partita = (gioco, chi, result) => ({ id: `T${++seq}`, gioco, n: chi.length, posti: chi.map((c) => ({ keyHash: H(c) })), result });
function legaDi(code, extra = {}){
  const l = creaLega({ code, nome: 'Giovedì', giochi: ['briscola', 'scala-40'], adminHash: H('a'), adminNome: 'Anna', now: T0, ...extra });
  entra(l, { keyHash: H('b'), nome: 'Bruno', now: T0 });
  return l;
}
/** Il testo che si vede: senza icone, senza il testo per il lettore di schermo (.solo-voce) e senza tag. */
const visibile = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<span class="solo-voce">[^<]*<\/span>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
/** Il testo per il lettore di schermo (le .solo-voce), in fila. */
const voci = (html) => [...html.matchAll(/<span class="solo-voce">([^<]*)<\/span>/g)].map((m) => m[1]).join(' | ');
/** Apre #/lega/<code> come fa main.js e aspetta la risposta della rete. → l'HTML della pagina */
async function apri(code){
  let arrivata; const attesa = new Promise((r) => { arrivata = r; });
  const prima = schermoLeghe({ view: 'lega', code }, { rid: () => arrivata() });
  if (/Apro la lega/.test(prima.html)) await attesa;
  return schermoLeghe({ view: 'lega', code }, { rid: () => {} }).html;
}
const visita = () => dispatchEvent(new Event('hashchange'));

test('la pagina della lega si chiede di nuovo a ogni visita: la classifica non resta quella di prima', async () => {
  const l = legaDi('RFRSCA');
  rete = risponde(vista(l, H('a'), T0));
  richieste = 0;
  let html = await apri('RFRSCA');
  assert.equal(richieste, 1);
  assert.ok(!/data-k="p/.test(html), 'ancora nessuna partita');
  // un altro ridisegno nella stessa visita non chiede niente
  schermoLeghe({ view: 'lega', code: 'RFRSCA' }, { rid: () => {} });
  assert.equal(richieste, 1);
  // intanto si gioca una partita; si torna alla pagina: subito la copia di prima, poi quella nuova
  const p = partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] });
  registra(l, p, T0 + 1000);
  rete = risponde(vista(l, H('a'), T0 + 2000));
  visita();
  let arrivata; const attesa = new Promise((r) => { arrivata = r; });
  html = schermoLeghe({ view: 'lega', code: 'RFRSCA' }, { rid: () => arrivata() }).html;
  assert.match(html, /class="classifica-lega"/, 'intanto si vede la lega di prima, non «Apro la lega…»');
  assert.equal(richieste, 2, 'la visita nuova chiede la lega al server');
  await attesa;
  html = schermoLeghe({ view: 'lega', code: 'RFRSCA' }, { rid: () => {} }).html;
  assert.match(html, new RegExp(`data-k="p${p.id}"`), 'la partita nuova si vede');
  assert.match(visibile(html), /Anna tu 1 vinta 1 partita 3 punti/, 'la classifica: la persona, vinte e partite con la parola, i punti con la parola');
  // se la rete manca durante il rinfresco resta la lega già vista, non una pagina d'errore
  rete = () => { throw new TypeError('rete'); };
  visita();
  const dopo = new Promise((r) => { arrivata = r; });
  schermoLeghe({ view: 'lega', code: 'RFRSCA' }, { rid: () => arrivata() });
  await dopo;
  html = schermoLeghe({ view: 'lega', code: 'RFRSCA' }, { rid: () => {} }).html;
  assert.match(html, /class="classifica-lega"/);
  assert.equal(richieste, 3);
  schermoLeghe({ view: 'lega', code: 'RFRSCA' }, { rid: () => {} });
  assert.equal(richieste, 3, 'dopo l’errore non si richiede in giro');
});

test('lo storico dice i nomi dei giochi e la nuova edizione, mai le chiavi interne', async () => {
  const l = legaDi('STRCAB');
  const p = partita('scala-40', ['a', 'b'], { ranking: [0, 1] });
  registra(l, p, T0 + 1000);
  annulla(l, { keyHash: H('a'), partita: p.id, now: T0 + 2000 });
  annulla(l, { keyHash: H('a'), partita: p.id, now: T0 + 3000 });
  aggiorna(l, l.fine + 1);
  nuovaEdizione(l, { keyHash: H('a'), now: l.fine + 2 });
  rete = risponde(vista(l, H('a'), l.fine + 3));
  const storico = visibile((await apri('STRCAB')).match(/<details class="lega-storico dettagli">[\s\S]*?<\/details>/)[0]);
  assert.match(storico, /Anna ha annullato una partita: Scala 40 · Anna, Bruno/);
  assert.match(storico, /Anna ha rimesso una partita: Scala 40 · Anna, Bruno/);
  assert.match(storico, /Anna ha fatto ripartire la lega: edizione 2/);
  assert.ok(!/scala-40|riparte\b/.test(storico), storico);
});

test('una partita interrotta resta nello storico come frase, con il nome di chi l’ha interrotta (backlog 31)', async () => {
  const l = legaDi('NTRRTA');
  registra(l, { id: 'TAV9', gioco: 'briscola', n: 2, posti: [{ keyHash: H('a') }, { keyHash: H('b') }], interrotta: { keyHash: H('a') } }, T0 + 1000);
  rete = risponde(vista(l, H('b'), T0 + 2000));
  const html = await apri('NTRRTA');
  const storico = html.match(/<details class="lega-storico dettagli">[\s\S]*?<\/details>/)[0];
  assert.match(visibile(storico), /Anna ha interrotto una partita: Briscola · Anna, Bruno/);
  assert.match(storico, /<li class="storia" data-categoria="partite">/, 'la categoria delle partite, come «ha annullato»');
  assert.ok(!/briscola|interrompe/.test(visibile(storico)), 'mai le chiavi interne');
  assert.ok(!/data-k="pTAV9"/.test(html), 'non è tra le ultime partite: non è stata giocata fino in fondo');
  assert.equal(l.partite.length, 0);
});

test('«Interrompi la partita?»: una riga sulle conseguenze; «resta scritto» solo dove la lega lo scrive davvero', () => {
  const lega = (extra) => ({ table: { game: 'briscola', lega: { code: 'NUSAAA', nome: 'Giovedì', giochi: ['briscola'], conta: true, fine: T0 + 3600e3, ...extra } } });
  assert.equal(INTERROMPI, 'La partita finisce per tutti e tornate al tavolo.');
  assert.equal(INTERROMPI_LEGA, 'La partita termina per tutti e non vale per la lega. Nel tuo storico risulterà come interrotta.');
  assert.equal(testoInterrompi(lega(), T0), INTERROMPI_LEGA, 'partita di lega, lega in corso');
  // la lega è finita mentre il tavolo giocava (una «serata» oltre le 24 ore): registra() risponde «finita» e non scrive
  assert.equal(testoInterrompi(lega(), T0 + 3600e3), INTERROMPI);
  assert.equal(testoInterrompi(lega({ fine: null }), T0 + 400 * 24 * 3600e3), INTERROMPI_LEGA, '«Sempre aperta» non finisce');
  assert.equal(testoInterrompi(lega({ fine: undefined }), T0), INTERROMPI_LEGA, 'un tavolo entrato nella lega prima del campo fine');
  assert.equal(testoInterrompi(lega({ conta: false }), T0), INTERROMPI, 'il gioco non conta per la lega: niente rapporto');
  assert.equal(testoInterrompi({ table: { game: 'briscola', lega: null } }, T0), INTERROMPI);
  assert.equal(testoInterrompi(null, T0), INTERROMPI);
  // una riga, la lega una volta sola (la skill: una riga sulle conseguenze)
  assert.equal((INTERROMPI_LEGA.match(/lega/g) || []).length, 1);
});

test('Lega Desco: la frase dice solo ciò che il codice garantisce, senza numeri promessi né data', () => {
  // il primo tocco su «Leghe» senza leghe mostra le schermate che spiegano (appunti dell'11/12, punto 6); viste quelle, la pagina
  // (le prove di prima hanno già ricordato delle leghe: per questa parte si mettono via)
  const ricordate = ricordo.get('desco.leghe');
  ricordo.set('desco.leghe', null); ricordo.set('desco.leghe.spiegate', null);
  const prima = schermoLeghe({ view: 'leghe' }, {}).html;
  ricordo.set('desco.leghe', ricordate);
  assert.match(prima, /class="pagina leghe leghe-spiega"/);
  assert.match(visibile(prima), /Che cos’è/);
  assert.ok(!/soldi|scommess|vincit|gratis/i.test([1, 2, 3, 4].map((n) => visibile(schermoLeghe({ view: 'leghe-come', passo: n }, {}).html)).join(' ')));
  for (const [n, titolo] of [[1, 'Che cos’è'], [2, 'Come funziona'], [3, 'Che cosa ci fai'], [4, 'Perché entrare']]) assert.match(schermoLeghe({ view: 'leghe-come', passo: n }, {}).html, new RegExp(`<h2 class="spiega-titolo">${titolo}</h2>`));
  assert.match(schermoLeghe({ view: 'leghe-come', passo: 4 }, {}).html, /data-act="lega-spiegata" data-dove="#\/leghe\/nuova"[^]*data-act="lega-spiegata" data-dove="#\/leghe"/);
  assert.doesNotMatch(schermoLeghe({ view: 'leghe' }, {}).html, /leghe-spiega/, 'chi ha già una lega va dritto alla pagina');
  ricordo.set('desco.leghe.spiegate', '1');
  const html = schermoLeghe({ view: 'leghe' }, {}).html;
  assert.match(html, /href="#\/leghe\/come\/1" data-nav aria-label="Come funzionano le leghe"/, 'il «?» riapre le schermate');
  const blocco = html.match(/<section class="sezione lega-pubblica"[\s\S]*?<\/section>/)[0];
  assert.match(blocco, /data-stato="in-arrivo"/);
  // la frase sta dietro la «i» accanto a «In arrivo» (redesign/17): si apre al tocco
  assert.match(blocco, /data-info="Non c’è ancora una data\. Prima dobbiamo introdurre gli account, che resteranno facoltativi, e alcune regole per evitare che qualcuno giochi con più nomi o si accordi con l’avversario\."/);
  // packages/leghe/src/pubblica.js non è collegato a nessun server: gironi, promozioni e stagioni non si promettono
  assert.ok(!/gironi|promozioni|stagioni|lunedì|\d/.test(visibile(blocco)), visibile(blocco));
});

test('albo d’oro: il verbo al plurale con più primi a pari merito, «1 punto» e «1 partita» al singolare', async () => {
  // una briscola finita pari: 1 punto a testa, Anna e Bruno primi insieme
  const pari = legaDi('ALBPRZ', { durata: 's1' });
  registra(pari, partita('briscola', ['a', 'b'], { points: [60, 60] }), T0 + 1000);
  aggiorna(pari, pari.fine + 1);
  rete = risponde(vista(pari, H('a'), pari.fine + 1));
  let html = visibile(await apri('ALBPRZ'));
  assert.match(html, /Finita/, 'la lega finita: l’etichetta in testa');
  assert.ok(!/La lega è finita/.test(html), '«Finita» una volta sola, nell’etichetta');
  assert.match(html, /Hanno vinto Anna e Bruno\./);
  assert.match(html, /Anna e Bruno 1 punto 1 partita/);
  // vince Anna da sola
  const sola = legaDi('ALBSLA', { durata: 's1' });
  registra(sola, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), T0 + 1000);
  registra(sola, partita('briscola', ['a', 'b'], { points: [80, 40], winners: [0] }), T0 + 2000);
  aggiorna(sola, sola.fine + 1);
  rete = risponde(vista(sola, H('b'), sola.fine + 1));
  html = visibile(await apri('ALBSLA'));
  assert.match(html, /Ha vinto Anna\./);
  assert.match(html, /Anna 6 punti 2 partite/);
});

test('ultime partite: «Gioca per la lega» si suggerisce solo se il pulsante c’è', async () => {
  const aperta = legaDi('VUTAPA');
  rete = risponde(vista(aperta, H('a'), T0));
  let html = await apri('VUTAPA');
  assert.match(html, /data-act="lega-gioca"/);
  assert.match(visibile(html), /Non avete ancora giocato\. Tocca «Gioca per la lega»/);
  const finita = legaDi('VUTAPB', { durata: 's1' });
  aggiorna(finita, finita.fine + 1);
  rete = risponde(vista(finita, H('a'), finita.fine + 1));
  html = await apri('VUTAPB');
  assert.ok(!/data-act="lega-gioca"/.test(html));
  assert.ok(!/Gioca per la lega/.test(visibile(html)), 'la lega finita non ha il pulsante: il testo non lo nomina');
  assert.match(visibile(html), /Nessuna partita/);
});

test('testa della lega e «Le tue leghe»: iscritti e «fino a …» in breve; la chiusura esatta una volta sola, mai «mezzanotte»', async () => {
  const ora = Date.now();
  const l = creaLega({ code: 'TSTAAA', nome: 'Giovedì', giochi: ['briscola'], adminHash: H('a'), adminNome: 'Anna', now: ora });
  entra(l, { keyHash: H('b'), nome: 'Bruno', now: ora });
  const s = scadenza(l, ora, fusoLocale());   // formati.js: da fine - 1, all'ora di chi guarda (G13)
  rete = risponde(vista(l, H('a'), ora));
  const html = await apri('TSTAAA');
  const testa = html.match(/<p class="dati-riga lega-sotto">[\s\S]*?<\/p>/)[0];
  assert.equal(visibile(testa).trim(), `2 iscritti ${s.breve}`, 'in testa: iscritti con la parola, «fino a …» con il calendario');
  assert.match(testa, /data-ico="persone"[\s\S]*data-ico="calendario"/);
  assert.ok(voci(testa).includes(s.voce), 'il lettore di schermo sente giorno e mese per intero');
  assert.equal(html.split(s.esatta).length - 1, 1, 'la chiusura esatta una volta sola');
  assert.ok(visibile(html).includes(`Contano le partite finite ${s.esatta}.`));
  assert.ok(!/mezzanotte/.test(html));
  // l'elenco «Le tue leghe»: la posizione, gli iscritti, fino a quando, il codice; gli stessi dati in ogni voce
  const elenco = schermoLeghe({ view: 'leghe' }).html;
  const voce = elenco.match(/<a class="lega-voce" href="#\/lega\/TSTAAA"[\s\S]*?<\/a>/)[0];
  assert.equal(visibile(voce).trim(), `Giovedì 1° in classifica 2 iscritti ${s.breve} TSTAAA`);
  assert.ok(voci(voce).includes('codice della lega T S T A A A'));
  // chi non c'è ancora vede anche il codice
  const fuori = creaLega({ code: 'TSTAAB', nome: 'Venerdì', giochi: ['briscola'], adminHash: H('a'), adminNome: 'Anna', now: ora });
  rete = risponde(vista(fuori, H('z'), ora));
  const ante = await apri('TSTAAB');
  assert.equal(visibile(ante.match(/<p class="dati-riga lega-sotto">[\s\S]*?<\/p>/)[0]).trim(), `TSTAAB 1 iscritto ${s.breve}`);
  assert.equal(ante.split(s.esatta).length - 1, 1);
});

test('invito: con le iscrizioni chiuse niente codice e niente «Manda il link»', async () => {
  const l = legaDi('NVTAPA');
  rete = risponde(vista(l, H('b'), T0));
  let html = await apri('NVTAPA');
  assert.match(html, /class="lega-sezione lega-invito"/);
  assert.match(html, /data-act="lega-condividi"/);
  const chiusa = legaDi('NVTAPB');
  iscrizioni(chiusa, { keyHash: H('a'), aperte: false, now: T0 });
  rete = risponde(vista(chiusa, H('b'), T0));
  html = await apri('NVTAPB');
  assert.ok(!/lega-invito|data-act="lega-condividi"|Chi ha il codice entra/.test(html), 'chi ha il codice non entra: niente invito');
  assert.match(html, /<span class="stato-etichetta tono-attenzione" data-stato="iscrizioni-chiuse">/, '«Iscrizioni chiuse» è l’etichetta di stato');
  assert.match(visibile(html), /Iscrizioni chiuse Con il codice non entra nessuno\./, 'la conseguenza resta una frase');
  assert.ok(!/nessuno può entrare/.test(visibile(html)), 'chi organizza può ancora riammettere: non «nessuno»');
});

test('iscrizioni chiuse: il codice non fa entrare, ma chi organizza riammette chi aveva tolto', async () => {
  const l = legaDi('NVTAPC');
  const carla = entra(l, { keyHash: H('c'), nome: 'Carla', now: T0 });
  togli(l, { keyHash: H('a'), id: carla.id, now: T0 + 1 });
  iscrizioni(l, { keyHash: H('a'), aperte: false, now: T0 + 2 });
  assert.throws(() => entra(l, { keyHash: H('d'), nome: 'Dario', now: T0 + 3 }), /chiuse/, 'con il codice non entra nessuno');
  rete = risponde(vista(l, H('a'), T0 + 3));
  let html = await apri('NVTAPC');
  assert.match(visibile(html), /Iscrizioni chiuse Con il codice non entra nessuno\./);
  assert.match(html, /data-act="lega-riammetti"/, 'nella stessa pagina chi organizza vede «Riammetti»');
  riammetti(l, { keyHash: H('a'), id: carla.id, now: T0 + 4 });
  assert.equal(l.aperta, false);
  assert.ok(vista(l, H('a'), T0 + 5).classifica.some((r) => r.nome === 'Carla'), 'Carla rientra anche con le iscrizioni chiuse');
});

test('uscire: la conferma promette il rientro solo quando entra() lo permette', () => {
  const base = { stato: 'in-corso', aperta: true, durata: 's2' };
  const testi = {
    aperta: testoEsci(base),
    sempre: testoEsci({ ...base, durata: 'sempre' }),
    chiusa: testoEsci({ ...base, aperta: false }),
    finita: testoEsci({ ...base, stato: 'finita' }),
  };
  for (const t of Object.values(testi)) assert.match(t, /^Sparisci dalla classifica\./);
  assert.match(testi.aperta, /finché la lega è attiva e le iscrizioni sono aperte/);
  assert.match(testi.sempre, /finché le iscrizioni sono aperte/);
  assert.match(testi.sempre, /fino alla fine del mese/, 'nella lega sempre aperta i punti ripartono ogni mese');
  assert.ok(!/ritrovi/.test(testi.chiusa) && /chiuse/.test(testi.chiusa), testi.chiusa);
  assert.ok(!/ritrovi/.test(testi.finita) && /finita/.test(testi.finita), testi.finita);
  // e davvero: con le iscrizioni chiuse chi è uscito non rientra
  const l = legaDi('USCTAA');
  const io = l.membri.find((m) => m.nome === 'Bruno'); io.via = true;
  iscrizioni(l, { keyHash: H('a'), aperte: false, now: T0 });
  assert.throws(() => entra(l, { keyHash: H('b'), nome: 'Bruno', now: T0 }), /chiuse/);
});

test('anteprima: il nome nella lega lo vede anche chi è al tavolo (punti a fine partita), e il testo lo dice', async () => {
  const l = legaDi('ANTEPR');
  rete = risponde(vista(l, H('z'), T0));
  const html = visibile(await apri('ANTEPR'));
  assert.match(html, /Entra nella lega/);
  assert.ok(!/solo le persone della lega/.test(html), html);
  assert.match(html, /al tavolo/);
  // l'esito a fine partita mostra i nomi della lega a tutto il tavolo, TV compresa
  const tv = esitoLegaHTML({ me: null, table: { esitoLega: { code: 'ANTEPR', nome: 'Giovedì', contata: true, righe: [{ id: 'g1', nome: 'Anna', punti: 3 }, { id: 'g2', nome: 'Bruno', punti: 0 }] } } }, { tv: true });
  // sulla TV: la coppa e il nome (letto «Lega Giovedì»), ogni persona con la pedina e i punti con la parola
  // una forma sola su TV e telefono (valutazione 54): «+3 punti di lega», scritto per tutti
  assert.match(visibile(tv), /Giovedì A Anna \+3 punti di lega B Bruno 0 punti di lega/, 'la coppa con il nome della lega, la pedina e i punti di lega con la parola');
  assert.match(voci(tv), /^Lega$/, 'il lettore di schermo sente «Lega» prima del nome; i punti li legge come si vedono');
  const tel = esitoLegaHTML({ me: { id: 'g1' }, table: { members: [{ id: 'g1', name: 'Anna' }, { id: 'g2', name: 'Bruno' }], esitoLega: { code: 'ANTEPR', nome: 'Giovedì', contata: true, righe: [{ id: 'g1', nome: 'Anna', punti: 3 }, { id: 'g2', nome: 'Bruno', punti: 0 }] } } });
  assert.match(visibile(tel), /Giovedì A Anna tu \+3 punti di lega B Bruno 0 punti di lega Classifica/, 'sul telefono la stessa forma, con la pedina e «tu»');
  assert.ok(!/href="#\/lega\//.test(tv), 'sulla TV niente collegamento alla classifica');
});

test('punti a fine partita: oltre il limite del giorno lo «0» dice perché', () => {
  const st = { me: { id: 'g1' }, table: { esitoLega: { code: 'LTREAA', nome: 'Giovedì', contata: true, righe: [{ id: 'g1', nome: 'Anna', punti: 0, rank: 1, oltre: true }, { id: 'g2', nome: 'Bruno', punti: 0, rank: 2 }] } } };
  const html = visibile(esitoLegaHTML(st));
  assert.match(html, /Anna tu 0 punti di lega · oltre il limite del giorno/);
  assert.ok(!/Bruno 0 punti di lega · oltre/.test(html), 'Bruno ha perso: niente nota');
  const tv = visibile(esitoLegaHTML(st, { tv: true }));
  assert.match(tv, /Anna 0 punti di lega · oltre il limite del giorno/, 'anche sulla TV, accanto allo «0», e senza «tu»: la TV è di tutti');
  assert.ok(!/Bruno 0 punti di lega · oltre/.test(tv), 'sulla TV Bruno niente nota');
});

test('punti a fine partita sulla TV: se non conta, l’etichetta «Non conta» e il motivo resta scritto', () => {
  const e = { code: 'NONCAA', nome: 'Giovedì', contata: false, perche: 'pochi', righe: [] };
  const tv = esitoLegaHTML({ me: null, table: { esitoLega: e } }, { tv: true });
  assert.match(tv, /data-stato="non-conta"/);
  assert.match(visibile(tv), /^ Giovedì Non conta servono due persone della lega, una contro l’altra $/);
  assert.match(tv, /<span class="solo-voce">Non conta per la lega Giovedì: servono due persone della lega, una contro l’altra\.<\/span>/);
  assert.match(visibile(esitoLegaHTML({ me: null, table: { esitoLega: { ...e, perche: 'finita' } } }, { tv: true })), /Non conta la lega è finita/);
  assert.equal(esitoLegaHTML({ me: null, table: { esitoLega: { ...e, perche: 'doppia' } } }, { tv: true }), '', 'senza un motivo da dire, niente');
});

test('nel salotto: senza gioco scelto la riga non dice «non conta»', () => {
  const lega = { code: 'SALTTT', nome: 'Giovedì', conta: false, giochi: ['briscola'] };
  const senza = visibile(rigaLegaHTML({ table: { game: null, lega } }));
  assert.ok(!/non conta/.test(senza), senza);
  assert.match(senza, /Giovedì/);
  assert.ok(!/non-conta/.test(rigaLegaHTML({ table: { game: null, lega } })));
  assert.match(voci(rigaLegaHTML({ table: { game: null, lega } })), /^Si gioca per la lega$/);
  // con il gioco: la coppa con il nome e l'etichetta «Conta» o «Non conta»; il lettore di schermo legge la frase intera
  const non = rigaLegaHTML({ table: { game: 'scopa', lega } });
  assert.equal(visibile(non).trim(), 'Giovedì Non conta');
  assert.match(non, /data-stato="non-conta"/);
  assert.equal(voci(non), 'Scopa non conta per Giovedì');
  const si = rigaLegaHTML({ table: { game: 'briscola', lega: { ...lega, conta: true } } });
  assert.equal(visibile(si).trim(), 'Giovedì Conta');
  assert.equal(voci(si), 'Partita della lega Giovedì: conta');
});

test('foglio «Lega»: il capotavola nuovo vede la lega in uso anche se non è sua, e la può togliere', () => {
  ricordo.set('desco.leghe', null);   // questo dispositivo non ricorda nessuna lega
  const st = { me: { id: 'g2', capo: true }, table: { lega: { code: 'NUSAAA', nome: 'Giovedì', conta: true, giochi: ['briscola'] } } };
  const html = foglioLegaHTML(st);
  assert.match(html, /class="voce attiva" data-act="lega-scegli" data-code="NUSAAA" aria-pressed="true">[\s\S]*?<span>Giovedì<\/span>/);
  assert.match(html, /data-act="lega-scegli" data-code="" aria-pressed="false">[\s\S]*?<span>Nessuna lega<\/span>/);
  assert.ok(!/Non fai parte di nessuna lega/.test(html));
  // senza lega in uso e senza leghe ricordate: come crearne una
  assert.match(visibile(foglioLegaHTML({ me: { id: 'g2', capo: true }, table: { lega: null } })), /Non fai parte di nessuna lega/);
});

test('formato «Posizione»: la spiegazione vale anche con i pari (competizione: due secondi, poi il quarto)', () => {
  // Tombola in cinque, tombola del terzo: gli altri quattro sono secondi pari e prendono 4, nessuno prende 1
  const pz = piazzamenti({ winners: [2] }, 5);
  assert.deepEqual(pz.posti.map((r) => puntiPartita(r, pz.lati, 'posizione')), [4, 4, 5, 4, 4]);
  const t = FORMATI.posizione.spiega;
  assert.ok(!/L’ultimo prende 1/.test(t), t);
  assert.match(t, /pari/);
  assert.match(t, /più alta/);
  // «Vittorie»: chi è pari ma non primo prende 0, non 1
  const pz2 = piazzamenti({ points: [10, 5, 5, 5] }, 4);
  assert.deepEqual(pz2.posti.map((r) => puntiPartita(r, pz2.lati, 'vittorie')), [3, 0, 0, 0]);
  assert.ok(!/se finisce pari/.test(FORMATI.vittorie.spiega), FORMATI.vittorie.spiega);
});

test('formato «Vittorie»: la spiegazione dice ciò che fanno puntiPartita ed esitoDi (coppie e pari)', () => {
  const l = creaLega({ code: 'NVTAPD', nome: 'Giovedì', giochi: ['scopone', 'briscola'], adminHash: H('a'), adminNome: 'Anna', now: T0 });
  for (const [k, nome] of [['b', 'Bruno'], ['c', 'Carla'], ['d', 'Dario']]) entra(l, { keyHash: H(k), nome, now: T0 });
  const posti = (chi) => chi.map((c) => ({ keyHash: H(c) }));
  // Scopone: vince la coppia di Anna e Carla, 3 punti a testa (nessuno vince «da solo»)
  const scopone = registra(l, { id: 'VS1', gioco: 'scopone', n: 4, posti: posti(['a', 'b', 'c', 'd']), result: { points: [11, 5], winners: [0] } }, T0 + 1);
  assert.deepEqual(scopone.righe.map((r) => [r.esito, r.punti]), [['vinta', 3], ['persa', 0], ['vinta', 3], ['persa', 0]]);
  // Briscola 60 a 60: 1 punto a testa, ma è un pari, non una vittoria (0 vinte in classifica)
  const briscola = registra(l, { id: 'VS2', gioco: 'briscola', n: 2, posti: posti(['b', 'd']), result: { points: [60, 60] } }, T0 + 2);
  assert.deepEqual(briscola.righe.map((r) => [r.esito, r.punti]), [['pari', 1], ['pari', 1]]);
  const bruno = vista(l, H('a'), T0 + 3).classifica.find((r) => r.nome === 'Bruno');
  assert.equal(bruno.vinte, 0);
  assert.equal(bruno.pari, 1);
  const t = FORMATI.vittorie.spiega;
  assert.ok(!/da solo/.test(t), `la coppia che vince prende 3 a testa: ${t}`);
  assert.ok(!/vinc\w* a pari/.test(t), `il pari non è una vittoria: ${t}`);
  assert.match(t, /^Chi vince riceve 3 punti\. /);
  assert.match(t, /parità al primo posto, ogni giocatore a pari merito riceve 1 punto/);
  assert.match(t, /gli altri non ricevono punti\.$/);
});

test('invito a 360 px: la riga va a capo e il codice non esce dallo schermo (CSS per le TV)', async () => {
  const css = (await readFile(new URL('../../apps/hub/src/leghe.css', import.meta.url), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  const regola = (sel) => css.match(new RegExp(`(^|\\n)${sel.replace(/[.]/g, '\\.')} \\{([^}]*)\\}`))?.[2] || '';
  assert.match(regola('.lega-invito .invito-riga'), /flex-wrap: wrap/, 'il QR va sotto il codice quando non c’è posto');
  const codice = regola('.codice-grande');
  assert.match(codice, /font-size: min\(var\(--fs-7\), [\d.]+vw\)/, 'sugli schermi stretti il codice si rimpicciolisce');
  assert.match(codice, /max-width: 100%/);
  assert.match(codice, /overflow-wrap: anywhere/);
  for (const [re, cosa] of [[/:has\(/, ':has'], [/color-mix\(/, 'color-mix'], [/\{[^}]*\{/, 'annidamento']]){
    assert.ok(!re.test(css.replace(/@media[^{]*\{/g, '')), `leghe.css: ${cosa}`);
  }
});


// ---------- G13: le date come in un calendario, i formati della gara ----------
const { prepara } = await import('../../packages/leghe/src/privata.js');
const { campiDa, inizioLega } = await import('../../apps/hub/src/formati.js');
const { nuovaHTML, permessiModulo, notaDurata, legaCambiata } = await import('../../apps/hub/src/leghe.js');
const ORA_MS = 3600e3, GIORNO_MS = 24 * ORA_MS;

test('modulo «Crea una lega»: giorno e ora di inizio e di fine (campi del browser, con il nome), dal quarto d’ora in corso per 3 ore', () => {
  const now = Date.UTC(2026, 11, 12, 20, 7), fuso = fusoLocale();
  const html = nuovaHTML(now);
  const i = campiDa(Date.UTC(2026, 11, 12, 20, 0), fuso), f = campiDa(Date.UTC(2026, 11, 12, 23, 0), fuso);
  for (const [nome, k, c] of [['inizio', 'Inizio', i], ['fine', 'Fine', f]]){
    assert.ok(html.includes(`<label class="campo campo-giorno"><span>Giorno<span class="solo-voce"> di ${nome}</span></span><input type="date" name="${nome}Giorno" value="${c.giorno}"`), `giorno di ${nome}`);
    assert.ok(html.includes(`<label class="campo campo-ora"><span>Ora<span class="solo-voce"> di ${nome}</span></span><input type="time" name="${nome}Ora" value="${c.ora}"`), `ora di ${nome}`);
    assert.match(html, new RegExp(`<span class="riga-data-nome" aria-hidden="true">${k}</span>`));
  }
  const testo = visibile(html);
  assert.match(testo, /Quando si gioca Inizio Giorno Ora Fine Giorno Ora Senza scadenza. Dura 3 ore\./);
  assert.ok(!/serata|settiman|stasera/i.test(testo), 'niente durate a parole');
  assert.deepEqual([...html.matchAll(/name="formula" value="(\w+)"\s*(checked)?\s*(disabled)?/g)].map((m) => [m[1], !!m[2], !!m[3]]),
    [['punti', true, false], ['scontri', false, false], ['eliminazione', false, false], ['arena', false, false]]);
  // ogni formato è una tessera: disegno, nome, i numeri in etichette; la frase intera dietro la «i» (redesign/17)
  assert.match(testo, /Scontri diretti Vinci \+3 Pari \+1 i/);
  assert.match(html, /data-info="Ogni giocatore affronta tutti gli altri una volta\. Vittoria: 3 punti; pareggio: 1 punto a testa\."/);
  assert.match(testo, /Arena a tempo/);
  assert.ok(html.includes('data-k="gruppo-punti"'), 'i punti «Vittorie» o «Posizione» solo nella classifica a punti');
});

test('modulo: le scelte che le date permettono e la riga della durata (le stesse regole del server)', () => {
  const t = Date.UTC(2026, 11, 12, 20, 0);
  assert.deepEqual(permessiModulo({ sempre: false, inizio: t, fine: t + 3 * ORA_MS }), { sorte: true, formule: { punti: true, scontri: true, eliminazione: true, arena: true } });
  assert.deepEqual(permessiModulo({ sempre: false, inizio: t, fine: t + 13 * ORA_MS }), { sorte: false, formule: { punti: true, scontri: true, eliminazione: true, arena: false } });
  assert.deepEqual(permessiModulo({ sempre: true, inizio: t, fine: NaN }), { sorte: false, formule: { punti: true, scontri: false, eliminazione: false, arena: false } });
  assert.equal(notaDurata({ inizio: t, fine: t + 2.5 * ORA_MS }), 'Dura 2 ore e 30 minuti.');
  assert.equal(notaDurata({ inizio: t, fine: t + 7 * GIORNO_MS }), 'Dura 7 giorni.');
  assert.equal(notaDurata({ inizio: t, fine: t - ORA_MS }), 'La data di fine è precedente a quella di inizio: controlla di aver inserito le date correttamente.');
  assert.equal(notaDurata({ inizio: NaN, fine: t }), 'Scegli giorno e ora di inizio e di fine.');
  assert.equal(notaDurata({ sempre: true }), 'Ogni mese si crea una classifica, che entra nell’albo d’oro.');
});

test('pagina della lega: prima dell’inizio «inizia …» all’ora di chi guarda, la chiusura con «dalle … fino alle …»; dopo la fine «Finita»', async () => {
  const adesso = Date.now(), inizio = Math.ceil((adesso + 2 * GIORNO_MS) / 900e3) * 900e3;
  const l = creaLega({ code: 'DTPRMA', nome: 'Sabato', giochi: ['briscola'], inizio, fine: inizio + 3 * ORA_MS, adminHash: H('a'), adminNome: 'Anna', now: adesso });
  rete = risponde(vista(l, H('a'), adesso));
  const html = await apri('DTPRMA');
  const atteso = inizioLega(l, adesso, fusoLocale());
  assert.match(atteso.breve, /^inizia \w{3} \d{1,2} \w{3}, \d\d:\d\d$/);
  assert.ok(visibile(html).includes(atteso.breve), atteso.breve);
  assert.ok(voci(html).includes(atteso.voce), 'il lettore di schermo sente giorno e mese interi');
  assert.match(html, /<span class="dato[^"]*"[^>]*>(<svg[^>]*class="[^"]*"[\s\S]*?<\/svg>)/, 'con la sua icona');
  assert.match(visibile(html), new RegExp(`Contano le partite finite dalle ${atteso.esatta.replace(/^alle /, '')} fino alle \\d\\d:\\d\\d di \\S+ \\d+ \\S+\\.`));
  assert.ok(!/serata|mezzanotte/i.test(visibile(html)));
  const f = creaLega({ code: 'DTFNTA', nome: 'Sabato', giochi: ['briscola'], inizio: adesso, fine: adesso + ORA_MS, adminHash: H('a'), adminNome: 'Anna', now: adesso });
  rete = risponde(vista(f, H('a'), adesso + 2 * ORA_MS));
  const finita = await apri('DTFNTA');
  assert.match(finita, /data-stato="finita"/);
  assert.match(visibile(finita), /Finita/);
  assert.ok(!/inizia|fino a/.test(visibile(finita)));
});

/** Una lega del formato dato, in corso adesso, con Anna che organizza e altre persone. */
function legaGara(code, formula, chi = ['b', 'c']){
  const adesso = Date.now();
  const l = creaLega({ code, nome: 'Torneo', giochi: ['briscola'], inizio: adesso - 60e3, fine: adesso - 60e3 + 3 * ORA_MS, formula, adminHash: H('a'), adminNome: 'Anna', now: adesso - 60e3 });
  const nomi = { b: 'Bruno', c: 'Carla', d: 'Dario' };
  for (const k of chi) entra(l, { keyHash: H(k), nome: nomi[k], now: adesso - 60e3 });
  return l;
}
async function riapri(code, l, chi = 'a'){ legaCambiata(code); rete = risponde(vista(l, H(chi), Date.now())); return apri(code); }

test('pagina degli scontri diretti: «Prepara il calendario» per chi organizza; poi le giornate con «Da giocare», «Vince», «Riposa»', async () => {
  const l = legaGara('SCNTRA', 'scontri');
  let html = await riapri('SCNTRA', l);
  assert.match(html, /data-act="lega-prepara"/);
  assert.match(visibile(html), /Prepara il calendario/);
  assert.match(visibile(html), /Scontri diretti : ogni giocatore affronta tutti gli altri una volta/);
  assert.match(visibile(await riapri('SCNTRA', l, 'b')), /Il calendario lo prepara chi organizza, quando ci siete tutti\./);
  prepara(l, { keyHash: H('a'), now: Date.now() });
  const [x, y] = [l.gara.giornate[0].find((i) => i.b).a, l.gara.giornate[0].find((i) => i.b).b];
  const k = (id) => 'abc'[Number(id.slice(1)) - 1];
  registra(l, partita('briscola', [k(x), k(y)], { points: [70, 50], winners: [0] }), Date.now());
  html = await riapri('SCNTRA', l);
  const testo = visibile(html);
  assert.match(testo, /Calendario i Giornata 1 /);
  assert.match(testo, /Giornata 2 In corso/, 'in tre la prima giornata ha una partita sola: è finita');
  assert.match(testo, /Giornata 3/);
  assert.match(testo, /Vince/);
  assert.match(testo, /Riposa/);
  assert.match(testo, /Da giocare/);
  assert.match(html, /data-info="Vittoria: 3 punti\. Pareggio: 1 punto a testa\. Sconfitta: 0 punti\. In caso di parità in classifica, contano prima i punti negli scontri diretti, poi il numero di vittorie\./);
  assert.ok(!/data-act="lega-prepara"/.test(html));
  assert.ok(!html.includes(H('a')), 'mai le impronte');
});

test('pagina dell’eliminazione: il tabellone con «Semifinali», «Finale», «Da decidere», «Passa senza giocare»; dopo la finale chi vince', async () => {
  const l = legaGara('LMNZNE', 'eliminazione');
  prepara(l, { keyHash: H('a'), randomInt: () => 0, now: Date.now() });
  let testo = visibile(await riapri('LMNZNE', l));
  assert.match(testo, /Tabellone i Semifinali In corso/);
  assert.match(testo, /Passa senza giocare/);
  assert.match(testo, /Finale/);
  assert.match(testo, /Da decidere/);
  assert.ok(!/Classifica/.test(testo), 'nell’eliminazione conta il tabellone, non la classifica');
  const k = (id) => 'abc'[Number(id.slice(1)) - 1];
  const semi = l.gara.turni[0].find((x) => x.b !== '-');
  registra(l, partita('briscola', [k(semi.a), k(semi.b)], { points: [60, 60] }), Date.now());
  testo = visibile(await riapri('LMNZNE', l));
  assert.match(testo, /finita pari una volta: si rigioca/);
  assert.match(testo, /Pari/);
  registra(l, partita('briscola', [k(semi.a), k(semi.b)], { points: [70, 50], winners: [0] }), Date.now());
  const fin = l.gara.turni[1][0];
  registra(l, partita('briscola', [k(fin.b), k(fin.a)], { points: [70, 50], winners: [0] }), Date.now());
  const html = await riapri('LMNZNE', l);
  testo = visibile(html);
  assert.match(html, /data-stato="finita"/);
  assert.match(testo, /Vince/);
  assert.match(testo, /Albo d’oro Edizione 1 (Anna|Bruno|Carla) 3 partite/, 'nell’albo chi ha vinto la finale, senza punti (il pari è una partita contata)');
  assert.match(testo, /Quando si gioca di nuovo .* Dura 3 ore\./, 'si riparte lunga come la prima, anche se la finale l’ha chiusa prima');
  assert.match(testo, /passa/);
  assert.match(testo, /esce/);
});

test('pagina dell’arena: le prossime sfide tra vicini in classifica, la regola dei punti', async () => {
  const l = legaGara('RNTMPA', 'arena', ['b', 'c', 'd']);
  registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), Date.now());
  const html = await riapri('RNTMPA', l), testo = visibile(html);
  assert.match(testo, /Prossime sfide/);
  assert.match(testo, /Arena a tempo : dopo ogni partita, giochi subito un’altra sfida/);
  assert.match(html, /data-info="Vittoria: 2 punti\. Pareggio: 1 punto a testa\. Sconfitta: 0 punti\./, 'la regola dei punti dietro la «i» della classifica');
  assert.match(testo, /Classifica/);
});

test('al tavolo: prima dell’inizio «inizia …» e «Interrompi» senza storico; negli scontri diretti la condizione; a fine partita il perché', () => {
  const now = Date.UTC(2026, 11, 12, 10, 0), inizio = Date.UTC(2026, 11, 12, 20, 15);
  const lega = { code: 'AB23CD', nome: 'Sabato', giochi: ['briscola'], stato: 'in-corso', inizio, fine: inizio + 3 * ORA_MS, formula: 'punti', conta: true };
  const st = (l) => ({ table: { game: 'briscola', lega: l } });
  const prima = rigaLegaHTML(st(lega), now);
  assert.ok(visibile(prima).includes(inizioLega({ stato: 'in-corso', inizio }, now, fusoLocale()).breve));
  assert.match(prima, /non-conta/);
  assert.equal(testoInterrompi(st(lega), now), INTERROMPI, 'prima dell’inizio la lega non scrive niente');
  assert.equal(testoInterrompi(st(lega), inizio + 1), INTERROMPI_LEGA);
  const dopo = visibile(rigaLegaHTML(st({ ...lega, formula: 'scontri' }), inizio + 1));
  assert.match(dopo, /Conta solo la partita del calendario/);
  assert.match(visibile(rigaLegaHTML(st({ ...lega, formula: 'eliminazione' }), inizio + 1)), /solo la partita del tabellone/);
  const esito = (e) => visibile(esitoLegaHTML({ table: { lega, esitoLega: { code: 'AB23CD', nome: 'Sabato', ...e } } }));
  assert.match(esito({ contata: false, perche: 'presto' }), /Non conta per Sabato : la lega non è ancora cominciata\./);
  assert.match(esito({ contata: false, perche: 'calendario' }), /Non conta per Sabato : non è una partita del calendario\./);
  assert.match(esito({ contata: false, perche: 'tabellone' }), /Non conta per Sabato : non è una partita del tabellone\./);
  const righe = [{ id: 'p1', nome: 'Anna', rank: 1, punti: 0 }, { id: 'p2', nome: 'Bruno', rank: 2, punti: 0 }];
  assert.match(esito({ contata: true, tabellone: true, righe }), /Anna passa il turno B Bruno esce dal tabellone/);
  assert.match(esito({ contata: true, tabellone: true, campione: true, righe }), /Anna vince il tabellone/);
  assert.match(esito({ contata: true, tabellone: true, rigioca: true, righe: righe.map((r) => ({ ...r, rank: 1 })) }), /Anna pari: si rigioca B Bruno pari: si rigioca/);
});
