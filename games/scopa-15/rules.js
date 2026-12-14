// Scopa a 15 · la scopa in cui si prende anche il gruppo che, con la carta giocata, fa 15 (2 giocatori, 3 ognuno per
// sé, 4 in coppia). Tutto il resto è la Scopa (games/scopa/rules.js, creaScopa): 3 carte a testa e 4 in tavola, presa
// obbligatoria, scope, carte rimaste a chi ha preso per ultimo, punti di carte, denari, settebello e primiera.
// Fonti lette il 14/12/2026 (scelte e citazioni in docs/gaming-hub/ricerca/regole-da-fonti-accertate.md §6):
//   [W] Wikipedia, «Scopa (gioco)», voce «Scopa a quindici» e «Scopa a undici», che citano Angiolino e Sidoti,
//       «Dizionario dei giochi», Zanichelli 2010, p. 936 (https://it.wikipedia.org/wiki/Scopa_(gioco))
//   [P] pagat, «Scopa», sezione «Scopa di Quindici», tre versioni (https://www.pagat.com/fishing/scopa.html)
//
// LA BASE ([W]; [P] seconda versione «with the restriction»): la carta giocata prende la carta di pari valore, oppure
// un gruppo di carte la cui somma è il suo valore (come nella scopa), oppure un gruppo di carte che, insieme a lei, fa
// 15. Fra le prese possibili si deve fare quella con meno carte ([W]: «si deve prendere sempre la combinazione con il
// minor numero di carte»; [P]: «must capture as few cards as possible»). Esempio di [W]: in tavola asso, tre, quattro,
// cinque e fante; il sei prende asso e fante o quattro e cinque, non asso, tre e cinque.
// Valori come nella scopa: asso 1, dal due al sette il loro numero, fante 8, cavallo 9, re 10.
//
// VARIANTI CON FONTE (`presa`, si sceglie prima della partita):
// - 'libera': le stesse prese, si sceglie quale ([P], seconda versione senza la restrizione).
// - 'solo15': si prende solo a 15, mai la carta uguale o la somma ([P], prima versione, «very similar to the Spanish
//   game Escoba»); fra i gruppi da 15 si sceglie ([P]: «at your choice»).
// - 'asso': come 'libera', e l'asso prende tutte le carte in tavola e fa scopa se in tavola non c'è un altro asso
//   ([P], terza versione, che rimanda all'Asso pigliatutto della stessa pagina: con un asso in tavola l'asso prende
//   quello; in tavola vuota l'asso resta giù). [P]: «normally played to a target of 31 points».
// - 'undici': la scopa con in più la presa a 11 ([W]: «se il totale della carta giocata e di quelle prese è undici»,
//   «anche se la carta giocata è presente sul tavolo»): la presa a 11 non si ferma davanti alla carta uguale, le prese
//   della scopa seguono le regole di sempre (con la carta uguale si prende quella e non una somma).
// - `punti` 11, 16, 21 come la Scopa e 31 ([P], terza versione).
// - Re bello e napola, come nella Scopa ([P], stessa pagina: «Re Bello», «Napola»).
// La regola dei tre re in tavola non c'è: nella scopa serve perché con tre re la scopa non si può fare, qui il re si
// prende con il cinque.
import { rankOf } from '../../packages/engine/src/cards.js';
import { creaScopa, captures, OPZIONI_SCOPA } from '../scopa/rules.js';

/** I gruppi di carte della tavola (in ordine alfabetico) la cui somma è target; almeno min carte. */
export function gruppi(table, target, min = 1){
  if (target <= 0) return [];
  const carte = table.slice().sort((a, b) => rankOf(a) - rankOf(b) || (a < b ? -1 : 1));
  const out = [];
  const giro = (da, resta, acc) => {
    if (resta === 0){ if (acc.length >= min) out.push(acc.slice().sort()); return; }
    for (let k = da; k < carte.length; k++){
      const r = rankOf(carte[k]);
      if (r > resta) break;
      acc.push(carte[k]); giro(k + 1, resta - r, acc); acc.pop();
    }
  };
  giro(0, target, []);
  return out;
}

const unici = (lista) => {
  const visti = new Set(), out = [];
  for (const g of lista){ const k = g.join(','); if (!visti.has(k)){ visti.add(k); out.push(g); } }
  return out;
};

/** Le prese possibili giocando card su table, secondo la scelta `presa`. → [[carte]] (vuoto: la carta resta giù) */
export function prese15(card, table, options = {}){
  const presa = options.presa || 'quindici';
  const v = rankOf(card);
  if (!table.length) return [];
  if (presa === 'undici') return unici([...captures(card, table), ...gruppi(table, 11 - v)]);
  if (presa === 'asso' && v === 1 && !table.some((c) => rankOf(c) === 1)) return [table.slice().sort()];
  const quindici = gruppi(table, 15 - v);
  const tutte = presa === 'solo15' ? quindici : unici([...gruppi(table, v), ...quindici]);
  if (presa !== 'quindici' || !tutte.length) return tutte;
  const meno = Math.min(...tutte.map((g) => g.length));
  return tutte.filter((g) => g.length === meno);
}

export const OPZIONI_SCOPA_15 = Object.freeze({
  presa: { default: 'quindici', values: ['quindici', 'libera', 'solo15', 'asso', 'undici'], advanced: false,
    label: 'Come si prende?',
    names: { quindici: 'Con meno carte', libera: 'Si sceglie la presa', solo15: 'Solo a 15', asso: 'L’asso prende tutto', undici: 'A 11 invece che a 15' },
    help: 'Di solito la carta giocata prende la carta uguale, la somma o le carte che con lei fanno 15, e fra le prese si fa quella con meno carte. «Si sceglie la presa»: le stesse prese, a scelta. «Solo a 15»: la carta uguale e la somma non prendono. «L’asso prende tutto»: come «Si sceglie la presa», e l’asso prende tutta la tavola se in tavola non c’è un altro asso (di solito si gioca fino a 31). «A 11 invece che a 15»: la scopa a undici.' },
  punti: { default: 11, values: [11, 16, 21, 31], advanced: false,
    label: 'Si gioca fino a', names: { 11: '11 punti', 16: '16 punti', 21: '21 punti', 31: '31 punti' },
    help: 'Con più punti si gioca più a lungo.' },
  reBello: OPZIONI_SCOPA.reBello,
  napola: OPZIONI_SCOPA.napola,
});

export default creaScopa({ id: 'scopa-15', name: 'Scopa a 15', options: OPZIONI_SCOPA_15, prese: prese15 });
