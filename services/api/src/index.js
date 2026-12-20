// API della piattaforma: le rotte di tutti i moduli in un router solo. Il Worker la carica alla prima richiesta a
// /api/ (import dinamico: chi apre solo le pagine o i tavoli non paga l'avvio dell'API).
import { creaApi } from './router.js';
import { ROTTE_BASE } from './rotte-base.js';
import { ROTTE_AUTH } from './rotte-auth.js';
import { ROTTE_IO } from './rotte-io.js';
import { ROTTE_PROGRESSI } from './rotte-progressi.js';
import { ROTTE_ADMIN } from './admin/rotte.js';
import { ROTTE_CATALOGO } from './catalogo.js';
import { ROTTE_ERRORI } from './errori.js';
import { ROTTE_MEDIA } from './media.js';
import { ROTTE_OPINIONI } from './opinioni.js';
import { creaServizi } from './servizi.js';

export const ROTTE = Object.freeze([...ROTTE_BASE, ...ROTTE_AUTH, ...ROTTE_IO, ...ROTTE_PROGRESSI, ...ROTTE_ADMIN, ...ROTTE_CATALOGO, ...ROTTE_ERRORI, ...ROTTE_MEDIA, ...ROTTE_OPINIONI]);

const istanze = new Map();
/** Un router per runtime ('worker' usa i binding; 'node' DATABASE_URL e limiti in memoria). */
export function apiPer(runtime = 'worker', opzioni = {}){
  if (Object.keys(opzioni).length) return creaApi({ rotte: ROTTE, runtime, servizi: creaServizi({ fetch: opzioni.fetch }), ...opzioni });
  if (!istanze.has(runtime)) istanze.set(runtime, creaApi({ rotte: ROTTE, runtime, servizi: creaServizi() }));
  return istanze.get(runtime);
}
