// Rotte della console di amministrazione (/api/admin/*). Accesso solo con passkey (docs/backoffice/01-analisi-e-piano.md
// §3.1). Le rotte con permesso AMMINISTRAZIONE passano dal router solo con una sessione della console valida e, se
// cambiano qualcosa, con l'intestazione «x-desco-admin: 1» (un modulo di un altro sito non la può mandare).
// Ogni operazione finisce nel registro (admin_audit), anche quando è rifiutata.
import { z } from 'zod';
import { sql } from 'kysely';
import { json, errore } from '../http.js';
import { PUBBLICO, AMMINISTRAZIONE } from '../permessi.js';
import { segretoBuono } from '../config.js';
import { ADMIN_ID, cookieSessione, cookieVia, uguali, tentativi } from './sessione.js';
import { csv, rispostaCsv } from './csv.js';
import { PERIODI, leggiContatori, leggiDatabase } from './statistiche.js';
import { elencoGiochi, cambiaGioco, CAMBIO_GIOCO } from './giochi.js';
import { elencoErrori, cambiaErrore, CAMBIO_ERRORE } from './errori.js';
import { valute } from './valute.js';
import { elencoOpinioni, cancellaOpinione } from './opinioni.js';
import { elencoMedia, caricaMedia, cambiaMedia, cancellaMedia, NUOVA_IMMAGINE, CAMBIO_IMMAGINE } from './media.js';
import { impostazioni, cambiaImpostazione, CAMBIO_IMPOSTAZIONE } from './impostazioni.js';
import { adesso, analisi } from './adesso.js';
import { elencoTavoli, chiudiTavolo, elencoPartite, partiteCominciate } from './tavoli.js';
import { elencoUtenti, anagrafiche, schedaUtente, datiUtente, sospendi, riattiva, esciOvunque, cancellaDallaConsole, SOSPENDI, CANCELLA } from './utenti.js';

const passkey = () => import('./passkey.js');
const NOME = z.string().trim().min(1).max(40).regex(/^[^\x00-\x1f\x7f<>]+$/);
const RISPOSTA = z.object({ id: z.string().min(16).max(1366), rawId: z.string().max(1366), type: z.literal('public-key'), response: z.record(z.string(), z.any()) }).passthrough();
const CON_SFIDA = z.object({ id: z.string().min(22).max(64), risposta: RISPOSTA }).strict();

const chiaveConsole = (env) => { const k = String(env?.BACKOFFICE_CHIAVE || ''); return segretoBuono(k) ? k : null; };
const attiva = async (db) => (await sql`SELECT count(*)::int AS n FROM admin_passkeys k JOIN admin_users u ON u.id = k.admin_id WHERE k.revoked_at IS NULL AND u.disabled_at IS NULL`.execute(db)).rows[0].n > 0;

/** GET /api/admin/stato · la pagina sa se mostrare «Entra con la passkey» o «Attiva la console». Nessun dato. */
async function stato(c){
  const db = c.servizi.db;
  const s = await c.servizi.admin.sessione();
  return json({ attiva: await attiva(db), chiave: !!chiaveConsole(c.env), entrato: !!s, ...(s ? { scade: s.scade } : {}) });
}

/** POST /api/admin/attivazione/opzioni · con la chiave di prima attivazione (segreto BACKOFFICE_CHIAVE). */
async function attivazioneOpzioni(c){
  const db = c.servizi.db, a = c.servizi.admin;
  const t = tentativi(db, 'attivazione', await a.ip());
  if (await t.bloccato()){ a.audit('attivazione.bloccata', {}, 'rifiutato'); throw errore('bloccato'); }
  const chiave = chiaveConsole(c.env);
  if (!chiave || !(await uguali(c.corpo.chiave, chiave))){
    await t.sbagliato();
    a.audit('attivazione.chiave-sbagliata', {}, 'rifiutato');
    throw errore('vietato', undefined, 'La chiave di attivazione non è corretta.');
  }
  await t.riuscito();
  await sql`INSERT INTO admin_users (id, name) VALUES (${ADMIN_ID}, ${c.corpo.nome}) ON CONFLICT (id) DO NOTHING`.execute(db);
  const { opzioniRegistrazione } = await passkey();
  const r = await opzioniRegistrazione(c, db, { kind: 'attivazione', adminId: ADMIN_ID, nome: c.corpo.nome });
  a.audit('attivazione.avviata', { tipo: 'amministratore', id: ADMIN_ID });
  return json(r);
}

/** POST /api/admin/attivazione · salva la passkey nuova e apre la sessione. */
async function attivazione(c){
  const db = c.servizi.db, a = c.servizi.admin;
  const { prendiSfida, registraPasskey } = await passkey();
  const sfida = await prendiSfida(db, c.corpo.id, 'attivazione');
  if (!sfida){ a.audit('attivazione.sfida-scaduta', {}, 'rifiutato'); throw errore('link-scaduto', undefined, 'Tempo scaduto: ricomincia.'); }
  const id = await registraPasskey(c, db, { sfida, risposta: c.corpo.risposta, adminId: sfida.admin_id, nome: c.corpo.nomePasskey });
  if (!id){ a.audit('attivazione.passkey-rifiutata', {}, 'rifiutato'); throw errore('vietato', undefined, 'La passkey non è valida.'); }
  const s = await a.apri(sfida.admin_id, id);
  a.audit('passkey.aggiunta', { tipo: 'passkey', id: id.slice(0, 16) }, 'ok', { modo: 'chiave-di-attivazione' });
  a.audit('accesso', { tipo: 'sessione', id: s.id });
  return json({ entrato: true }, 200, { 'set-cookie': cookieSessione(s.token) });
}

/** POST /api/admin/accesso/opzioni */
async function accessoOpzioni(c){
  const db = c.servizi.db, a = c.servizi.admin;
  if (await tentativi(db, 'accesso', await a.ip(), { max: 10 }).bloccato()){ a.audit('accesso.bloccato', {}, 'rifiutato'); throw errore('bloccato'); }
  const { opzioniAccesso } = await passkey();
  return json(await opzioniAccesso(c, db, { kind: 'accesso' }));
}

/** POST /api/admin/accesso */
async function accesso(c){
  const db = c.servizi.db, a = c.servizi.admin;
  const t = tentativi(db, 'accesso', await a.ip(), { max: 10 });
  if (await t.bloccato()){ a.audit('accesso.bloccato', {}, 'rifiutato'); throw errore('bloccato'); }
  const { prendiSfida, verificaAccesso } = await passkey();
  const sfida = await prendiSfida(db, c.corpo.id, 'accesso');
  const v = sfida ? await verificaAccesso(c, db, { sfida, risposta: c.corpo.risposta }) : null;
  if (!v){
    await t.sbagliato();
    a.audit('accesso.rifiutato', {}, 'rifiutato', { motivo: sfida ? 'passkey' : 'sfida' });
    throw errore('vietato', undefined, 'Accesso non riuscito: riprova.');
  }
  await t.riuscito();
  const s = await a.apri(v.adminId, v.passkeyId);
  a.audit('accesso', { tipo: 'sessione', id: s.id });
  return json({ entrato: true }, 200, { 'set-cookie': cookieSessione(s.token) });
}

/** GET /api/admin/io */
async function io(c){
  const s = c.admin;
  return json({ nome: s.nome ?? null, sessione: s.sessioneId, scade: s.scade, confermataAlle: s.confermataAlle });
}

/** POST /api/admin/esci */
async function esci(c){
  await c.servizi.admin.chiudi(c.admin.sessioneId);
  c.servizi.admin.audit('uscita', { tipo: 'sessione', id: c.admin.sessioneId });
  return json({ uscito: true }, 200, { 'set-cookie': cookieVia() });
}

/** POST /api/admin/conferma/opzioni · conferma con la passkey prima delle operazioni irreversibili. */
async function confermaOpzioni(c){
  const { opzioniAccesso } = await passkey();
  return json(await opzioniAccesso(c, c.servizi.db, { kind: 'conferma', adminId: c.admin.adminId, sessioneId: c.admin.sessioneId }));
}

async function conferma(c){
  const db = c.servizi.db, a = c.servizi.admin;
  const { prendiSfida, verificaAccesso } = await passkey();
  const sfida = await prendiSfida(db, c.corpo.id, 'conferma', { sessioneId: c.admin.sessioneId });
  const v = sfida ? await verificaAccesso(c, db, { sfida, risposta: c.corpo.risposta, adminId: c.admin.adminId }) : null;
  if (!v){ a.audit('conferma.rifiutata', {}, 'rifiutato'); throw errore('vietato', undefined, 'Conferma non riuscita.'); }
  await a.segnaConferma(c.admin.sessioneId);
  a.audit('conferma', { tipo: 'sessione', id: c.admin.sessioneId });
  return json({ confermato: true });
}

/** GET /api/admin/sessioni · ultime 50 (aperte e chiuse). */
async function sessioni(c){
  const righe = (await sql`SELECT id, device, created_at, last_seen_at, expires_at, revoked_at FROM admin_sessions
                           WHERE admin_id = ${c.admin.adminId} ORDER BY created_at DESC LIMIT 50`.execute(c.servizi.db)).rows;
  const ora = Date.now();
  return json({ sessioni: righe.map((r) => ({
    id: r.id, dispositivo: r.device, aperta: r.created_at, ultimoUso: r.last_seen_at, corrente: r.id === c.admin.sessioneId,
    stato: r.revoked_at ? 'chiusa' : (r.expires_at.getTime() <= ora || r.last_seen_at.getTime() + 30 * 60_000 <= ora) ? 'scaduta' : 'attiva',
  })) });
}

/** DELETE /api/admin/sessioni/:id · chiude una sessione (anche quella in uso: allora si esce). */
async function chiudiSessione(c){
  const id = c.params.id;
  const r = await sql`UPDATE admin_sessions SET revoked_at = now() WHERE id = ${id} AND admin_id = ${c.admin.adminId} AND revoked_at IS NULL`.execute(c.servizi.db);
  if (!Number(r.numAffectedRows)) throw errore('non-trovato');
  c.servizi.admin.audit('sessione.chiusa', { tipo: 'sessione', id });
  const mia = id === c.admin.sessioneId;
  return json({ chiusa: true, uscito: mia }, 200, mia ? { 'set-cookie': cookieVia() } : {});
}

/** POST /api/admin/sessioni/chiudi-altre */
async function chiudiAltre(c){
  const r = await sql`UPDATE admin_sessions SET revoked_at = now() WHERE admin_id = ${c.admin.adminId} AND id <> ${c.admin.sessioneId} AND revoked_at IS NULL`.execute(c.servizi.db);
  c.servizi.admin.audit('sessione.chiuse-altre', { tipo: 'sessione' }, 'ok', { quante: Number(r.numAffectedRows) });
  return json({ chiuse: Number(r.numAffectedRows) });
}

async function elencoPasskey(c){
  const righe = (await sql`SELECT id, name, device_type, backed_up, created_at, last_used_at, revoked_at FROM admin_passkeys
                           WHERE admin_id = ${c.admin.adminId} ORDER BY created_at`.execute(c.servizi.db)).rows;
  return json({ passkey: righe.map((r) => ({ id: r.id, nome: r.name, sincronizzata: r.backed_up, creata: r.created_at, ultimoUso: r.last_used_at, revocata: r.revoked_at })) });
}

/** POST /api/admin/passkey/opzioni · una passkey in più (serve una conferma recente). */
async function passkeyOpzioni(c){
  c.servizi.admin.richiediConferma(c.admin);
  const { opzioniRegistrazione } = await passkey();
  return json(await opzioniRegistrazione(c, c.servizi.db, { kind: 'nuova-passkey', adminId: c.admin.adminId, nome: c.admin.nome || 'Amministratore', sessioneId: c.admin.sessioneId }));
}

async function passkeyAggiungi(c){
  const db = c.servizi.db, a = c.servizi.admin;
  a.richiediConferma(c.admin);
  const { prendiSfida, registraPasskey } = await passkey();
  const sfida = await prendiSfida(db, c.corpo.id, 'nuova-passkey', { sessioneId: c.admin.sessioneId });
  if (!sfida) throw errore('link-scaduto', undefined, 'Tempo scaduto: ricomincia.');
  const id = await registraPasskey(c, db, { sfida, risposta: c.corpo.risposta, adminId: c.admin.adminId, nome: c.corpo.nomePasskey });
  if (!id){ a.audit('passkey.rifiutata', {}, 'rifiutato'); throw errore('vietato', undefined, 'La passkey non è valida.'); }
  a.audit('passkey.aggiunta', { tipo: 'passkey', id: id.slice(0, 16) }, 'ok', { modo: 'sessione' });
  return json({ aggiunta: true, id });
}

/** DELETE /api/admin/passkey/:id · revoca (serve una conferma recente; l'ultima passkey attiva non si revoca). */
async function passkeyRevoca(c){
  const db = c.servizi.db, a = c.servizi.admin;
  a.richiediConferma(c.admin);
  const attive = (await sql`SELECT id FROM admin_passkeys WHERE admin_id = ${c.admin.adminId} AND revoked_at IS NULL`.execute(db)).rows.map((r) => r.id);
  if (!attive.includes(c.params.id)) throw errore('non-trovato');
  if (attive.length < 2){ a.audit('passkey.revoca-ultima', { tipo: 'passkey', id: c.params.id.slice(0, 16) }, 'rifiutato'); throw errore('vietato', undefined, 'È la tua unica passkey: aggiungine un’altra prima di toglierla.'); }
  await sql`UPDATE admin_passkeys SET revoked_at = now() WHERE id = ${c.params.id}`.execute(db);
  // le sessioni aperte con quella passkey si chiudono
  await sql`UPDATE admin_sessions SET revoked_at = now() WHERE passkey_id = ${c.params.id} AND revoked_at IS NULL AND id <> ${c.admin.sessioneId}`.execute(db);
  a.audit('passkey.revocata', { tipo: 'passkey', id: c.params.id.slice(0, 16) });
  return json({ revocata: true });
}

const FILTRO_REGISTRO = z.object({
  azione: z.string().regex(/^[a-z0-9_.-]{1,60}$/).optional(),
  esito: z.enum(['ok', 'rifiutato', 'errore']).optional(),
  da: z.string().date().optional(), a: z.string().date().optional(),
  pagina: z.coerce.number().int().min(1).max(10_000).default(1),
  formato: z.enum(['json', 'csv']).default('json'),
}).strict();

/** GET /api/admin/registro · filtri: azione (prefisso), esito, da, a (date), pagina; formato=csv per scaricare. */
async function registro(c){
  const f = FILTRO_REGISTRO.safeParse(Object.fromEntries(c.url.searchParams));
  if (!f.success) throw errore('dati-non-validi');
  const { azione, esito, da, a, pagina, formato } = f.data;
  const limite = formato === 'csv' ? 10_000 : 50;
  const righe = (await sql`SELECT id, occurred_at, action, target_type, target_id, outcome, detail FROM admin_audit
    WHERE (${azione ?? null}::text IS NULL OR action LIKE ${(azione ?? '') + '%'})
      AND (${esito ?? null}::text IS NULL OR outcome = ${esito ?? null})
      AND (${da ?? null}::date IS NULL OR occurred_at >= ${da ?? null}::date)
      AND (${a ?? null}::date IS NULL OR occurred_at < ${a ?? null}::date + 1)
    ORDER BY occurred_at DESC, id DESC LIMIT ${limite + 1} OFFSET ${formato === 'csv' ? 0 : (pagina - 1) * limite}`.execute(c.servizi.db)).rows;
  const altre = righe.length > limite;
  const voci = righe.slice(0, limite).map((r) => ({ id: Number(r.id), quando: r.occurred_at, azione: r.action, oggetto: r.target_type, idOggetto: r.target_id, esito: r.outcome, dettaglio: r.detail }));
  if (formato === 'csv'){
    c.servizi.admin.audit('registro.esportato', { tipo: 'registro' }, 'ok', { righe: voci.length });
    return rispostaCsv('registro-console.csv', csv(['quando', 'azione', 'oggetto', 'id_oggetto', 'esito', 'dettaglio'],
      voci.map((v) => [v.quando.toISOString(), v.azione, v.oggetto, v.idOggetto, v.esito, JSON.stringify(v.dettaglio)])));
  }
  return json({ voci, pagina, altre });
}

/**
 * GET /api/admin/panoramica · numeri veri dalle tabelle che esistono oggi (account, partite scritte, eventi di
 * sicurezza). Le statistiche di uso sono in GET /api/admin/statistiche.
 */
async function panoramica(c){
  const db = c.servizi.db;
  const [u, o, p, g, s] = await Promise.all([
    sql`SELECT count(*)::int AS totali, count(*) FILTER (WHERE email_verified)::int AS confermati,
               count(*) FILTER (WHERE created_at > now() - interval '1 day')::int AS nuovi1,
               count(*) FILTER (WHERE created_at > now() - interval '7 days')::int AS nuovi7,
               count(*) FILTER (WHERE created_at > now() - interval '30 days')::int AS nuovi30 FROM users`.execute(db),
    sql`SELECT count(*)::int AS totali, count(*) FILTER (WHERE last_seen > now() - interval '30 days')::int AS attivi30 FROM guest_players`.execute(db),
    sql`SELECT count(*)::int AS totali, count(*) FILTER (WHERE ended_at > now() - interval '1 day')::int AS ultime1,
               count(*) FILTER (WHERE ended_at > now() - interval '7 days')::int AS ultime7,
               count(*) FILTER (WHERE ended_at > now() - interval '30 days')::int AS ultime30 FROM matches`.execute(db),
    sql`SELECT m.game_id, g.name, count(*)::int AS partite, round(avg(m.seats), 1)::float AS posti,
               round(avg(extract(epoch FROM m.ended_at - m.started_at)) / 60, 1)::float AS minuti
        FROM matches m JOIN games g ON g.id = m.game_id WHERE m.ended_at > now() - interval '30 days'
        GROUP BY m.game_id, g.name ORDER BY partite DESC, m.game_id LIMIT 30`.execute(db),
    sql`SELECT kind, count(*)::int AS n FROM security_events WHERE occurred_at > now() - interval '7 days' GROUP BY kind ORDER BY n DESC LIMIT 20`.execute(db),
  ]);
  return json({
    utenti: u.rows[0], ospiti: o.rows[0], partite: p.rows[0], giochi: g.rows, sicurezza: s.rows,
    note: {
      partite: 'Partite finite e scritte dal tavolo: solo quelle con almeno un account confermato. Tutte le partite sono contate in Statistiche.',
      ospiti: 'Gli ospiti non si tracciano (G28): questa tabella si svuota ogni notte.',
    },
  });
}

const FILTRO_STATISTICHE = z.object({
  giorni: z.coerce.number().int().refine((n) => PERIODI.includes(n)).default(30),
  formato: z.enum(['csv']).optional(),
  tabella: z.enum(['giorni', 'campagne', 'giochi', 'partite']).optional(),
}).strict();

/**
 * GET /api/admin/statistiche · contatori del sito (Analytics Engine) e numeri del database per 7, 30 o 90 giorni, con
 * il periodo prima per il confronto. Con formato=csv e tabella, una tabella da scaricare. (services/api/src/admin/statistiche.js)
 */
async function statistiche(c){
  const f = FILTRO_STATISTICHE.safeParse(Object.fromEntries(c.url.searchParams));
  if (!f.success) throw errore('dati-non-validi');
  const { giorni, formato, tabella } = f.data;
  const [contatori, database] = await Promise.all([
    leggiContatori(c.env, giorni),
    leggiDatabase(c.servizi.db, giorni).catch(() => null),
  ]);
  if (formato === 'csv'){
    const t = tabella || 'giorni';
    c.servizi.admin.audit('statistiche.esportate', { tipo: 'statistiche', id: t }, 'ok', { giorni });
    if (t === 'giorni'){
      const perGiorno = new Map((database?.giorni || []).map((g) => [g.giorno, g]));
      const giorniC = contatori.acceso ? contatori.giorni : (database?.giorni || []).map((g) => ({ giorno: g.giorno }));
      return rispostaCsv(`statistiche-${giorni}g.csv`, csv(['giorno', 'visite', 'tavoli', 'partite_cominciate', 'partite_finite', 'registrazioni', 'conferme', 'account_attivi', 'account_nuovi', 'partite_scritte'],
        giorniC.map((g) => { const d = perGiorno.get(g.giorno) || {}; return [g.giorno, g.visita ?? '', g.tavolo ?? '', g.partita ?? '', g.fine ?? '', g.registrazione ?? '', g.conferma ?? '', d.attivi ?? '', d.registrati ?? '', d.partite ?? '']; })));
    }
    if (t === 'campagne') return rispostaCsv(`campagne-${giorni}g.csv`, csv(['fonte', 'campagna', 'visite', 'tavoli', 'partite', 'prime_partite', 'finite'],
      (contatori.campagne || []).map((r) => [r.fonte, r.campagna, r.visita, r.tavolo, r.partita, r.prime, r.fine])));
    if (t === 'giochi') return rispostaCsv(`giochi-${giorni}g.csv`, csv(['gioco', 'modo', 'cominciate', 'finite', 'persone', 'computer'],
      (contatori.giochi || []).map((r) => [r.gioco, r.modo, r.partita, r.fine, r.persone, r.computer])));
    return rispostaCsv(`partite-scritte-${giorni}g.csv`, csv(['gioco', 'nome', 'partite', 'posti_medi', 'minuti_medi', 'con_account'],
      (database?.giochi || []).map((r) => [r.gioco, r.nome, r.partite, r.posti, r.minuti, r.conAccount])));
  }
  return json({ giorni, contatori, database });
}

const sic = { account: true, limite: 'sensibile' };
const adm = { permesso: AMMINISTRAZIONE, account: true, limite: 'api' };

export const ROTTE_ADMIN = Object.freeze([
  { metodo: 'GET', percorso: '/api/admin/stato', permesso: PUBBLICO, account: true, limite: 'api', gestore: stato },
  { metodo: 'POST', percorso: '/api/admin/attivazione/opzioni', permesso: PUBBLICO, ...sic, corpo: z.object({ chiave: z.string().min(1).max(200), nome: NOME }).strict(), gestore: attivazioneOpzioni },
  { metodo: 'POST', percorso: '/api/admin/attivazione', permesso: PUBBLICO, ...sic, corpo: CON_SFIDA.extend({ nomePasskey: NOME }), gestore: attivazione },
  { metodo: 'POST', percorso: '/api/admin/accesso/opzioni', permesso: PUBBLICO, ...sic, gestore: accessoOpzioni },
  { metodo: 'POST', percorso: '/api/admin/accesso', permesso: PUBBLICO, ...sic, corpo: CON_SFIDA, gestore: accesso },
  { metodo: 'GET', percorso: '/api/admin/io', ...adm, gestore: io },
  { metodo: 'POST', percorso: '/api/admin/esci', ...adm, gestore: esci },
  { metodo: 'POST', percorso: '/api/admin/conferma/opzioni', ...adm, limite: 'sensibile', gestore: confermaOpzioni },
  { metodo: 'POST', percorso: '/api/admin/conferma', ...adm, limite: 'sensibile', corpo: CON_SFIDA, gestore: conferma },
  { metodo: 'GET', percorso: '/api/admin/sessioni', ...adm, gestore: sessioni },
  { metodo: 'POST', percorso: '/api/admin/sessioni/chiudi-altre', ...adm, gestore: chiudiAltre },
  { metodo: 'DELETE', percorso: '/api/admin/sessioni/:id', ...adm, gestore: chiudiSessione },
  { metodo: 'GET', percorso: '/api/admin/passkey', ...adm, gestore: elencoPasskey },
  { metodo: 'POST', percorso: '/api/admin/passkey/opzioni', ...adm, limite: 'sensibile', gestore: passkeyOpzioni },
  { metodo: 'POST', percorso: '/api/admin/passkey', ...adm, limite: 'sensibile', corpo: CON_SFIDA.extend({ nomePasskey: NOME }), gestore: passkeyAggiungi },
  { metodo: 'DELETE', percorso: '/api/admin/passkey/:id', ...adm, gestore: passkeyRevoca },
  { metodo: 'GET', percorso: '/api/admin/registro', ...adm, gestore: registro },
  { metodo: 'GET', percorso: '/api/admin/panoramica', ...adm, gestore: panoramica },
  { metodo: 'GET', percorso: '/api/admin/statistiche', ...adm, gestore: statistiche },
  { metodo: 'GET', percorso: '/api/admin/giochi', ...adm, gestore: elencoGiochi },
  { metodo: 'PATCH', percorso: '/api/admin/giochi/:id', ...adm, corpo: CAMBIO_GIOCO, gestore: cambiaGioco },
  { metodo: 'GET', percorso: '/api/admin/utenti', ...adm, gestore: elencoUtenti },
  { metodo: 'GET', percorso: '/api/admin/anagrafiche', ...adm, gestore: anagrafiche },
  { metodo: 'GET', percorso: '/api/admin/utenti/:id', ...adm, gestore: schedaUtente },
  { metodo: 'GET', percorso: '/api/admin/utenti/:id/dati', ...adm, limite: 'sensibile', gestore: datiUtente },
  { metodo: 'POST', percorso: '/api/admin/utenti/:id/sospendi', ...adm, corpo: SOSPENDI, gestore: sospendi },
  { metodo: 'POST', percorso: '/api/admin/utenti/:id/riattiva', ...adm, gestore: riattiva },
  { metodo: 'POST', percorso: '/api/admin/utenti/:id/esci', ...adm, gestore: esciOvunque },
  { metodo: 'GET', percorso: '/api/admin/adesso', ...adm, gestore: adesso },
  { metodo: 'GET', percorso: '/api/admin/analisi', ...adm, gestore: analisi },
  { metodo: 'GET', percorso: '/api/admin/tavoli', ...adm, gestore: elencoTavoli },
  { metodo: 'POST', percorso: '/api/admin/tavoli/:codice/chiudi', ...adm, gestore: chiudiTavolo },
  { metodo: 'GET', percorso: '/api/admin/partite', ...adm, gestore: elencoPartite },
  { metodo: 'GET', percorso: '/api/admin/partite-cominciate', ...adm, gestore: partiteCominciate },
  { metodo: 'GET', percorso: '/api/admin/impostazioni', ...adm, gestore: impostazioni },
  { metodo: 'GET', percorso: '/api/admin/errori', ...adm, gestore: elencoErrori },
  { metodo: 'PATCH', percorso: '/api/admin/errori/:id', ...adm, corpo: CAMBIO_ERRORE, gestore: cambiaErrore },
  { metodo: 'GET', percorso: '/api/admin/media', ...adm, gestore: elencoMedia },
  { metodo: 'GET', percorso: '/api/admin/valute', ...adm, gestore: valute },
  { metodo: 'GET', percorso: '/api/admin/opinioni', ...adm, gestore: elencoOpinioni },
  { metodo: 'DELETE', percorso: '/api/admin/opinioni/:id', ...adm, gestore: cancellaOpinione },
  { metodo: 'POST', percorso: '/api/admin/media', ...adm, corpo: NUOVA_IMMAGINE, corpoMax: 900_000, gestore: caricaMedia },
  { metodo: 'PATCH', percorso: '/api/admin/media/:id', ...adm, corpo: CAMBIO_IMMAGINE, gestore: cambiaMedia },
  { metodo: 'DELETE', percorso: '/api/admin/media/:id', ...adm, gestore: cancellaMedia },
  { metodo: 'PATCH', percorso: '/api/admin/impostazioni', ...adm, corpo: CAMBIO_IMPOSTAZIONE, gestore: cambiaImpostazione },
  { metodo: 'DELETE', percorso: '/api/admin/utenti/:id', ...adm, limite: 'sensibile', corpo: CANCELLA, gestore: cancellaDallaConsole },
]);
