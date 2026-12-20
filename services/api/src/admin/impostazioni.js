// Impostazioni e stato dei servizi nella console (backoffice, fase 6; docs/backoffice/07-impostazioni.md).
// Le impostazioni (services/api/src/impostazioni.js) valgono davvero: manutenzione (niente tavoli nuovi), avviso in
// alto sul sito, registrazioni aperte o chiuse. Lo stato dei servizi dice che cosa funziona adesso, senza segreti.
import { z } from 'zod';
import { sql } from 'kysely';
import { json, errore } from '../http.js';
import { IMPOSTAZIONI, leggiImpostazioni, valoreValido, dimenticaImpostazioni } from '../impostazioni.js';
import { CATALOG } from '../../../../games/catalog.js';

// le migrazioni che si vedono dallo schema (il Worker non ha la cartella): l'ultima di ogni fase della console
const MIGRAZIONI = [
  ['0009_giorni_attivi', sql`SELECT to_regclass('public.user_activity_days') IS NOT NULL AS c`],
  ['0010_impostazioni_giochi', sql`SELECT to_regclass('public.game_settings') IS NOT NULL AS c`],
  ['0011_sospensioni', sql`SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'suspended_at') AS c`],
  ['0012_tavoli', sql`SELECT to_regclass('public.table_sessions') IS NOT NULL AS c`],
  ['0013_impostazioni', sql`SELECT to_regclass('public.app_settings') IS NOT NULL AS c`],
  ['0014_errori', sql`SELECT to_regclass('public.app_errors') IS NOT NULL AS c`],
  ['0015_immagini', sql`SELECT to_regclass('public.media') IS NOT NULL AS c`],
  ['0016_opinioni', sql`SELECT to_regclass('public.feedback') IS NOT NULL AS c`],
];
export const ULTIMA_MIGRAZIONE = MIGRAZIONI.at(-1)[0];

async function statoServizi(c){
  const db = c.servizi.db, env = c.env || {}, cfg = c.config;
  const voci = [];
  const t0 = Date.now();
  try {
    const v = (await sql`SHOW server_version`.execute(db)).rows[0].server_version;
    voci.push({ id: 'database', nome: 'Database', stato: 'ok', dettaglio: `risponde in ${Date.now() - t0} ms · Postgres ${String(v).split(' ')[0]}` });
  } catch { voci.push({ id: 'database', nome: 'Database', stato: 'errore', dettaglio: 'non risponde' }); }
  const mancano = [];
  for (const [nome, q] of MIGRAZIONI){ try { if (!(await q.execute(db)).rows[0].c) mancano.push(nome); } catch { mancano.push(nome); } }
  voci.push({ id: 'migrazioni', nome: 'Migrazioni del database', stato: mancano.length ? 'attenzione' : 'ok',
    dettaglio: mancano.length ? `mancano ${mancano.join(', ')}: lancia «migra» in GitHub › Actions › Database` : `tutte fatte (l'ultima è ${ULTIMA_MIGRAZIONE})` });
  voci.push({ id: 'ambiente', nome: 'Ambiente', stato: 'ok', dettaglio: `${cfg.ambiente} · account ${cfg.account.attivi ? 'accesi' : 'spenti'} · tavoli con gli amici: ${cfg.tavoli.apertura === 'account' ? 'serve un account' : 'liberi'}` });
  voci.push({ id: 'email', nome: 'Email', stato: cfg.email?.fornitore ? (cfg.email.fornitore === 'registro' ? 'attenzione' : 'ok') : 'spento',
    dettaglio: cfg.email?.fornitore ? (cfg.email.fornitore === 'registro' ? 'le email non partono: si scrivono solo nel registro' : `partono con ${cfg.email.fornitore}`) : 'nessun fornitore' });
  voci.push({ id: 'turnstile', nome: 'Controllo anti-robot', stato: cfg.turnstile?.attivo ? 'ok' : 'spento', dettaglio: cfg.turnstile?.attivo ? 'acceso sulla registrazione' : 'spento' });
  voci.push({ id: 'statistiche', nome: 'Contatori delle statistiche', stato: env.STATISTICHE ? (String(env.CF_STATISTICHE_TOKEN || '').length > 20 ? 'ok' : 'attenzione') : 'spento',
    dettaglio: env.STATISTICHE ? (String(env.CF_STATISTICHE_TOKEN || '').length > 20 ? 'si scrivono e la console li legge' : 'si scrivono, ma manca il token per leggerli (CF_STATISTICHE_TOKEN)') : 'non collegati in questo ambiente' });
  voci.push({ id: 'tavoli', nome: 'Tavoli', stato: env.TABLES ? 'ok' : 'attenzione', dettaglio: env.TABLES ? `Durable Object${env.TAVOLI_GIURISDIZIONE ? `, dati in ${String(env.TAVOLI_GIURISDIZIONE).toUpperCase()}` : ''}` : 'in memoria (server di sviluppo)' });
  return voci;
}

/** GET /api/admin/impostazioni · valori, valori del codice e stato dei servizi. */
export async function impostazioni(c){
  const [valori, servizi] = await Promise.all([leggiImpostazioni(c.servizi.db), statoServizi(c)]);
  return json({
    impostazioni: Object.entries(IMPOSTAZIONI).map(([chiave, d]) => ({ chiave, tipo: d.tipo, valore: valori[chiave], predefinito: d.predefinito, ...(d.max ? { max: d.max } : {}) })),
    servizi,
  });
}

const ANNUNCIO = z.object({ titolo: z.string().max(120), testo: z.string().max(400).optional(), immagine: z.string().max(40).optional(),
  gioco: z.string().max(40).optional(), dal: z.string().max(10).optional(), al: z.string().max(10).optional() }).strict();
export const CAMBIO_IMPOSTAZIONE = z.object({ chiave: z.enum(Object.keys(IMPOSTAZIONI)), valore: z.union([z.boolean(), z.string().max(400), z.null(), ANNUNCIO]) }).strict();
const SPIEGA = { testo: (d) => `Al massimo ${d.max} caratteri, senza < e >.`, annuncio: () => 'Titolo da 1 a 60 caratteri, frase fino a 200, senza < e >; il giorno di fine non può venire prima di quello di inizio.' };

/** PATCH /api/admin/impostazioni · una impostazione; uguale al codice = la riga si toglie. */
export async function cambiaImpostazione(c){
  const db = c.servizi.db, { chiave } = c.corpo;
  const valore = valoreValido(chiave, c.corpo.valore);
  if (valore === undefined) throw errore('dati-non-validi', undefined, SPIEGA[IMPOSTAZIONI[chiave].tipo]?.(IMPOSTAZIONI[chiave]) || 'Valore non valido.');
  if (chiave === 'annuncio' && valore){
    if (valore.gioco && !CATALOG.some((g) => g.id === valore.gioco)) throw errore('dati-non-validi', undefined, 'Questo gioco non c’è nel catalogo.');
    if (valore.immagine && !(await sql`SELECT 1 FROM media WHERE id = ${valore.immagine}`.execute(db)).rows.length) throw errore('dati-non-validi', undefined, 'Questa immagine non c’è nella libreria.');
  }
  const prima = (await leggiImpostazioni(db))[chiave];
  if (valore === IMPOSTAZIONI[chiave].predefinito) await sql`DELETE FROM app_settings WHERE key = ${chiave}`.execute(db);
  else await sql`INSERT INTO app_settings (key, value, updated_at) VALUES (${chiave}, ${JSON.stringify(valore)}::jsonb, now())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`.execute(db);
  dimenticaImpostazioni();
  c.servizi.admin.audit('impostazione.cambiata', { tipo: 'impostazione', id: chiave }, 'ok', { prima, dopo: valore });
  return json({ chiave, valore });
}
