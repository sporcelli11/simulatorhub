// Leghe tra amici · le richieste HTTP di una lega, indipendenti da dove gira: Durable Object «Lega» online
// (durable.js) e server di sviluppo (services/signal/src/dev-server.js). La logica delle regole è in
// packages/leghe/src/privata.js.
//
// Da fuori (Worker: POST /api/leghe e POST /api/leghe/<CODICE>), sempre con la chiave del dispositivo nel corpo:
//   crea   { key, nome, nomeLega, giochi, durata, inizio, fine, formula, formato }   → 201 { code, lega }
//          durata 'calendario' con inizio e fine (istanti in millisecondi, scelti nel modulo all'ora di chi crea),
//          oppure 'sempre' con inizio; le durate di prima ('serata', 's1', 's2', 's4') per le pagine vecchie
//   azione { key, azione: 'vedi' | 'entra' | 'esci' | 'togli' | 'riammetti' | 'passa' | 'iscrizioni' | 'annulla' |
//            'prepara' | 'riparti' | 'elimina', ... }                   → 200 { lega }
//          prepara: calendario degli scontri diretti o tabellone dell'eliminazione; riparti: { inizio, fine } facoltativi
// Solo dal server del tavolo (mai inoltrate dal Worker):
//   info      { keyHash }  → 200 { code, nome, giochi, stato } se è un membro, altrimenti 404
//   risultato { rapporto } → 200 esito di registra(). Anche «Interrompi» a metà partita: rapporto.interrotta =
//             { keyHash } di chi l'ha interrotta, senza result → { contata: false, perche: 'interrotta' } e una
//             riga nello storico della lega (backlog 31)

import { hashKey } from '../../table/src/table.js';
import { creaLega, entra, esci, togli, riammetti, passa, iscrizioni, annulla, nuovaEdizione, prepara, registra, vista, perTavolo, socio,
  aggiorna, LegaError } from '../../../packages/leghe/src/privata.js';

export const CORPO_MAX = 4096;

/**
 * L'interruttore per il futuro (docs/DECISIONI.md G13, «ad oggi non serve l'account per creare la lega ma in futuro
 * sì»): con true crea() vuole un account verificato (opzioni.account, che passerà il Worker quando la piattaforma con
 * l'account facoltativo sarà unita); entrare con il codice resta per tutti, anche da ospiti. Oggi è spento: si crea
 * con il solo nome, come prima. Prova in test/leghe/calendario.test.mjs.
 */
export const CREA_SOLO_CON_ACCOUNT = false;

const chiaveValida = (k) => typeof k === 'string' && k.length >= 16 && k.length <= 128;
const sbaglio = (status, error, msg) => ({ status, data: { error, msg } });

/** Un istante dal corpo: un numero; undefined se manca; NaN se c'è ma non è un numero (una stringa, un oggetto), così
 *  privata.js risponde «Scegli giorno e ora…» invece di fare una lega di durata diversa. */
const istante = (x) => (x == null ? undefined : typeof x === 'number' ? x : NaN);

/** Crea la lega con il codice dato. Restituisce { status, data, lega }. opzioni: { soloConAccount, account } (vedi
 *  CREA_SOLO_CON_ACCOUNT). */
export async function crea(code, body, now = Date.now(), { soloConAccount = CREA_SOLO_CON_ACCOUNT, account = null } = {}){
  if (!body || !chiaveValida(body.key)) return sbaglio(400, 'chiave', 'Chiave non valida.');
  if (soloConAccount && !account) return sbaglio(403, 'account', 'Per creare una lega devi avere un account. Per unirti a una lega, invece, ti basta il codice.');
  try {
    const keyHash = await hashKey(body.key);
    const lega = creaLega({ code, nome: body.nomeLega, giochi: body.giochi, durata: body.durata ?? undefined, inizio: istante(body.inizio), fine: istante(body.fine),
      formula: body.formula ?? undefined, formato: body.formato ?? undefined, adminHash: keyHash, adminNome: body.nome, now });
    return { status: 201, data: { code, lega: vista(lega, keyHash, now) }, lega };
  } catch (e){
    if (e instanceof LegaError) return sbaglio(400, e.code, e.message);
    throw e;
  }
}

const AZIONI = {
  vedi: () => false,
  entra: (l, h, b, now) => { entra(l, { keyHash: h, nome: b.nome, now }); return true; },
  esci: (l, h, b, now) => { esci(l, { keyHash: h, now }); return true; },
  togli: (l, h, b, now) => { togli(l, { keyHash: h, id: String(b.id), now }); return true; },
  riammetti: (l, h, b, now) => { riammetti(l, { keyHash: h, id: String(b.id), now }); return true; },
  passa: (l, h, b, now) => { passa(l, { keyHash: h, id: String(b.id), now }); return true; },
  iscrizioni: (l, h, b, now) => { iscrizioni(l, { keyHash: h, aperte: !!b.aperte, now }); return true; },
  annulla: (l, h, b, now) => { annulla(l, { keyHash: h, partita: String(b.partita), now }); return true; },
  prepara: (l, h, b, now) => { prepara(l, { keyHash: h, now }); return true; },
  riparti: (l, h, b, now) => { nuovaEdizione(l, { keyHash: h, inizio: istante(b.inizio), fine: istante(b.fine), now }); return true; },
};

/**
 * Un'azione su una lega che esiste. Restituisce { status, data, changed, cancella }.
 * elimina: chi organizza cancella la lega e tutti i suoi dati (cancella: true).
 */
export async function azione(lega, body, now = Date.now()){
  if (!body || !chiaveValida(body.key)) return sbaglio(400, 'chiave', 'Chiave non valida.');
  const keyHash = await hashKey(body.key);
  const prima = aggiorna(lega, now);
  if (body.azione === 'elimina'){
    const io = socio(lega, keyHash);
    if (!io || lega.admin !== io.id) return sbaglio(403, 'admin', 'Lo può fare solo chi organizza la lega.');
    return { status: 200, data: { eliminata: true }, changed: true, cancella: true };
  }
  const fn = typeof body.azione === 'string' && Object.hasOwn(AZIONI, body.azione) ? AZIONI[body.azione] : null;   // non toString, __proto__…
  if (!fn) return sbaglio(400, 'azione', 'Azione sconosciuta.');
  try {
    const changed = fn(lega, keyHash, body, now) || prima;
    return { status: 200, data: { lega: vista(lega, keyHash, now) }, changed };
  } catch (e){
    if (e instanceof LegaError) return { ...sbaglio(e.code === 'admin' ? 403 : 400, e.code, e.message), changed: prima };
    throw e;
  }
}

/** Il tavolo chiede se chi lo tiene è nella lega, quali giochi contano, quando comincia e finisce, che formato ha. */
export function info(lega, body, now = Date.now()){
  aggiorna(lega, now);
  if (!body || typeof body.keyHash !== 'string' || !socio(lega, body.keyHash)) return { status: 404, data: { error: 'membro' } };
  return { status: 200, data: perTavolo(lega) };
}

/** Il tavolo registra una partita finita, o interrotta dal capotavola (registra() la scrive nello storico). */
export function risultato(lega, body, now = Date.now()){
  try { return { status: 200, data: registra(lega, body, now), changed: true }; }
  catch (e){ if (e instanceof LegaError) return { status: 400, data: { error: e.code, msg: e.message } }; throw e; }
}

/** Legge il corpo JSON di una richiesta, con un limite di grandezza. null se non va. */
export async function corpo(request){
  const text = await request.text().catch(() => '');
  if (!text || text.length > CORPO_MAX) return null;
  try { const b = JSON.parse(text); return b && typeof b === 'object' ? b : null; } catch { return null; }
}

/** Per il tavolo: come chiedere a una lega (online il Durable Object, in sviluppo la mappa in memoria). */
export function legheDa(env){
  if (!env?.LEGHE) return null;
  const stub = (code) => env.LEGHE.get(env.LEGHE.idFromName(code));
  const post = (code, path, data) => stub(code).fetch(new Request(`https://lega/interno/${path}`, { method: 'POST', body: JSON.stringify(data), headers: { 'content-type': 'application/json' } }));
  return {
    async info(code, keyHash){ const r = await post(code, 'info', { keyHash }); return r.ok ? r.json() : null; },
    async registra(code, rapporto){ const r = await post(code, 'risultato', rapporto); if (!r.ok) throw new Error(`lega ${code}: ${r.status}`); return r.json(); },
  };
}
