// Desco · le reazioni rapide al tavolo (piano «Ora», 07/12/2026): sei facce e sei frasi pronte, dal telefono alla TV,
// vicino al posto di chi le manda, per circa 2 secondi. Niente chat libera: il tavolo accetta solo questi id.
// Il coro del Sette e mezzo («Carta!», «Stai!», 22/12/2026) non sta nel foglio: i suoi pulsanti li mostra il gioco.
// Le frasi sono gentili e brevi; mai prese in giro.

export const REAZIONI = Object.freeze([
  { id: 'applauso', emoji: '👏', voce: 'Applauso' },
  { id: 'ride', emoji: '😄', voce: 'Risata' },
  { id: 'wow', emoji: '😮', voce: 'Sorpresa' },
  { id: 'pensa', emoji: '🤔', voce: 'Ci sto pensando' },
  { id: 'cuore', emoji: '❤️', voce: 'Cuore' },
  { id: 'dai', emoji: '💪', voce: 'Forza' },
]);
export const FRASI = Object.freeze([
  { id: 'bella', testo: 'Bella giocata!' },
  { id: 'ancora', testo: 'Un’altra partita?' },
  { id: 'fortuna', testo: 'Che fortuna!' },
  { id: 'attimo', testo: 'Un attimo!' },
  { id: 'grazie', testo: 'Grazie!' },
  { id: 'ciao', testo: 'Ciao a tutti!' },
]);
export const CORO = Object.freeze([{ id: 'coro-carta', testo: 'Carta!' }, { id: 'coro-stai', testo: 'Stai!' }]);
const TUTTE = new Map([...REAZIONI, ...FRASI, ...CORO].map((r) => [r.id, r]));
/** La reazione se è una di quelle pronte, altrimenti null. */
export const reazioneValida = (x) => (typeof x === 'string' && TUTTE.has(x) ? x : null);
/** id → { id, emoji?, testo?, voce? } */
export const reazione = (id) => TUTTE.get(id) || null;
/** Quanto resta sulla TV (ms) e ogni quanto se ne può mandare una (ms). */
export const REAZIONE_MS = 2200;
export const REAZIONE_OGNI_MS = 1500;
