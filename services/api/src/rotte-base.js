// Rotte dell'API che non riguardano gli account: stato del servizio e raccolta delle violazioni della CSP.
import { json } from './http.js';
import { PUBBLICO } from './permessi.js';
import { VERSIONI_TESTI, ETA_MINIMA } from './consensi.js';
import { PASSWORD_MIN, PASSWORD_MAX } from './password.js';

/** GET /api/stato · che cosa può offrire l'interfaccia: account accesi o spenti, modi di entrare, testi da accettare. */
async function stato(c){
  const a = c.config.account.attivi;
  return json({
    account: a ? 'accesi' : 'spenti',
    tavoli: c.config.tavoli.apertura,                             // 'account': per aprire un tavolo con gli amici serve entrare (G26)
    accessi: a ? [...c.config.auth.accessi] : [],
    turnstile: a && c.config.turnstile.attivo ? { chiaveSito: c.config.turnstile.sito } : null,
    consensi: { versioni: VERSIONI_TESTI, etaMinima: ETA_MINIMA },
    password: { min: PASSWORD_MIN, max: PASSWORD_MAX },          // il modulo lo dice prima di mandare (08-api.md)
  });
}

/**
 * POST /api/csp · i browser mandano qui le violazioni della Content-Security-Policy (oggi in sola segnalazione,
 * apps/public/_headers). Nel registro va un riassunto senza dati personali: direttiva, origine bloccata, pagina.
 */
async function csp(c){
  let dati; try { dati = JSON.parse(c.testo || 'null'); } catch { dati = null; }
  const voci = Array.isArray(dati) ? dati.map((r) => r?.body).filter(Boolean) : dati?.['csp-report'] ? [dati['csp-report']] : [];
  for (const v of voci.slice(0, 10)){
    const bloccato = v.blockedURL ?? v['blocked-uri'] ?? '';
    let origine = bloccato; try { origine = new URL(bloccato).origin; } catch { /* inline, eval, data… */ }
    let pagina = ''; try { pagina = new URL(v.documentURL ?? v['document-uri'] ?? '').pathname; } catch { /* */ }
    c.log.avviso('csp-violazione', { direttiva: String(v.effectiveDirective ?? v['effective-directive'] ?? v['violated-directive'] ?? '').slice(0, 60),
      bloccato: String(origine).slice(0, 120), pagina: pagina.slice(0, 120), modo: v.disposition ?? null });
  }
  return new Response(null, { status: 204 });
}

export const ROTTE_BASE = Object.freeze([
  { metodo: 'GET', percorso: '/api/stato', permesso: PUBBLICO, limite: 'api', gestore: stato },
  { metodo: 'POST', percorso: '/api/csp', permesso: PUBBLICO, limite: 'api', origine: false, corpoMax: 8192,
    tipi: ['application/csp-report', 'application/reports+json', 'application/json'], gestore: csp },
]);
