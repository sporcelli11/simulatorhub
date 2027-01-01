// Tavolo · logica di un tavolo di gioco, pura e indipendente da dove gira: Durable Object online, server di
// sviluppo, oppure dentro il browser per chi gioca da solo. Il tavolo detiene lo stato autorevole della partita:
// ogni collegamento riceve soltanto la propria vista (il telefono le sue carte, la TV il tavolo comune).
//
// Collegamenti: att = { role: 'tv' } oppure { role: 'p', id } dopo il saluto.
// Messaggi dal dispositivo: ciao { name, key, animale?, colore?, lingua? } · rinomina { id, name } · togli { id } (il capotavola,
//   nel salotto) · reazione { r } · reazioni { si } (il capotavola le accende o le spegne) · gioco { game, options } · bot { level } · via-bot { id } ·
//   livello { id, level } (il livello di un computer seduto, nel salotto) ·
//   via · mossa { action } · ancora · salotto · esci · lascia (esce davvero dalla partita in corso) · lega { code } (code null: il tavolo non gioca più per la lega) ·
//   coppie { coppie: [[id, id], [id, id]] } · conferma-posto { id, si } · ritmo { ritmo: 'normale' | 'calmo' } · continua {} (con «calmo», dopo una presa); da un
//   passo { passo } (secondi tra due numeri della Tombola) · pausa { si } · audio { audio } · prova-voce {} (voce narrante) ·
//   sostituto { si } (computer al posto di chi manca) · tempo { tempo: 0 | 30 | 60 } (secondi per mossa) · da un
//   telefono che non è al tavolo, durante la partita: posto { id, key, name } (chiede il posto scollegato id) · codice
//   { codice, key } (il codice del posto) · collega-tv { schermo } (il capotavola abbina la TV con il suo codice di 4 lettere)
// Fuori dal WebSocket: la pagina che si chiude e chi esce dall'account (uscita, liberaPosti).
// Risposta: handle() → { ok, error?, changed } ; poi chi ospita manda a ogni collegamento stateFor(table, att).
// Chi ospita sa chi è collegato (online: insieme degli id dei giocatori) e lo passa a handle e stateFor; quando i
// collegamenti cambiano chiama presence(), e punta la sveglia su wakeAt() (mossa del computer, capotavola assente).
//
// Account (facoltativi): chi ospita mette in att.utente l'id dell'utente che ha aperto il collegamento e in
// att.sessione l'impronta della sua sessione, letti dal server (mai dal client). Al via la partita riceve un id casuale
// e si fissa chi siede a ogni posto (table.posti); a fine partita, se fra i posti c'è almeno un utente, la partita va
// in coda (table.daScrivere) e chi ospita la scrive nel database (services/api/src/partite.js), che la conta per
// l'utente solo se quella sessione è ancora aperta. Id e impronte non escono mai nelle viste (stateFor).
//
// Il capotavola è il primo giocatore vero arrivato, finché non esce o non resta scollegato più di
// TABLE_LIMITS.capoAwayMs: allora il ruolo passa al primo giocatore vero collegato, e resta a lui (se esce, subito).
// Le mosse «di servizio» (avanti: ridare le carte; chiudi: chiudere la partita) che le regole danno a più posti le fa
// uno solo, come al tavolo vero dove le carte le dà uno: il capotavola se è collegato, altrimenti il primo giocatore
// vero collegato. Se le regole le danno a un posto solo (il banco del Sette e mezzo), restano a quel posto.
//
// Account e tavoli (G26, docs/piattaforma/10-account-e-tavoli.md): chi ospita può creare il tavolo con un proprietario
// (table.proprietario, l'id dell'utente che l'ha aperto, letto dal server) e «da solo» (table.solo: aperto da un ospite
// quando per i tavoli con gli amici serve l'account). Il proprietario non esce mai nelle viste. Quando il suo telefono
// si presenta (ciao) torna capotavola; se manca, il passaggio dopo capoAwayMs resta come prima. Lo stesso account su
// un altro dispositivo riprende il suo posto se quello di prima non è collegato (mai per gli ospiti: att.utente lo mette
// solo il server). Al tavolo da solo il server non fa sedere una seconda persona; computer e TV sì.
// Collegare la TV (§5): il capotavola manda collega-tv { schermo } con il codice che la TV mostra; chi ospita passa
// schermi = { collega(codice, tavolo) } → 'fatto' | 'non-trovato' | 'nessuna-tv' (online il Durable Object «Schermo»,
// services/table/src/schermo.js; in sviluppo la mappa in memoria). Dopo TABLE_LIMITS.collegaTentativi codici sbagliati il
// tavolo non ne prova altri: la TV si collega con il codice del tavolo.
//
// Leghe tra amici (docs/gaming-hub/leghe/01-progetto.md §4): il capotavola che è in una lega può far giocare il tavolo
// per quella lega. Chi ospita passa leghe = { info(code, keyHash), registra(code, rapporto) } (online i Durable Object
// «Lega», in sviluppo la mappa in memoria; nel gioco in solitaria nel browser non c'è: le leghe non si usano). A fine
// partita il tavolo mette il rapporto (con le impronte delle chiavi, che non escono mai dal server) in table.uscita;
// chi ospita lo consegna con consegnaLeghe() e il tavolo mostra l'esito (table.esitoLega). «Interrompi» a metà di una
// partita di lega manda un rapporto «interrotta» con chi l'ha interrotta: la partita non conta, ma la lega lo scrive
// nel suo storico (backlog 31, 01-voce-degli-utenti.md P22, P11).
//
// Coppie al tavolo (backlog 3, 01-voce-degli-utenti.md P23): nei giochi a coppie in quattro (le regole danno due
// squadre di due posti, view.teams: Briscola, Scopa, Tressette e Burraco in quattro, Scopone) le persone giocano
// insieme prima dei computer, in ordine d'arrivo, a due a due: due amici e due computer sono compagni contro i
// computer. Il capotavola cambia le coppie con «coppie»; al «Via!» i posti seguono le squadre delle regole e le coppie
// restano dopo «Ancora» (il giro del mazzo sposta di un posto, e i compagni restano di fronte). Le regole non cambiano:
// cambia solo chi siede dove.
// Riprendi il tuo posto (backlog 11, P10): durante la partita un telefono nuovo può chiedere un posto di una persona
// scollegata («Eri seduto qui?»): il capotavola conferma e la chiave del posto passa al telefono nuovo. Oppure il
// codice del posto (4 cifre a caso, uno per posto, nuovo a ogni partita e dopo ogni passaggio): sta solo nella vista di
// chi siede a quel posto e apre il posto solo mentre è scollegato; dopo TABLE_LIMITS.codiceTentativi codici sbagliati
// in una partita resta solo la conferma del capotavola. Le richieste cadono quando il telefono di prima torna (ciao),
// quando il capotavola risponde e a fine partita. Per la lega il posto resta di chi lo aveva al primo passaggio
// (legaHash): la persona è la stessa, ha solo cambiato telefono.
// Computer al posto di chi manca (G13, voce 6 passo 2): un'opzione del tavolo (table.sostituto), spenta se il
// capotavola non la accende prima della partita («Se qualcuno si scollega: Aspettiamo / Gioca il computer dopo 1
// minuto»; solo nei giochi con il computer). Accesa, una persona seduta e scollegata da più di TABLE_LIMITS.sostitutoMs gioca i suoi turni con il
// computer di livello normale (table.sostituiti), purché al tavolo resti collegata almeno una persona; appena torna riprende il posto e la mossa del computer già in
// programma non parte. presence() tiene da quando ognuno è scollegato (table.assenti); nella lega il rapporto segna il
// posto sostituito (sostituito: true). Il posto resta della persona: la chiave, il codice del posto e «Eri seduto
// qui?» non cambiano.
// Mazzo sigillato (G13, «proposta A»; il procedimento è in packages/engine/src/sigillo.js): al «Via!» (e ad «Ancora»)
// il tavolo estrae il numero di partenza e manda a tutti la sua impronta (table.mescola); ogni telefono seduto e
// collegato risponde con «numero» { impronta, numero } entro TABLE_LIMITS.numeriMs. Appena hanno risposto tutti (o alla
// sveglia, passata l'attesa) parte la partita, con il seme fatto dal numero di partenza e dai numeri arrivati
// (table.sigillo). Durante l'attesa un cambio al tavolo (gioco, computer, regole, coppie, chi esce) annulla il via; chi
// arriva aspetta come a partita iniziata. Il numero di partenza e i numeri non escono mai durante la partita: stateFor
// li manda solo a partita finita, nella prova (out.prova), con le regole e le mosse.
import { isCodiceLega } from '../../../packages/leghe/src/privata.js';
import { createMatch, resolveOptions, seatsAllowed, seatsMessage, RuleError } from '../../../packages/engine/src/match.js';
import { newSeed } from '../../../packages/engine/src/rng.js';
import { impronta, semePartita, isNumero } from '../../../packages/engine/src/sigillo.js';
import { hashOspite, giornoDi, giocoSfida, semeSfida, LIVELLO_SFIDA } from '../../../packages/giocatore/src/sfida.js';
import { TOVAGLIE, tovagliaDisponibile, tovagliaDelTavolo } from '../../../packages/giocatore/src/tovaglie.js';
import { animaleValido, coloreValido, coloreLibero } from '../../../packages/giocatore/src/avatar.js';
import { nomeOffensivo } from '../../../packages/giocatore/src/nomi.js';
import { audioDelTavolo, unisciAudio } from '../../../packages/narratore/src/impostazioni.js';
import { reazioneValida, REAZIONE_MS, REAZIONE_OGNI_MS } from '../../../packages/giocatore/src/reazioni.js';
import { siApre, nonSiApre, computerLiberi, postiLiberi, massimoPosti, animalePer, nomeAnimale, NOME_COMPUTER, TEMPO_APERTO, SEGNALAZIONI_VIA, TOLTI_MAX } from './aperti.js';

export const TABLE_LIMITS = Object.freeze({ members: 30, tvs: 4, nameMax: 16, idleTtlMs: 6 * 3600 * 1000, botDelayMs: 1100,
  botServiceDelayMs: 4000, capoAwayMs: 60 * 1000, codiceTentativi: 10, sostitutoMs: 60 * 1000,
  numeriMs: 1500, dopoPausaMs: 500, collegaTentativi: 10, attesaMs: 3 * 60 * 1000, attesaVistaMs: 60 * 1000,
  // nessun telefono collegato: ogni quanto riguarda un gioco con la mossa da sola, e quanto aspetta quando torna qualcuno
  nessunoMs: 10 * 60 * 1000, ripresaMs: 3000,
  // chi ha chiuso la pagina ha questo tempo per tornare (una ricarica, una chiusura per sbaglio), poi lascia il tavolo;
  // chi manca dal salotto senza averla chiusa (telefono in tasca, scheda tolta dal telefono) ne ha di più
  chiusaMs: 60 * 1000, fuoriMs: 10 * 60 * 1000,
  // un cambio del tempo tra i numeri non ne fa uscire uno di colpo; una prova della voce per volta
  ritoccoMs: 1000, provaVoceMs: 1500,
  // un tavolo dove nessuno gioca più si chiude da solo (Sergio, 30/12/2026; «chi non gioca più», più sotto)
  senzaNessunoMs: 5 * 60 * 1000, fermoMs: 10 * 60 * 1000, fermoLentoMs: 20 * 60 * 1000, avvisoMs: 2 * 60 * 1000, soloTvMs: 30 * 60 * 1000 });
/** L'attesa lunga (richiesta di Sergio del 20/12/2026: «dopo circa 3 minuti di assenza intervenga in autonomia»): nei
 *  giochi con il computer, anche senza tempo per mossa, se chi deve giocare non fa niente per TABLE_LIMITS.attesaMs il
 *  computer fa UNA mossa al suo posto, come con il tempo per mossa. Il conto alla rovescia si vede solo nell'ultimo
 *  minuto (attesaVistaMs, partita.js). Così una partita non resta mai ferma per sempre. */
/** Il ritmo del tavolo (01-voce-degli-utenti.md §6.1, voce 28; schema P12): lo sceglie il capotavola prima della
 *  partita e lo vedono tutti. Il numero moltiplica le attese del computer (qui) e, sui telefoni e sulla TV, le pause
 *  dei fotogrammi e il tempo in vista delle scene (apps/hub/src/coda.js, FATTORE_RITMO: la prova controlla che siano
 *  uguali). Nessun tempo per turno: le persone non hanno mai fretta. */
export const RITMI = Object.freeze({ normale: 1, calmo: 2 });
/** Il tempo per mossa (fase 10, gioco a distanza): secondi, 0 = senza fretta (di base: in casa nessuno ha fretta). Lo
 *  sceglie il capotavola prima della partita. Vale solo nei giochi con il computer e solo quando tocca a un posto
 *  preciso (non nelle fasi in cui giocano tutti insieme): scaduto il tempo il computer fa UNA mossa al posto di chi
 *  doveva giocare, che resta al suo posto e gioca il turno dopo. Con il ritmo «calmo» il tempo raddoppia. */
export const TEMPI_MOSSA = Object.freeze([0, 30, 60]);
/** Nei giochi in cui il capotavola sceglie ogni quanti secondi il tavolo fa la sua mossa (rules.passo: la Tombola), quei
 *  secondi sono quelli: il ritmo «calmo» lì non vale, altrimenti chi sceglie 10 secondi ne aspetterebbe 20. */
const fattoreDi = (t, games) => (games?.[t.game]?.rules.passo ? 1 : RITMI[t.ritmo] || 1);
/** I secondi scelti per questo gioco, o quelli di base (null: il gioco non ha un passo da scegliere). */
export function passoDi(t, games){
  const p = games?.[t.game]?.rules.passo;
  return p ? (passoValido(p, t.passo) ? t.passo : p.base) : null;
}
const passoValido = (p, x) => Number.isInteger(x) && x >= p.min && x <= p.max;
/** Un collegamento nuovo con questo ruolo si rifiuta? 'troppe-tv' (il tavolo è già su TABLE_LIMITS.tvs TV), 'troppi'
 *  (già members * 2 + tvs collegamenti) oppure null. ruoli: i ruoli dei collegamenti aperti, senza quelli di cui il nuovo
 *  prende il posto (schermoDi). Lo usano il Durable Object, il server di sviluppo e GET /api/tavoli/CODICE, che lo dice
 *  a net.js: la TV in più legge «Ci sono già 4 TV: spegnine una», non «Sei senza rete». */
export function rifiutaCollegamento(role, ruoli){
  if (role === 'tv' && ruoli.filter((r) => r === 'tv').length >= TABLE_LIMITS.tvs) return 'troppe-tv';
  if (ruoli.length >= TABLE_LIMITS.members * 2 + TABLE_LIMITS.tvs) return 'troppi';
  return null;
}
/** Il segno della pagina della TV (net.js: uno per pagina aperta, uguale a ogni nuovo tentativo). La stessa pagina che
 *  si ricollega prende il posto del suo collegamento di prima, che dopo un buco di rete il tavolo può credere ancora
 *  aperto: altrimenti quattro buchi di rete basterebbero a chiudere fuori la TV. */
export const schermoDi = (role, v) => (role === 'tv' && typeof v === 'string' && /^[0-9a-f]{8,32}$/.test(v) ? v : '');
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';          // senza I e O, facili da confondere sulla TV
export const CODE_LENGTH = 5;
export const isCode = (c) => typeof c === 'string' && c.length === CODE_LENGTH && [...c].every((x) => CODE_ALPHABET.includes(x));

export function newCode(randomInt = (n) => { const b = new Uint32Array(1); globalThis.crypto.getRandomValues(b); return b[0] % n; }, n = CODE_LENGTH){
  let out = '';
  for (let i = 0; i < n; i++) out += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return out;
}
/** Il codice di abbinamento della TV (G26, 10-account-e-tavoli.md §5): 4 lettere dello stesso alfabeto, valido
 *  SCHERMO_DURATA_MS. Diverso per lunghezza dal codice del tavolo, così non si confondono. */
export const SCHERMO_LENGTH = 4;
export const SCHERMO_DURATA_MS = 10 * 60 * 1000;
export const isCodiceSchermo = (c) => typeof c === 'string' && c.length === SCHERMO_LENGTH && [...c].every((x) => CODE_ALPHABET.includes(x));
export const nuovoCodiceSchermo = (randomInt) => newCode(randomInt, SCHERMO_LENGTH);

const sha256 = async (s) => Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), (x) => x.toString(16).padStart(2, '0')).join('');
export const hashKey = (key) => sha256(`tavolo:${key}`);
// il codice anonimo dell'ospite (G14): dal 19/12/2026 il tavolo non lo usa più (G28); resta per POST /api/io/ospite
export { hashOspite };

export function createTable(code, now = Date.now()){
  return { v: 1, code, phase: 'salotto', members: [], nextId: 1, game: null, options: {}, match: null, seats: [], botAt: null, played: 0,
    capo: null, away: null, createdAt: now, touchedAt: now, lega: null, uscita: [], esitoLega: null, ritmo: 'normale', tempo: 0 };
}

const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, TABLE_LIMITS.nameMax);
/**
 * Il nome come lo vede il tavolo: se un altro al tavolo (persona o computer) ha già lo stesso nome, senza badare alle
 * maiuscole («nonna» e «Nonna» sono lo stesso nome), il nuovo prende un numero, «Nonna 2», «Nonna 3», sempre nei
 * TABLE_LIMITS.nameMax caratteri (i nomi dei chip del telefono, «Nonna», «Zio», «Ospite», si scelgono in tanti).
 * me: chi cambia il proprio nome (non conta contro sé stesso).
 */
export function nomeLibero(table, name, me = null){
  const presi = new Set(table.members.filter((m) => m !== me).map((m) => m.name.toLowerCase()));
  if (!presi.has(name.toLowerCase())) return name;
  for (let n = 2; ; n++){
    const prova = `${name.slice(0, TABLE_LIMITS.nameMax - String(n).length - 1).trimEnd()} ${n}`;
    if (!presi.has(prova.toLowerCase())) return prova;
  }
}
const fail = (error, msg) => ({ ok: false, error, msg, changed: false });
const done = () => ({ ok: true, changed: true });
const humans = (t) => t.members.filter((m) => !m.bot);
// t.capo manca nei tavoli salvati prima del passaggio del ruolo, ed è vecchio se il capotavola è uscito: allora vale
// il primo giocatore vero, come sempre.
export const capoOf = (t) => humans(t).find((m) => m.id === t.capo) || humans(t)[0] || null;
/** Il posto del proprietario del tavolo (G26) che si presenta torna capotavola, se non lo è già un suo posto. */
function proprietarioTorna(t, me){
  if (!t.proprietario || me.utente !== t.proprietario || capoOf(t)?.utente === t.proprietario) return;
  t.capo = me.id; t.away = null;
}
/** Chi ha lasciato la partita («lascia») resta al suo posto come computer con il suo nome fino alla fine. Dalla
 *  partita dopo è un computer come gli altri, con un nome da computer: il capotavola lo può togliere. */
function sistemaLasciati(t){
  for (const m of t.members) if (m.via){
    delete m.via; delete m.exHash;
    m.name = nomeComputer(t, m);
  }
  t.lasciato = null;
}
// un posto passato al computer non è più di nessun collegamento
const memberOf = (t, att) => (att?.role === 'p' ? t.members.find((m) => m.id === att.id && !m.bot) : null);
const BOT_NAMES = ['Nonna Ada', 'Zio Pino', 'Lella', 'Tonino', 'Rosa', 'Gigi'];
/** Il nome di un computer. Al tavolo aperto a tutti «Computer»: tra sconosciuti «Lella» sembrerebbe una persona. */
const nomeComputer = (t, me = null) => (t.anonimo ? nomeLibero(t, NOME_COMPUTER, me) : BOT_NAMES.find((n) => nomeLibero(t, n, me) === n) || nomeLibero(t, NOME_COMPUTER, me));

// ---------- coppie (backlog 3) ----------
const SQUADRE = new Map();
/**
 * Le squadre posto per posto come le danno le regole (view.teams di una partita di prova), se il gioco con n giocatori
 * si gioca a coppie: due squadre di due posti. Briscola, Scopa, Tressette e Burraco in quattro e lo Scopone danno
 * [0, 1, 0, 1] (compagni di fronte). Altrimenti null. Le regole sono la sola fonte: qui non si sceglie niente.
 */
export function squadre(rules, n, options = undefined){
  // le scelte del tavolo contano: i Mimi in quattro sono due coppie, oppure «ognuno per sé»
  const k = `${rules.id}:${n}:${JSON.stringify(options || {})}`;
  if (!SQUADRE.has(k)){
    let t = null;
    try { if (n === 4 && seatsAllowed(rules, n)) t = createMatch(rules, { seats: n, ...(options ? { options } : {}) }).view(null).teams; } catch { t = null; }
    const ok = Array.isArray(t) && t.length === 4 && [0, 1].every((x) => t.filter((y) => y === x).length === 2);
    SQUADRE.set(k, ok ? Object.freeze(t.slice()) : null);
  }
  return SQUADRE.get(k);
}
/** Le coppie sono due coppie di due persone diverse, e sono proprio chi è al tavolo? */
const coppieValide = (cp, ids) => Array.isArray(cp) && cp.length === 2 && cp.every((p) => Array.isArray(p) && p.length === 2)
  && new Set(cp.flat()).size === ids.length && cp.flat().every((id) => ids.includes(id));
/**
 * Le coppie della prossima partita, [[id, id], [id, id]], oppure null se il gioco scelto non è a coppie con chi è al
 * tavolo. Quelle scelte dal capotavola (table.coppie) finché sono proprio chi è al tavolo; altrimenti le persone prima
 * dei computer, in ordine d'arrivo, a due a due: due amici e due computer giocano insieme contro i computer.
 */
export function coppieOf(table, games){
  const g = games?.[table.game];
  if (!g || !squadre(g.rules, table.members.length, table.options)) return null;
  const ids = table.members.map((m) => m.id);
  if (coppieValide(table.coppie, ids)) return table.coppie.map((p) => p.slice());
  const ordine = [...humans(table), ...table.members.filter((m) => m.bot)].map((m) => m.id);
  return [ordine.slice(0, 2), ordine.slice(2, 4)];
}

// ---------- riprendi il tuo posto (backlog 11) ----------
const randomInt = (n) => { const b = new Uint32Array(1); globalThis.crypto.getRandomValues(b); return b[0] % n; };
/** Un codice del posto nuovo: 4 cifre a caso dal generatore sicuro, diverso da quelli degli altri posti del tavolo. */
export function codicePosto(table, rnd = randomInt){
  const presi = new Set(table.members.map((m) => m.codice).filter(Boolean));
  for (;;){ const c = String(rnd(10000)).padStart(4, '0'); if (!presi.has(c)) return c; }
}
/** Un posto che si può riprendere: di una persona seduta alla partita in corso e scollegata. online: chi è collegato;
 *  senza (chi ospita non lo dice) nessun posto si può riprendere. */
const postoLibero = (t, m, online) => !!m && !m.bot && t.phase === 'partita' && t.seats.includes(m.id) && !!online && !online.has(m.id);
/** Il posto passa alla chiave nuova: la chiave di prima non lo apre più, il codice cambia, le richieste per il posto
 *  cadono. Per la lega il posto resta della chiave di prima (legaHash, tenuta al primo passaggio): chi gioca è la stessa
 *  persona su un altro telefono, e il risultato va a lei, non al telefono prestato. */
function passaPosto(t, m, keyHash){
  m.legaHash ||= m.keyHash;
  if (m.legaHash === keyHash) delete m.legaHash;   // il telefono di prima si riprende il suo posto
  m.keyHash = keyHash; delete m.codice; m.codice = codicePosto(t);
  t.richieste = (t.richieste || []).filter((r) => r.id !== m.id);
}
/** Chi è una persona per la lega: la chiave con cui sedeva prima di cambiare telefono (passaPosto), o la sua. */
const hashLega = (m) => m?.legaHash || m?.keyHash || null;

/**
 * Chi è collegato. Da chiamare quando i collegamenti cambiano (e alla sveglia di wakeAt): segna da quando il
 * capotavola è scollegato e, passati TABLE_LIMITS.capoAwayMs, dà il ruolo al primo giocatore vero collegato. Se non
 * c'è nessuno collegato aspetta: il ruolo passa appena qualcuno torna. Restituisce true se il capotavola è cambiato.
 */
export function presence(table, online, now = Date.now()){
  const sost = sostituzioni(table, online, now);
  segnaFuori(table, online, now);
  return capoPresente(table, online, now) || sost;
}

// ---------- chi se ne va dalla pagina (Sergio, 23/12/2026) ----------
// Il posto è della chiave del telefono, non della pagina né dell'account: senza un segno il tavolo non sa distinguere
// chi se n'è andato da chi ha il telefono in tasca. Il segno lo manda la pagina (POST /api/tavoli/CODICE/uscita):
// - quando: 'ora' (è uscito dall'account): il posto si lascia subito;
// - quando: 'chiusa' (la pagina si chiude o si ricarica, le due cose non si distinguono): dopo il tempo di partenze,
//   se nel frattempo il telefono non si è ripresentato (ciao).
// Un telefono bloccato o senza rete non manda niente: in partita resta seduto (dopo 3 minuti il computer fa la sua mossa),
// fuori dalla partita dopo TABLE_LIMITS.fuoriMs libera il posto, se al tavolo c'è un'altra persona; quando torna si
// risiede da solo con il saluto.
/** Fuori dalla partita: da quando ogni persona è scollegata (table.fuori: id → quando). */
function segnaFuori(table, online, now){
  const fuori = {};
  if (table.phase !== 'partita') for (const m of humans(table)) if (!online.has(m.id)) fuori[m.id] = table.fuori?.[m.id] ?? now;
  if (Object.keys(fuori).length) table.fuori = fuori; else delete table.fuori;
}
/** Chi deve lasciare il tavolo e quando: [[id, ora]]. Chi chiude la pagina ha 5 minuti (senzaNessunoMs, Sergio
 *  30/12/2026) se non fa aspettare nessuno: è da solo, oppure dopo un minuto il computer gioca al posto suo
 *  (sostituzioni). Fuori dalla partita, e nei giochi senza computer, gli altri aspettano un minuto (chiusaMs). */
function partenze(table){
  const persone = humans(table), x = [], chiusaMs = persone.length <= 1 || (table.phase === 'partita' && table.conComputer) ? TABLE_LIMITS.senzaNessunoMs : TABLE_LIMITS.chiusaMs;
  for (const m of persone){
    if (table.chiuse?.[m.id] != null) x.push([m.id, table.chiuse[m.id] + chiusaMs]);
    else if (table.phase !== 'partita' && table.fuori?.[m.id] != null && persone.length > 1) x.push([m.id, table.fuori[m.id] + TABLE_LIMITS.fuoriMs]);
  }
  return x;
}
/** Libera i posti di chi se n'è andato (alla sveglia, dopo tick e presence). → gli id di chi non è più al tavolo:
 *  chi ospita toglie l'id dai loro collegamenti, se ce ne sono. null se non è cambiato niente. */
export function liberaPosti(table, { games, online, now = Date.now() } = {}){
  const via = [];
  for (const [id, quando] of partenze(table)){
    if (quando > now) continue;
    if (table.chiuse) delete table.chiuse[id];
    const me = table.members.find((m) => m.id === id);
    // il segno della chiusura può arrivare dopo il ritorno, o da una di due schede: chi è collegato resta
    if (!me || online?.has(id)) continue;
    lasciaIlTavolo(table, me, { games, online, now });
    via.push(id);
  }
  return via.length ? via : null;
}
/** Il segno della pagina, da chi ospita: { key, quando: 'ora' | 'chiusa' }. → { ok, changed, id } (id: chi è uscito
 *  adesso). Una chiave che non è al tavolo non cambia niente. */
export async function uscita(table, msg, { games, online, now = Date.now() } = {}){
  if (!msg || typeof msg.key !== 'string' || msg.key.length < 16 || msg.key.length > 128 || !['ora', 'chiusa'].includes(msg.quando)) return fail('messaggio', 'Messaggio non valido.');
  const keyHash = await hashKey(msg.key), me = humans(table).find((m) => m.keyHash === keyHash);
  if (!me) return { ok: true, changed: false };
  if (msg.quando === 'chiusa'){ table.chiuse = { ...table.chiuse, [me.id]: now }; return { ok: true, changed: false, segnato: true }; }
  const id = me.id;
  lasciaIlTavolo(table, me, { games, online, now });
  return { ok: true, changed: true, id };
}
// ---------- chi non gioca più (Sergio, 30/12/2026) ----------
// Un tavolo si chiude da solo: dopo senzaNessunoMs (5 minuti) senza nessun telefono collegato, oppure se i telefoni ci
// sono ma nessuno fa niente da fermoMs (10 minuti; 20 nei giochi che vanno avanti da soli, dove si guarda più di quanto
// si tocca), con un avviso negli ultimi avvisoMs (2 minuti in più) e un pulsante per restare. Le mosse del computer e del
// tavolo non contano. Con la sola TV accesa che aspetta (prima o dopo una partita) o che mostra un gioco automatico:
// soloTvMs. Chi ospita dice chi c'è con segnaPresenti; il tavolo di casa e il giro di prova non lo fanno e non si
// chiudono mai.
// table.nessunoDa: da quando non c'è nessun telefono (null: c'è qualcuno; undefined: nessuno lo controlla);
// table.giocatoAt: l'ultima cosa fatta da una persona; table.tvVia: quando la TV se n'è andata.
/** telefoni: i collegamenti aperti dai telefoni, anche di chi sta scrivendo il nome; tvs: le TV collegate. */
export function segnaPresenti(table, { telefoni = 0, tvs = 0, now = Date.now() } = {}){
  // la prima volta su un tavolo nato prima di questa regola: fermo da 6 ore, si chiude subito; altrimenti si conta da ora
  const da = now - (table.touchedAt ?? now) > TABLE_LIMITS.idleTtlMs ? table.touchedAt : now;
  table.giocatoAt ??= da;
  if (telefoni > 0){
    // chi torna a un tavolo fermo da tanto ha almeno il tempo dell'avviso
    if (table.nessunoDa != null) table.giocatoAt = Math.max(table.giocatoAt, now - fermoMs(table));
    table.nessunoDa = null;
  } else if (table.nessunoDa == null) table.nessunoDa = table.nessunoDa === undefined ? da : now;
  if (tvs > 0){ table.conTv = true; delete table.tvVia; }
  else if (table.conTv){ delete table.conTv; table.tvVia = now; }
}
const lento = (table) => table.phase === 'partita' && !!table.lento;
const fermoMs = (table) => (lento(table) ? TABLE_LIMITS.fermoLentoMs : TABLE_LIMITS.fermoMs);
/** Quando il tavolo si chiude, se non succede niente. null: nessuno controlla chi c'è. */
export function chiusuraDi(table){
  if (table.nessunoDa === undefined) return null;
  if (table.nessunoDa === null) return table.giocatoAt + fermoMs(table) + TABLE_LIMITS.avvisoMs;
  if (table.conTv && (table.phase !== 'partita' || lento(table))) return table.nessunoDa + TABLE_LIMITS.soloTvMs;
  // l'ultima persona ha lasciato il tavolo: resta il tempo di una TV che si collega («Usa questo schermo come tavolo»)
  if (!humans(table).length && table.nextId > 1 && !table.conTv) return Math.max(table.nessunoDa, table.tvVia || 0) + TABLE_LIMITS.chiusaMs;
  return Math.max(table.nessunoDa, table.tvVia || 0) + TABLE_LIMITS.senzaNessunoMs;
}
/** Da quando si vede «C’è ancora qualcuno?»; null se non c'è nessuno a cui chiederlo. */
const avvisoDi = (table) => (table.nessunoDa === null ? chiusuraDi(table) - TABLE_LIMITS.avvisoMs : null);
/** Alla sveglia: è ora di avvisare? true una volta sola, fino alla prossima cosa fatta da una persona. */
export function avvisaFermi(table, now = Date.now()){
  const a = avvisoDi(table);
  if (a == null || now < a || table.avvisato) return false;
  return table.avvisato = true;
}
/** Chi apre il link o il QR del tavolo e se ne va senza sedersi (Sergio, 31/12/2026): si conta quando il collegamento si
 *  chiude, e resta solo un numero (table.nonSeduti). Lo dice la pagina con ?arrivo= (net.js): 1 la prima volta, 2 se si
 *  ricollega o si ricarica, così la stessa pagina non conta due volte e chi poi si siede esce dal conto (handle). Il
 *  numero può andare sotto zero per poco, se la chiusura del primo collegamento arriva dopo. */
export const arrivoDi = (role, v) => (role === 'p' && (v === '1' || v === '2') ? { arrivo: Number(v) } : {});
export function nonSiSiede(table, att){
  if (att?.arrivo !== 1 || att.id || att.gone || table.solo) return false;
  table.nonSeduti = (table.nonSeduti || 0) + 1;
  return true;
}
/** Gli ospiti: chi è al tavolo oltre a chi l'ha aperto. Chi l'ha aperto è il proprietario, oppure il primo seduto. */
export function ospitiConAccount(table){
  const p = humans(table), casa = p.find((m) => table.proprietario && m.utente === table.proprietario) || p[0];
  return p.filter((m) => m !== casa && m.utente).length;
}

/** I messaggi che un telefono manda da solo: non dicono che qualcuno sta giocando. */
const DA_SOLI = new Set(['ciao', 'numero', 'audio']);

/** Una persona lascia il tavolo, in qualunque momento: dalla partita come «Lascia la partita», altrimenti come «Lascia
 *  il tavolo». Chi chiama toglie l'id dal suo collegamento. */
function lasciaIlTavolo(table, me, { games, online, now }){
  if (table.phase === 'partita' && table.seats.includes(me.id)) lasciaPartita(table, me, { games, online, now });
  else { table.mescola = null; esceDalTavolo(table, me, online); }
}
function capoPresente(table, online, now){
  const capo = capoOf(table);
  if (!capo || online.has(capo.id)){ table.away = null; return false; }
  if (table.away?.id !== capo.id){ table.away = { id: capo.id, since: now }; return false; }
  if (now - table.away.since < TABLE_LIMITS.capoAwayMs) return false;
  const next = humans(table).find((m) => online.has(m.id));
  if (!next) return false;
  table.capo = next.id; table.away = null;
  return true;
}
/** Computer al posto di chi manca: segna da quando ogni persona seduta è scollegata (table.assenti, solo in partita) e,
 *  con l'opzione accesa, chi lo è da TABLE_LIMITS.sostitutoMs passa al computer (table.sostituiti); chi torna esce
 *  subito dall'elenco. Chi comincia a essere sostituito ha la mossa del computer in programma, se gli tocca (tick la
 *  ricontrolla con botMove). Restituisce true se l'elenco dei sostituiti è cambiato. */
const siSostituisce = (table, id) => !!table.sostAttivo || (!!table.conComputer && table.chiuse?.[id] != null);   // chi ha chiuso la pagina: anche senza l'opzione
function sostituzioni(table, online, now){
  const prima = (table.sostituiti || []).join();
  if (table.phase !== 'partita'){ table.assenti = {}; table.sostituiti = []; return prima !== ''; }
  const assenti = {};
  for (const m of humans(table)){
    if (!table.seats.includes(m.id) || online.has(m.id)) continue;
    assenti[m.id] = table.assenti?.[m.id] ?? now;
  }
  table.assenti = assenti;
  // era tutto fermo perché non c'era nessuno (tick): è tornato qualcuno, si riparte dopo il tempo di guardare lo schermo
  if (table.auto?.ferma && table.seats.some((id) => humans(table).some((m) => m.id === id) && assenti[id] == null)){
    const { ferma, ...auto } = table.auto; table.auto = { ...auto, at: Math.min(auto.at, now + TABLE_LIMITS.ripresaMs) };
  }
  // solo nei giochi con il computer (sostAttivo, deciso al «Via!») e solo se qualcuno al tavolo c'è ancora: con tutti
  // scollegati (cade il Wi-Fi di casa) il tavolo aspetta, il computer non finisce la partita da solo
  const qualcuno = table.seats.some((id) => humans(table).some((m) => m.id === id) && assenti[id] == null);
  table.sostituiti = qualcuno ? table.seats.filter((id) => assenti[id] != null && siSostituisce(table, id) && now - assenti[id] >= TABLE_LIMITS.sostitutoMs) : [];
  const nuovi = table.sostituiti.filter((id) => !prima.split(',').includes(id));
  if (nuovi.length){
    (table.sostituitiPartita ||= []).push(...nuovi.filter((id) => !table.sostituitiPartita.includes(id)));
    // una mossa del computer già in programma (il riepilogo del banco) resta com'è
    if (table.botAt == null) table.botAt = now + TABLE_LIMITS.botDelayMs * fattoreDi(table);
  }
  return prima !== table.sostituiti.join();
}

/** Quando chi ospita deve richiamare il tavolo (tick e presence): la mossa del computer, la scadenza del capotavola o
 *  quella di chi passa al computer. */
export function wakeAt(table, now = Date.now()){
  const capoAt = table.away ? table.away.since + TABLE_LIMITS.capoAwayMs : null;
  // il primo che passerà al computer (opzione accesa): a quell'ora presence() lo sostituisce
  const sostAt = table.phase === 'partita'
    ? Object.entries(table.assenti || {}).filter(([id]) => siSostituisce(table, id) && !(table.sostituiti || []).includes(id)).map(([, t]) => t + TABLE_LIMITS.sostitutoMs).filter((t) => t > now)
    : [];
  // botAt conta solo in partita: tick() lo usa solo lì, e fuori partita una sveglia vecchia ripartirebbe all'infinito
  const due = [...partenze(table).map(([, t]) => t), table.mescola?.fino ?? null, table.phase === 'partita' ? table.botAt : null, table.phase === 'partita' ? table.scade?.at ?? null : null, table.phase === 'partita' ? table.auto?.at ?? null : null, table.avvisato ? null : avvisoDi(table), capoAt != null && capoAt > now ? capoAt : null, ...sostAt].filter((x) => x != null);
  return due.length ? Math.min(...due) : null;
}

function matchOf(t, games){ return t.match ? createMatch(games[t.game].rules, { saved: t.match }) : null; }
const SERVICE = new Set(['avanti', 'chiudi', 'giratutte', 'decidi', 'leggi']);
/** Stessa mossa: lo stesso confronto del motore (packages/engine/src/match.js), così act() accetta ciò che passa qui. */
const sameMove = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Il giocatore che fa le mosse di servizio: il capotavola se è collegato, altrimenti il primo giocatore vero seduto e
 *  collegato; se non c'è nessuno collegato (o chi ospita non lo dice), il capotavola. */
function serviceMember(t, online){
  const seated = humans(t).filter((m) => t.seats.includes(m.id));
  const capo = capoOf(t);
  const capoSeated = capo && t.seats.includes(capo.id) ? capo : null;
  return [capoSeated, ...seated].find((m) => m && online?.has(m.id)) || capoSeated || seated[0] || null;
}
/** Se la mossa di servizio `type` spetta a un altro posto, il giocatore a cui spetta; altrimenti null. Spetta a un
 *  altro solo se le regole la danno anche a lui: quelle date a un posto solo (il banco) restano dove sono. */
function serviceOwner(t, m, seat, type, online){
  if (!SERVICE.has(type)) return null;
  const owner = serviceMember(t, online);
  const ownerSeat = owner ? t.seats.indexOf(owner.id) : -1;
  if (ownerSeat < 0 || ownerSeat === seat) return null;
  return m.legal(ownerSeat).some((a) => a.type === type) ? owner : null;
}
/** Le mosse valide di un posto al tavolo: quelle delle regole, meno le mosse di servizio che spettano a un altro. */
function legalAt(t, m, seat, online, games){
  const auto = games ? automaticaDi(t, m, games) : null;
  return m.legal(seat).filter((a) => !serviceOwner(t, m, seat, a.type, online) && !(auto && auto.seat === seat && sameMove(auto.action, a)));
}

// Quale computer deve muovere adesso: il posto di turno, oppure (fasi senza turno, come le puntate) il primo
// computer che ha una mossa. Una mossa di servizio il computer la fa solo se nessun giocatore vero può fare la stessa
// (il banco del Sette e mezzo ridà le carte): altrimenti il riepilogo sparirebbe prima che qualcuno lo legga.
function botMove(t, m, games){
  if (!games[t.game].bot) return null;
  const st = m.status();
  if (st.over) return null;
  const isBot = (seat) => !!t.members.find((x) => x.id === t.seats[seat])?.bot || sostituito(t, t.seats[seat]);
  const all = t.seats.map((_, i) => i);
  // nelle fasi in cui rispondono tutti insieme (Quiz delle feste) l'ordine dei computer cambia a ogni domanda: prima
  // rispondeva sempre per primo il posto più basso, e con i punti della velocità vinceva quasi sempre lui
  // (giroComputer: un numero intero). Si ruota solo tra i computer che hanno una mossa: ruotando tra tutti i posti, quello
  // seduto dopo le persone partiva favorito
  const humanTypes = new Set(all.filter((seat) => !isBot(seat)).flatMap((seat) => m.legal(seat).map((a) => a.type)).filter((x) => SERVICE.has(x)));
  // rules.fuoriGiro: i computer hanno anche mosse fuori dal giro (rules.aParte: il numero di chi è fuori nel Trentuno) e le
  // fanno subito, mentre gioca un altro
  const { fuoriGiro, aParte } = games[t.game].rules;
  if (fuoriGiro && st.turn != null) for (const seat of all){
    if (seat === st.turn || !isBot(seat)) continue;
    const legal = m.legal(seat).filter((a) => aParte?.(a, m.state()));
    if (legal.length) return { seat, legal };
  }
  const pronti = [];
  for (const seat of (st.turn != null ? [st.turn] : all)){
    if (!isBot(seat)) continue;
    const legal = m.legal(seat).filter((a) => !humanTypes.has(a.type) && !eAutomatica(t, m, games, seat, a));
    if (legal.length) pronti.push({ seat, legal });
  }
  if (!pronti.length) return null;
  const giro = st.turn == null ? Math.abs(Math.trunc(Number(games[t.game].rules.giroComputer?.(m.state())) || 0)) : 0;
  return pronti[giro % pronti.length];
}
/** Voce ed effetti di questo tavolo: con un capotavola che ha la pagina in inglese il narratore, che parla italiano,
 *  parte spento (lo può accendere lui). */
const audioDi = (t) => audioDelTavolo(t.audio, t.game, { voce: (capoOf(t)?.lingua || 'it') === 'it' });
/** La persona (id) gioca adesso con il computer al suo posto (opzione del tavolo, presence()). */
/** L'estrazione da sola (richiesta di Sergio del 20/12/2026: nei giochi con chi estrae, come la Tombola e il
 *  Cavadduzzu, non deve toccare nessuno). Le regole lo dicono con rules.automatica(state) → { seat, action, ms } o null:
 *  il tavolo fa quella mossa dopo ms (con il ritmo «calmo» il doppio), più la pausa in cui i telefoni mostrano ancora la
 *  mossa di prima. La mossa non arriva ai telefoni tra le mosse valide (legalAt): nessun pulsante da premere.
 *  Tre campi facoltativi (22/12/2026, giochi con un orologio: Quiz, Mimi, Nomi, cose, città):
 *  - chiave: che cosa si sta aspettando («domanda 4», «conto della manche 2»). Finché resta uguale le mosse delle persone
 *    non spostano la scadenza; quando cambia si riparte da capo, anche se posto e tipo di mossa sono gli stessi;
 *  - fisso: true per un tempo di gioco (un minuto per mimare è un minuto anche con il ritmo «calmo»);
 *  - conPersone: true se il tavolo deve aspettare quando tutte le persone sono scollegate;
 *  - msComputer: il tempo se quel posto è di un computer (chi non risponde mai non si aspetta: il mazziere del Morto). */
function automaticaDi(t, m, games){
  const a = games[t.game]?.rules.automatica?.(m.state(), { passo: passoDi(t, games), audio: audioDi(t) });
  if (!a || a.seat == null || !a.action) return null;
  return m.legal(a.seat).some((x) => sameMove(x, a.action)) ? a : null;
}
const eAutomatica = (t, m, games, seat, action) => { const a = automaticaDi(t, m, games); return !!a && a.seat === seat && sameMove(a.action, action); };
/** La mossa come entra nel registro: un gioco può aggiungerci ciò che sa solo il tavolo (games[id].prepara, services/parole: il
 *  controllo delle parole di «Nomi, cose, città»). Il risultato sta nella mossa, quindi la partita si rifà uguale dovunque. */
const preparata = (t, m, games, action) => games[t.game].prepara?.(m.state(), action, { membri: t.members }) ?? action;
function puntaAutomatica(t, m, games, now){
  const prima = t.auto;
  t.auto = null;
  if (t.phase !== 'partita' || t.fermo) return;   // in pausa (messaggio «pausa»): si riparte da «Riprendi»
  const a = automaticaDi(t, m, games);
  if (!a) return;
  // le mosse delle persone in mezzo (si compra e si vende nel Mercante in fiera) non spostano l'estrazione già in
  // programma: altrimenti chi continua a vendere la fermerebbe per sempre
  if (prima && prima.seat === a.seat && prima.type === a.action.type && (prima.chiave ?? null) === (a.chiave ?? null)){ t.auto = prima; return; }
  const pausa = Number(games[t.game].rules.pausa?.(m.state()) || 0);
  const robot = !!t.members.find((x) => x.id === t.seats[a.seat])?.bot || sostituito(t, t.seats[a.seat]);
  const ms = Math.max(500, Number(robot && a.msComputer != null ? a.msComputer : a.ms) || 0);
  // la pausa segue il ritmo, come i fotogrammi degli schermi (coda.js); un tempo di gioco (fisso) resta intero
  t.auto = { da: now, at: now + pausa * fattoreDi(t, games) + ms * (a.fisso ? 1 : fattoreDi(t, games)), seat: a.seat, type: a.action.type, ...(a.chiave != null ? { chiave: a.chiave } : {}), ...(a.fisso ? { ms } : {}) };
}
/** Il capotavola ha cambiato il tempo tra due mosse del tavolo (messaggi passo e audio), solo nei giochi con rules.passo:
 *  la mossa che si sta aspettando cambia ora, contando da quando si era cominciato ad aspettarla. */
function ripunta(t, games, now){
  if (t.phase !== 'partita' || !t.auto || !games[t.game]?.rules.passo) return;
  const da = t.auto.da ?? now;
  t.auto = null;
  puntaAutomatica(t, matchOf(t, games), games, da);
  if (t.auto) t.auto.at = Math.max(now + TABLE_LIMITS.ritoccoMs, t.auto.at);
}
/** Una partita salvata prima che un gioco avesse la mossa da sola (o con una mossa da sola nuova) la rimette in programma
 *  quando il tavolo si carica: senza, resterebbe ferma finché qualcuno non fa una mossa, e a volte nessuno ne ha una. */
export function riprendiDaSola(table, { games, now = Date.now() } = {}){
  if (table?.phase !== 'partita' || table.auto || table.fermo || !table.match) return false;
  try { puntaAutomatica(table, matchOf(table, games), games, now); } catch { table.auto = null; }
  return !!table.auto;
}
const sostituito = (t, id) => !!t.sostAttivo && t.phase === 'partita' && !!t.sostituiti?.includes(id);
function scheduleBot(t, games, now, { persona = false } = {}){
  t.botAt = null; t.aspetta = false;
  const m = matchOf(t, games);
  if (!m || t.phase !== 'partita') return;
  const bm = botMove(t, m, games);
  // il riepilogo di una mano che chiude il computer (banco) resta un po' di più, per leggerlo; dopo una mossa che i
  // telefoni mostrano ancora (rules.pausa, come la presa della Scopa) il computer aspetta che finisca, più mezzo secondo
  // (studio «Dove e contro chi», P2); con il ritmo «calmo» il computer aspetta il doppio
  const pausa = Number(games[t.game].rules.pausa?.(m.state()) || 0);
  const servizio = bm && bm.legal.every((a) => SERVICE.has(a.type));
  // con «calmo», dopo la mossa di una persona che i telefoni mostrano ancora, il computer aspetta un tocco
  // («Continua», messaggio continua): ognuno guarda la presa finché vuole
  if (bm && !servizio && persona && pausa && t.ritmo === 'calmo'){ t.aspetta = true; return; }
  // rules.pensa (facoltativo): quanto il computer «pensa» prima di una mossa di gioco, dove conta chi arriva prima
  // (Quiz delle feste: senza, risponderebbe in un secondo e prenderebbe sempre i punti della velocità)
  const pensa = servizio ? 0 : Number(games[t.game].rules.pensa?.(m.state()) || 0);
  if (bm) t.botAt = now + (servizio ? TABLE_LIMITS.botServiceDelayMs : Math.max(TABLE_LIMITS.botDelayMs, pausa ? pausa + TABLE_LIMITS.dopoPausaMs : 0, pensa)) * (automaticaDi(t, m, games)?.fisso ? 1 : fattoreDi(t, games));   // dentro un tempo di gioco (fisso) anche il computer ha solo quello
}
/** Partite in coda per il database: al più max per tavolo, tries tentativi (chi ospita riprova, con attese che
 *  partono da retryMs e raddoppiano fino a 64 volte: in tutto circa 7 ore). */
export const PENDING = Object.freeze({ max: 20, tries: 12, retryMs: 60_000 });
/** I giochi in cui result.winners dice chi ha vinto per posto o per squadra (view.teams): solo questi entrano nella serata. */
const SERATA_GIOCHI = new Set(['briscola', 'scopa', 'scopone', 'tressette', 'rubamazzo', 'burraco', 'scala-40', 'ramino', 'mimi', 'scopa-15', 'cirulla', 'traversone']);
/** La serata (scelta D5, revisione UX del 06/12): quante partite si sono giocate a questo tavolo e quante ne ha vinte ognuno, tra
 *  un gioco e l'altro. Una patta non è la vittoria di nessuno. Solo sul tavolo: non entra in nessuna lega. */
function registraSerata(t, m){
  const r = m.status().result, w = Array.isArray(r?.winners) ? r.winners : [];
  const s = (t.serata ||= { partite: 0, vittorie: {} });
  s.partite++;
  t.vinti = [];
  if (!SERATA_GIOCHI.has(t.game) || !w.length || r.draw) return;
  let teams = null;
  try { teams = m.view(null).teams; } catch { teams = null; }
  t.seats.forEach((id, seat) => { const sq = Array.isArray(teams) && teams.length === t.seats.length ? teams[seat] : seat; if (w.includes(sq)){ s.vittorie[id] = (s.vittorie[id] || 0) + 1; t.vinti.push(id); } });
}
function afterMove(t, m, games, now, opts = {}){
  t.match = m.snapshot();
  if (m.status().over){ if (t.lento) t.giocatoAt = Math.max(t.giocatoAt || 0, now); t.phase = 'fine'; t.botAt = null; t.auto = null; t.fermo = null; t.played++; registraSerata(t, m); t.scade = null; t.richieste = []; t.assenti = {}; t.sostituiti = []; rapportoLega(t, m.status().result); queueResult(t, now); if (t.sfida){ t.sfidaFinita = t.sfida.giorno; t.sfida = null; } }
  else {
    const prima = { botAt: t.botAt, scade: t.scade, aspetta: t.aspetta };
    const aParte = opts.turno !== undefined && opts.turno === m.status().turn;
    scheduleBot(t, games, now, aParte ? { ...opts, persona: false } : opts); puntaAutomatica(t, m, games, now); puntaTempo(t, m, games, now);
    // una mossa fuori dal giro (rules.aParte: il morto che accusa, il dito che si sposta su una carta) non dà altro tempo a
    // chi sta giocando e non rimanda il computer: vale la scadenza di prima, se tocca ancora allo stesso posto
    if (aParte){
      if (prima.aspetta){ t.aspetta = true; t.botAt = null; }
      // dopo la mossa di un computer la sveglia già passata è la sua: non vale per il prossimo. Dopo quella di una
      // persona sì: se no chi tocca di continuo (il pronostico di chi è fuori) rimanderebbe il computer senza fine
      else if (prima.botAt != null && (!opts.computer || prima.botAt > now) && t.botAt != null) t.botAt = Math.min(prima.botAt, t.botAt);
      if (prima.scade && t.scade && prima.scade.seat === t.scade.seat) t.scade = prima.scade;
    }
  }
}
/** Per il tempo per mossa: le mosse di gioco (non di servizio) del posto di turno, se è una persona che gioca da sé.
 *  Se nessuno ha una mossa di gioco ma una persona può mandare avanti il tavolo (il riepilogo di una smazzata:
 *  «avanti», «giratutte»; mai «chiudi», che finisce la partita), quella: { servizio: true }. Così con il tempo acceso
 *  una partita non resta ferma su un riepilogo che nessuno tocca. → { seat, id, legal, servizio? } o null */
const AVANTI_DA_SOLO = new Set(['avanti', 'giratutte']);
function mosseATempo(t, m, games){
  const st = m.status();
  if (st.over) return null;
  const persona = (seat) => { const id = t.seats[seat], x = t.members.find((y) => y.id === id); return x && !x.bot && !sostituito(t, id) ? id : null; };
  // la mossa che il tavolo fa da solo (automaticaDi) non è un'attesa di nessuno
  const auto = games ? automaticaDi(t, m, games) : null;
  const gioco = (seat) => m.legal(seat).filter((a) => !SERVICE.has(a.type) && !(auto && auto.seat === seat && sameMove(auto.action, a)));
  if (auto && st.turn === auto.seat && !gioco(st.turn).length) return null;
  if (st.turn != null && persona(st.turn)){
    const legal = gioco(st.turn);
    if (legal.length) return { seat: st.turn, id: persona(st.turn), legal };
  }
  // fasi in cui scelgono tutti insieme (il cavallo del Cavadduzzu): le regole lo dicono con rules.aTempoTutti; a tempo
  // scaduto il computer sceglie per ognuno che non ha ancora scelto
  if (st.turn == null && games?.[t.game]?.rules.aTempoTutti){
    const tutti = t.seats.map((_, seat) => ({ seat, id: persona(seat), legal: persona(seat) ? gioco(seat) : [] })).filter((x) => x.legal.length);
    if (tutti.length) return { ...tutti[0], altri: tutti.slice(1) };
  }
  // una mossa di gioco di qualcuno (anche di un computer, o in una fase senza turno): non è un riepilogo fermo
  if (t.seats.some((_, seat) => m.legal(seat).some((a) => !SERVICE.has(a.type)))) return null;
  for (let seat = 0; seat < t.seats.length; seat++){
    if (!persona(seat)) continue;
    const legal = m.legal(seat).filter((a) => AVANTI_DA_SOLO.has(a.type));
    if (legal.length) return { seat, id: persona(seat), legal: [legal[0]], servizio: true };
  }
  return null;
}
/** Punta la scadenza della mossa (table.scade: { seat, at }) dopo ogni mossa; la pausa in cui i telefoni mostrano
 *  ancora la mossa di prima (rules.pausa) non conta. */
function puntaTempo(t, m, games, now){
  t.scade = null;
  // senza tempo per mossa vale l'attesa lunga (TABLE_LIMITS.attesaMs), solo nei giochi con il computer
  const lunga = !t.tempoAttivo;
  if (t.phase !== 'partita' || (lunga && !games[t.game]?.bot)) return;
  const x = mosseATempo(t, m, games);
  if (!x) return;   // anche un riepilogo che nessuno manda avanti passa da solo, dopo l'attesa lunga
  const pausa = Number(games[t.game].rules.pausa?.(m.state()) || 0);
  const ms = lunga ? TABLE_LIMITS.attesaMs : t.tempoAttivo * 1000 * fattoreDi(t, games);
  t.scade = { seat: x.seat, at: now + pausa + ms, ...(x.servizio ? { servizio: true } : {}), ...(lunga ? { lunga: true } : {}) };
}
/** I posti della partita per la lega: il computer con il suo livello, le persone con l'impronta della chiave (e
 *  sostituito: true se il computer ha giocato al loro posto almeno una volta). */
const postiLega = (t) => t.seats.map((id) => {
  const x = t.members.find((m) => m.id === id);
  if (x?.via) return { keyHash: x.exHash || null, nome: x.name, sostituito: true };   // ha lasciato la partita: niente punti
  if (x?.bot) return { bot: x.bot, nome: x.name };
  return { keyHash: hashLega(x), nome: x?.name || '', ...(t.sostituitiPartita?.includes(id) ? { sostituito: true } : {}) };
});
/** A fine partita, se il tavolo gioca per una lega e il gioco conta: il rapporto da consegnare alla lega. */
function rapportoLega(t, result){
  if (!t.lega || !t.lega.giochi.includes(t.game)) return;
  // l'impronta del mazzo (mazzo sigillato): con la prova della partita si ricontrolla il risultato anche più tardi
  (t.uscita ||= []).push({ lega: t.lega.code, id: `${t.code}-${t.createdAt.toString(36)}-${t.played}`, gioco: t.game, n: t.seats.length, posti: postiLega(t), result, played: t.played, tentativi: 0,
    ...(t.sigillo?.impronta ? { impronta: t.sigillo.impronta } : {}) });
}
/** «Interrompi» a metà di una partita di lega (il tavolo gioca per la lega e il gioco conta): un rapporto senza
 *  risultato, con l'impronta di chi l'ha interrotta (la lega ci trova il nome, se è dei suoi). La partita non conta; se
 *  la lega è ancora in corso lo scrive nello storico (registra() in packages/leghe/src/privata.js). Il codice ha l'ora:
 *  dopo un'interruzione table.played non cresce, e la partita dopo può essere interrotta di nuovo. */
function rapportoInterrotta(t, chi, now){
  if (!t.lega || !t.lega.giochi.includes(t.game) || !t.match) return;
  (t.uscita ||= []).push({ lega: t.lega.code, id: `${t.code}-${t.createdAt.toString(36)}-i${now.toString(36)}`, gioco: t.game, n: t.seats.length, posti: postiLega(t),
    interrotta: { keyHash: hashLega(chi) }, played: t.played, tentativi: 0 });
}

/**
 * Consegna alle leghe i rapporti delle partite finite. Da chiamare dopo handle() e tick() quando table.uscita non è
 * vuota (fuori dalla logica sincrona: la lega può rispondere con calma). Un rapporto che non passa si riprova alla
 * consegna dopo, al massimo 5 volte. Restituisce true se l'esito da mostrare è cambiato.
 */
export async function consegnaLeghe(table, leghe){
  if (!leghe || !table.uscita?.length) return false;
  let changed = false;
  for (const r of table.uscita.slice()){
    let esito;
    try { esito = await leghe.registra(r.lega, r); }
    catch { if (++r.tentativi >= 5) table.uscita = table.uscita.filter((x) => x !== r); continue; }
    table.uscita = table.uscita.filter((x) => x !== r);
    if (r.interrotta) continue;   // il tavolo è già nel salotto: niente esito da mostrare, la lega lo scrive nello storico
    const byHash = new Map(table.members.filter((m) => hashLega(m)).map((m) => [hashLega(m), m.id]));
    // tabellone: la partita di un'eliminazione (si dice chi passa il turno, non i punti); rigioca: è finita pari;
    // campione: era la finale
    table.esitoLega = { code: r.lega, nome: table.lega?.code === r.lega ? table.lega.nome : '', played: r.played, contata: !!esito.contata, perche: esito.perche || null,
      ...(esito.tabellone ? { tabellone: true } : {}), ...(esito.rigioca ? { rigioca: true } : {}), ...(esito.campione ? { campione: true } : {}),
      righe: (esito.righe || []).map((x) => ({ id: byHash.get(x.keyHash) || null, nome: x.nome, punti: x.punti, rank: x.rank, ...(x.esito ? { esito: x.esito } : {}), ...(x.oltre ? { oltre: true } : {}) })) };
    changed = true;
  }
  return changed;
}
/** Al tavolo della sfida del giorno (G14) non si cambiano gioco, regole e computer: la sfida è uguale per tutti. */
const SFIDA_FERMA = 'Nella sfida del giorno tutti giocano lo stesso gioco, con le stesse regole e contro lo stesso computer. Per fare un’altra partita torna indietro.';
/** La sfida del giorno è ancora quella (G14): lo stesso giorno, il suo gioco con le regole classiche, una persona e un
 *  solo computer «normale». Un cambio al tavolo dopo «sfida» la fa decadere al via. */
function sfidaValida(t, games, now){
  const s = t.sfida, g = games[s?.game];
  if (!s || !g || t.game !== s.game || s.giorno !== giornoDi(now)) return false;
  const bots = t.members.filter((m) => m.bot);
  return humans(t).length === 1 && bots.length === 1 && bots[0].bot === LIVELLO_SFIDA
    && JSON.stringify(t.options) === JSON.stringify(resolveOptions(g.rules, {}));
}
/** A fine partita, se al tavolo c'era almeno un utente: seme, varianti, mosse e posti, da rigiocare e scrivere. Una
 *  partita di soli ospiti non si scrive (G28, 19/12/2026: l'ospite, che può avere meno di 14 anni, non si traccia). Il posto in cui
 *  il computer ha giocato per uno scollegato porta «lasciato» (niente punti né Descoin); «serata» è il numero di
 *  partite fatte a questo tavolo (per il traguardo della serata). */
function queueResult(t, now){
  if (!t.posti?.some((p) => p.utente)) return;
  const { seed, options, seats, log } = t.match;
  const id = t.idPartita || newMatchId();
  const posti = t.posti.map((p, i) => (t.sostituitiPartita?.includes(t.seats[i]) && !p.bot ? { ...p, lasciato: true } : p));
  t.daScrivere = [...(t.daScrivere || []), { id, game: t.game, seed, options, seats, log, posti, serata: t.serata?.partite || 1, ...(t.sfida ? { sfida: t.sfida.giorno } : {}),
    inizio: t.inizio ?? now, fine: now, tentativi: 0 }].slice(-PENDING.max);
}
/** Id della partita nel database: casuale (128 bit), deciso al via. Non dipende dal seme, così due partite con lo
 *  stesso seme restano due; i tentativi di scrittura portano lo stesso id, quindi scrivere due volte non duplica. */
export const newMatchId = () => globalThis.crypto.randomUUID().replaceAll('-', '');

/**
 * Un telefono che non è al tavolo, durante la partita, riprende un posto scollegato (backlog 11). «codice»: il codice
 * del posto giusto apre subito il posto (att diventa quel giocatore); sbagliato, o di un posto collegato, conta come
 * tentativo sbagliato e la risposta è la stessa (non dice se il codice esiste). «posto»: la richiesta va al capotavola
 * (table.richieste, con l'impronta della chiave nuova, che non esce mai dal server); att.chiede la ricorda, e stateFor
 * dice al telefono se è in attesa, confermata o no.
 */
async function riprendi(table, att, msg, { online, now }){
  if (att.role !== 'p') return fail('ruolo', 'Un posto si riprende solo da un telefono.');
  // tra sconosciuti nessuno può dire chi era seduto dove: il posto si riprende solo con il suo codice
  if (table.anonimo && msg.t === 'posto') return fail('posto', 'A un tavolo aperto a tutti il posto si riprende con il suo codice.');
  if (memberOf(table, att)) return fail('posto', 'Hai già il tuo posto.');
  if (table.phase !== 'partita') return fail('ferma', 'Non c’è una partita in corso.');
  if (typeof msg.key !== 'string' || msg.key.length < 16 || msg.key.length > 128) return fail('chiave', 'Chiave non valida.');
  const keyHash = await hashKey(msg.key);
  // la chiave è già di un posto: se è quello chiesto, scollegato, è il suo telefono (come con «ciao»: il sì del
  // capotavola arrivato mentre la pagina si ricaricava, o il telefono di prima che tocca il suo posto)
  const suo = table.members.find((m) => m.keyHash === keyHash);
  if (suo && msg.t === 'posto' && suo.id === msg.id && postoLibero(table, suo, online)){ att.id = suo.id; delete att.chiede; return done(); }
  if (suo) return fail('posto', 'Hai già il tuo posto.');
  if (msg.t === 'codice'){
    if ((table.sbagli || 0) >= TABLE_LIMITS.codiceTentativi) return fail('codice', 'Troppi codici sbagliati: chiedi aiuto al capotavola.');
    const m = typeof msg.codice === 'string' && /^\d{4}$/.test(msg.codice) ? table.members.find((x) => x.codice === msg.codice) : null;
    if (!postoLibero(table, m, online)){
      table.sbagli = (table.sbagli || 0) + 1;
      return fail('codice', 'Il codice è sbagliato, oppure il posto è ancora collegato a un altro telefono.');
    }
    passaPosto(table, m, keyHash);
    att.id = m.id; delete att.chiede;
    return done();
  }
  const m = table.members.find((x) => x.id === msg.id);
  if (!postoLibero(table, m, online)) return fail('posto', 'Questo posto è già collegato a un telefono: non puoi prenderlo.');
  // una richiesta per posto e una per telefono: la nuova prende il posto di quella di prima
  table.richieste = [...(table.richieste || []).filter((r) => r.id !== m.id && r.keyHash !== keyHash), { id: m.id, keyHash, nome: cleanName(msg.name), at: now }];
  att.chiede = { id: m.id, keyHash };
  return done();
}

/** Messaggi che durante l'attesa dei numeri annullano il via: cambiano chi gioca, a che cosa o con quali regole. */
// i messaggi del capotavola che preparano la partita dopo: i posti di chi ha lasciato diventano computer qualunque
const DOPO_LASCIA = new Set(['gioco', 'bot', 'via-bot', 'livello', 'via', 'ancora', 'salotto', 'coppie', 'lega']);
const ANNULLANO = new Set(['gioco', 'bot', 'via-bot', 'livello', 'lega', 'sostituto', 'ritmo', 'tempo', 'salotto', 'coppie', 'esci']);
/** Mazzo sigillato: finita l'attesa dei numeri (tutti arrivati, o la sveglia), la partita parte. I posti e il resto
 *  come al «Via!»: chi siede dove, il codice di ogni posto, i posti per il database. */
function iniziaPartita(table, games, now){
  const mx = table.mescola;
  table.mescola = null;
  const g = games[table.game];
  const n = table.members.length;
  // a ogni nuova partita chi era primo di mano passa in fondo: il mazzo gira, come al tavolo. Si siedono tutti i
  // presenti, anche chi è arrivato a partita finita. Nei giochi a coppie i posti seguono le squadre delle regole
  // (coppieOf): girando di un posto i compagni restano di fronte, e le coppie restano dopo «Ancora».
  for (const x of table.members) delete x.nuovo;
  for (const x of table.members) delete x.pronto;   // a ogni partita si ricomincia da «seduto»
  let order = table.members.map((m) => m.id);
  const cp = coppieOf(table, games);
  if (cp){ const resto = cp.map((p) => p.slice()); order = squadre(g.rules, n, table.options).map((t) => resto[t].shift()); table.coppie = cp; }
  const shift = g.rules.rotateDeal === false ? 0 : table.played % n;   // nei giochi con il banco, lo tiene il capotavola
  table.seats = [...order.slice(shift), ...order.slice(0, shift)];
  // il seme della partita: dal numero di partenza e dai numeri arrivati, posto per posto (sigillo.js, punto 3)
  const numeri = table.seats.map((id, posto) => (mx.numeri[id] ? { posto, numero: mx.numeri[id] } : null)).filter(Boolean);
  const saltati = table.seats.map((id, posto) => (humans(table).some((y) => y.id === id) && !mx.numeri[id] ? posto : null)).filter((p) => p != null);
  table.sigillo = { seme: mx.seme, impronta: mx.impronta, numeri, saltati };
  const m = createMatch(g.rules, { seats: n, options: table.options, seed: semePartita(mx.seme, numeri) });
  table.phase = 'partita';
  table.inizio = now; table.mosseUmane = 0;
  if (g.rules.automatica) table.lento = true; else delete table.lento;   // va avanti da solo: si guarda più di quanto si tocca
  table.idPartita = newMatchId();
  table.posti = table.seats.map((id) => {
    const x = table.members.find((y) => y.id === id);
    // l'ospite resta senza codice, nome e animale per il server (G28: chi gioca senza account non si traccia)
    return x.bot ? { bot: x.bot } : x.utente ? { utente: x.utente, sessione: x.sessione || null } : { utente: null };
  });
  // il codice di ogni posto di persona, nuovo a ogni partita; niente richieste e tentativi della partita di prima
  for (const x of table.members) delete x.codice;
  for (const x of humans(table)) if (table.seats.includes(x.id)) x.codice = codicePosto(table);
  table.richieste = []; table.sbagli = 0;
  table.assenti = {}; table.sostituiti = []; table.sostituitiPartita = [];
  table.conComputer = !!g.bot;
  table.sostAttivo = !!table.sostituto && !!g.bot;   // nei giochi senza computer (Mercante in fiera) si aspetta
  table.tempoAttivo = g.bot && TEMPI_MOSSA.includes(table.tempo) ? table.tempo : 0;   // senza computer nessuno gioca al posto tuo
  table.usciti = [];
  if (table.aperto) tempoAperto(table);
  table.scade = null; table.scaduto = null; table.fermo = null;
  afterMove(table, m, games, now);
}

/** Una persona esce dal tavolo fuori dalla partita. Il capotavola che se ne va (anche per fare del suo schermo il
 *  tavolo) passa subito il ruolo al primo giocatore vero collegato: nessuno aspetta capoAwayMs. Senza nessuno collegato
 *  vale il primo giocatore vero (capoOf). */
function esceDalTavolo(table, me, online){
  const capo = capoOf(table)?.id === me.id;
  table.members = table.members.filter((m) => m.id !== me.id);
  if (capo){ table.capo = humans(table).find((m) => online?.has(m.id))?.id ?? null; table.away = null; }
}
/** «Lascia la partita» (il perché è al messaggio «lascia», in handle). */
function lasciaPartita(table, me, { games, online, now }){
  const capo = capoOf(table)?.id === me.id;
  const altri = table.seats.some((id) => id !== me.id && humans(table).some((m) => m.id === id));
  table.lasciato = { nome: me.name, ...(table.anonimo && me.animale ? { animale: me.animale } : {}), n: (table.lasciato?.n || 0) + 1 };
  if (games[table.game]?.bot && altri){
    if (capo){ table.capo = humans(table).find((m) => m.id !== me.id && online?.has(m.id))?.id ?? humans(table).find((m) => m.id !== me.id)?.id ?? null; table.away = null; }
    if (!(table.sostituitiPartita ||= []).includes(me.id)) table.sostituitiPartita.push(me.id);
    if (table.anonimo) (table.usciti ||= []).push(me.keyHash);   // chi lascia questa partita non rientra al posto di un altro
    me.exHash = hashLega(me); me.via = true; me.bot = 'normale';
    for (const k of ['keyHash', 'legaHash', 'codice', 'utente', 'sessione', 'ospite', 'pronto', 'segnalato', 'vero']) delete me[k];
    if (table.anonimo) me.name = nomeComputer(table, me);
    if (table.aperto) tempoAperto(table);
    table.richieste = (table.richieste || []).filter((x) => x.id !== me.id);
    if (table.assenti) delete table.assenti[me.id];
    table.sostituiti = (table.sostituiti || []).filter((id) => id !== me.id);
    if (table.scade && table.seats[table.scade.seat] === me.id) table.scade = null;
    // se toccava a lui, il computer gioca tra poco; una mossa già in programma resta com'è
    if (table.botAt == null) scheduleBot(table, games, now);
    if (table.aperto) puntaTempo(table, matchOf(table, games), games, now);
  } else {
    table.lasciato.interrotta = true;
    rapportoInterrotta(table, me, now);
    table.phase = 'salotto'; table.match = null; table.botAt = null; table.richieste = []; table.sigillo = null; table.scade = null;
    table.members = table.members.filter((m) => m.id !== me.id);
    if (capo){ table.capo = humans(table).find((m) => online?.has(m.id))?.id ?? null; table.away = null; }
  }
}

// ---------- il tavolo aperto a tutti (aperti.js; docs/gaming-hub/stanze-pubbliche.md) ----------
// table.aperto: { dal, entrati, subentri, tolti, segnalati } mentre chiunque può entrare; table.anonimo: ci si chiama come
// il proprio animale, e resta così da quando è entrato qualcuno, anche se poi il tavolo si chiude; table.apertoPrima: i
// conti dopo la chiusura; table.tolti: le impronte di chi è stato tolto.
export const FUORI = 'Non puoi più giocare a questo tavolo: il capotavola ti ha tolto, oppure due persone ti hanno segnalato.';
const contoAperto = (t) => t.aperto || (t.apertoPrima ||= { entrati: 0, subentri: 0, tolti: 0, segnalati: 0 });
function apriATutti(t, me, { games, now }){
  const c = t.apertoPrima || { entrati: 0, subentri: 0, tolti: 0, segnalati: 0 };
  delete t.apertoPrima;
  t.aperto = { ...c, dal: now };
  t.capo = me.id;                     // chi entra non diventa capotavola per caso (capoOf: il primo della lista)
  if (!t.anonimo){
    t.anonimo = true; t.lasciato = null; t.richieste = [];
    for (const m of t.members){
      m.vero = m.name;
      if (!m.bot) m.animale = animalePer(t, m.animale);
    }
    for (const m of t.members) m.name = '';
    for (const m of t.members) m.name = nomeLibero(t, m.bot ? NOME_COMPUTER : nomeAnimale(m.animale), m);
  }
  t.sostituto = true;
  if (!t.tempo) t.tempo = TEMPO_APERTO;
  if (t.phase === 'partita'){ t.sostAttivo = !!games[t.game]?.bot; tempoAperto(t); puntaTempo(t, matchOf(t, games), games, now); }
}
function chiudiATutti(t){
  const { dal, ...conti } = t.aperto;
  t.aperto = null; t.apertoPrima = conti;
  // non è entrato nessuno: il tavolo torna quello di prima, con i nomi di prima
  if (conti.entrati) return;
  delete t.anonimo;
  for (const m of t.members) if (m.vero){ m.name = m.vero; delete m.vero; }
}
/** Il tempo per la mossa conta quando le persone sedute sono almeno due: da soli contro il computer non c'è fretta. */
function tempoAperto(t){
  const persone = t.members.filter((m) => !m.bot && t.seats.includes(m.id)).length;
  t.tempoAttivo = persone >= 2 ? t.tempo || TEMPO_APERTO : 0;
}
/** Chi arriva prende il posto di un computer: prima quello di chi se n'è andato. In partita gioca da lì in poi con le sue
 *  carte. L'id è nuovo, così il collegamento di chi c'era prima non apre questo posto. null se non ci sono computer, o se
 *  chi arriva ha già lasciato questa partita. */
function subentra(t, keyHash, name, msg, { games, now }){
  if (t.phase === 'partita' && t.usciti?.includes(keyHash)) return null;
  const liberi = computerLiberi(t), c = liberi.find((m) => m.via) || liberi[0];
  if (!c) return null;
  t.capo = capoOf(t)?.id ?? null;
  const prima = c.id, id = `g${t.nextId++}`, seat = t.seats.indexOf(prima), via = !!c.via, colore = coloreValido(msg.colore);
  for (const k of ['via', 'exHash', 'vero', 'segnalato']) delete c[k];
  c.name = '';
  Object.assign(c, { id, keyHash, bot: null, name: nomeLibero(t, name, c), pronto: false });
  if (t.phase === 'fine') c.nuovo = true;   // la partita appena finita non è la sua: aspetta la prossima (stateFor)
  if (colore && !t.members.some((x) => x !== c && x.colore === colore)) c.colore = colore;
  if (seat >= 0) t.seats = t.seats.map((x) => (x === prima ? id : x));
  if (t.coppie) t.coppie = t.coppie.map((p) => p.map((x) => (x === prima ? id : x)));
  if (t.vinti) t.vinti = t.vinti.filter((x) => x !== prima);
  if (t.serata) delete t.serata.vittorie[prima];
  t.aperto.entrati++;
  t.giocatoAt = now; delete t.avvisato;   // è arrivato qualcuno: il tavolo non è più fermo
  if (t.phase === 'partita'){
    t.aperto.subentri++;
    c.codice = codicePosto(t);
    // la partita resta di chi l'ha cominciata: per i punti questo posto è del computer, o di chi se n'è andato
    if (via && t.posti?.[seat] && !t.posti[seat].bot) t.posti[seat] = { ...t.posti[seat], lasciato: true };
    t.sostituitiPartita = (t.sostituitiPartita || []).filter((x) => x !== prima);
    tempoAperto(t);
    const m = matchOf(t, games);
    scheduleBot(t, games, now); puntaTempo(t, m, games, now);
  }
  return c;
}
/** Una persona lascia il tavolo perché il capotavola l'ha tolta o perché l'hanno segnalata in tante: non rientra. */
function togliDalTavolo(t, m, { games, online, now }){
  t.tolti = [...(t.tolti || []), m.keyHash].slice(-TOLTI_MAX);
  contoAperto(t).tolti++;
  const id = m.id;
  lasciaIlTavolo(t, m, { games, online, now });
  return { ...done(), fuori: [id] };
}

/** Un messaggio da un collegamento. att viene aggiornato (id del giocatore dopo il saluto).
 *  online: id dei giocatori collegati (per le mosse di servizio); senza, le mosse di servizio sono del capotavola. */
/** Le lingue di Desco: le frasi del tavolo restano in italiano, ogni pagina le mostra nella sua (parole-tavolo.js). */
const LINGUE = new Set(['it', 'en']);
/** Un gioco messo in pausa dalla console (backoffice, fase 3): niente partite nuove; quelle in corso finiscono. */
export const IN_PAUSA = 'Questo gioco adesso è in pausa. Scegline un altro.';
export async function handle(table, att, msg, opts = {}){
  const persone = table.members.length, r = await gestisci(table, att, msg, opts);
  table.massimo = Math.max(table.massimo || 0, humans(table).length);   // quante persone insieme, al massimo: per la console
  if (att?.arrivo && att.id){ if (att.arrivo === 2) table.nonSeduti = (table.nonSeduti || 0) - 1; delete att.arrivo; }   // si è seduto (nonSiSiede)
  // una persona ha fatto qualcosa (table.giocatoAt): l'avviso «C’è ancora qualcuno?» va via da tutti gli schermi
  if (r.ok && (!DA_SOLI.has(msg?.t) || (msg.t === 'ciao' && table.members.length > persone))){
    table.giocatoAt = opts.now ?? Date.now();
    if (table.avvisato){ delete table.avvisato; r.changed = true; }
  }
  return r;
}
async function gestisci(table, att, msg, { games, now = Date.now(), online, leghe = null, schermi = null, segretoSfida = '', pausa = null } = {}){
  if (!msg || typeof msg !== 'object') return fail('messaggio', 'Messaggio non valido.');
  table.touchedAt = now;
  if (msg.t === 'ciao'){
    if (att.role !== 'p') return fail('ruolo', 'Solo i giocatori possono presentarsi al tavolo.');
    if (typeof msg.key !== 'string' || msg.key.length < 16 || msg.key.length > 128) return fail('chiave', 'Chiave non valida.');
    const keyHash = await hashKey(msg.key);
    let me = table.members.find((m) => m.keyHash === keyHash);
    // al tavolo aperto a tutti il nome scritto sul telefono non conta e non esce: ci si chiama come il proprio animale
    if (!me && table.tolti?.includes(keyHash)) return fail('fuori', FUORI);
    const animale = table.anonimo ? animalePer(table, animaleValido(msg.animale) || me?.animale) : null;
    const name = table.anonimo ? nomeAnimale(animale) : cleanName(msg.name);
    // G14: il filtro delle parole offensive (packages/giocatore/src/nomi.js); il nome lo vedono tutti, anche sulla TV
    if (name && !table.anonimo && nomeOffensivo(name)) return fail('nome', 'Non puoi usare questo nome: scegline un altro.');
    // G26: lo stesso account da un altro dispositivo riprende il suo posto, se quello di prima non è collegato (senza
    // codice del posto: la persona l'ha dimostrata il server con la sessione). Mai per gli ospiti; e solo se chi ospita
    // dice chi è collegato (senza online, come per «Eri seduto qui?», nessun posto si riprende).
    if (!me && att.utente && online){
      const suo = table.members.find((m) => !m.bot && m.utente === att.utente && !online.has(m.id));
      if (suo){ passaPosto(table, suo, keyHash); me = suo; }
    }
    if (!me){
      if (table.sfida) return fail('sfida', 'Questo tavolo è una sfida del giorno: si gioca da soli.');
      // arriva dall'elenco dei tavoli aperti a tutti, ma nel frattempo il capotavola ha richiuso il tavolo
      if (msg.elenco === true && !table.aperto) return fail('privato', 'Questo tavolo non è più aperto a tutti.');
      if (table.solo && humans(table).length >= 1) return fail('tavolo-solo', 'A questo tavolo si gioca da soli contro il computer: non si siede nessun altro.');
      // al tavolo aperto a tutti chi arriva prende il posto di un computer, anche a partita cominciata
      if (table.aperto) me = subentra(table, keyHash, name, msg, { games, now });
      if (me){ me.animale = animale; att.id = me.id; }
    }
    if (!me){
      // chi arriva tardi: durante la partita aspetta; a partita finita entra e si siede alla prossima («ancora»)
      if (table.phase === 'partita' || table.mescola) return fail('iniziata', 'La partita è già iniziata: potrai sederti appena finisce.');
      if (table.aperto && table.members.length >= massimoPosti(games[table.game]?.rules)) return fail('pieno', 'Il tavolo è pieno.');
      if (table.members.length >= TABLE_LIMITS.members) return fail('pieno', `Il tavolo è pieno: ci sono già ${TABLE_LIMITS.members} giocatori.`);
      if (!name) return fail('nome', 'Scrivi il tuo nome.');
      me = { id: `g${table.nextId++}`, keyHash, name: nomeLibero(table, name), bot: null, colore: coloreLibero(table.members.map((x) => x.colore), coloreValido(msg.colore)) };
      // il telefono di prima di un posto passato (passaPosto) torna come persona nuova: per la lega è lui, non il posto
      for (const x of table.members) if (x.legaHash === keyHash) delete x.legaHash;
      table.members.push(me);
      if (table.aperto) table.aperto.entrati++;
    } else {
      if (name) me.name = nomeLibero(table, name, me);
      // un colore nuovo, se nessun altro ce l'ha (G14)
      const voluto = coloreValido(msg.colore);
      if (voluto && voluto !== me.colore && !table.members.some((x) => x !== me && x.colore === voluto)) me.colore = voluto;
      // il telefono del posto è tornato: le richieste dei telefoni nuovi per questo posto cadono (backlog 11), anche se
      // il posto si scollega di nuovo più tardi
      if (table.richieste?.length) table.richieste = table.richieste.filter((r) => r.id !== me.id);
    }
    // la lingua della sua pagina (docs/gaming-hub/inglese.md): serve solo alla TV, che parla quella del capotavola
    if (LINGUE.has(msg.lingua)) me.lingua = msg.lingua;
    me.animale = animale || animaleValido(msg.animale) || me.animale || null;   // l'animale scelto sul telefono (G14)
    delete me.ospite;                            // G28: l'ospite non si traccia, il tavolo non tiene un suo codice per il server
    me.utente = att.utente || null;             // l'account di questo collegamento (o nessuno): lo decide chi ospita
    me.sessione = me.utente ? att.sessione || null : null;
    // rientrato a partita in corso con un'altra sessione dello stesso account: per il suo posto vale quella nuova
    const seat = table.phase === 'partita' ? table.seats.indexOf(me.id) : -1;
    if (seat >= 0 && me.utente && table.posti?.[seat]?.utente === me.utente) table.posti[seat] = { ...table.posti[seat], sessione: me.sessione };
    proprietarioTorna(table, me);
    if (table.chiuse) delete table.chiuse[me.id];   // la pagina è tornata: era una ricarica, o una chiusura per sbaglio
    att.id = me.id; delete att.chiede;
    return done();
  }
  if (msg.t === 'posto' || msg.t === 'codice') return riprendi(table, att, msg, { online, now });
  const me = memberOf(table, att);
  if (!me) return fail('ospite', 'Prima scrivi il tuo nome.');
  const capo = capoOf(table)?.id === me.id;
  // mazzo sigillato: un cambio al tavolo durante l'attesa dei numeri annulla il via (si ridà il via dopo). Lo fa solo
  // chi quel cambio lo può fare (il capotavola; «esci» chiunque): un messaggio rifiutato non ferma il via degli altri
  if (table.mescola && ANNULLANO.has(msg.t) && (capo || msg.t === 'esci')) table.mescola = null;
  if (table.phase !== 'partita' && capo && DOPO_LASCIA.has(msg.t)) sistemaLasciati(table);

  switch (msg.t){
    case 'qui': return { ok: true, changed: false };   // «Continua»: c'è ancora qualcuno (handle)
    case 'numero': {
      // il numero di un telefono per il mazzo: solo per l'impronta di adesso, solo da chi il tavolo aspetta, una volta
      const x = table.mescola;
      if (!x || msg.impronta !== x.impronta || !x.attesi.includes(me.id) || x.numeri[me.id] || !isNumero(msg.numero)) return { ok: true, changed: false };
      x.numeri[me.id] = msg.numero;
      if (!x.attesi.every((id) => x.numeri[id])) return { ok: true, changed: false };   // si aspettano gli altri
      iniziaPartita(table, games, now);
      return done();
    }
    case 'gioco': {
      if (table.sfida && table.phase !== 'partita') return fail('sfida', SFIDA_FERMA);
      if (!capo) return fail('capotavola', 'Solo il capotavola può scegliere il gioco.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      const g = games[msg.game];
      if (!g) return fail('gioco', 'Questo gioco non è disponibile.');
      if (table.anonimo && !siApre(msg.game)) return fail('aperto', 'Questo gioco non si può aprire a tutti: per giocarci apri un altro tavolo.');
      if (pausa?.has(msg.game)) return fail('pausa', IN_PAUSA);
      try { table.options = resolveOptions(g.rules, msg.options || {}); } catch (e){ return fail('variante', e.message); }
      table.game = msg.game; table.phase = 'salotto'; table.match = null;
      if (!g.bot) table.members = table.members.filter((m) => !m.bot);
      return done();
    }
    case 'sfida': {
      // sfida del giorno (G14): il gioco del giorno, regole classiche, tu e un computer «normale». Solo da soli.
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.phase === 'partita' || table.mescola) return fail('iniziata', 'C’è una partita in corso.');
      if (humans(table).length !== 1) return fail('sfida', 'La sfida del giorno si gioca da soli contro il computer.');
      const giorno = giornoDi(now), game = giocoSfida(giorno);
      if (!games[game]?.bot) return fail('gioco', 'Questo gioco non è disponibile.');
      if (pausa?.has(game)) return fail('pausa', 'La sfida di oggi è in pausa. Gioca una partita normale.');
      table.game = game; table.options = resolveOptions(games[game].rules, {}); table.phase = 'salotto'; table.match = null;
      table.members = table.members.filter((m) => !m.bot);
      const name = nomeComputer(table);
      table.members.push({ id: `c${table.nextId++}`, keyHash: null, name, bot: LIVELLO_SFIDA, colore: coloreLibero(table.members.map((x) => x.colore)) });
      table.sfida = { giorno, game };
      return done();
    }
    case 'bot': {
      if (table.sfida && table.phase !== 'partita') return fail('sfida', SFIDA_FERMA);
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      if (!table.game || !games[table.game].bot) return fail('bot', 'A questo gioco non si può giocare contro il computer.');
      if (table.members.length >= TABLE_LIMITS.members) return fail('pieno', 'Il tavolo è pieno.');
      const level = ['facile', 'normale', 'bravo'].includes(msg.level) ? msg.level : 'normale';
      const name = nomeComputer(table);
      table.members.push({ id: `c${table.nextId++}`, keyHash: null, name, bot: level, colore: coloreLibero(table.members.map((x) => x.colore)) });
      return done();
    }
    case 'via-bot': {
      if (table.sfida && table.phase !== 'partita') return fail('sfida', SFIDA_FERMA);
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      const before = table.members.length;
      table.members = table.members.filter((m) => !(m.bot && m.id === msg.id));
      return before === table.members.length ? fail('bot', 'Questo computer non è al tavolo.') : done();
    }
    case 'livello': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      const m = table.members.find((x) => x.bot && x.id === msg.id);
      if (!m) return fail('bot', 'Questo computer non è al tavolo.');
      if (!['facile', 'normale', 'bravo'].includes(msg.level)) return fail('livello', 'Livello sconosciuto.');
      m.bot = msg.level;
      return done();
    }
    case 'rinomina': {
      // G14: il capotavola cambia un nome che non va (il filtro non prende tutto); nel salotto, mai il computer
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.anonimo) return fail('nome', 'Al tavolo aperto a tutti ognuno si chiama come il suo animale.');
      const m = table.members.find((x) => !x.bot && x.id === msg.id);
      if (!m) return fail('persona', 'Questa persona non è al tavolo.');
      const nuovo = cleanName(msg.name);
      if (!nuovo) return fail('nome', 'Scrivi il nome.');
      if (nomeOffensivo(nuovo)) return fail('nome', 'Non puoi usare questo nome: scegline un altro.');
      m.name = nomeLibero(table, nuovo, m);
      return done();
    }
    case 'togli': {
      // G14: il capotavola toglie un posto nel salotto; chi è tolto può rientrare con il codice (un nome nuovo)
      // Al tavolo aperto a tutti si toglie anche a partita cominciata (gioca il computer) e chi è tolto non rientra.
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.phase === 'partita' && !table.anonimo) return fail('iniziata', 'C’è una partita in corso.');
      const m = table.members.find((x) => !x.bot && x.id === msg.id && x.id !== me.id);
      if (!m) return fail('persona', 'Questa persona non è al tavolo.');
      if (table.anonimo) return togliDalTavolo(table, m, { games, online, now });
      table.members = table.members.filter((x) => x !== m);
      return done();
    }
    // «Chi può entrare»: solo chi è invitato (sempre così, se nessuno lo cambia) o tutti. Lo decide solo il capotavola,
    // anche a partita cominciata
    case 'aperto': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (typeof msg.si !== 'boolean') return fail('aperto', 'Scegli «Solo chi inviti» o «Tutti».');
      if (msg.si === !!table.aperto) return { ok: true, changed: false };
      if (!msg.si){ chiudiATutti(table); return done(); }
      const perche = nonSiApre(table);
      if (perche) return fail('aperto', perche);
      apriATutti(table, me, { games, now });
      return done();
    }
    // «Segnala»: una volta per persona, senza niente da scrivere. Lo legge la console; con SEGNALAZIONI_VIA persone diverse chi è
    // segnalato lascia il tavolo
    case 'segnala': {
      if (!table.anonimo) return fail('segnala', 'Si può segnalare solo a un tavolo aperto a tutti.');
      const m = table.members.find((x) => !x.bot && x.id === msg.id && x.id !== me.id);
      if (!m) return fail('persona', 'Questa persona non è al tavolo.');
      if (m.segnalato?.includes(me.keyHash)) return { ok: true, changed: false, risposta: { t: 'segnalato' } };
      m.segnalato = [...(m.segnalato || []), me.keyHash];
      contoAperto(table).segnalati++;
      if (m.segnalato.length < SEGNALAZIONI_VIA) return { ok: true, changed: true, risposta: { t: 'segnalato' } };
      return { ...togliDalTavolo(table, m, { games, online, now }), risposta: { t: 'segnalato' } };
    }
    case 'reazione': {
      // G14: una faccia o una frase pronta, sulla TV vicino al posto per REAZIONE_MS; niente testo libero
      const r = reazioneValida(msg.r);
      if (!r) return fail('reazione', 'Reazione sconosciuta.');
      if (table.reazioniNo) return fail('reazioni', 'Il capotavola ha spento le reazioni.');
      if (me.reazioneAt && now - me.reazioneAt < REAZIONE_OGNI_MS) return { ok: true, changed: false };
      me.reazioneAt = now;
      table.reazioni = [...(table.reazioni || []).filter((x) => now - x.at < REAZIONE_MS), { n: (table.reazioniN = (table.reazioniN || 0) + 1), id: me.id, r, at: now }].slice(-12);
      return done();
    }
    case 'reazioni': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      table.reazioniNo = msg.si === false;
      if (table.reazioniNo) table.reazioni = [];
      return done();
    }
    case 'pronto': {
      // il segno «pronto» è un'informazione del salotto, non del gioco: il capotavola può partire anche senza
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      me.pronto = msg.on === true;
      return done();
    }
    case 'via':
    case 'ancora': {
      if (!capo) return fail('capotavola', 'Solo il capotavola può dare il via.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è già una partita in corso.');
      const g = games[table.game];
      if (!g) return fail('gioco', 'Scegli prima un gioco.');
      if (pausa?.has(table.game)) return fail('pausa', IN_PAUSA);
      const n = table.members.length;
      if (!seatsAllowed(g.rules, n)) return fail('giocatori', seatsMessage(g.rules, n));
      if (table.mescola) return { ok: true, changed: false };   // il via c'è già: si aspettano i numeri
      // mazzo sigillato: il numero di partenza e la sua impronta; si aspettano i numeri dei telefoni collegati (le persone
      // scollegate restano fuori subito). Senza nessuno da aspettare la partita parte adesso.
      // sfida del giorno (G14): «Ancora» la chiude e si gioca una partita normale; il seme è quello del giorno, uguale
      // per tutti, e i telefoni non aggiungono numeri
      if (msg.t === 'ancora' && table.sfida) table.sfida = null;
      const sfida = table.sfida && sfidaValida(table, games, now);
      if (table.sfida && !sfida) table.sfida = null;
      const seme = sfida ? semeSfida(table.sfida.giorno, segretoSfida) : newSeed();
      table.mescola = { seme, impronta: impronta(seme), fino: now + TABLE_LIMITS.numeriMs, attesi: sfida ? [] : humans(table).filter((m) => online?.has(m.id)).map((m) => m.id), numeri: {} };
      if (!table.mescola.attesi.length) iniziaPartita(table, games, now);
      return done();
    }
    case 'mossa': {
      if (table.phase !== 'partita') return fail('ferma', 'Non c’è una partita in corso.');
      const seat = table.seats.indexOf(me.id);
      if (seat < 0) return fail('posto', 'Non hai un posto in questa partita.');
      const m = matchOf(table, games);
      const owner = serviceOwner(table, m, seat, msg.action?.type, online);
      if (owner) return fail('capotavola', msg.action.type === 'chiudi' ? `${owner.name} deve chiudere la partita.` : msg.action.type === 'leggi' ? `Solo ${owner.name} può andare avanti.` : `${owner.name} deve dare le carte.`);
      // la mossa che fa il tavolo da solo (il tempo finito, l'estrazione) non arriva ai telefoni come pulsante (legalAt):
      // chi la manda a mano chiuderebbe il tempo a tutti prima
      if (eAutomatica(table, m, games, seat, msg.action)) return fail('mossa', 'Questa mossa la fa il tavolo.');
      if (games[table.game].rules.soloTavolo?.includes(msg.action?.type)) return fail('mossa', 'Questa mossa la fa il tavolo.');
      const aParte = !!games[table.game].rules.aParte?.(msg.action, m.state()), turno = m.status().turn;
      try { m.act(seat, preparata(table, m, games, msg.action)); } catch (e){ if (e instanceof RuleError) return fail(e.code, e.message); throw e; }
      table.mosseUmane = (table.mosseUmane || 0) + 1;   // per la Sala: dopo quante mosse si lascia (services/sala)
      afterMove(table, m, games, now, { persona: true, ...(aParte ? { turno } : {}) });
      return done();
    }
    // con il ritmo «calmo» il computer aspetta un tocco dopo una presa (studio «Dove e contro chi», P2): lo dà chiunque
    // abbia un posto nella partita
    case 'continua': {
      if (table.phase !== 'partita' || !table.aspetta) return fail('continua', 'Non c’è niente da aspettare.');
      if (!table.seats.includes(me.id)) return fail('posto', 'Non hai un posto in questa partita.');
      table.aspetta = false;
      table.botAt = now + TABLE_LIMITS.dopoPausaMs;
      return done();
    }
    case 'lega': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      if (msg.code == null){ table.lega = null; return done(); }
      if (table.anonimo) return fail('lega', 'Un tavolo aperto a tutti non può giocare per una lega.');
      if (!leghe) return fail('lega', 'Le leghe si giocano al tavolo online.');
      if (!isCodiceLega(msg.code)) return fail('lega', 'Il codice della lega è sbagliato.');
      let info = null;
      try { info = await leghe.info(msg.code, hashLega(me)); } catch { return fail('lega', 'Non siamo riusciti ad aprire la lega. Riprova tra poco.'); }
      if (!info) return fail('lega', 'Non sei in questa lega, oppure il codice è sbagliato.');
      if (info.stato !== 'in-corso') return fail('lega', 'Questa lega è finita.');
      table.lega = { code: info.code, nome: info.nome, giochi: info.giochi, fine: typeof info.fine === 'number' ? info.fine : null, inizio: typeof info.inizio === 'number' ? info.inizio : null, formula: typeof info.formula === 'string' ? info.formula : 'punti' };
      return done();
    }
    // G26: la TV mostra un codice di 4 lettere; il capotavola lo scrive e il tavolo le dice dove andare. Risposta solo a
    // chi l'ha chiesto (risposta: { t: 'tv-collegata' }); dopo la TV arriva come ogni TV (table.tv)
    case 'collega-tv': {
      if (!capo) return fail('capotavola', 'Solo il capotavola può collegare la TV.');
      if (!schermi) return fail('tv-online', 'In questo caso la TV si collega con il codice del tavolo.');
      if ((table.sbagliTv || 0) >= TABLE_LIMITS.collegaTentativi) return fail('tv-tentativi', 'Troppi codici sbagliati: sulla TV scrivi il codice del tavolo.');
      const codice = typeof msg.schermo === 'string' ? msg.schermo.trim().toUpperCase() : '';
      let esito = 'non-trovato';
      if (isCodiceSchermo(codice)){
        try { esito = await schermi.collega(codice, table.code); } catch { return fail('tv-non-risponde', 'La TV non risponde: riprova tra poco.'); }
      }
      if (esito === 'fatto') return { ok: true, changed: false, risposta: { t: 'tv-collegata' } };
      if (esito === 'nessuna-tv') return fail('tv-assente', 'La TV non è più collegata. Apri di nuovo Desco sulla TV e scrivi qui il nuovo codice.');
      table.sbagliTv = (table.sbagliTv || 0) + 1;      // non esce nelle viste; chi ospita lo salva con il tavolo
      return fail('tv-codice', 'Il codice è sbagliato o è scaduto. Controlla quello che la TV mostra ora.');
    }
    case 'sostituto': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      if (typeof msg.si !== 'boolean') return fail('sostituto', 'Scegli «Aspettiamo» o «Gioca il computer».');
      table.sostituto = msg.si;
      return done();
    }
    case 'tempo': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      if (!TEMPI_MOSSA.includes(msg.tempo)) return fail('tempo', 'Scegli «Nessun limite di tempo», «30 secondi» o «1 minuto».');
      if (table.aperto && !msg.tempo) return fail('tempo', 'Al tavolo aperto a tutti c’è sempre un tempo per la mossa: 30 secondi o 1 minuto.');
      table.tempo = msg.tempo;
      return done();
    }
    case 'ritmo': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      if (!Object.hasOwn(RITMI, msg.ritmo)) return fail('ritmo', 'Scegli «Normale» o «Calmo».');
      table.ritmo = msg.ritmo;
      return done();
    }
    // ogni quanti secondi il tavolo fa la sua mossa (rules.passo: i numeri della Tombola). Il capotavola lo sceglie prima
    // della partita e lo cambia quando vuole: vale già per il numero che si sta aspettando
    case 'passo': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      const p = games[table.game]?.rules.passo;
      if (!p) return fail('passo', 'In questo gioco non c’è un tempo da scegliere.');
      if (!passoValido(p, msg.passo)) return fail('passo', `Scegli da ${p.min} a ${p.max} secondi.`);
      table.passo = msg.passo;
      ripunta(table, games, now);
      return done();
    }
    // pausa e ripresa della mossa che il tavolo fa da solo, nei giochi che la permettono (rules.passo)
    case 'pausa': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.phase !== 'partita' || !games[table.game]?.rules.passo) return fail('pausa', 'Adesso non c’è niente da fermare.');
      if (typeof msg.si !== 'boolean') return fail('pausa', 'Scegli «Pausa» o «Riprendi».');
      if (msg.si === !!table.fermo) return { ok: true, changed: false };
      if (msg.si){ table.fermo = { resta: Math.max(0, (table.auto?.at ?? now) - now) }; table.auto = null; return done(); }
      const { resta } = table.fermo;
      table.fermo = null;
      puntaAutomatica(table, matchOf(table, games), games, now);
      if (table.auto){
        const intera = table.auto.at - now;
        table.auto.at = now + Math.max(TABLE_LIMITS.ripresaMs, Math.min(resta, intera));
        table.auto.da = table.auto.at - intera;
      }
      return done();
    }
    // la voce e gli effetti sulla TV (packages/narratore/src/impostazioni.js): solo le scelte che si conoscono
    case 'audio': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      const nuovo = unisciAudio(table.audio, msg.audio, table.game);
      if (!nuovo) return fail('audio', 'Questa scelta non è disponibile.');
      table.audio = nuovo;
      ripunta(table, games, now);   // con la voce spenta (o accesa) il numero dopo può uscire prima (o deve aspettare)
      return done();
    }
    // «Ascolta»: la TV dice una frase di prova con il volume di adesso (n le conta: ogni schermo ne dice una volta sola)
    case 'prova-voce': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.provaVoce && now - table.provaVoce.at < TABLE_LIMITS.provaVoceMs) return { ok: true, changed: false };
      table.provaVoce = { n: (table.provaVoce?.n || 0) + 1, at: now };
      return done();
    }
    // la tovaglia del tavolo (packages/giocatore/src/tovaglie.js): la sceglie il capotavola, anche in partita (si guarda e
    // basta, non cambia niente del gioco); solo quelle che oggi ci sono
    case 'tovaglia': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (typeof msg.tovaglia !== 'string' || !TOVAGLIE.includes(msg.tovaglia) || !tovagliaDisponibile(msg.tovaglia, new Date(now))) return fail('tovaglia', 'Questa tovaglia oggi non è disponibile.');
      table.tovaglia = msg.tovaglia;
      return done();
    }
    case 'salotto': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      if (table.phase === 'partita') rapportoInterrotta(table, me, now);   // «Interrompi»: in una partita di lega resta scritto
      table.phase = 'salotto'; table.match = null; table.botAt = null; table.richieste = []; table.sigillo = null;
      return done();
    }
    case 'coppie': {
      if (!capo) return fail('capotavola', 'Solo il capotavola può formare le coppie.');
      if (table.phase === 'partita') return fail('iniziata', 'C’è una partita in corso.');
      if (!coppieOf(table, games)) return fail('coppie', 'Con il numero di persone sedute al tavolo, in questo gioco non si può giocare a coppie.');
      if (!coppieValide(msg.coppie, table.members.map((m) => m.id))) return fail('coppie', 'Ogni coppia deve essere formata da due persone del tavolo.');
      table.coppie = msg.coppie.map((p) => p.slice());
      return done();
    }
    case 'conferma-posto': {
      if (!capo) return fail('capotavola', 'Può deciderlo solo il capotavola.');
      const r = (table.richieste || []).find((x) => x.id === msg.id);
      if (!r || table.phase !== 'partita') return fail('posto', 'Nessuno chiede più questo posto.');
      table.richieste = table.richieste.filter((x) => x !== r);
      const m = table.members.find((x) => x.id === r.id);
      if (msg.si !== true) return done();
      // il posto è tornato collegato nel frattempo: resta alla chiave di prima (la richiesta è caduta, lo stato lo dice)
      if (!postoLibero(table, m, online)) return { ...fail('posto', `Il posto di ${m?.name || 'questa persona'} è di nuovo collegato. La partita non è cambiata.`), changed: true };
      passaPosto(table, m, r.keyHash);
      return done();
    }
    case 'esci': {
      if (table.phase === 'partita' && table.seats.includes(me.id)) return fail('iniziata', 'Il posto resta tuo per tutta la partita: puoi rientrare quando vuoi.');
      esceDalTavolo(table, me, online);
      att.id = null;
      return done();
    }
    case 'lascia': {
      // «Lascia la partita» (appunti di Sergio dell'11/12/2026): chi è seduto esce davvero, anche a partita in corso.
      // Dove c'è il computer e resta almeno un'altra persona, il computer (livello normale) gioca al suo posto fino
      // alla fine: il posto non si riprende e per la partita vale come lasciato (niente punti: sostituitiPartita).
      // Altrimenti (gioco senza computer, o nessun'altra persona seduta) la partita si interrompe per tutti.
      if (table.phase !== 'partita' || !table.seats.includes(me.id)) return fail('partita', 'Non sei seduto in una partita.');
      lasciaPartita(table, me, { games, online, now });
      att.id = null;
      return done();
    }
    default: return fail('messaggio', 'Messaggio sconosciuto.');
  }
}

/** Da chiamare quando scade botAt: fa giocare il computer. Restituisce true se qualcosa è cambiato. */
export function tick(table, { games, now = Date.now(), rnd = Math.random } = {}){
  // mazzo sigillato: finita l'attesa, la partita parte con i numeri arrivati (chi non ha risposto resta fuori)
  if (table.mescola && now >= table.mescola.fino){ iniziaPartita(table, games, now); return true; }
  // tempo per mossa scaduto: il computer fa una mossa al posto di chi doveva giocare (livello normale)
  // l'estrazione da sola (Tombola, Cavadduzzu): la mossa la fa il tavolo, al posto di chi estrae
  if (table.phase === 'partita' && table.auto && now >= table.auto.at){
    const m = matchOf(table, games), a = m && automaticaDi(table, m, games);
    // tutti i telefoni scollegati (cade il Wi-Fi di casa): un gioco con l'orologio aspetta e riguarda tra poco
    if (a?.conPersone){
      const seduti = humans(table).filter((y) => table.seats.includes(y.id));
      if (seduti.length && seduti.every((y) => table.assenti?.[y.id] != null)){ table.auto = { ...table.auto, at: now + TABLE_LIMITS.nessunoMs, ferma: true }; return false; }
    }
    table.auto = null;
    if (a){
      const aParte = !!games[table.game].rules.aParte?.(a.action, m.state()), turno = m.status().turn;
      m.act(a.seat, preparata(table, m, games, a.action)); afterMove(table, m, games, now, aParte ? { turno } : {}); return true;
    }
  }
  if (table.phase === 'partita' && table.scade && now >= table.scade.at){
    const m = matchOf(table, games), x = m && mosseATempo(table, m, games);
    const lunga = !!table.scade.lunga;
    // l'attesa lunga non vale con tutti scollegati (cade il Wi-Fi di casa): il tavolo aspetta e riguarda più tardi
    const seduti = humans(table).filter((y) => table.seats.includes(y.id));
    if (lunga && seduti.length && seduti.every((y) => table.assenti?.[y.id] != null)){ table.scade = { ...table.scade, at: now + TABLE_LIMITS.attesaMs }; return false; }
    table.scade = null;
    if (x){
      const fatti = [];
      for (const y of [x, ...(x.altri || [])]){
        let scelta = null;
        const legal = y === x ? x.legal : m.legal(y.seat).filter((a) => y.legal.some((b) => sameMove(a, b)));
        if (!legal.length) continue;
        if (!x.servizio) try { scelta = games[table.game].bot(m.view(y.seat), legal, { level: 'normale', rnd }); } catch { /* vale la prima */ }
        m.act(y.seat, legal.some((a) => sameMove(a, scelta)) ? scelta : legal[0]);
        if (!x.servizio){
          fatti.push(y.id);
          if (!(table.sostituitiPartita ||= []).includes(y.id)) table.sostituitiPartita.push(y.id);
        }
        if (m.status().over) break;
      }
      if (fatti.length) table.scaduto = { id: fatti[0], ...(fatti.length > 1 ? { ids: fatti } : {}), n: (table.scaduto?.n || 0) + 1, ...(lunga ? { lunga: true } : {}) };
      afterMove(table, m, games, now);
      return true;
    }
  }
  if (table.botAt == null || now < table.botAt || table.phase !== 'partita') return false;
  const m = matchOf(table, games);
  const bm = botMove(table, m, games);
  if (!bm){ table.botAt = null; return false; }
  const member = table.members.find((x) => x.id === table.seats[bm.seat]);
  // una mossa del computer che non è tra quelle valide (o un errore nel suo codice) non ferma il tavolo: vale la prima
  // mossa valida. Altrimenti act() lancia, la sveglia non si ripunta e la partita resta ferma per tutti.
  let scelta = null;
  // chi gioca al posto di una persona scollegata ha il livello normale
  try { scelta = games[table.game].bot(m.view(bm.seat), bm.legal, { level: member.bot || 'normale', rnd }); } catch { /* vale la prima */ }
  const action = bm.legal.some((a) => sameMove(a, scelta)) ? scelta : bm.legal[0];
  const aParte = !!games[table.game].rules.aParte?.(action, m.state()), turno = m.status().turn;
  m.act(bm.seat, action);
  afterMove(table, m, games, now, aParte ? { turno, computer: true } : {});
  return true;
}

/** Ciò che un collegamento può sapere. online: insieme degli id dei giocatori collegati in questo momento;
 *  tvs: quante TV sono collegate (table.tv: il telefono sa se la TV del tavolo c'è, senza un pulsante TV in partita).
 *  entrando: quanti telefoni sono collegati e non hanno ancora detto il nome (table.entrando: «Sta entrando» nel salotto). */
export function stateFor(table, att, { games, online = new Set(), tvs = 0, entrando = 0, now = Date.now() } = {}){
  const me = memberOf(table, att);
  const capo = capoOf(table);
  const out = {
    t: 'stato',
    table: {
      code: table.code, phase: table.phase, game: table.game, options: table.options, played: table.played, tv: tvs, entrando, ritmo: RITMI[table.ritmo] && !passoDi(table, games) ? table.ritmo : 'normale', audio: audioDi(table), tovaglia: tovagliaDelTavolo(table.tovaglia), reazioni: !table.reazioniNo, aspetta: table.phase === 'partita' && !!table.aspetta, sostituto: !!table.sostituto, tempo: TEMPI_MOSSA.includes(table.tempo) ? table.tempo : 0,
      lega: table.lega ? { code: table.lega.code, nome: table.lega.nome, conta: !!table.game && table.lega.giochi.includes(table.game), giochi: table.lega.giochi, fine: table.lega.fine ?? null, inizio: table.lega.inizio ?? null, formula: table.lega.formula || 'punti' } : null,
      esitoLega: table.phase === 'fine' && table.esitoLega?.played === table.played ? table.esitoLega : null,
      serata: table.serata?.partite > 0 ? { partite: table.serata.partite, voci: table.members.map((m) => ({ id: m.id, n: table.serata.vittorie[m.id] || 0 })) } : null,
      members: table.members.map((m, i) => ({ id: m.id, name: m.name, bot: m.bot, colore: m.colore || (i % 8) + 1, ...(m.animale ? { animale: m.animale } : {}), capo: capo?.id === m.id, on: !!m.bot || online.has(m.id), pronto: !m.bot && !!m.pronto, ...(sostituito(table, m.id) ? { sost: true } : {}), ...(m.via ? { via: true } : {}), seat: table.phase === 'salotto' ? null : (table.seats.indexOf(m.id) < 0 ? null : table.seats.indexOf(m.id)) })),
    },
    me: me ? { id: me.id, name: me.name, capo: capo?.id === me.id, seat: null } : null,
  };
  if (capo?.lingua) out.table.lingua = capo.lingua;
  // aperto a tutti, e quante persone possono ancora entrare; anonimo: i nomi sono quelli degli animali (li scrive la
  // pagina nella sua lingua). Al capotavola, prima di scegliere: questo tavolo si può aprire?
  if (table.aperto) out.table.aperto = { liberi: postiLiberi(table, games) };
  if (table.anonimo) out.table.anonimo = true;
  if (me && capo?.id === me.id && !nonSiApre(table)) out.table.siApre = true;
  // tempo per mossa: a chi tocca e quanti millisecondi restano (ogni schermo conta da quando riceve lo stato: gli
  // orologi dei telefoni non sono quello del tavolo); l'ultima mossa fatta dal computer a tempo scaduto (n le conta)
  if (table.phase === 'partita' && table.scade) out.table.scade = { seat: table.scade.seat, restano: Math.max(0, table.scade.at - now), ...(table.scade.lunga ? { lunga: true } : {}) };
  // il tempo di un gioco con l'orologio (rules.automatica con fisso): quanto resta e quanto era in tutto. Lo tiene il
  // tavolo: chi si collega a turno partito vede il tempo che resta davvero, uguale per tutti
  if (table.phase === 'partita' && table.auto?.ms && !table.auto.ferma) out.table.orologio = { restano: Math.max(0, table.auto.at - now), ms: table.auto.ms, ...(table.auto.chiave != null ? { chiave: table.auto.chiave } : {}) };
  // ogni quanti secondi esce un numero, e se è in pausa: li vedono tutti
  if (passoDi(table, games)){
    out.table.passo = passoDi(table, games);
    if (table.phase === 'partita' && table.auto) out.table.prossimo = Math.max(0, table.auto.at - now);   // tra quanto esce il numero dopo: la voce sa quanto tempo ha
  }
  if (table.phase === 'partita' && table.fermo) out.table.fermo = true;
  // nessuno gioca più: tra quanto si chiude il tavolo (telefoni e TV chiedono «C’è ancora qualcuno?»)
  if (table.avvisato && table.nessunoDa === null) out.table.inattivo = { restano: Math.max(0, chiusuraDi(table) - now) };
  if (table.provaVoce) out.table.provaVoce = table.provaVoce.n;
  if (table.phase === 'partita' && table.scaduto) out.table.scaduto = table.scaduto;
  // G26: al tavolo da solo non si invita nessuno (la pagina non mostra «Invita»); il proprietario non esce mai
  if (table.solo) out.table.solo = true;
  // chi ha lasciato la partita per ultimo (n li conta): i telefoni e la TV lo dicono una volta
  if (table.lasciato) out.table.lasciato = table.lasciato;
  // le reazioni ancora da mostrare (G14): il numero n dice alla TV quali ha già visto
  const vive = (table.reazioni || []).filter((x) => x.at >= (table.touchedAt || 0) - REAZIONE_MS);
  if (vive.length) out.table.reazioniOra = vive.map(({ n, id, r }) => ({ n, id, r }));
  // chi ha vinto l'ultima partita (G14, la fine che festeggia): id dei giocatori; vuoto per una patta o un gioco senza vincitori
  if (table.phase === 'fine' && Array.isArray(table.vinti)) out.table.vinti = table.vinti;
  // le coppie (backlog 3): chi gioca con chi, per tutti (non è un segreto); nei giochi che non sono a coppie non c'è
  const cp = coppieOf(table, games);
  if (cp) out.table.coppie = cp;
  if (table.match && table.phase !== 'salotto'){
    const m = matchOf(table, games);
    const seat = me && !(me.nuovo && table.phase === 'fine') ? table.seats.indexOf(me.id) : -1;
    out.view = m.view(seat >= 0 ? seat : null);
    out.legal = seat >= 0 ? legalAt(table, m, seat, online, games) : [];
    out.status = m.status();
    if (out.me) out.me.seat = seat >= 0 ? seat : null;
    // mazzo sigillato: l'impronta del mazzo a tutti; a partita finita (mai prima) la prova completa
    if (table.sigillo){
      out.table.impronta = table.sigillo.impronta;
      if (table.phase === 'fine'){
        const { seme, numeri, saltati } = table.sigillo, s = table.match;
        out.prova = { game: s.game, seats: s.seats, options: s.options, seme, numeri, saltati, log: s.log };
      }
    }
  }
  // l'impronta del via appena dato: ogni telefono seduto risponde con il suo numero
  if (table.mescola) out.table.mescola = { impronta: table.mescola.impronta };
  // sfida del giorno (G14): il telefono la nomina, prima e durante la partita e alla fine
  if (table.sfida) out.table.sfida = table.sfida.giorno;
  else if (table.sfidaFinita && table.phase === 'fine') out.table.sfida = table.sfidaFinita;
  // riprendi il tuo posto (backlog 11): il codice del posto solo a chi ci siede, durante la partita; le richieste dei
  // telefoni nuovi solo al capotavola (il nome scritto sul telefono nuovo, mai la chiave); a un telefono che ha chiesto
  // un posto, a che punto è la sua richiesta
  if (out.me?.seat != null && table.phase === 'partita' && me.codice) out.me.codice = me.codice;
  if (out.me?.capo && table.phase === 'partita'){
    const rq = (table.richieste || []).filter((r) => postoLibero(table, table.members.find((x) => x.id === r.id), online));
    if (rq.length) out.richieste = rq.map((r) => ({ id: r.id, nome: r.nome, at: r.at }));
  }
  // (solo in partita: a fine partita o dopo «Interrompi» la richiesta finisce con la partita, non è un no)
  if (!me && att?.role === 'p' && att.chiede && table.phase === 'partita'){
    const { id, keyHash } = att.chiede, x = table.members.find((y) => y.id === id);
    const attesa = (table.richieste || []).some((r) => r.id === id && r.keyHash === keyHash) && postoLibero(table, x, online);
    out.posto = { id, stato: x?.keyHash === keyHash ? 'si' : attesa ? 'attesa' : 'no' };
  }
  return out;
}

/** Il tavolo è da chiudere? Se nessuno ha ancora segnato chi c'è (un tavolo nato prima di questa regola): 6 ore. */
export function isExpired(table, now, live){
  const fine = chiusuraDi(table);
  return fine == null ? live === 0 && now - table.touchedAt > TABLE_LIMITS.idleTtlMs : now >= fine;
}

/** Le regole della sveglia del tavolo (Durable Object «Table», durable.js). minMs: la sveglia non parte mai prima di
 *  così (una scadenza già passata non la fa ripartire subito, all'infinito); ricontrolloMs: con il tavolo fermo da più
 *  di idleTtlMs ma ancora collegato (una TV lasciata accesa) si ricontrolla dopo questo tempo; maxPerFinestra allarmi
 *  in finestraMs: oltre, il tavolo smette di riprogrammarsi finché non arriva un messaggio (rete di sicurezza). Il
 *  computer gioca al più ogni TABLE_LIMITS.botDelayMs, cioè circa 55 volte al minuto. */
export const SVEGLIA = Object.freeze({ minMs: 1000, ricontrolloMs: 30 * 60 * 1000, finestraMs: 60 * 1000, maxPerFinestra: 120 });

/** Quando richiamare il tavolo: la prima tra la mossa o la scadenza (wakeAt), il nuovo tentativo di scrivere le
 *  partite e la chiusura del tavolo dove nessuno gioca più; mai prima di now + SVEGLIA.minMs. Il 15/12/2026 un tavolo con una TV
 *  collegata da più di 6 ore aveva la chiusura (touchedAt + idleTtlMs) nel passato: l'allarme ripartiva ogni 39 ms,
 *  per un'ora e mezza, e ogni giro scriveva nello storage (oltre 100.000 scritture in un giorno). */
export function prossimaSveglia(table, now = Date.now()){
  const wake = wakeAt(table, now);
  const pending = table.daScrivere?.length > 0, dopo = table.scriviDopo ?? 0;
  const retry = pending ? (dopo > now ? dopo : now + PENDING.retryMs) : null;
  // chiusura già passata: il tavolo è ancora collegato (o ha partite da scrivere), si guarda di nuovo più tardi
  const idle = chiusuraDi(table) ?? (table.touchedAt || 0) + TABLE_LIMITS.idleTtlMs;
  const chiusura = idle > now ? idle : now + SVEGLIA.ricontrolloMs;
  return Math.max(Math.min(...[wake, retry, chiusura].filter((x) => x != null)), now + SVEGLIA.minMs);
}
