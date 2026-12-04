// Catalogo dei giochi nel database: copia di games/catalog.js (fonte unica). Un gioco tolto dal catalogo non si
// cancella (le partite giocate lo citano): diventa «ritirato».
import { sql } from 'kysely';
import { CATALOG } from '../../../games/catalog.js';

export const giochiDelCatalogo = () => CATALOG.map((g) => ({ id: g.id, name: g.name, status: g.stato === 'gioca' ? 'gioca' : 'presto' }));

export async function sincronizzaGiochi(db, catalogo = giochiDelCatalogo()){
  return db.transaction().execute(async (tx) => {
    for (const g of catalogo){
      await tx.insertInto('games').values({ ...g, updated_at: sql`now()` })
        .onConflict((oc) => oc.column('id').doUpdateSet({ name: g.name, status: g.status, updated_at: sql`now()` })
          .where(sql`(games.name, games.status) IS DISTINCT FROM (${g.name}, ${g.status})`))
        .execute();
    }
    const ids = catalogo.map((g) => g.id);
    const ritirati = await tx.updateTable('games').set({ status: 'ritirato', updated_at: sql`now()` })
      .where('status', '!=', 'ritirato').where('id', 'not in', ids.length ? ids : ['']).returning('id').execute();
    return { giochi: catalogo.length, ritirati: ritirati.map((r) => r.id) };
  });
}
