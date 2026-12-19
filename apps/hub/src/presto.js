// Le risposte chieste da apps/public/presto.js prima che la pagina partisse (GET /api/stato e GET /api/io): chi le usa
// per primo le prende, una volta sola; dopo, e se non ci sono, si chiede alla rete come sempre. Dopo 20 secondi non
// valgono più (chi è entrato può essere cambiato): si chiede di nuovo.
export const VITA_PRESTO = 20_000;
/** → la Promise della risposta già in viaggio per `chiave` ('stato' o 'io'), oppure null. */
export function prendiPresto(chiave, adesso = Date.now()){
  const p = globalThis.__descoPresto;
  if (!p || !p[chiave]) return null;
  if (!(adesso - Number(p.quando) < VITA_PRESTO)){ p[chiave] = null; return null; }
  const r = p[chiave];
  p[chiave] = null;
  return r;
}
