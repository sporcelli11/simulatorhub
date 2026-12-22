// Quiz delle feste · la scoperta in tre colpi: quanto dura ogni passo. Lo leggono le regole (rules.js, `pausa`: il tavolo
// conta i secondi per la domanda dopo da quando la scoperta è finita) e l'interfaccia (ui.js, `frames`): un posto solo,
// così la TV e il tavolo dicono lo stesso tempo.
//   chiusa   «Tutti hanno risposto»: tutto resta fermo
//   scelte   le pedine saltano sulla risposta che hanno scelto, tutte ancora uguali: qui si ride
//   spente   le risposte sbagliate si spengono, prima insieme quelle che nessuno ha scelto, poi le altre una alla volta
// Poi la giusta si accende con i punti (lo stato vero, senza un tempo suo). In tutto circa 4 secondi; 2 se hanno scelto
// tutti la stessa risposta: non c'è niente da aspettare.
export const TEMPI_SCOPERTA = Object.freeze({ chiusa: 900, scelte: 1500, vuote: 500, sbagliata: 600, corta: 1100 });

/**
 * I passi prima della risposta giusta. scelte: la risposta di ogni posto (null se non ha risposto); giusta: 0..3.
 * breve: senza una TV (il telefono di chi gioca lontano) le sbagliate non si spengono una alla volta.
 * → [{ passo: 'chiusa'|'scelte'|'spente', spente: [risposte già spente], ms }]
 */
export function passiScoperta({ scelte, giusta }, { breve = false } = {}){
  const T = TEMPI_SCOPERTA;
  const prese = [...new Set(scelte.filter((r) => r != null))].sort((a, b) => a - b);
  const out = [{ passo: 'chiusa', spente: [], ms: T.chiusa }];
  if (breve || prese.length <= 1) return prese.length ? [...out, { passo: 'scelte', spente: [], ms: T.corta }] : out;
  out.push({ passo: 'scelte', spente: [], ms: T.scelte });
  const vuote = [0, 1, 2, 3].filter((r) => r !== giusta && !prese.includes(r));
  let spente = vuote;
  if (vuote.length) out.push({ passo: 'spente', spente, ms: T.vuote });
  for (const r of prese){
    if (r === giusta) continue;
    spente = [...spente, r];
    out.push({ passo: 'spente', spente, ms: T.sbagliata });
  }
  return out;
}
/** Quanto dura la scoperta, in ms. */
export const durataScoperta = (x) => passiScoperta(x).reduce((n, p) => n + p.ms, 0);
