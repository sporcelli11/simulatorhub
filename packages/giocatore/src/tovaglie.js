// Le tovaglie del tavolo (studio «Le tovaglie di Desco», scelta dell'utente del 10/12/2026): cambiano solo quello che
// c'è sotto le carte, mai le carte, i testi o le regole. Il panno verde è il tavolo di base, per tutti e sempre. Natale
// è un regalo a tutti nel periodo delle feste (1° dicembre - 6 gennaio, come stagioneFeste di apps/hub/src/menu.js):
// fuori stagione il tavolo torna verde da solo. La sceglie il capotavola (services/table/src/table.js, {t:'tovaglia'}),
// la vedono uguale la TV e tutti i telefoni. Il disegno è in apps/hub/src/tovaglie.css.
// Le altre dello studio (Quadretti blu, Noce) arriveranno con la bottega dei Descoin (G14): non ancora.

/** Le tovaglie, nell'ordine in cui si mostrano. */
export const TOVAGLIE = Object.freeze(['verde', 'natale']);
export const NOMI_TOVAGLIE = Object.freeze({ verde: 'Verde', natale: 'Natale' });

/** Il periodo delle feste: dal 1° dicembre al 6 gennaio. */
export const tempoDiFeste = (d = new Date()) => { const m = d.getMonth() + 1; return m === 12 || (m === 1 && d.getDate() <= 6); };

/** Si può avere questa tovaglia in questo giorno? */
export const tovagliaDisponibile = (id, d = new Date()) => id === 'verde' || (id === 'natale' && tempoDiFeste(d));

/** Le tovaglie che oggi si possono scegliere. */
export const tovaglieDiOggi = (d = new Date()) => TOVAGLIE.filter((id) => tovagliaDisponibile(id, d));

/** La tovaglia che il tavolo mostra: quella scelta, se oggi c'è; altrimenti il verde (anche per i tavoli di prima). */
export const tovagliaDelTavolo = (id, d = new Date()) => (typeof id === 'string' && TOVAGLIE.includes(id) && tovagliaDisponibile(id, d) ? id : 'verde');
