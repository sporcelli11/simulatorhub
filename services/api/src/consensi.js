// Consensi di chi crea un account (G27): informativa letta e termini accettati, obbligatori; le email con le novità,
// facoltative e separate (si possono togliere dal profilo). I 14 anni non sono più una spunta: li dice la data di
// nascita (packages/giocatore/src/anagrafica.js, ETA_MINIMA), controllata dal server.
// Le versioni dei testi cambiano quando cambiano i testi (che scriverà o rivedrà un legale: oggi sono bozze); chi ha
// accettato una versione vecchia la riaccetta (GET /api/io dice quali mancano).
import { z } from 'zod';
import { ETA_MINIMA } from '../../../packages/giocatore/src/anagrafica.js';

export { ETA_MINIMA };
/** Quelli che servono per usare l'account. 2026-12-v2: i testi con i dati della registrazione nuova (G27).
 *  2026-12-19: i termini d'uso completi (apps/hub/src/termini.js, TERMINI.versione) e l'informativa con il sesso e i
 *  servizi dell'account; chi ha accettato la versione prima li riaccetta. 2026-12-23: i termini in articoli numerati.
 *  2026-12-23.2: chi chiude la pagina per più di un minuto lascia la partita (articolo «Regole, risultati e computer»).
 *  2026-12-30: 5 minuti per tornare al tavolo e i tavoli fermi si chiudono (10.5 e 14.2).
 *  2026-12-31: i tavoli aperti a tutti (2.3, 5.4 e 9.4). */
export const VERSIONI_TESTI = Object.freeze({ privacy: '2026-12-19', termini: '2026-12-31' });
export const TIPI = Object.freeze(Object.keys(VERSIONI_TESTI));
/** Il sì facoltativo alle email con le novità di Desco. */
export const VERSIONE_MARKETING = '2026-12-v1';

/** Nel corpo della registrazione e di POST /api/io/consensi: due sì espliciti, il terzo facoltativo. */
export const schemaConsensi = z.object({
  privacy: z.literal(true, { error: 'Devi confermare di aver letto l’informativa.' }),
  termini: z.literal(true, { error: 'Devi accettare i termini.' }),
  marketing: z.boolean().optional(),
}).strict();

/** Righe da scrivere in consents per un utente che ha detto sì (con le novità solo se le ha chieste). */
export const righeConsensi = (userId, { marketing = false } = {}) => [
  ...TIPI.map((kind) => ({ user_id: userId, kind, version: VERSIONI_TESTI[kind] })),
  ...(marketing ? [{ user_id: userId, kind: 'marketing', version: VERSIONE_MARKETING }] : []),
];

/** Quali tipi obbligatori mancano (o sono di una versione vecchia) tra le righe valide dell'utente. */
export function consensiMancanti(righe){
  const validi = new Set(righe.filter((r) => !r.withdrawn_at).map((r) => `${r.kind}@${r.version}`));
  return TIPI.filter((k) => !validi.has(`${k}@${VERSIONI_TESTI[k]}`));
}

/** Ha detto sì alle email con le novità (e non l'ha ritirato)? */
export const vuoleNovita = (righe) => righe.some((r) => r.kind === 'marketing' && !r.withdrawn_at);
