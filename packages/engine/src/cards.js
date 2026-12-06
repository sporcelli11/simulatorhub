// Motore · mazzi. Una carta è una stringa «seme+valore»: 'D1' asso di denari, 'S10' re di spade, 'H13' re di cuori.
// Mazzo italiano da 40: semi D denari, C coppe, S spade, B bastoni; valori 1–7, 8 fante, 9 cavallo, 10 re.
// Mazzo francese da 52: semi H cuori, Q quadri, F fiori, P picche; valori 1–13 (11 J, 12 Q, 13 K); jolly 'J1', 'J2'…
export const IT_SUITS = Object.freeze(['D', 'C', 'S', 'B']);
export const FR_SUITS = Object.freeze(['H', 'Q', 'F', 'P']);
export const IT_SUIT_NAMES = Object.freeze({ D: 'denari', C: 'coppe', S: 'spade', B: 'bastoni' });
export const FR_SUIT_NAMES = Object.freeze({ H: 'cuori', Q: 'quadri', F: 'fiori', P: 'picche' });
const IT_RANK_NAMES = ['', 'asso', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'fante', 'cavallo', 're'];
const FR_RANK_NAMES = ['', 'asso', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'fante', 'donna', 're'];

export const suitOf = (card) => card[0];
export const rankOf = (card) => Number(card.slice(1));

export function deck40(){
  const out = [];
  for (const s of IT_SUITS) for (let r = 1; r <= 10; r++) out.push(`${s}${r}`);
  return out;
}

/**
 * Le carte del mazzo italiano divise per seme, nell'ordine denari, coppe, spade, bastoni; in ogni seme dalla carta più
 * forte. forza(valore) → numero, di base il valore. Serve al conto di fine smazzata, quando le prese si contano in chiaro
 * (01-voce-degli-utenti.md §6.1, voce 7). → { D: [...], C: [...], S: [...], B: [...] }
 */
export function perSeme(cards, forza = (r) => r){
  const out = Object.fromEntries(IT_SUITS.map((s) => [s, []]));
  for (const c of cards) out[suitOf(c)]?.push(c);
  for (const s of IT_SUITS) out[s].sort((a, b) => forza(rankOf(b)) - forza(rankOf(a)));
  return out;
}

/** copies: quanti mazzi; jokers: jolly in tutto. Con più mazzi le carte doppie hanno lo stesso nome. */
export function deck52({ copies = 1, jokers = 0 } = {}){
  const out = [];
  for (let k = 0; k < copies; k++) for (const s of FR_SUITS) for (let r = 1; r <= 13; r++) out.push(`${s}${r}`);
  for (let j = 1; j <= jokers; j++) out.push(`J${j}`);
  return out;
}

/** Nome in italiano, per la lettura a schermo e per chi non vede bene i disegni. */
export function cardName(card){
  const s = suitOf(card), r = rankOf(card);
  if (s === 'J') return 'jolly';
  if (IT_SUIT_NAMES[s]) return `${IT_RANK_NAMES[r]} di ${IT_SUIT_NAMES[s]}`;
  if (FR_SUIT_NAMES[s]) return `${FR_RANK_NAMES[r]} di ${FR_SUIT_NAMES[s]}`;
  return card;
}
