// Gli elenchi di parole di «Nomi, cose, città» (services/parole): riconoscono le risposte che si danno davvero, non fanno passare
// le parole inventate, e restano sul server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { guarda, ha, lingueDi, prepara, conParole } from '../../services/parole/src/guarda.js';
import { GAMES } from '../../games/index.js';
import { LETTERE } from '../../games/nomi-cose-citta/rules.js';
import it from '../../services/parole/dati/it.js';
import en from '../../services/parole/dati/en.js';
import comune from '../../services/parole/dati/comune.js';

const GIUSTE = {
  nomi: 'Andrea, Alice, Bruno, Ciro, Donatella, Elio, Gennaro, Ivan, Luigi, Noemi, Nunzia, Osvaldo, Pasquale, Rosalba, Samuele, Tommaso, Ugo, Ubaldo, Viola, Maria Grazia, Nicolò, Nicolo, Maicol, Mohamed, Fatima',
  citta: 'Ancona, Bari, Cuneo, Domodossola, Empoli, Imola, Nuoro, Otranto, Udine, Londra, Parigi, Il Cairo, New York, Rio de Janeiro, Nizza, Reggio Emilia, San Remo, Ostia, Oslo, Forlì, Forli',
  animali: 'Asino, Balena, Cane, Delfino, Elefante, Gatta, Gatti, Ippopotamo, Mucca, Narvalo, Orso polare, Rana, Upupa, Usignolo, Emu, Istrice, Istrici, Ape, Api, Oca, Oche, Labrador',
  frutta: 'Albicocca, Banana, Carota, Dattero, Endivia, Fragola, Lattuga, Mela, Mele, Nespola, Uva, Indivia, Spinaci, Patate, Insalata, Topinambur',
  mestieri: 'Avvocato, Barista, Cuoco, Dentista, Elettricista, Infermiera, Attrice, Dottoressa, Vigile del fuoco, Influencer, Notaio, Urologo, Ufficiale, Estetista',
  cibi: 'Arancini, Brodo, Carbonara, Espresso, Focaccia, Gnocchi, Insalata di riso, Lasagne, Nutella, Olio, Pizza, Risotto, Tiramisù, Uova, Coca cola, Vitello tonnato, Sushi, Supplì',
  cose: 'Armadio, Bicchiere, Dado, Elicottero, Forchetta, Imbuto, Lampada, Nave, Orologio, Sedia, Uncinetto, Vaso, Computer, Scarpe, Ombrello, Uniforme, Nuvole, Telecomando',
  tavola: 'Panettone, Pandoro, Lenticchie, Cotechino, Torrone, Bicchiere, Tovaglia', regali: 'Libro, Profumo, Sciarpa, Giocattolo', indesiderato: 'Calzini, Un brutto maglione',
};
const SBAGLIATE = {
  nomi: 'Sdrumo, Blablabla, Tavolo, Lampada', citta: 'Bruttopoli, Dringo, Sedia, Francia, Lombardia', animali: 'Sedia, Astronave, Frupolo, Rinobalena', frutta: 'Automobile, Gatto, Frullo, Tavolo',
  mestieri: 'Sedia, Sbuffatore', cibi: 'Automobile, Sasso, Frufru', cose: 'Sbrindolo, Trallallero, Dottore, Roma',
};
const divisi = (t) => t.split(', ');

test('parole: le risposte comuni passano, con accenti, plurali, femminili e più parole', () => {
  for (const [cat, t] of Object.entries(GIUSTE)) assert.deepEqual(divisi(t).filter((w) => !['si', 'forse'].includes(guarda(cat, w))), [], cat);
  for (const w of ['MILANO', 'milano', ' Milano']) assert.equal(guarda('citta', w), 'si');
});

test('parole: quelle inventate e quelle di un’altra categoria vanno al voto', () => {
  for (const [cat, t] of Object.entries(SBAGLIATE)) assert.deepEqual(divisi(t).filter((w) => !['no', 'altrove'].includes(guarda(cat, w))), [], cat);
  assert.deepEqual([guarda('animali', 'Sedia'), guarda('animali', 'Frupolo')], ['altrove', 'no'], 'si dice perché');
});

test('parole: un errore di battitura vale, ma si può contestare', () => {
  for (const [cat, w] of [['animali', 'Elefnte'], ['citta', 'Bolognna'], ['cibi', 'Spagetti'], ['frutta', 'Fragla']]) assert.equal(guarda(cat, w), 'forse', w);
});

test('parole: l’inglese conta solo se al tavolo c’è chi gioca in inglese', () => {
  assert.deepEqual(lingueDi([{ lingua: 'en' }, {}]), ['it', 'en']);
  assert.deepEqual(lingueDi([{}]), ['it']);
  assert.deepEqual(lingueDi(undefined), ['it']);
  for (const [cat, w] of [['animali', 'Squirrel'], ['animali', 'Dogs'], ['frutta', 'Strawberries'], ['mestieri', 'Teacher'], ['cose', 'Umbrella']]){
    assert.equal(guarda(cat, w, ['it', 'en']), 'si', w);
    assert.notEqual(guarda(cat, w), 'si', w);
  }
  assert.equal(guarda('animali', 'Cane', ['it', 'en']), 'si', 'l’italiano resta');
});

test('parole: gli elenchi sono in ordine e divisi per lettera (la ricerca va a metà)', () => {
  for (const [nome, e] of [...Object.entries(it), ...Object.entries(en), ...Object.entries(comune)]) for (const [l, t] of Object.entries(e)){
    const w = t.split('|').slice(1, -1);
    assert.ok(LETTERE.includes(l.toUpperCase()), `${nome} ${l}`);
    for (let i = 1; i < w.length; i++) if (!(w[i - 1] < w[i])) assert.fail(`${nome}: ${w[i - 1]} ${w[i]}`);
    for (const x of [w[0], w.at(-1), w[w.length >> 1]]) if (x) assert.ok(ha(t, x) && !ha(t, `${x}qq`), x);
  }
  assert.equal(ha('|', 'a'), false);
});

test('parole: il giudizio entra nella mossa che apre la lettura, e solo in quella', () => {
  const s = { daControllare: true, k: 1, cats: ['nomi', 'animali'], lettere: ['M'], manche: 0, parole: [['Maria', 'Mucca'], ['maria', 'Sedia'], ['', 'Mxyz']] };
  assert.deepEqual(prepara(s, { type: 'tempo' }), { type: 'controlla', esiti: ['0:maria:si', '1:mucca:si', '1:mxyz:no'] });
  assert.equal(prepara(s, { type: 'leggi', k: 1 }).type, 'controlla');
  for (const a of [{ type: 'leggi', k: 0 }, { type: 'contesta' }]) assert.equal(prepara(s, a), a);
  const t = { type: 'tempo' };
  assert.equal(prepara({ ...s, daControllare: false }, t), t);
});

test('parole: in 20 con 7 categorie e tutte le parole sbagliate il controllo resta veloce', () => {
  const cats = ['nomi', 'cose', 'citta', 'animali', 'frutta', 'mestieri', 'cibi'];
  const s = { daControllare: true, cats, lettere: ['C'], manche: 0, parole: Array.from({ length: 20 }, (_, i) => cats.map((_, c) => `C${'abrozzulo'.slice(0, 5 + (i + c) % 4)}${'bcdfghlmnpqrstvzxykw'[i]}`)) };
  const membri = [{ lingua: 'en' }];
  prepara(s, { type: 'tempo' }, { membri });
  const da = performance.now(), a = prepara(s, { type: 'tempo' }, { membri });
  assert.ok(performance.now() - da < 150, 'di solito sono meno di 10 ms');
  assert.ok(a.esiti.length <= GAMES['nomi-cose-citta'].rules.libere.controlla.voci);
});

test('parole: gli elenchi li ha solo il server: nessuna pagina e nessun gioco li importa', () => {
  const visti = new Set(), dasaltare = /^(?!\.)/;
  const segui = (f) => {
    if (visti.has(f) || !existsSync(f)) return;
    visti.add(f);
    for (const [, da] of readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) if (!dasaltare.test(da)) segui(resolve(dirname(f), da));
  };
  for (const f of readdirSync('apps/hub/src').filter((x) => x.endsWith('.js'))) segui(resolve('apps/hub/src', f));
  assert.ok(visti.size > 80, `${visti.size} file seguiti`);
  assert.deepEqual([...visti].filter((f) => f.includes('services/parole')), []);
  assert.equal(GAMES['nomi-cose-citta'].prepara, undefined);
  assert.equal(conParole(GAMES)['nomi-cose-citta'].prepara, prepara);
  assert.equal(conParole(GAMES).briscola, GAMES.briscola);
});
