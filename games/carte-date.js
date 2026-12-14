// Mazzo sigillato · le carte date, gioco per gioco (packages/engine/src/sigillo.js). Mentre il telefono rifà la partita
// della prova, raccoglie() guarda ogni stato e tiene:
//   - date: per ogni smazzata (o mano) le carte che il mazziere ha dato a ogni posto all'inizio, più quelle scoperte in
//     tavola (Scopa, Scopone, Rubamazzo) e la briscola. È ciò che il foglio «Controlla la partita» mostra.
//   - avute: per ogni posto tutte le carte passate nella sua mano durante la partita (anche pescate o prese dagli
//     scarti). Serve al controllo delle carte che il telefono ha visto nella propria mano.
// manoVista() dice quali carte un telefono vede nella propria mano, dalla sua vista: il telefono le annota durante la
// partita (apps/hub/src/controlla.js).
// Tombola e Mercante in fiera: niente carte da mostrare (cartelle e figure non si disegnano nel foglio); il controllo
// delle mosse e del risultato vale lo stesso.

const carte = (xs) => (Array.isArray(xs) ? xs.filter((c) => typeof c === 'string') : []);

/** Per ogni gioco: il numero della smazzata (o mano) in corso e le mani dei posti in uno stato. */
const GIOCHI = {
  briscola: { smazzata: (s) => s.dealNo, mani: (s) => s.hands, extra: (s) => ({ briscola: carte([s.briscola]) }) },
  scopa: { smazzata: (s) => s.dealNo, mani: (s) => s.hands, extra: (s) => ({ tavola: carte(s.table) }) },
  scopone: { smazzata: (s) => s.dealNo, mani: (s) => s.hands, extra: (s) => ({ tavola: carte(s.table) }) },
  rubamazzo: { smazzata: () => 1, mani: (s) => s.hands, extra: (s) => ({ tavola: carte(s.table) }) },
  tressette: { smazzata: (s) => s.dealNo, mani: (s) => s.hands },
  // manoNo conta anche le smazzate ridate quando passano tutti
  'briscola-chiamata': { smazzata: (s) => s.manoNo, mani: (s) => s.hands },
  'scopa-15': { smazzata: (s) => s.dealNo, mani: (s) => s.hands, extra: (s) => ({ tavola: carte(s.table) }) },
  // Cirulla: le 4 carte in tavola (se fanno 15 o 30 le prende subito il mazziere: allora quelle)
  cirulla: { smazzata: (s) => s.dealNo, mani: (s) => s.hands, extra: (s) => ({ tavola: carte(s.table.length || !s.mazziere ? s.table : s.mazziere.carte) }) },
  // Traversone: gli scarti (in 3, 6 e 7 giocatori) sono noti a tutti
  traversone: { smazzata: (s) => s.dealNo + 1, mani: (s) => s.hands, extra: (s) => ({ scarti: carte(s.scarti) }) },
  'sette-e-mezzo': { smazzata: (s) => s.hand, mani: (s) => s.hands.map((h) => h?.cards) },
  cucu: { smazzata: (s) => s.hand, mani: (s) => s.cards.map((c) => [c]) },
  'scala-40': { smazzata: (s) => s.handNo, mani: (s) => s.hands },
  ramino: { smazzata: (s) => s.handNo, mani: (s) => s.hands },
  burraco: { smazzata: (s) => s.dealNo, mani: (s) => s.hands },
  // Asino: le carte date sono quelle di prima dello scarto delle coppie (s.dealt); poi le mani vere
  asino: { smazzata: () => 1, mani: (s) => (s.moveNo ? s.hands : s.dealt) },
  trentuno: { smazzata: (s) => s.hand, mani: (s) => s.hands, extra: (s) => ({ tavola: carte(s.pile.slice(0, 1)) }) },
};

/** In questo gioco il foglio mostra le carte date? */
export const mostraCarte = (id) => Object.hasOwn(GIOCHI, id);

/** Le carte che il telefono vede nella propria mano (vista del suo posto). */
export function manoVista(id, view){
  if (!view || view.seat == null) return [];
  if (id === 'sette-e-mezzo') return carte(view.players?.[view.seat]?.cards);
  if (id === 'cucu') return carte([view.card]);
  if (id === 'scala-40' || id === 'ramino' || id === 'trentuno') return carte(view.mano);
  if (!mostraCarte(id)) return [];
  return carte(view.hand);
}

/** Il raccoglitore per rifai()/controlla() di sigillo.js. */
export function raccogli(id, seats){
  const g = GIOCHI[id];
  const out = { date: [], avute: Array.from({ length: seats }, () => []), osserva(){} };
  if (!g) return out;
  let ultima = null;
  out.osserva = (s) => {
    const mani = (g.mani(s) || []).map(carte);
    const n = g.smazzata(s) ?? 1;
    if (n !== ultima){ ultima = n; out.date.push({ n, posti: mani.map((h) => h.slice()), ...(g.extra ? g.extra(s) : {}) }); }
    mani.forEach((h, p) => { for (const c of h) if (!out.avute[p]?.includes(c)) out.avute[p]?.push(c); });
  };
  return out;
}
