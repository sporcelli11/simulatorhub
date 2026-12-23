// Prove della TV in attesa (apps/hub/src/tv-salotto.js) con le informazioni come entità
// (docs/gaming-hub/redesign/14-informazioni-come-entita.md): le persone con la pedina e i segni scritti, lo stato del
// tavolo come etichetta («Pronti») o come frase con i posti liberi tratteggiati, ogni dato una volta sola, la frase
// intera al lettore di schermo, mai aria-label su p, span o div senza ruolo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../../games/index.js';

globalThis.location ??= { host: 'desco.example', origin: 'https://desco.example', pathname: '/' };
globalThis.document ??= { documentElement: { dataset: {}, requestFullscreen(){} } };
const { tvSalottoHTML } = await import('../../apps/hub/src/tv-salotto.js');

const membro = (id, name, x = {}) => ({ id, name, capo: false, on: true, seat: null, bot: null, ...x });
const tv = (members, game = 'briscola', extra = {}) => tvSalottoHTML({ code: 'ABCDE' }, { table: { code: 'ABCDE', phase: 'salotto', game, members, ...extra }, me: null });
/** Quello che si vede: senza i testi per il lettore di schermo e senza le icone. */
const vista = (html) => html.replace(/<span class="solo-voce">[^<]*<\/span>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
/** Quello che sente solo chi usa il lettore di schermo. */
const voce = (html) => [...html.matchAll(/<span class="solo-voce">([^<]*)<\/span>/g)].map((m) => m[1]);
const anna = membro('a', 'Anna', { capo: true }), bruno = membro('b', 'Bruno');

test('TV in attesa, si può cominciare: «Pronti», le persone con la pedina, nessun conto ripetuto', () => {
  const html = tv([anna, bruno]);
  const v = vista(html);
  assert.match(html, /<li class="tv-seduto" data-k="ma"><span class="persona"><span class="pedina avatar g1" data-chi="[^"]+" aria-hidden="true">A<\/span><span class="persona-nome">Anna<\/span><span class="persona-segno segno-capo"><svg[^>]*data-ico="corona"[^]*?<\/svg><span>Capotavola<\/span><\/span><\/span><\/li>/);
  assert.match(html, /<li class="tv-seduto" data-k="mb"><span class="persona"><span class="pedina avatar g2" data-chi="[^"]+" aria-hidden="true">B<\/span><span class="persona-nome">Bruno<\/span><\/span><\/li>/);
  assert.match(html, /<p class="tv-stato-tavolo"><span class="stato-etichetta tono-ok" data-stato="pronti">/);
  assert.ok(voce(html).includes('Al tavolo ci sono 2 giocatori su 4 posti: si può cominciare.'));
  assert.match(v, / Al tavolo /);
  assert.ok(!/Al tavolo \(|2 di 4|capotavola dà il via/.test(v), v);
  assert.equal((v.match(/2-4/g) || []).length, 1, 'quanti ne vuole il gioco: una volta sola, nella fascia');
  // la fascia del gioco: i dati della scheda, letti per intero
  assert.ok(voce(html).includes('2, 3 o 4 giocatori') && voce(html).includes('circa 20-30 minuti'), voce(html).join(' | '));
  // i passi: poche parole sullo schermo, la frase intera all'orecchio; chi dà il via con la sua pedina
  assert.match(v, /Inquadra il codice QR oppure apri desco\.example e scrivi il codice Scrivi il tuo nome A Anna dà il via/, 'il posto vuoto con la matita, poi la pedina di Anna');
  assert.match(html, /<span class="tv-posto-nuovo" aria-hidden="true"><svg[^>]*>.*?<\/svg><\/span><span>Scrivi il tuo nome<\/span>/, 'passo 2: la matita in un posto vuoto tratteggiato, mai il «?» (valutazione 14/48)');
  assert.ok(voce(html).includes('Inquadra il codice QR oppure apri desco.example e scrivi il codice.'));
  assert.ok(voce(html).includes('Anna dà il via dal suo telefono.'));
  assert.ok(voce(html).includes('Codice del tavolo: A B C D E'));
});

test('TV in attesa: quanti mancano, con un posto tratteggiato per ognuno e il computer', () => {
  const html = tv([anna], 'scopone');
  assert.equal((html.match(/class="tv-libero"/g) || []).length, 3);
  assert.match(vista(html), /Mancano 3 giocatori/, 'le stesse parole del telefono (mancano() di salotto.js)');
  assert.equal(/o il computer/.test(vista(html)), !!GAMES.scopone.bot);
  assert.ok(!/data-stato="pronti"/.test(html));
  const vuoto = tv([]);
  assert.equal((vuoto.match(/class="tv-libero"/g) || []).length, 2, 'nessuno al tavolo: i due posti che servono');
  assert.ok(voce(vuoto).includes('Al tavolo non c’è ancora nessuno.'));
  assert.match(vista(vuoto), /Il capotavola dà il via./);
  assert.equal((vuoto.match(/class="tv-seduto/g) || []).length, 0);
});

test('TV in attesa: troppi al tavolo, la frase corta e quella intera all\'orecchio', () => {
  const html = tv([anna, bruno, membro('c', 'Carla'), membro('d', 'Dario'), membro('e', 'Elena')]);
  assert.match(vista(html), /Siete troppi/);
  assert.ok(voce(html).includes('Siete troppi: si gioca in 2, 3 o 4'));
  assert.ok(!/tv-libero|data-stato="pronti"/.test(html));
});

test('TV in attesa: il computer con il livello e chi è scollegato sono segni scritti, non sigle', () => {
  const html = tv([anna, membro('p', 'Pino', { bot: 'bravo' }), membro('b', 'Bruno', { on: false }), membro('q', 'Ugo', { bot: 'normale' })]);
  assert.match(html, /<span class="pedina avatar g2" data-chi="[^"]+" aria-hidden="true"><svg[^>]*data-ico="bot"/, 'il computer ha il robot nella pedina');
  // il robot è nella pedina: accanto la parola sola, come nei posti della partita (segniPosto di frasi.js)
  assert.match(html, /<span class="persona-segno segno-bot"><span>Computer esperto<\/span><\/span>/);
  assert.match(html, /<span class="persona-segno segno-bot"><span>Computer<\/span><\/span>/);
  assert.equal((html.match(/data-ico="bot"/g) || []).length, 2, 'un robot per computer, nella pedina');
  // backlog #6, passo 1: la pedina spenta e «Scollegato», la stessa parola del telefono e della partita
  assert.match(html, /<li class="tv-seduto via" data-k="mb"><span class="persona assente"><span class="pedina avatar g3 assente" data-chi="[^"]+" aria-hidden="true">B<\/span><span class="persona-nome">Bruno<\/span><span class="persona-segno segno-assente"><span>Scollegato<\/span><\/span>/);
  assert.ok(!/computer · |small class="ruolo"/.test(html));
});

test('«Scollegato» ha un colore solo: la TV in attesa, i posti della partita, la riga del turno e l’ovale (14 §1, regola 3)', async () => {
  const { segniPosto, tocca } = await import('../../apps/hub/src/frasi.js');
  const { pedineHTML } = await import('../../apps/hub/src/salotto.js');
  const partita = { table: { members: [{ id: 'a', name: 'Anna', seat: 0, capo: true, on: true }, { id: 'b', name: 'Bruno', seat: 1, on: false }] }, me: { seat: 0 } };
  const segno = /<span class="persona-segno segno-assente[^"]*"[^>]*><span>Scollegato<\/span><\/span>/;
  // la stessa forma ovunque: il segno della persona (segnoPersona di dati.js), mai una targhetta di gioco a parte
  for (const [dove, html] of [['TV in attesa', tv([anna, membro('b', 'Bruno', { on: false })])], ['posto della partita', segniPosto(partita, 1)],
    ['riga del turno', tocca(partita, 1)], ['ovale', pedineHTML({ table: { ...partita.table, phase: 'salotto' }, me: partita.table.members[0] }, { posti: 2 })]]){
    assert.match(html, segno, dove);
    assert.ok(!/stato-etichetta[^"]*">(?:<[^>]+>)*Scollegato/.test(html), `${dove}: non una targhetta`);
  }
  // il colore lo dà una regola sola: il tono errore dello stato «Scollegato»
  const { readFileSync, readdirSync } = await import('node:fs');
  const css = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  assert.match(css('../../apps/hub/src/componenti.css'), /\.persona-segno\.segno-assente \{ color: var\(--errore\); \}/);
  const fogli = [...readdirSync(new URL('../../apps/hub/src/', import.meta.url)).filter((f) => f.endsWith('.css')).map((f) => `../../apps/hub/src/${f}`),
    ...readdirSync(new URL('../../games/', import.meta.url)).map((g) => `../../games/${g}/style.css`).filter((f) => { try { css(f); return true; } catch { return false; } })];
  const regole = fogli.flatMap((f) => [...css(f).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]*segno-(?:assente|scollegato)[^{]*)\{([^}]*)\}/g)].filter((m) => /(^|[^-])color\s*:/.test(m[2])).map((m) => `${f}: ${m[1].trim()}`));
  assert.deepEqual(regole, ['../../apps/hub/src/componenti.css: .persona-segno.segno-assente'], 'nessun altro colore per «Scollegato»');
});

test('TV in attesa senza gioco: chi lo sceglie, con la pedina o con la corona', () => {
  assert.match(vista(tv([anna], null)), /A Anna sceglie il gioco/);
  const nessuno = tv([], null);
  assert.match(vista(nessuno), /Chi entra per primo diventa capotavola e sceglie il gioco./);
  assert.ok(!voce(nessuno).some((t) => /primo che entra/.test(t)), 'la frase è scritta, non serve ripeterla al lettore');
});

test('TV in attesa: la lega del tavolo, con «Non conta» se il gioco non vale', () => {
  const lega = { code: 'GIOVAA', nome: 'Giovedì', conta: false, giochi: ['briscola'] };
  const no = tv([anna, bruno], 'scopa', { lega });
  assert.match(no, /<p class="tv-lega"><span class="tv-lega-vista" aria-hidden="true"><svg[^>]*data-ico="coppa"[^]*?<\/svg><span>Giovedì<\/span><span class="stato-etichetta tono-spento" data-stato="non-conta">/);
  assert.ok(voce(no).includes('Scopa non dà punti per la lega Giovedì.'));
  const si = tv([anna, bruno], 'briscola', { lega: { ...lega, conta: true } });
  assert.ok(voce(si).includes('Partita della lega Giovedì') && !/data-stato="non-conta"/.test(si));
  assert.ok(!/tv-lega/.test(tv([anna, bruno])), 'senza lega niente riga');
});

test('TV in attesa sul computer che fa da tavolo: la striscia con poche parole e i pulsanti con l\'icona', () => {
  const html = tv([anna, bruno]);
  assert.match(vista(html), /Questo schermo mostra il tavolo: trasmetti lo schermo alla TV\. Ognuno vede le sue carte sul telefono./);
  assert.ok(voce(html).includes('Su questo schermo non si vedono le carte dei giocatori.'));
  assert.match(html, /data-act="come-tv"><svg[^>]*data-ico="aiuto"[^]*?<\/svg><span>Come si fa<\/span>/);
  assert.match(html, /data-act="pieno"><svg[^>]*data-ico="schermo-intero"[^]*?<\/svg><span>Schermo intero<\/span>/);
  assert.match(html, /<div class="tv-gira"><svg[^>]*data-ico="tv"[^]*?<\/svg><p>Ruota lo schermo in orizzontale.<\/p><\/div>/, '«Gira lo schermo» è un elemento vero');
});

test('TV in attesa: mai aria-label su p, span o div senza ruolo', () => {
  for (const html of [tv([anna, bruno]), tv([anna], 'scopone'), tv([], null), tv([anna, bruno], 'scopa', { lega: { nome: 'G', conta: false } })]){
    // (le carte dell'emblema del gioco stanno dentro un aria-hidden: cardHTML è nella lista da convertire)
    for (const m of html.matchAll(/<(p|span|div|small|b)\b[^>]*\baria-label=[^>]*>/g)) if (!/class="carta /.test(m[0])) assert.match(m[0], /\brole="/, m[0]);
  }
});

test('TV nel salotto: «Ritmo calmo» come dato quando il capotavola lo sceglie (voce 28), niente con «normale»', () => {
  const html = tv([anna, bruno], 'briscola', { ritmo: 'calmo' });
  // un dato (impostazione del tavolo), non un'etichetta di stato: il verde di «Pronti» resta solo a «Pronti»
  assert.match(html, /<p class="tv-stato-tavolo tv-ritmo"><span class="dato dato-ritmo"><span>Ritmo calmo<\/span><\/span><\/p>/);
  assert.equal((html.match(/tono-ok/g) || []).length, (tv([anna, bruno], 'briscola').match(/tono-ok/g) || []).length);
  assert.match(vista(html), /Ritmo calmo/);
  assert.doesNotMatch(tv([anna, bruno], 'briscola'), /Ritmo calmo|dato-ritmo/);
  assert.doesNotMatch(tv([anna, bruno], 'briscola', { ritmo: 'normale' }), /Ritmo calmo|dato-ritmo/);
});

test('TV in attesa con tanta gente: l’elenco esce dalla colonna, codice e QR restano con il passo per entrare', async () => {
  const { FOLLA, misuraCodice } = await import('../../apps/hub/src/tv-salotto.js');
  const gente = (n, x = {}) => Array.from({ length: n }, (_, i) => membro(`g${i}`, `Nome ${i + 1}`, { capo: !i, ...(i === 1 ? x : {}) }));
  const pochi = tv(gente(FOLLA), 'tombola'), tanti = tv(gente(30, { on: false }), 'tombola');
  assert.ok(!/tv-folla/.test(pochi), 'fino a FOLLA persone la pagina è quella di sempre');
  assert.match(tanti, /class="tv tv-salotto tv-folla"/);
  assert.equal((tanti.match(/class="tv-seduto/g) || []).length, 30, 'ci sono tutti');
  assert.match(tanti, /<\/div>\s*<ul class="membri tv-membri tv-folla-elenco tv-in-5">/, 'l’elenco è fuori dalla colonna accanto al QR');
  assert.match(tanti, /class="tv-qr" role="img"/);
  assert.match(vista(tanti), /Inquadra il codice QR oppure apri desco\.example e scrivi il codice/);
  assert.match(vista(tanti), /Al tavolo 30 .*Pronti .*Nome 1 dà il via/);
  assert.ok(voce(tanti).includes('30 persone') && voce(tanti).includes('capotavola') && voce(tanti).includes('scollegato'), 'i segni restano al lettore di schermo');
  // chi sta entrando conta: la pagina non cambia posto quando scrive il nome
  assert.match(tv(gente(FOLLA), 'tombola', { entrando: 1 }), /tv-folla/);
  // il codice con le lettere larghe si stringe, gli altri restano grandi
  assert.equal(misuraCodice('LEFTJ'), 6.2);
  assert.ok(misuraCodice('WWWWW') < 4 && misuraCodice('WWWWW') > 3.5);
  assert.match(tanti, /class="tv-codice" style="--codice:6(?:\.\d)?em"|class="tv-codice" style="--codice:5\.\dem"/);
});
