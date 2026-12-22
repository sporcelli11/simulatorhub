// Asino · i tempi della regia, in un posto solo: li usano l'interfaccia (ui.frames) e le regole (rules.pausa), così il
// computer aspetta proprio quanto gli schermi mostrano ancora la mossa di prima. Dipendono solo da cose che tutti
// vedono (il dito c'era già? è uscita una coppia? qualcuno si è salvato?), mai da quale carta è passata di mano.

/** ms. dito: la carta si alza (solo se nessuno l'aveva già alzata: il computer, il tempo scaduto) · volo: la carta va da
 *  chi la dà a chi pesca · coppia: si gira e si vede la coppia · salvo: come sopra, ma qualcuno resta senza carte ·
 *  attesa: l'ultima carta, ancora coperta · rivela: si gira e si dice chi è l'asino (l'asinello dell'arena finisce
 *  dentro questo tempo) · decisa: la penitenza scelta. */
export const TEMPI = Object.freeze({ dito: 400, volo: 700, coppia: 1200, salvo: 1500, attesa: 1100, rivela: 3000, decisa: 2800 });

/** Quanto dura sugli schermi il gesto del dito prima del volo: 0 se la carta era già alzata. last: view.last. */
export const tempoDito = (last) => (last.mirato ? 0 : TEMPI.dito);
/** Quanto resta in vista la carta che passa di mano. */
export const tempoVolo = (last) => (last.salvi?.length ? TEMPI.salvo : last.pair ? TEMPI.coppia : TEMPI.volo);
/** Tutta la pesca, dal dito alla carta arrivata. */
export const tempoPesca = (last) => tempoDito(last) + tempoVolo(last);
/** Dalla pesca finale fino al pannello della fine (o alla scelta della penitenza). */
export const tempoFinale = (last) => tempoPesca(last) + TEMPI.attesa + TEMPI.rivela;
