// Limiti di frequenza per indirizzo. Due gruppi:
//   sensibile · accesso, registrazione, password, email di verifica, cancellazione (10 al minuto)
//   api       · tutto il resto dell'API (120 al minuto)
// Nel Worker si usano i binding «Rate Limiting» (RL_SENSIBILE, RL_API in wrangler.jsonc): contatori vicini a chi
// chiama, approssimati e per località (documentazione di Cloudflare): fermano le raffiche, non sono un contatore
// esatto. In sviluppo, nelle prove e dove i binding mancano: finestra scorrevole in memoria (per isolato o processo).
// Il blocco degli account dopo troppe password sbagliate è un'altra cosa: services/api/src/blocco-accessi.js.

export const GRUPPI = Object.freeze({ sensibile: { limite: 10, periodoMs: 60_000 }, api: { limite: 120, periodoMs: 60_000 } });

/** Limitatore in memoria: al più `limite` richieste per chiave in `periodoMs`. */
export function limitatoreInMemoria({ limite, periodoMs, adesso = () => Date.now(), maxChiavi = 10_000 }){
  const colpi = new Map();    // chiave → istanti
  return {
    async prova(chiave){
      const t = adesso();
      const lista = (colpi.get(chiave) || []).filter((x) => t - x < periodoMs);
      if (lista.length >= limite){ colpi.set(chiave, lista); return false; }
      lista.push(t);
      colpi.delete(chiave); colpi.set(chiave, lista);                // in fondo: le chiavi ferme da più tempo escono prima
      if (colpi.size > maxChiavi) colpi.delete(colpi.keys().next().value);
      return true;
    },
  };
}

/** Limitatore sopra un binding Rate Limiting dei Workers. */
export function limitatoreWorkers(binding){
  return { async prova(chiave){ const { success } = await binding.limit({ key: chiave }); return !!success; } };
}

/** I due limitatori di un ambiente: binding se ci sono, altrimenti memoria (condivisa nello stesso processo). */
const memoria = new Map();
export function limitatori(config, { adesso } = {}){
  const scegli = (nome, binding) => {
    if (binding?.limit) return limitatoreWorkers(binding);
    const k = `${nome}:${config.ambiente}`;
    if (adesso) return limitatoreInMemoria({ ...GRUPPI[nome], adesso });
    if (!memoria.has(k)) memoria.set(k, limitatoreInMemoria(GRUPPI[nome]));
    return memoria.get(k);
  };
  return { sensibile: scegli('sensibile', config.limiti.sensibile), api: scegli('api', config.limiti.api) };
}

/**
 * I limiti dei tavoli e degli schermi (services/signal/src/worker.js: POST /api/tavoli e /api/schermi nel gruppo
 * sensibile, GET /api/tavoli/CODICE e l'apertura dei WebSocket nel gruppo api). Gli stessi binding dell'API, con chiavi
 * proprie (`tavoli:<ip>`…), così aprire tavoli non consuma i tentativi di accesso. Senza binding: memoria per oggetto
 * env (nel Worker è lo stesso per tutto l'isolato; nelle prove ognuna ha la sua). Non legge la configurazione: chi
 * gioca da ospite non carica l'API.
 */
const perEnv = new WeakMap();
export function limitatoriDi(env = {}){
  if (!env || typeof env !== 'object') return limitatori({ ambiente: 'tavoli', limiti: {} }, { adesso: () => Date.now() });
  if (!perEnv.has(env)) perEnv.set(env, limitatori({ ambiente: 'tavoli', limiti: { sensibile: env.RL_SENSIBILE || null, api: env.RL_API || null } }, { adesso: () => Date.now() }));
  return perEnv.get(env);
}
