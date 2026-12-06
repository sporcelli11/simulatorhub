// «Le prese» · il conto in chiaro a fine smazzata (Briscola a fine partita), come al tavolo vero: ognuno stende il suo
// mazzetto e si conta insieme (01-voce-degli-utenti.md §6.1, voce 7; schemi P02, P18, P01). Le regole mandano tutto
// già fatto (view.conto: le carte di ogni parte per seme, quelle che fanno punto, i numeri e il totale, solo quando la
// smazzata è finita); qui si disegna e basta. Sul telefono il conto sta in un foglio (pulsante «Le prese», main.js e
// menu-tavolo.js); sulla TV sta aperto accanto ai punti (prese-tv: accanto al nome di ogni parte non c'è il suo conto;
// il numero di ogni parte sta negli addendi del contatore, e anche nella riga «Carte» della tabella in Scopa e
// Scopone, nella classifica della fine nella Briscola). Solo HTML.
import { cardHTML, esc } from './cards.js';
import { conta, chiRiga, nomeDi, squadra } from './frasi.js';
import { soloVoce } from './dati.js';
import { icona } from './icone-partita.js';
import { cardName, IT_SUITS, IT_SUIT_NAMES } from '../../../packages/engine/src/cards.js';

/** Il pulsante che apre il foglio (telefono): a fine smazzata accanto a «Dai le carte», a fine partita sotto il risultato. */
export const PULSANTE_PRESE = `<button class="btn chiaro" type="button" data-act="prese">${icona('prese')}Le prese</button>`;

const rango = (c) => cardName(c).replace(/ di .*/, '');
const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// le facce non sono «le» carte: data-faccia, non data-card (motion.js le farebbe scorrere da un disegno all'altro)
const faccia = (c, accesa) => cardHTML(c, { tag: 'span', extra: `mini-faccia${accesa ? ' prese-punto' : ''}` }).replace(' data-card=', ' data-faccia=');

/** Il conto di una parte: «19 carte prese», «99 punti». */
function contoParte(unita, n, voce){
  return unita === 'carte'
    ? conta('prese', n, `${voce}: ${n} ${n === 1 ? 'carta presa' : 'carte prese'}`, { parola: n === 1 ? 'carta presa' : 'carte prese' })
    : conta('punti', n, `${voce}: ${n} ${n === 1 ? 'punto' : 'punti'}`);
}

/**
 * Le prese di ogni parte, per seme, con le carte che fanno punto accese (bordo d'oro) e il contatore che somma le parti
 * («19 + 21 = 40 carte prese», «99 + 21 = 120 punti»). st: lo stato mostrato (st.view.conto dalle regole); parti: per
 * ogni parte i suoi posti ([[0], [1]], in coppia [[0, 2], [1, 3]]); coppie: il segno della coppia davanti ai nomi;
 * fanno: come si dice «fa punto» in quel gioco (Tressette: «contano»); extra(t): html in più accanto al conto della parte
 * (Tressette: «Ultima presa»). Durante la smazzata (niente conto, o fase 'play' nei fotogrammi) → ''.
 */
export function preseHTML(st, parti, { tv = !st?.me, coppie = false, fanno = 'fanno punto', extra = null } = {}){
  const v = st?.view, c = v?.conto;
  if (!c || v.phase === 'play') return '';
  const nomi = parti.map((posti) => posti.map((s) => nomeDi(st, s)).join(' e '));
  const sezioni = c.parti.map((p, t) => {
    const accese = new Set(p.fanno);
    const righe = IT_SUITS.filter((s) => p.semi[s]?.length).map((s) => {
      const carte = p.semi[s], punto = carte.filter((x) => accese.has(x));
      const voce = `${maiuscola(IT_SUIT_NAMES[s])}: ${carte.map(rango).join(', ')}${punto.length ? `; ${fanno} ${punto.map(rango).join(', ')}` : ''}.`;
      return `<li class="prese-seme">${soloVoce(voce)}<span class="prese-carte" aria-hidden="true">${carte.map((x) => faccia(x, accese.has(x))).join('')}</span></li>`;
    }).join('');
    const conti = tv ? '' : `<span class="prese-conti">${contoParte(c.unita, p.n, nomi[t])}${extra ? extra(t) : ''}</span>`;
    return `<section class="prese-parte"><div class="prese-testa"><h3 class="prese-chi">${coppie ? squadra(t) : ''}${chiRiga(st, parti[t])}</h3>${conti}</div>
      ${righe ? `<ul class="prese-semi">${righe}</ul>` : '<p class="prese-vuota">Nessuna carta</p>'}</section>`;
  }).join('');
  const somma = c.parti.map((p) => p.n).join(' + ');
  const tutti = c.parti.map((p, t) => `${nomi[t]} ${p.n}`).join(', ');
  const totale = c.unita === 'carte'
    ? conta('prese', c.totale, `In tutto ${c.totale} carte prese: ${tutti}`, { parola: 'carte prese' })
    : conta('punti', c.totale, `In tutto ${c.totale} punti: ${tutti}`);
  // la legenda è per l'occhio: chi legge con la voce sente «fanno punto…» in ogni seme
  const legenda = `<p class="prese-legenda" aria-hidden="true"><span class="prese-segno"></span>${esc(maiuscola(fanno))}</p>`;
  return `<div class="prese${tv ? ' prese-tv' : ''} prese-n${c.parti.length}">${tv ? '<h4 class="prese-titolo">Le prese</h4>' : ''}${sezioni}
    <div class="prese-piede">${legenda}<p class="prese-somma"><span class="prese-addendi" aria-hidden="true">${somma} =</span>${totale}</p></div></div>`;
}
