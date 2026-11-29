// Protocollo · messaggi della segnalazione (schermo e telefono ↔ servizio di abbinamento, WebSocket, JSON).
// docs/MULTISPORT_ARCHITECTURE.md §5. Il servizio non vede mai i campioni né i dati di gioco: solo abbinamento,
// inoltro di offerta/risposta/candidati ICE (`sig`) e stato dei posti. Modulo puro.

export const SIGNAL_VERSION = 1;
export const SEATS = Object.freeze(['p1', 'p2', 'p3', 'p4']);
export const ROLES = Object.freeze(['screen', 'ctl']);
export const MAX_SIGNAL_TEXT = 16384;            // caratteri: un'offerta SDP sta sotto i 10 kB
// battito del WebSocket: testo semplice (non JSON) perché il Durable Object possa rispondere senza svegliarsi
export const WS_PING = 'ping', WS_PONG = 'pong';
const B64U = /^[A-Za-z0-9_-]{22}$/;              // 16 byte casuali in base64url (128 bit)
export const isRoomId = s => typeof s === 'string' && B64U.test(s);
export const isToken = s => typeof s === 'string' && B64U.test(s);

/** 16 byte casuali in base64url. `fill` riempie un Uint8Array (crypto.getRandomValues), iniettabile nelle prove. */
export function randomToken(fill = a => globalThis.crypto.getRandomValues(a)){
  const b = fill(new Uint8Array(16));
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Messaggi dal client al servizio, con il ruolo che li può mandare.
const CLIENT = Object.freeze({
  host: 'screen',     // { v, secret }: lo schermo apre (o riprende) la stanza
  newcode: 'screen',  // {}: codice monouso nuovo (per un altro telefono o dopo la scadenza)
  close: 'screen',    // {}: chiude la stanza
  join: 'ctl',        // { v, k } con il codice del QR, oppure { v, r } con la chiave di ripresa
  leave: 'ctl',       // {}: il telefono lascia il posto
  sig: 'any',         // { to, data }: offerta/risposta/candidato ICE da inoltrare (schermo → posto, telefono → schermo)
});

const plainObject = o => o != null && typeof o === 'object' && !Array.isArray(o);

/**
 * Legge un messaggio di un client. Restituisce { ok: true, msg } oppure { ok: false, why }.
 * `why`: 'grande', 'json', 'tipo', 'ruolo', 'versione', 'campi'.
 */
export function parseClientMessage(text, role){
  if (typeof text !== 'string' || text.length > MAX_SIGNAL_TEXT) return { ok: false, why: 'grande' };
  let m;
  try { m = JSON.parse(text); } catch { return { ok: false, why: 'json' }; }
  if (!plainObject(m) || typeof m.t !== 'string' || !(m.t in CLIENT)) return { ok: false, why: 'tipo' };
  const from = CLIENT[m.t];
  if (from !== 'any' && from !== role) return { ok: false, why: 'ruolo' };
  if ((m.t === 'host' || m.t === 'join') && m.v !== SIGNAL_VERSION) return { ok: false, why: 'versione' };
  switch (m.t){
    case 'host': return isToken(m.secret) ? { ok: true, msg: { t: 'host', v: m.v, secret: m.secret } } : { ok: false, why: 'campi' };
    case 'join': {
      const byCode = isToken(m.k), byKey = isToken(m.r);
      if (byCode === byKey) return { ok: false, why: 'campi' };            // esattamente uno dei due
      return { ok: true, msg: byCode ? { t: 'join', v: m.v, k: m.k } : { t: 'join', v: m.v, r: m.r } };
    }
    case 'sig': {
      if (!plainObject(m.data)) return { ok: false, why: 'campi' };
      if (role === 'screen' && !SEATS.includes(m.to)) return { ok: false, why: 'campi' };
      return { ok: true, msg: { t: 'sig', to: role === 'screen' ? m.to : 'screen', data: m.data } };
    }
    default: return { ok: true, msg: { t: m.t } };
  }
}

// Messaggi dal servizio ai client (costruttori: un solo posto dove sono definiti i campi).
export const S = Object.freeze({
  // ttl: millisecondi di validità del codice (relativo: lo schermo non si fida del proprio orologio); seats: [{ seat, live }]
  hosted: ({ k, exp, ttl, seats }) => ({ t: 'hosted', v: SIGNAL_VERSION, k, exp, ttl, seats }),
  code: ({ k, exp, ttl }) => ({ t: 'code', k, exp, ttl }),
  joined: ({ seat, r, resumed }) => ({ t: 'joined', v: SIGNAL_VERSION, seat, r, resumed: !!resumed }),
  peer: ({ seat, ev }) => ({ t: 'peer', seat, ev }),          // ev: 'join' | 'resume' | 'away' | 'leave' | 'back' (schermo)
  sig: ({ from, data }) => ({ t: 'sig', from, data }),
  err: ({ why }) => ({ t: 'err', why }),                      // why: vedi ERR
  closed: () => ({ t: 'closed' }),
  replaced: () => ({ t: 'replaced' }),
});
// Motivi d'errore con il testo per chi gioca (italiano, ≤ 80 caratteri).
export const ERR = Object.freeze({
  versione: 'Pagina non aggiornata: ricaricala.',
  campi: 'Messaggio non valido.',
  tipo: 'Messaggio non valido.',
  ruolo: 'Messaggio non valido.',
  json: 'Messaggio non valido.',
  grande: 'Messaggio troppo grande.',
  noroom: 'Stanza non trovata: inquadra di nuovo il QR sullo schermo.',
  taken: 'Questa stanza è già aperta su un altro schermo.',
  codice: 'Codice scaduto o già usato: inquadra il QR nuovo sullo schermo.',
  chiave: 'Sessione scaduta: inquadra di nuovo il QR sullo schermo.',
  pieno: 'Tutti i posti sono occupati: riprova tra un minuto.',
  troppi: 'Troppi collegamenti a questa stanza.',
  origine: 'Collegamento non ammesso da questa pagina.',
  lento: 'Troppi tentativi: aspetta un minuto e riprova.',
  stato: 'Operazione non ammessa in questo momento.',
});
