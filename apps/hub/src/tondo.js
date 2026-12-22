// Desco · il tavolo rotondo (richiesta dell'utente del 22/12/2026 per il Cucù: «la rappresentazione del tavolo deve
// essere sempre circolare»). Qui c'è solo la geometria: dove siede ognuno. Non c'è nessuna regola di gioco.
// Il tavolo è un cerchio visto un po' di lato, quindi un'ellisse. I posti stanno alla stessa distanza uno dall'altro
// lungo il bordo (con angoli uguali, ai lati dell'ellisse le persone si toccherebbero). Il posto 0 sta in basso e il giro
// va verso destra: chi siede in basso ha alla sua destra il posto dopo, come al tavolo vero, dove le carte si danno e si
// gioca in senso antiorario. Le posizioni dipendono solo da quanti posti ci sono: chi esce non sposta nessuno.
// Le coordinate sono quelle del cerchio (x e y da -1 a 1, y verso il basso): il CSS del gioco le moltiplica per il raggio
// delle pedine e per quello, più piccolo, delle carte (`calc(var(--x) * var(--rx))`).

const PASSI = 720;
const tabelle = new Map();
/** Per un'ellisse larga `rapporto` volte la sua altezza: la lunghezza dell'arco dal basso, passo per passo, da 0 a 1. */
function archi(rapporto){
  let t = tabelle.get(rapporto);
  if (t) return t;
  t = [0];
  for (let i = 1; i <= PASSI; i++){
    const a = ((i - .5) / PASSI) * 2 * Math.PI;
    t.push(t[i - 1] + Math.hypot(rapporto * Math.cos(a), Math.sin(a)));
  }
  const tutto = t[PASSI];
  t = t.map((v) => v / tutto);
  tabelle.set(rapporto, t);
  return t;
}
const tondo = (v) => Math.round(v * 1000) / 1000 || 0;

/**
 * Il punto a `quota` del giro (0 in basso, .25 circa a destra, .5 in alto). → { x, y, giro }: giro sono i gradi della
 * direzione in cui si gira in quel punto (0 = verso destra), per disegnare una freccia lungo il bordo.
 */
export function puntoTondo(quota, rapporto = 2){
  const t = archi(rapporto), q = ((quota % 1) + 1) % 1;
  let i = 1;
  while (i < PASSI && t[i] < q) i++;
  const parte = (q - t[i - 1]) / (t[i] - t[i - 1] || 1), a = ((i - 1 + parte) / PASSI) * 2 * Math.PI;
  return { x: tondo(Math.sin(a)), y: tondo(Math.cos(a)), giro: Math.round(Math.atan2(-Math.sin(a), rapporto * Math.cos(a)) * 180 / Math.PI) };
}

/** I posti attorno al tavolo: n punti, dal posto 0 in basso, verso destra. `primo`: il posto che sta in basso (sul
 *  telefono il tuo). → posti[seat] = { x, y, giro } */
export function postiTondi(n, { rapporto = 2, primo = 0 } = {}){
  return Array.from({ length: n }, (_, seat) => puntoTondo((((seat - primo) % n + n) % n) / n, rapporto));
}

/** Le coordinate come variabili del CSS: «--x:.5;--y:-.866». */
export const stileTondo = ({ x, y }) => `--x:${x};--y:${y}`;
