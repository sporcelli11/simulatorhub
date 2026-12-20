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
  // un riquadro nella pagina d'inizio (fase 8): titolo, frase, immagine della libreria, gioco, dal giorno, al giorno
  annuncio: { tipo: 'annuncio', predefinito: null, pubblica: true },
});

const GIORNO = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const pulito = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : null);
/** L'annuncio ripulito, null (nessun annuncio) o undefined se non è valido. */
function annuncioValido(v){
  if (v === null) return null;
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const a = { titolo: pulito(v.titolo), testo: pulito(v.testo ?? ''), immagine: pulito(v.immagine ?? ''), gioco: pulito(v.gioco ?? ''), dal: pulito(v.dal ?? ''), al: pulito(v.al ?? '') };
  if (Object.values(a).some((x) => x === null) || Object.keys(v).some((k) => !(k in a))) return undefined;
  if (!a.titolo || a.titolo.length > 60 || a.testo.length > 200 || !TESTO.test(a.titolo) || !TESTO.test(a.testo)) return undefined;
  if (a.immagine && !/^[0-9a-f]{24}$/.test(a.immagine)) return undefined;
  if (a.gioco && !/^[a-z0-9-]{2,40}$/.test(a.gioco)) return undefined;
  if ((a.dal && !GIORNO.test(a.dal)) || (a.al && !GIORNO.test(a.al)) || (a.dal && a.al && a.al < a.dal)) return undefined;
  return a;
}
/** Il giorno di oggi in Italia, AAAA-MM-GG. */
export const oggiInItalia = (ora = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(ora);

const TESTO = /^[^\x00-\x1f\x7f<>]*$/;
/** Il valore ripulito, o undefined se non è valido. */
export function valoreValido(chiave, v){
  const d = IMPOSTAZIONI[chiave];
  if (!d) return undefined;
  if (d.tipo === 'si-no') return typeof v === 'boolean' ? v : undefined;
  if (d.tipo === 'annuncio') return annuncioValido(v);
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

/** Ciò che vede il sito. L'annuncio c'è solo fra «dal» e «al» (giorni italiani). */
export function pubbliche(v, ora = new Date()){
  const p = Object.fromEntries(Object.entries(IMPOSTAZIONI).filter(([, d]) => d.pubblica).map(([k]) => [k, v[k]]));
  const a = p.annuncio, oggi = oggiInItalia(ora);
  if (a && ((a.dal && oggi < a.dal) || (a.al && oggi > a.al))) p.annuncio = null;
  return p;
}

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
