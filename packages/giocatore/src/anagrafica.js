// I dati della registrazione (G27, docs/DECISIONI.md, richiesta di Sergio del 18/12/2026): nome, cognome, data di
// nascita, sesso (dal 19/12/2026: maschio, femmina o «preferisco non dichiararlo»), nazionalità, città, email e password. Le stesse regole valgono nel modulo del telefono (apps/hub/src/conto.js,
// per dire subito che cosa non va) e nel server (services/api/src/rotte-auth.js e rotte-io.js, che decide): un posto
// solo, così le due parti non si contraddicono.
//
// Perché ogni dato (07-dati-personali.md §1, minimizzazione): la data di nascita serve a controllare i 14 anni (G10:
// sotto i 14 anni si gioca da ospite, senza account); nome e cognome per riconoscere il titolare dell'account quando
// scrive (diritti sui dati, recupero); nazionalità e città per le classifiche per Paese e per città e per i numeri
// complessivi di chi gioca, mai mostrati con il nome; il sesso solo per i numeri complessivi di chi gioca, e si può non
// dichiararlo. Nessuno di questi dati va al tavolo o agli altri giocatori: al
// tavolo vanno solo il nome al tavolo e l'animale (profiles).

/** Si crea un account solo dai 14 anni (G10; art. 2-quinquies del Codice privacy). */
export const ETA_MINIMA = 14;
/** La password più corta e più lunga (OWASP ASVS 5.0, 6.2.1 e 6.2.9: almeno 8 caratteri, fino a 64 e oltre), senza
 *  regole di composizione; quelle già uscite in violazioni note si rifiutano (Have I Been Pwned, password.js). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const NOME_MAX = 50;
export const CITTA_MAX = 80;
export const EMAIL_MAX = 254;
/** Il sesso (Sergio, 19/12/2026): le tre risposte, con il valore che si salva e la parola del modulo. */
export const SESSI = Object.freeze([['maschio', 'Maschio'], ['femmina', 'Femmina'], ['non_dichiarato', 'Preferisco non dichiararlo']]);
const SESSI_SET = new Set(SESSI.map(([v]) => v));
export const sessoValido = (v) => SESSI_SET.has(String(v || ''));

/** I Paesi (ISO 3166-1 alfa-2, i 249 codici assegnati più XK, Kosovo). Il nome in italiano lo dà il browser
 *  (Intl.DisplayNames): qui solo i codici, che sono quello che si salva. */
export const PAESI = Object.freeze(`AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS
  BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM
  FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP
  KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV
  MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD
  SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC
  VE VG VI VN VU WF WS XK YE YT ZA ZM ZW`.split(/\s+/));
const PAESI_SET = new Set(PAESI);
export const paeseValido = (codice) => PAESI_SET.has(String(codice || ''));

const NOME_RE = new RegExp(`^[\\p{L}\\p{M}][\\p{L}\\p{M}' .’-]{0,${NOME_MAX - 1}}$`, 'u');
const CITTA_RE = new RegExp(`^[\\p{L}\\p{M}0-9][\\p{L}\\p{M}0-9' .,’()/-]{0,${CITTA_MAX - 1}}$`, 'u');
export const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const DATA_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Spazi in fila diventano uno, niente spazi ai lati. */
export const pulisci = (x) => String(x ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

/** Oggi a Roma come «AAAA-MM-GG» (l'età si conta sul giorno italiano, come la sfida del giorno). */
export function oggiRoma(adesso = new Date()){
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(adesso).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/** Una data «AAAA-MM-GG» che esiste davvero (niente 31 febbraio). → [anno, mese, giorno] oppure null */
export function leggiData(testo){
  const m = DATA_RE.exec(String(testo || ''));
  if (!m) return null;
  const [a, me, g] = m.slice(1).map(Number);
  const d = new Date(Date.UTC(a, me - 1, g));
  return d.getUTCFullYear() === a && d.getUTCMonth() === me - 1 && d.getUTCDate() === g ? [a, me, g] : null;
}

/** Gli anni compiuti il giorno «oggi» (AAAA-MM-GG). */
export function etaIl(nascita, oggi = oggiRoma()){
  const n = leggiData(nascita), o = leggiData(oggi);
  if (!n || !o) return NaN;
  return o[0] - n[0] - (o[1] < n[1] || (o[1] === n[1] && o[2] < n[2]) ? 1 : 0);
}

/** La data più recente per chi compie 14 anni oggi (per il max del calendario). */
export function nascitaMassima(oggi = oggiRoma()){
  const [a, m, g] = leggiData(oggi);
  // il 29 febbraio di chi compie gli anni in un anno non bisestile: il calendario si ferma al 28
  const ultimo = new Date(Date.UTC(a - ETA_MINIMA, m, 0)).getUTCDate();
  return `${a - ETA_MINIMA}-${String(m).padStart(2, '0')}-${String(Math.min(g, ultimo)).padStart(2, '0')}`;
}
export const NASCITA_MINIMA = '1900-01-01';

/**
 * Controlla un campo. → il messaggio da mostrare sotto il campo, oppure '' se va bene.
 * Le parole sono quelle del modulo: si leggono sotto il campo sbagliato.
 */
export function erroreCampo(campo, valore, { oggi = oggiRoma() } = {}){
  const v = campo === 'password' || campo === 'conferma' ? String(valore ?? '') : pulisci(valore);
  switch (campo){
    case 'nome': return !v ? 'Scrivi il nome.' : NOME_RE.test(v) ? '' : `Il nome può avere al massimo ${NOME_MAX} caratteri: lettere, spazi, apostrofo o trattino.`;
    case 'cognome': return !v ? 'Scrivi il cognome.' : NOME_RE.test(v) ? '' : `Il cognome può avere al massimo ${NOME_MAX} caratteri: lettere, spazi, apostrofo o trattino.`;
    case 'nascita': {
      if (!v) return 'Scegli la data di nascita.';
      if (!leggiData(v) || v < NASCITA_MINIMA || v > oggi) return 'Questa data non è valida: controlla giorno, mese e anno.';
      return etaIl(v, oggi) < ETA_MINIMA ? `Per creare un account devi avere almeno ${ETA_MINIMA} anni. Puoi giocare lo stesso come ospite.` : '';
    }
    case 'sesso': return sessoValido(v) ? '' : 'Scegli una delle tre risposte.';
    case 'nazionalita': return paeseValido(v) ? '' : 'Scegli la nazionalità.';
    case 'citta': return !v ? 'Scrivi la città.' : CITTA_RE.test(v) ? '' : `La città può avere al massimo ${CITTA_MAX} caratteri.`;
    case 'email': return !v ? 'Scrivi l’email.' : v.length <= EMAIL_MAX && EMAIL_RE.test(v) ? '' : 'Scrivi un indirizzo email completo, come nome@esempio.it.';
    case 'password': return !v ? 'Scrivi la password.' : v.length < PASSWORD_MIN ? `La password deve avere almeno ${PASSWORD_MIN} caratteri.` : v.length > PASSWORD_MAX ? `La password può avere al massimo ${PASSWORD_MAX} caratteri.` : '';
    default: return '';
  }
}

/** I dati personali di un account, ripuliti (quelli che il server salva). */
export const CAMPI_ANAGRAFICA = Object.freeze(['nome', 'cognome', 'nascita', 'sesso', 'nazionalita', 'citta']);
export function anagraficaPulita(x = {}){
  return { nome: pulisci(x.nome), cognome: pulisci(x.cognome), nascita: pulisci(x.nascita), sesso: pulisci(x.sesso).toLowerCase(), nazionalita: pulisci(x.nazionalita).toUpperCase(), citta: pulisci(x.citta) };
}
/** Tutti gli errori dei dati personali. → { campo: messaggio } (vuoto se va tutto bene) */
export function erroriAnagrafica(x, opzioni){
  const a = anagraficaPulita(x), e = {};
  for (const c of CAMPI_ANAGRAFICA){ const m = erroreCampo(c, a[c], opzioni); if (m) e[c] = m; }
  return e;
}
