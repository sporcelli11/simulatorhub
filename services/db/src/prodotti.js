// Prodotti nel database: copia di packages/giocatore/src/prodotti.js (fonte unica), come giochi.js per il catalogo.
// Un prodotto tolto dall'elenco non si cancella (i diritti lo citano): diventa «ritirato».
import { sql } from 'kysely';
import { PRODOTTI } from '../../../packages/giocatore/src/prodotti.js';

export const prodottiDelCatalogo = () => PRODOTTI.map((p) => ({ id: p.id, kind: p.tipo, access: p.accesso, status: 'attivo' }));

export async function sincronizzaProdotti(db, elenco = prodottiDelCatalogo()){
  return db.transaction().execute(async (tx) => {
    for (const p of elenco){
      await tx.insertInto('products').values({ ...p, updated_at: sql`now()` })
        .onConflict((oc) => oc.column('id').doUpdateSet({ access: p.access, status: p.status, updated_at: sql`now()` })
          .where(sql`(products.access, products.status) IS DISTINCT FROM (${p.access}, ${p.status})`))
        .execute();
    }
    const ids = elenco.map((p) => p.id);
    const ritirati = await tx.updateTable('products').set({ status: 'ritirato', updated_at: sql`now()` })
      .where('status', '!=', 'ritirato').where('id', 'not in', ids.length ? ids : ['']).returning('id').execute();
    return { prodotti: elenco.length, ritirati: ritirati.map((r) => r.id) };
  });
}
