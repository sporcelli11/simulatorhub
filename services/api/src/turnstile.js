// Cloudflare Turnstile: prova che dall'altra parte c'è una persona, senza immagini da riconoscere. Si chiede sulla
// registrazione e sulle richieste di un codice via email (le due cose che fanno partire email e righe nuove).
// La pagina mostra il widget con la chiave del sito (GET /api/stato la dà) e manda il gettone nel campo «turnstile»
// del corpo; qui lo si verifica sul server (siteverify). Senza verifica lato server il widget non serve a niente.
// In sviluppo e nelle prove le chiavi di prova ufficiali (config.js TURNSTILE_PROVA) passano sempre e rispondono con
// il nome host example.com; con le chiavi vere si controlla anche che il gettone sia nato sul nostro sito.
// L'IP di chi chiama non si manda (è facoltativo): Turnstile lo vede già dal widget.

export const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * @returns {Promise<{ ok: boolean, motivo?: string }>} mai un'eccezione: un problema di rete è un «no» (si riprova)
 */
export async function verificaTurnstile(config, gettone, { fetch = globalThis.fetch, log } = {}){
  if (!config.turnstile.attivo) return { ok: true };
  if (typeof gettone !== 'string' || !gettone || gettone.length > 2048) return { ok: false, motivo: 'manca' };
  try {
    const r = await fetch(SITEVERIFY, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: config.turnstile.segreto, response: gettone, idempotency_key: crypto.randomUUID() }),
      signal: AbortSignal.timeout(5000),
    });
    const j = await r.json();
    if (!j?.success) return { ok: false, motivo: (j?.['error-codes'] || []).join(',') || 'rifiutato' };
    if (!config.turnstile.prova && j.hostname !== new URL(config.auth.url).hostname) return { ok: false, motivo: 'altro-sito' };
    return { ok: true };
  } catch (e){
    log?.avviso('turnstile-non-raggiungibile', { nome: e?.name });
    return { ok: false, motivo: 'rete' };
  }
}
