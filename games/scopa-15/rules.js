// Scopa a 15 · la scopa in cui si prende il gruppo che, con la carta giocata, fa 15 (2 giocatori, 3 ognuno per
// sé, 4 in coppia). Tutto il resto è la Scopa (games/scopa/rules.js, creaScopa): 3 carte a testa e 4 in tavola, presa
// obbligatoria, scope, carte rimaste a chi ha preso per ultimo, punti di carte, denari, settebello e primiera.
// Fonti lette il 14/12/2026 (scelte e citazioni in docs/gaming-hub/ricerca/regole-da-fonti-accertate.md §6 e, per le
// piattaforme, in docs/gaming-hub/ricerca/regole-di-base-sulle-piattaforme.md §1):
//   [W] Wikipedia, «Scopa (gioco)», voce «Scopa a quindici» e «Scopa a undici», che citano Angiolino e Sidoti,
//       «Dizionario dei giochi», Zanichelli 2010, p. 936 (https://it.wikipedia.org/wiki/Scopa_(gioco))
//   [P] pagat, «Scopa», sezione «Scopa di Quindici», tre versioni (https://www.pagat.com/fishing/scopa.html)
//   [BGA] Board Game Arena, aiuto della Scopa, variante «Scopa a Quindici» (https://en.doc.boardgamearena.com/Gamehelpscopa)
//
// LA BASE ([P], prima versione, «very similar to the Spanish game Escoba»; la usano le piattaforme e le app che
// descrivono le prese, ricerca del 14/12/2026): si prende solo il gruppo di carte che, insieme alla carta giocata, fa
// 15; la carta uguale e la somma della scopa non prendono ([BGA]: «Capturing cards is possible only if the sum of cards
// equals 15. Examples: 7 captures 8, King takes 5 or Ace + 4.»). Fra i gruppi da 15 si sceglie ([P]: «at your choice»).
// Valori come nella scopa: asso 1, dal due al sette il loro numero, fante 8, cavallo 9, re 10.
//
// VARIANTI CON FONTE (`presa`, si sceglie prima della partita):
// - 'libera': la carta giocata prende anche la carta di pari valore o un gruppo che somma il suo valore, come nella
//   scopa, e si sceglie quale presa fare ([P], seconda versione senza la restrizione).
// - 'quindici': le stesse prese, e fra le prese possibili si deve fare quella con meno carte ([W]: «si deve prendere
//   sempre la combinazione con il minor numero di carte»; [P]: «must capture as few cards as possible», regola che la
//   seconda versione ha solo «sometimes»). Esempio di [W]: in tavola asso, tre, quattro, cinque e fante; il sei prende
//   asso e fante o quattro e cinque, non asso, tre e cinque. Fino al 14/12/2026 era la base: le piattaforme non la usano.
// - 'asso': come 'libera', e l'asso prende tutte le carte in tavola e fa scopa se in tavola non c'è un altro asso
//   ([P], terza versione, che rimanda all'Asso pigliatutto della stessa pagina: con un asso in tavola l'asso prende
//   quello; in tavola vuota l'asso resta giù). [P]: «normally played to a target of 31 points».
// - 'undici': la scopa con in più la presa a 11 ([W]: «se il totale della carta giocata e di quelle prese è undici»,
//   «anche se la carta giocata è presente sul tavolo»): la presa a 11 non si ferma davanti alla carta uguale, le prese
//   della scopa seguono le regole di sempre (con la carta uguale si prende quella e non una somma).
// - `punti` 11, 16, 21 come la Scopa e 31 ([P], terza versione; [BGA] 11, 16, 21, 31).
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
  const presa = options.presa || 'solo15';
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
  presa: { default: 'solo15', values: ['solo15', 'libera', 'quindici', 'asso', 'undici'], advanced: false,
    label: 'Come si prende?',
    names: { solo15: 'Solo a 15', libera: 'Anche uguale e somma', quindici: 'Con meno carte', asso: 'L’asso prende tutto', undici: 'A 11 invece che a 15' },
    help: 'Di solito si prendono solo le carte che, con quella giocata, fanno 15; se ci sono più prese possibili, si sceglie. Con «Anche uguale e somma» si possono prendere anche la carta uguale o la somma, come nella Scopa. Con «Con meno carte» le prese sono le stesse, ma si deve fare quella con meno carte. Con «L’asso prende tutto» valgono le regole di «Anche uguale e somma» e in più l’asso prende tutta la tavola, se in tavola non c’è un altro asso (di solito si gioca fino a 31). «A 11 invece che a 15» è la Scopa a undici.' },
  punti: { default: 11, values: [11, 16, 21, 31], advanced: false,
    label: 'Si gioca fino a', names: { 11: '11 punti', 16: '16 punti', 21: '21 punti', 31: '31 punti' },
    help: 'Con più punti si gioca più a lungo.' },
  reBello: OPZIONI_SCOPA.reBello,
  napola: OPZIONI_SCOPA.napola,
});

export default creaScopa({ id: 'scopa-15', name: 'Scopa a 15', options: OPZIONI_SCOPA_15, prese: prese15 });
