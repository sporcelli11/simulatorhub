// Impostazioni del sito che si cambiano dalla console (backoffice, fase 6; migrazione 0013, docs/backoffice/07-impostazioni.md).
// Ognuna ha un valore nel codice; nel database c'è solo ciò che l'amministratore ha cambiato. Se il database non
// risponde (o la migrazione non c'è ancora) valgono i valori del codice: il sito non si ferma per un'impostazione.
import { sql } from 'kysely';
import { statoConfig } from './config.js';
import { creaDb } from '../../db/src/connessione.js';

export const IMPOSTAZIONI = Object.freeze({
  // niente tavoli nuovi (quelli aperti continuano), e una striscia in alto sul sito
  manutenzione: { tipo: 'si-no', predefinito: false, pubblica: true },
  // una frase in alto sul sito (vuota = niente)
  avviso: { tipo: 'testo', max: 160, predefinito: '', pubblica: true },
  // nuovi account (modulo, Google, Apple); chi ha già un account entra come sempre
  registrazioni: { tipo: 'si-no', predefinito: true, pubblica: false },
});

const TESTO = /^[^\x00-\x1f\x7f<>]*$/;
/** Il valore ripulito, o undefined se non è valido. */
export function valoreValido(chiave, v){
  const d = IMPOSTAZIONI[chiave];
  if (!d) return undefined;
  if (d.tipo === 'si-no') return typeof v === 'boolean' ? v : undefined;
  if (typeof v !== 'string') return undefined;
  const t = v.replace(/\s+/g, ' ').trim();
  return t.length <= d.max && TESTO.test(t) ? t : undefined;
}

const predefinite = () => Object.fromEntries(Object.entries(IMPOSTAZIONI).map(([k, d]) => [k, d.predefinito]));

/** Tutte le impostazioni (valore del codice dove non c'è un cambio). */
export async function leggiImpostazioni(db){
  const v = predefinite();
  try {
    const esiste = (await sql`SELECT to_regclass('public.app_settings') IS NOT NULL AS c`.execute(db)).rows[0].c;
    if (!esiste) return v;
    for (const r of (await sql`SELECT key, value FROM app_settings`.execute(db)).rows){
      const x = valoreValido(r.key, r.value);
      if (x !== undefined) v[r.key] = x;
    }
  } catch { /* valgono quelle del codice */ }
  return v;
}

export const pubbliche = (v) => Object.fromEntries(Object.entries(IMPOSTAZIONI).filter(([, d]) => d.pubblica).map(([k]) => [k, v[k]]));

// Per chi non passa dall'API (il Worker quando apre un tavolo, il server di sviluppo): una lettura ogni 30 secondi.
let memoria = { quando: 0, valori: null };
export const dimenticaImpostazioni = () => { memoria = { quando: 0, valori: null }; };
export async function impostazioniDelSito(env, { runtime = 'worker', ora = Date.now() } = {}){
  if (memoria.valori && ora - memoria.quando < 30_000) return memoria.valori;
  const s = statoConfig(env, { runtime });
  if (!s.ok || !s.config.account.attivi) return predefinite();
  const { db, chiudi } = creaDb(s.config.db.connectionString, { max: 1 });
  try { memoria = { quando: ora, valori: await leggiImpostazioni(db) }; }
  finally { await chiudi(); }
  return memoria.valori;
}
