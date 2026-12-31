// Registro dei tavoli per la console (backoffice, fase 5; migrazione 0012, docs/backoffice/06-tavoli.md).
// Il tavolo (Durable Object o server di sviluppo) manda qui un riassunto quando cambia qualcosa che conta. Mai un errore
// che ferma il tavolo: se il database non risponde, la riga si aggiorna la volta dopo. Con gli account spenti non si
// scrive niente. Si carica solo quando serve (import dinamico).
import { statoConfig } from './config.js';
import { creaDb } from '../../db/src/connessione.js';

/** Il riassunto di un tavolo: solo numeri, nessun nome (G28). tvs: TV collegate adesso. finito: le persone sono quante
 *  ne sono state insieme al massimo, non quelle rimaste per ultime. */
export function riassunto(table, { tvs = 0, finito = false } = {}){
  if (!table?.code) return null;
  const persone = Math.max((table.members || []).filter((m) => !m.bot).length, finito ? table.massimo || 0 : 0);
  const computer = (table.members || []).filter((m) => m.bot).length;
  return {
    id: `${table.code}-${Number(table.createdAt || 0).toString(36)}`, code: table.code, game_id: table.game || null,
    phase: String(table.phase || 'salotto'), people: Math.min(persone, 100), bots: Math.min(computer, 100), tvs: Math.min(tvs, 100),
    played: Number(table.played || 0), solo: !!table.solo, created_at: new Date(table.createdAt || Date.now()),
  };
}
/** Uguale per due riassunti che per la console non cambiano niente. */
export const impronta = (r) => (r ? [r.id, r.game_id, r.phase, r.people, r.bots, r.tvs, r.played].join('|') : '');

/** Scrive (o aggiorna) la riga del tavolo. fine: 'scaduto' | 'chiuso' per l'ultima. → true se scritta */
export async function segnaTavolo(env, r, { fine = null, runtime = 'worker' } = {}){
  if (!r) return false;
  const s = statoConfig(env, { runtime });
  if (!s.ok || !s.config.account.attivi) return false;
  const { db, chiudi } = creaDb(s.config.db.connectionString, { max: 1 });
  try {
    await db.insertInto('table_sessions').values({ ...r, updated_at: new Date(), ended_at: fine ? new Date() : null, end_reason: fine })
      .onConflict((oc) => oc.column('id').doUpdateSet({
        game_id: r.game_id, phase: r.phase, people: r.people, bots: r.bots, tvs: r.tvs, played: r.played, solo: r.solo,
        updated_at: new Date(), ...(fine ? { ended_at: new Date(), end_reason: fine } : {}),
      })).execute();
    return true;
  } catch { return false; }
  finally { await chiudi(); }
}

// «Chiudi il tavolo» quando i tavoli sono in memoria (server di sviluppo e prove): lo stesso processo li registra qui.
let chiudiInSviluppo = null;
export const chiusuraInSviluppo = (f) => { chiudiInSviluppo = f; };
export const chiusuraSviluppo = () => chiudiInSviluppo;
