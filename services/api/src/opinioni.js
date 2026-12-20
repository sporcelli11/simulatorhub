// «Com'è andata?» a fine partita (docs/backoffice/11-opinioni.md; migrazione 0016).
// POST /api/opinioni (pubblica, senza account): voto, frase facoltativa, gioco, se c'era il computer. Il server non
// tiene chi l'ha mandata (niente account, ospite, tavolo, IP): solo la famiglia del browser. La frase si ripulisce da
// email, numeri di telefono, indirizzi e codici lunghi prima di salvarla.
import { z } from 'zod';
import { sql } from 'kysely';
import { PUBBLICO } from './permessi.js';
import { CATALOG } from '../../../games/catalog.js';
import { famiglia } from './errori.js';

/** La frase senza dati che potrebbero dire chi è qualcuno. */
export function ripulisciFrase(t){
  return String(t ?? '')
    .replace(/[\x00-\x09\x0b-\x1f\x7f<>]/g, ' ')
    .replace(/https?:\/\/\S+|www\.\S+/gi, '[indirizzo]')
    .replace(/[^\s@]+@[^\s@]+\.[a-z]{2,}/gi, '[email]')
    .replace(/\+?\d[\d\s.-]{6,}\d/g, '[numero]')
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, '[codice]')
    .replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 300);
}

export const OPINIONE = z.object({
  voto: z.enum(['su', 'giu']),
  testo: z.string().max(600).default(''),
  gioco: z.string().max(40).optional(),
  computer: z.boolean().default(false),
}).strict();

async function opinione(c){
  const gioco = CATALOG.some((g) => g.id === c.corpo.gioco) ? c.corpo.gioco : null;
  await sql`INSERT INTO feedback (vote, message, game_id, vs_computer, device)
    VALUES (${c.corpo.voto}, ${ripulisciFrase(c.corpo.testo)}, ${gioco}, ${c.corpo.computer}, ${famiglia(c.request.headers.get('user-agent') || '')})`.execute(c.servizi.db);
  return new Response(null, { status: 204 });
}

export const ROTTE_OPINIONI = Object.freeze([
  { metodo: 'POST', percorso: '/api/opinioni', permesso: PUBBLICO, limite: 'sensibile', account: true, corpo: OPINIONE, gestore: opinione },
]);
