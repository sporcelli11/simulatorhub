// Registro delle cancellazioni (tabella deletion_log, migrazione 0002; docs/piattaforma/07-dati-personali.md).
// Quando un utente cancella l'account resta solo l'impronta con chiave del suo id (HMAC-SHA-256 con CANCELLAZIONI_CHIAVE,
// che non sta nel database né nei backup) e la data. Se si ripristina un backup, tools/db/ripristina.sh ricalcola le
// impronte degli utenti del backup con la stessa chiave e cancella di nuovo quelli che compaiono nel registro.
// Lo stesso modulo serve al Worker (scrive) e al ripristino in Node (rilegge): un solo modo di calcolare l'impronta.
import { impronta } from './ip.js';

const SCOPO = 'cancellazioni';

/** Impronta dell'id di un utente cancellato: 64 cifre esadecimali. */
export const improntaUtente = (userId, chiave) => impronta(String(userId), chiave, SCOPO);

/** Contrassegno della chiave (16 cifre esadecimali): dice quale chiave ha scritto una riga, senza rivelarla. */
export const contrassegnoChiave = async (chiave) => (await impronta('contrassegno', chiave, `${SCOPO}-chiave`)).slice(0, 16);

/** La riga del registro per un utente; la data la mette il database. */
export async function rigaRegistro(userId, chiave){
  return { user_hmac: await improntaUtente(userId, chiave), key_id: await contrassegnoChiave(chiave) };
}
