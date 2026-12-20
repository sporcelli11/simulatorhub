// Router dell'API della piattaforma: fetch puro (Request → Response), montato sotto /api/ nel Worker
// (services/signal/src/worker.js) e nel server di sviluppo Node (services/signal/src/dev-server.js).
//
// Ogni richiesta passa, in quest'ordine:
//  1. rotta e metodo (404 / 405)            5. tipo del corpo: solo JSON salvo eccezioni dichiarate (415)
//  2. configurazione valida (503)            6. corpo entro CORPO_MAX byte (413), JSON leggibile (400)
//  3. interruttore degli account (503)       7. autenticazione (401) e permesso della rotta (403)
//  4. limite di frequenza per IP (429),      8. convalida dei dati con zod (400), poi il gestore
//     origine per i metodi che cambiano      (con una sessione il limite vale anche per utente)
//     qualcosa (403)
// Ogni risposta, anche d'errore, è JSON con le intestazioni di sicurezza; un errore inatteso diventa 500 con un
// riferimento (rif) da citare, senza dettagli: i dettagli vanno nel registro.
import { statoConfig } from './config.js';
import { json, errore, ErroreApi, rispostaErrore, conIntestazioni, tipoDi, leggiTesto, daJson, CORPO_MAX } from './http.js';
import { limitatori } from './limiti.js';
import { creaRegistro, perRegistro } from './registro.js';
import { haPermesso, PUBBLICO, PERMESSI, AMMINISTRAZIONE } from './permessi.js';
import { ipDi } from './ip.js';

export const METODI = Object.freeze(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
const SICURI = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Percorso con parametri («/api/x/:id») o coda («/api/auth/*») → espressione regolare. */
export function compila(percorso){
  const coda = percorso.endsWith('/*');
  const base = coda ? percorso.slice(0, -2) : percorso;
  const nomi = [];
  const re = base.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/:([a-z]+)/g, (_, n) => { nomi.push(n); return '([^/]+)'; });
  return { re: new RegExp(`^${re}${coda ? '(?:/.*)?' : ''}$`), nomi };
}

/** Controlla la tabella delle rotte: metodo, percorso, permesso dichiarato e noto, limite. Lancia se qualcosa manca. */
export function controllaRotte(rotte){
  const visti = new Set();
  for (const r of rotte){
    const chi = `${r.metodo} ${r.percorso}`;
    if (!METODI.includes(r.metodo) && r.metodo !== '*') throw new Error(`${chi}: metodo non valido`);
    if (!r.percorso?.startsWith('/api/')) throw new Error(`${chi}: il percorso deve iniziare con /api/`);
    if (!r.permesso || !(r.permesso in PERMESSI)) throw new Error(`${chi}: permesso mancante o sconosciuto («${r.permesso}»)`);
    if (!['api', 'sensibile'].includes(r.limite)) throw new Error(`${chi}: limite di frequenza mancante`);
    if (typeof r.gestore !== 'function') throw new Error(`${chi}: manca il gestore`);
    if (visti.has(chi)) throw new Error(`${chi}: rotta doppia`);
    visti.add(chi);
  }
  return rotte;
}

const segnalati = new WeakSet();

/**
 * @param {{ rotte: object[], servizi?: (c: object) => Promise<object>, scrivi?: (riga: string) => void, adesso?: () => number, runtime?: 'worker'|'node' }} opzioni
 * servizi: crea per la richiesta ciò che serve agli account (database, Better Auth, sessione); lo dà services/api/src/servizi.js.
 */
// sopra questo tempo una richiesta all'API finisce fra le «lente» della console (gli accessi con la password ci mettono
// circa mezzo secondo per l'impronta; il database del piano gratuito, da fermo, circa un secondo)
const LENTA_MS = 3000;

export function creaApi({ rotte, servizi = null, scrivi, adesso, runtime = 'worker' }){
  const tabella = controllaRotte(rotte).map((r) => ({ ...r, ...compila(r.percorso) }));
  const registroBase = creaRegistro({ scrivi, base: { servizio: 'api' } });
  const limitiPerConfig = new WeakMap();

  async function gestisci(request, env, ctx, rif, log){
    const url = new URL(request.url);
    const metodo = request.method.toUpperCase();
    const candidate = tabella.filter((r) => r.re.test(url.pathname));
    if (!candidate.length) throw errore('non-trovato');
    const rotta = candidate.find((r) => r.metodo === metodo || r.metodo === '*');
    if (!rotta) throw errore('metodo', { ammessi: [...new Set(candidate.map((r) => r.metodo))] });
    const params = Object.fromEntries(rotta.nomi.map((n, i) => [n, decodeURIComponent(url.pathname.match(rotta.re)[i + 1])]));

    const stato = statoConfig(env, { runtime });
    if (!stato.ok){
      if (env && typeof env === 'object' && !segnalati.has(env)){ segnalati.add(env); log.errore('configurazione-non-valida', { problemi: stato.problemi }); }
      throw errore('configurazione');
    }
    const config = stato.config;
    if (rotta.account && !config.account.attivi) throw errore('account-spenti');

    if (!limitiPerConfig.has(config)) limitiPerConfig.set(config, limitatori(config, { adesso }));
    const ip = ipDi(request, ctx);
    if (!(await limitiPerConfig.get(config)[rotta.limite].prova(`${rotta.limite}:${ip}`))){
      log.avviso('limite-superato', { rotta: rotta.percorso, gruppo: rotta.limite });
      throw errore('troppe-richieste', { riprovaTra: 60 });
    }

    const cambia = !SICURI.has(metodo);
    if (cambia && rotta.origine !== false){
      const origin = request.headers.get('origin');
      const ammesse = new Set([url.origin, ...config.origini, ...(config.auth?.url ? [config.auth.url] : []), ...(rotta.origini || [])]);
      if (!origin || !ammesse.has(origin)){ log.avviso('origine-rifiutata', { rotta: rotta.percorso, origine: origin || null }); throw errore('origine'); }
    }

    let testo = '', corpo = {};
    if (cambia){
      testo = await leggiTesto(request, rotta.corpoMax || CORPO_MAX);
      if (testo.length){
        const tipi = rotta.tipi || ['application/json'];
        if (!tipi.includes(tipoDi(request))) throw errore('tipo');
        if (tipoDi(request) === 'application/json') corpo = daJson(testo);
      }
    }

    const c = { request, url, params, config, env, ctx, ip, rif, log, testo, corpo, metodo, rotta, sessione: null, utente: null, ruoli: [], servizi: null, admin: null };
    try {
      if (rotta.account && servizi) c.servizi = await servizi(c);
      if (rotta.permesso === AMMINISTRAZIONE){
        // console di amministrazione: sessione sua (passkey), mai quella dei giocatori; chi cambia qualcosa manda
        // anche «x-desco-admin: 1» (difesa in più contro i moduli di altri siti, oltre all'origine e a SameSite=Strict)
        const a = c.servizi?.admin ? await c.servizi.admin.sessione() : null;
        if (!a) throw errore('non-autenticato');
        if (cambia && request.headers.get('x-desco-admin') !== '1'){ log.avviso('admin-senza-intestazione', { rotta: rotta.percorso }); throw errore('origine'); }
        c.admin = a;
        if (!(await limitiPerConfig.get(config)[rotta.limite].prova(`${rotta.limite}:a:${a.adminId}`))) throw errore('troppe-richieste', { riprovaTra: 60 });
      } else if (rotta.permesso !== PUBBLICO){
        const s = c.servizi ? await c.servizi.sessione() : null;
        if (!s) throw errore('non-autenticato');
        Object.assign(c, { sessione: s.sessione, utente: s.utente, ruoli: s.ruoli || [] });
        if (!haPermesso(c.ruoli, rotta.permesso)) throw errore('vietato');
        // stesso limite anche per utente: chi cambia rete non riparte da zero
        if (!(await limitiPerConfig.get(config)[rotta.limite].prova(`${rotta.limite}:u:${c.utente.id}`))){
          log.avviso('limite-superato', { rotta: rotta.percorso, gruppo: rotta.limite, per: 'utente' });
          throw errore('troppe-richieste', { riprovaTra: 60 });
        }
      }
      if (rotta.corpo){
        const r = rotta.corpo.safeParse(corpo);
        if (!r.success) throw errore('dati-non-validi', { campi: r.error.issues.slice(0, 10).map((i) => ({ campo: i.path.join('.'), messaggio: i.message })) });
        c.corpo = r.data;
      }
      return await rotta.gestore(c);
    } finally {
      if (c.servizi?.chiudi){ const p = c.servizi.chiudi(); if (ctx?.waitUntil) ctx.waitUntil(p); else await p; }
    }
  }

  return {
    rotte: tabella,
    async fetch(request, env = {}, ctx = {}){
      const rif = crypto.randomUUID().slice(0, 8);
      const log = registroBase.figlio({ rif });
      const https = new URL(request.url).protocol === 'https:';
      const inizio = Date.now(), percorso = new URL(request.url).pathname;
      // errori e richieste lente per la console (fase 7, errori.js): dopo la risposta, mai al posto suo
      const segna = (voce) => {
        const p = import('./errori.js').then((m) => m.segnaErrore(env, { ...voce, dove: `${request.method} ${m.percorsoSenzaCodici(percorso)}` }, { runtime })).catch(() => {});
        if (ctx?.waitUntil) ctx.waitUntil(p);
      };
      let risposta;
      try { risposta = await gestisci(request, env, ctx, rif, log); }
      catch (e){
        if (e instanceof ErroreApi) risposta = rispostaErrore(e, e.status >= 500 ? rif : undefined);
        else {
          log.errore('errore-interno', { ...perRegistro(e), percorso });
          risposta = rispostaErrore(errore('errore-interno'), rif);
          segna({ tipo: 'server', messaggio: `${e?.name || 'Errore'}: ${e?.message || ''}`, dettaglio: { rif } });
        }
      }
      const ms = Date.now() - inizio;
      if (ms > LENTA_MS && !percorso.startsWith('/api/admin/')) segna({ tipo: 'lento', messaggio: 'Richiesta lenta', dettaglio: { ms, stato: risposta.status } });
      return conIntestazioni(risposta, { https });
    },
  };
}

export { json, errore };
