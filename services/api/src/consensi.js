// Consensi chiesti a chi crea un account: informativa letta, termini accettati, età dichiarata.
// Le versioni dei testi cambiano quando cambiano i testi (che scriverà/rivedrà un legale: oggi sono bozze); chi ha
// accettato una versione vecchia la riaccetta (GET /api/io dice quali mancano).
// Età: in Italia si dà da soli il consenso ai servizi online dai 14 anni (art. 2-quinquies del Codice privacy);
// registriamo solo la dichiarazione «ho almeno 14 anni», mai la data di nascita. Da verificare con un legale.
import { z } from 'zod';

export const ETA_MINIMA = 14;
export const VERSIONI_TESTI = Object.freeze({ privacy: '2026-12-bozza', termini: '2026-12-bozza', eta_minima: String(ETA_MINIMA) });
export const TIPI = Object.freeze(Object.keys(VERSIONI_TESTI));

/** Nel corpo della registrazione e di POST /api/io/consensi: tre sì espliciti. */
export const schemaConsensi = z.object({
  privacy: z.literal(true, { error: 'Serve aver letto l’informativa.' }),
  termini: z.literal(true, { error: 'Servono i termini accettati.' }),
  eta: z.literal(true, { error: `Serve avere almeno ${ETA_MINIMA} anni.` }),
}).strict();

/** Righe da scrivere in consents per un utente che ha detto sì a tutto. */
export const righeConsensi = (userId) => TIPI.map((kind) => ({ user_id: userId, kind, version: VERSIONI_TESTI[kind] }));

/** Quali tipi mancano (o sono di una versione vecchia) tra le righe valide dell'utente. */
export function consensiMancanti(righe){
  const validi = new Set(righe.filter((r) => !r.withdrawn_at).map((r) => `${r.kind}@${r.version}`));
  return TIPI.filter((k) => !validi.has(`${k}@${VERSIONI_TESTI[k]}`));
}
