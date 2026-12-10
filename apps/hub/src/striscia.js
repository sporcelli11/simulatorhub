// Desco · la striscia dei posti (tavolo.css §5; docs/gaming-hub/redesign/11-tavolo-leggibile.md §4.2 e §6.4).
// Nei giochi con tanti posti, sul telefono, gli altri stanno in una fila di targhe in alto: il vicino di sinistra
// fermo all'estremo sinistro, quello di destra (che gioca dopo di te: nei giochi italiani si gira in senso antiorario)
// fermo all'estremo destro, gli altri in mezzo nell'ordine del tavolo; se non ci stanno, la parte di mezzo scorre.
// Qui non c'è nessuna regola di gioco: solo dove si disegna ogni posto. L'ordine nella pagina non cambia (lo usano le
// prove e i gesti): la posizione la dà `order`. Sulla TV le classi non fanno niente e l'ordine è quello dei posti.

/**
 * posti: i posti disegnati, nell'ordine della pagina; io: il posto di chi guarda (null: la TV o chi guarda senza
 * sedere); n: quanti posti ha il tavolo; vista: quante targhe stanno nella fila senza scorrere (come --t-vista nel
 * CSS del gioco, arrotondato in giù).
 * → { classe, stile } per il contenitore e posto(seat) → { classe, stile } per ogni posto. Le classi cominciano con
 *   uno spazio: si aggiungono in coda a quelle del gioco.
 */
export function striscia(posti, io, n, { vista = 5 } = {}){
  const dove = (seat) => (io == null ? seat : n - ((seat - io + n) % n));
  const tutti = posti.map(dove);
  const primo = Math.min(...tutti), ultimo = Math.max(...tutti);
  return {
    classe: ` t-striscia${posti.length > vista ? ' t-scorre' : ''}`,
    stile: `--t-n: ${Math.max(posti.length, 1)}`,
    posto(seat){
      const k = dove(seat);
      return { classe: ` t-posto${k === primo ? ' t-vicino-s' : ''}${k === ultimo ? ' t-vicino-d' : ''}`, stile: `order: ${k}` };
    },
  };
}
