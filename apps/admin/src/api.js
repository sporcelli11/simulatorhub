// Chiamate all'API della console. Ogni richiesta che cambia qualcosa porta «x-desco-admin: 1» (il server la vuole).
// Se il server chiede una conferma con la passkey («riverifica») la si fa e si riprova una volta.
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';

export class ErroreConsole extends Error {
  constructor(status, corpo){ super(corpo?.messaggio || 'Qualcosa è andato storto. Riprova.'); this.status = status; this.codice = corpo?.errore; this.rif = corpo?.rif; }
}

let quandoEsce = () => {};
/** Chi chiamare quando il server dice che la sessione non vale più. */
export const suUscita = (f) => { quandoEsce = f; };

async function chiama(percorso, { metodo = 'GET', corpo } = {}){
  const h = { accept: 'application/json' };
  if (metodo !== 'GET') h['x-desco-admin'] = '1';
  if (corpo !== undefined) h['content-type'] = 'application/json';
  const r = await fetch(percorso, { method: metodo, headers: h, body: corpo === undefined ? undefined : JSON.stringify(corpo), credentials: 'same-origin', cache: 'no-store' });
  if ((r.headers.get('content-type') || '').startsWith('text/csv')) return r;
  const dati = await r.json().catch(() => null);
  if (!r.ok) throw new ErroreConsole(r.status, dati);
  return dati;
}

/** Come chiama, ma con la conferma della passkey se serve (operazioni irreversibili). */
export async function api(percorso, opzioni = {}){
  try { return await chiama(percorso, opzioni); }
  catch (e){
    if (e.status === 401 && !percorso.startsWith('/api/admin/accesso') && !percorso.startsWith('/api/admin/attivazione')) quandoEsce();
    if (e.codice !== 'riverifica') throw e;
    await confermaConPasskey();
    return chiama(percorso, opzioni);
  }
}

export async function confermaConPasskey(){
  const o = await chiama('/api/admin/conferma/opzioni', { metodo: 'POST', corpo: {} });
  const risposta = await startAuthentication({ optionsJSON: o.opzioni });
  await chiama('/api/admin/conferma', { metodo: 'POST', corpo: { id: o.id, risposta } });
}

export async function entra(){
  const o = await chiama('/api/admin/accesso/opzioni', { metodo: 'POST', corpo: {} });
  const risposta = await startAuthentication({ optionsJSON: o.opzioni });
  return chiama('/api/admin/accesso', { metodo: 'POST', corpo: { id: o.id, risposta } });
}

export async function attiva({ chiave, nome, nomePasskey }){
  const o = await chiama('/api/admin/attivazione/opzioni', { metodo: 'POST', corpo: { chiave, nome } });
  const risposta = await startRegistration({ optionsJSON: o.opzioni });
  return chiama('/api/admin/attivazione', { metodo: 'POST', corpo: { id: o.id, risposta, nomePasskey } });
}

export async function aggiungiPasskey(nomePasskey){
  const o = await api('/api/admin/passkey/opzioni', { metodo: 'POST', corpo: {} });
  const risposta = await startRegistration({ optionsJSON: o.opzioni });
  return api('/api/admin/passkey', { metodo: 'POST', corpo: { id: o.id, risposta, nomePasskey } });
}

/** Scarica un CSV dall'API (il server lo genera; qui solo il salvataggio del file). */
export async function scarica(percorso, nome){
  const r = await fetch(percorso, { credentials: 'same-origin', cache: 'no-store' });
  if (!r.ok) throw new ErroreConsole(r.status, await r.json().catch(() => null));
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement('a');
  a.href = url; a.download = nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Messaggio leggibile per un errore della passkey o del server. */
export function testoErrore(e){
  if (e?.name === 'NotAllowedError') return 'Passkey annullata o tempo scaduto.';
  if (e?.name === 'InvalidStateError') return 'Questa passkey c’è già.';
  if (e instanceof ErroreConsole) return e.rif ? `${e.message} (rif. ${e.rif})` : e.message;
  return 'Qualcosa è andato storto. Riprova.';
}
