// Collegamento a un tavolo: WebSocket verso il tavolo autorevole, con ripresa automatica. Il giocatore è un
// «ospite»: una chiave casuale salvata sul telefono lo fa ritrovare al suo posto se la pagina si ricarica.
// Prove: test/hub/rete.test.mjs (ripresa con orologio finto), tools/e2e/hub-rete.mjs (rete tolta nel browser).
import { ANIMALI, animaleValido, coloreValido } from '../../../packages/giocatore/src/avatar.js';
import { consenso } from './consenso.js';
import { LINGUA } from './lingua.js';
import { eProva } from './presenza.js';
import { paroleTavolo, paroleTavoloPronte, daTavolo, statoTradotto, nomiAperti } from './parole-tavolo.js';
import { createTable, handle, tick, stateFor, presence, wakeAt } from '../../../services/table/src/table.js';

const store = {
  get(k){ try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v){ try { localStorage.setItem(k, v); } catch { /* navigazione privata */ } },
};
let memKey = null;
export function guestKey(){
  let k = store.get('desco.chiave') || memKey;
  if (!k){
    const b = new Uint8Array(16); crypto.getRandomValues(b);
    k = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    store.set('desco.chiave', k); memKey = k;
  }
  return k;
}
export const savedName = () => store.get('desco.nome') || '';
export const saveName = (n) => store.set('desco.nome', n);
/** L'animale e il colore di questo telefono (G14, packages/giocatore): la prima volta un animale a caso, poi quello
 *  scelto. Il colore 0 vuol dire «quello che c'è» (il tavolo dà il primo libero). */
export function savedAnimale(){
  let a = animaleValido(store.get('desco.animale'));
  if (!a){ a = ANIMALI[Math.floor(Math.random() * ANIMALI.length)].id; store.set('desco.animale', a); }
  return a;
}
export const saveAnimale = (a) => { if (animaleValido(a)) store.set('desco.animale', a); };
export const savedColore = () => coloreValido(Number(store.get('desco.colore'))) || 0;
export const saveColore = (c) => store.set('desco.colore', String(coloreValido(Number(c)) || 0));
/** Il saluto al tavolo: nome, chiave, animale e colore (G14). */
const ciao = (name) => ({ t: 'ciao', name, key: guestKey(), lingua: LINGUA, animale: savedAnimale(), ...(savedColore() ? { colore: savedColore() } : {}) });

/** Questo telefono lascia il tavolo CODE senza passare dal suo collegamento, che può non esserci più (la pagina d'inizio,
 *  il Profilo): POST /api/tavoli/CODE/uscita (services/table/src/table.js, uscita).
 *  quando: 'ora' (è uscito dall'account: si riprova due volte) → Promise; 'chiusa' (la pagina se ne va: parte anche a
 *  pagina chiusa, sendBeacon) e il tavolo aspetta un minuto, perché può essere una ricarica. */
export function diUscita(code, quando = 'ora', { prove = 3, attesaMs = 1000 } = {}){
  const url = `/api/tavoli/${code}/uscita`, body = JSON.stringify({ key: guestKey(), quando });
  if (quando === 'chiusa'){
    try { if (navigator.sendBeacon?.(url, body)) return Promise.resolve(); } catch { /* browser senza sendBeacon */ }
    return fetch(url, { method: 'POST', body, keepalive: true }).then(() => {}, () => {});
  }
  return fetch(url, { method: 'POST', body, keepalive: true }).then((r) => { if (r.status >= 500) throw new Error('server'); })
    .catch(() => (prove > 1 ? new Promise((ok) => setTimeout(ok, attesaMs)).then(() => diUscita(code, quando, { prove: prove - 1, attesaMs })) : undefined));
}

/** Il segno della pagina della TV (services/table/src/table.js, schermoDi): 16 cifre esadecimali a caso. */
export function segno(){
  const b = new Uint8Array(8); crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

/** Un tavolo da soli (G26): aperto da un ospite contro il computer, il server non fa sedere altre persone. La vista lo
 *  dice con table.solo: true (services/table/src/table.js, stateFor). Niente «Invita» né QR. */
export const tavoloSolo = (st) => st?.table?.solo === true;
/** Apre un tavolo nuovo sul server → il codice. modo: 'amici' o 'computer' (G26, docs/piattaforma/10-account-e-tavoli.md:
 *  con l'apertura per account, «amici» chiede un account entrato). Il server risponde 201 { code }, 401 { error:
 *  'serve-account' }, 429 { error: 'troppe-richieste' } (retry-after: 60), 400 o 413 per un corpo sbagliato. Gli errori
 *  hanno .codice quando la pagina deve fare qualcosa: 'serve-account' (401: il foglio dell'account), 'troppe-richieste'. */
let tavoliAperti = 0;   // da questa pagina: il primo porta primo: true (statistiche, la prima partita di ogni visita)
export async function createTableOnline(modo = 'amici'){
  // campagna: da quale link è arrivata questa pagina (presto.js, solo in memoria), per le statistiche del tavolo; solo
  // con «Accetta» nel riquadro «Cookie e statistiche» (G28, consenso.js)
  const campagna = consenso() === 'si' && typeof globalThis.__descoCampagna === 'string' && globalThis.__descoCampagna ? globalThis.__descoCampagna : undefined;
  const primo = tavoliAperti === 0 || undefined;
  // una prova non si conta; il primo tavolo di una visita contata dice quante visite arrivano a un tavolo
  const prova = eProva() || undefined, visita = (primo && !prova && globalThis.__descoContata === true) || undefined;
  const r = await fetch('/api/tavoli', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ modo: modo === 'computer' ? 'computer' : 'amici', campagna, primo, prova, visita }) });
  if (!r.ok){
    const d = await r.json().catch(() => null), codice = d?.error || '';
    if (r.status === 401 && codice === 'serve-account') throw Object.assign(new Error('Per aprire un tavolo con gli amici serve un account.'), { codice });
    if (r.status === 429) throw Object.assign(new Error('Hai aperto troppi tavoli di fila. Riprova tra un minuto.'), { codice: 'troppe-richieste' });
    if (r.status === 503 && codice === 'manutenzione') throw Object.assign(new Error('Desco è in manutenzione: potrai aprire un nuovo tavolo tra poco.'), { codice });
    throw new Error('Non siamo riusciti ad aprire il tavolo. Riprova tra poco.');
  }
  tavoliAperti++;
  return (await r.json()).code;
}

/** Ripresa del collegamento (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1, voce 1): attesa prima del
 *  tentativo dopo n fallimenti di fila, 800 ms, 1,6 s, 3,2 s, 6,4 s, poi sempre 8 s; un tentativo che in 10 s non si
 *  apre si lascia (rete ferma: altrimenti resterebbe appeso per minuti).
 *  Collegamento vivo (idee da Super Shot, site/js/tennis/link-life.js e racchetta.js; codice nostro): ogni messaggio
 *  dal tavolo è un segno di vita. A pagina visibile un battito («ping») ogni battitoMs dall'ultimo messaggio, e
 *  rispostaMs per la risposta: un collegamento muto (socket aperto ma strada morta: dal Wi-Fi ai dati, una galleria) si
 *  nota in 10 s al più. A pagina nascosta nessun battito. Finestre più brevi quando c'è un motivo per controllare
 *  subito: ritornoMs al ritorno della pagina, reteMs quando torna o cambia la rete, mossaMs dopo un messaggio al tavolo
 *  (il tavolo risponde sempre, con uno stato o un errore). Una finestra che scade con più di ritardoMs di ritardo vuol
 *  dire che la pagina stessa era ferma: quel giro non giudica (battito nuovo, finestra ritornoMs). spintaMs: un tocco
 *  a collegamento chiuso fa subito un tentativo, al più uno ogni spintaMs. */
export const RIPRESA = Object.freeze({ primaMs: 400, massimoMs: 8000, aperturaMs: 10000, battitoMs: 5000, rispostaMs: 5000,
  ritornoMs: 3000, reteMs: 4000, mossaMs: 4000, ritardoMs: 2500, spintaMs: 1000, salutoMs: 3000 });
/** I messaggi al tavolo che possono aspettare una lega (send), o a cui il tavolo può non rispondere («qui»): senza la
 *  finestra breve mossaMs. */
export const LENTI = Object.freeze(new Set(['lega', 'via', 'ancora', 'qui']));
export const attesaRipresa = (n) => Math.min(RIPRESA.massimoMs, RIPRESA.primaMs * 2 ** n);

/** Le barre del collegamento (main.js, linkBar), una per stato di onLink: ognuna dice solo ciò che net.js sa.
 *  4 è TABLE_LIMITS.tvs (services/table/src/table.js; la prova in test/hub/rete.test.mjs controlla che siano uguali). */
export const AVVISI_RETE = Object.freeze({
  attesa: 'Non c’è connessione. Ci ricollegheremo appena torna.',     // nessuna risposta dal sito: la rete non c'è (o non ancora)
  'non-risponde': 'Connessione persa. Ci stiamo ricollegando…', // il sito risponde e il tavolo c'è, ma il collegamento non si apre
  'troppe-tv': 'Hai già collegato 4 TV. Scollegane una per collegarne un’altra.',       // il tavolo rifiuta la quinta TV (429 'troppe-tv')
  troppi: 'Il tavolo è pieno. Riproveremo tra poco.',       // il tavolo rifiuta un collegamento in più (429 'troppi')
});

/**
 * role: 'tv' oppure 'p'. elenco: ci si è arrivati dall'elenco dei tavoli aperti a tutti (aperti.js). onState(stato) · onError({code,msg}) · onLink(stato): 'ok', 'assente' o uno degli stati di
 * AVVISI_RETE. Un collegamento che cade non chiude mai il tavolo sullo schermo: nuovi tentativi senza fine, subito
 * quando torna la rete («online», tipo di navigator.connection cambiato) o la pagina (visibilitychange, «resume»,
 * pageshow dalla cache), e a un messaggio mandato a collegamento chiuso (un tocco: la persona c'è). Dopo ogni
 * tentativo non riuscito una GET nuova a /api/tavoli/CODICE dice perché: nessuna risposta → 'attesa' (senza rete);
 * 200 { pieno } → 'troppe-tv' o 'troppi' (il tavolo rifiuta il collegamento: si riprova, un posto si può liberare);
 * 200 → 'non-risponde'; 404 { error: 'non-trovato' } → 'assente', e basta tentativi (un 404 di un proxy o di un portale
 * Wi-Fi non conta). pagehide chiude il collegamento pulito (il tavolo vede subito l'uscita e la pagina può entrare
 * nella cache del browser) ma non per sempre: al ritorno si riapre.
 * La TV manda un segno della pagina (schermo): ricollegandosi prende il posto del suo collegamento di prima.
 * Al collegamento il tavolo manda subito uno stato senza «me» (non sa ancora chi sei): dopo il saluto quello stato
 * aspetta la risposta (fino a 3 s), così chi è seduto non vede «Partita in corso» per un attimo.
 */
export function connectTable({ code, role, name, arrivo = false, elenco = false, onState: suStato, onError: suErrore, onLink, onAltro }){
  // le frasi del tavolo nella lingua di questa pagina (parole-tavolo.js): il primo stato aspetta che ci siano
  const pronte = (fn) => (paroleTavoloPronte() ? fn() : void paroleTavolo().then(() => { if (!closed) fn(); }));
  const onState = suStato && ((m) => pronte(() => suStato(nomiAperti(statoTradotto(m)))));
  const onError = suErrore && ((m) => pronte(() => suErrore({ ...m, msg: daTavolo(m.msg) })));
  paroleTavolo();
  let ws = null;            // il collegamento di adesso, in apertura o aperto; null tra un tentativo e l'altro
  let closed = false;       // la pagina l'ha chiuso, oppure il tavolo non c'è: niente più tentativi
  let fails = 0;            // tentativi falliti di fila: l'attesa cresce con questi
  let retry = null, limite = null, battito = null, verifica = null, myName = name;
  let muto = null;          // si aspetta una risposta dal tavolo: { entro (Date.now() della scadenza), timer }
  let partito = -Infinity;  // quando è partito l'ultimo tentativo (Date.now())
  let andata = false;       // collegamento chiuso da pagehide: si riapre al ritorno della pagina
  let saluto = null;        // saluto mandato e risposta non ancora arrivata: { stato, timer }
  let perche = 'attesa';    // perché il collegamento non c'è, secondo l'ultima GET (cerca)
  let detto = null;         // l'ultimo stato detto alla pagina
  const di = (s) => { if (s !== detto){ detto = s; onLink?.(s); } };
  const win = typeof window !== 'undefined' ? window : globalThis, doc = typeof document !== 'undefined' ? document : null;
  const nascosta = () => doc?.visibilityState === 'hidden';
  const chi = role === 'tv' ? `role=tv&schermo=${segno()}` : `role=${role}`;
  const url = `${location.origin.replace(/^http/, 'ws')}/api/tavoli/${code}/ws?${chi}`;
  // chi arriva da un link o da un QR (table.js, nonSiSiede): 1 la prima volta, 2 se si ricollega o ricarica prima di sedersi
  let arriva = !arrivo ? 0 : globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.type === 'reload' ? 2 : 1;
  const hello = () => {
    if (role !== 'p' || !(myName || store.get(`desco.seduto.${code}`))) return;
    // dall'elenco dei tavoli aperti a tutti: se nel frattempo il tavolo è tornato privato non ci si siede (table.js)
    send({ ...ciao(myName || ''), ...(elenco ? { elenco: true } : {}) });
    saluto = { stato: null, timer: setTimeout(risposto, RIPRESA.salutoMs) };
  };
  /** La risposta al saluto è arrivata (o non arriva): lo stato tenuto da parte, se c'è, passa alla pagina. */
  function risposto(){ if (!saluto) return; clearTimeout(saluto.timer); const st = saluto.stato; saluto = null; if (st) onState?.(st); }
  function open(){
    if (closed || ws) return;
    clearTimeout(retry); retry = null;
    partito = Date.now(); andata = false;
    const sock = ws = new WebSocket(arriva ? `${url}&arrivo=${arriva}` : url);
    limite = setTimeout(() => { if (sock === ws && sock.readyState === 0) perso(); }, RIPRESA.aperturaMs);
    sock.onopen = () => {
      if (sock !== ws) return;
      clearTimeout(limite); limite = null;
      if (arriva) arriva = 2;
      fails = 0; perche = 'attesa'; di('ok'); hello();
      prossimo();
    };
    sock.onmessage = (e) => {
      if (sock !== ws) return;
      vivo();                                   // ogni messaggio dice che il collegamento è vivo
      if (e.data === 'pong') return;
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'stato'){
        if (saluto && !m.me){ saluto.stato = m; return; }   // il tavolo non sa ancora chi sei: si aspetta la risposta
        if (saluto){ clearTimeout(saluto.timer); saluto = null; }
        if (m.me){ arriva = 0; store.set(`desco.seduto.${code}`, '1'); }
        onState?.(m);
      } else if (m.t === 'errore'){ risposto(); onError?.(m); }
      else if (typeof m.t === 'string') onAltro?.(m);   // le risposte a una sola richiesta (G26: { t: 'tv-collegata' })
    };
    sock.onclose = () => { if (sock === ws) perso(); };
  }
  /** Lascia il collegamento di adesso, senza aspettarne la chiusura (con la rete ferma close() resta in sospeso).
   *  codice: 1000 quando la pagina se ne va (chiusura pulita). */
  function stacca(codice){
    const sock = ws; ws = null;
    clearTimeout(limite); clearTimeout(battito); clearTimeout(muto?.timer); clearTimeout(saluto?.timer); limite = battito = muto = saluto = null;
    if (sock && sock.readyState < 2) try { if (codice) sock.close(codice); else sock.close(); } catch { /* */ }
  }
  /** Il collegamento non serve più (chiuso, muto, appeso, rete giù): lo si lascia e si riprova. Fino alla risposta
   *  della GET resta il perché di prima (dopo un collegamento riuscito: senza rete), così la barra non cambia a ogni
   *  tentativo; una pagina mai collegata resta su «Collegamento…» finché la GET non risponde. */
  function perso(){
    stacca();
    if (closed) return;
    fails++; if (detto !== null) di(perche);
    retry = setTimeout(open, attesaRipresa(fails));
    cerca();
  }
  /** Perché il collegamento non c'è? Una GET nuova al tavolo; senza risposta in 8 s si lascia perdere (senza rete).
   *  Conta solo una risposta del tavolo: 404 { error: 'non-trovato' } o 200 { code } con il codice giusto. Una GET
   *  alla volta, una per tentativo non riuscito: con l'attesa massima di 8 s, al più una ogni 8 s a rete giù. */
  function cerca(){
    if (verifica) return;
    const stop = typeof AbortController === 'function' ? new AbortController() : null;
    verifica = setTimeout(() => stop?.abort(), RIPRESA.massimoMs);
    Promise.resolve().then(() => fetch(`/api/tavoli/${code}?${chi}`, { cache: 'no-store', signal: stop?.signal }))
      .then(async (r) => {
        if (r.status !== 404 && r.status !== 200) return 'attesa';
        const b = await r.json();
        if (r.status === 404) return b?.error === 'non-trovato' ? 'assente' : 'attesa';
        if (b?.code !== code) return 'attesa';
        return b.pieno === 'troppe-tv' || b.pieno === 'troppi' ? b.pieno : 'non-risponde';
      })
      .catch(() => 'attesa')
      .then((esito) => {
        clearTimeout(verifica); verifica = null;
        if (closed || ws?.readyState === 1) return;
        if (esito === 'assente'){ chiudi(); di('assente'); return; }
        perche = esito; di(perche);
      });
  }
  /** È arrivato un messaggio: la finestra aperta si chiude, il prossimo battito conta da adesso. */
  function vivo(){ clearTimeout(muto?.timer); muto = null; prossimo(); }
  /** Il prossimo battito: a collegamento aperto, a pagina visibile e senza una risposta già attesa. */
  function prossimo(){
    clearTimeout(battito); battito = null;
    if (muto || ws?.readyState !== 1 || nascosta()) return;
    battito = setTimeout(() => { battito = null; controlla(RIPRESA.rispostaMs); }, RIPRESA.battitoMs);
  }
  /** Un battito, e ms per la risposta: se non arriva niente, il collegamento è muto e si riprende. */
  function controlla(ms){
    if (ws?.readyState !== 1) return;
    clearTimeout(battito); battito = null;
    try { ws.send('ping'); } catch { return perso(); }
    aspetta(ms);
  }
  /** Apre (o accorcia) la finestra della risposta: entro ms deve arrivare un messaggio qualunque. */
  function aspetta(ms){
    const entro = Date.now() + ms;
    if (muto && muto.entro <= entro) return;   // si aspetta già, e per meno
    clearTimeout(muto?.timer); clearTimeout(battito); battito = null;
    muto = { entro, timer: setTimeout(() => scade(entro), ms) };
  }
  /** La finestra è scaduta senza messaggi. Se scade con più di ritardoMs di ritardo, la pagina era ferma (telefono in
   *  tasca, timer sospesi): i messaggi in coda non sono ancora stati letti, quindi questo giro non giudica. */
  function scade(entro){
    muto = null;
    if (Date.now() - entro > RIPRESA.ritardoMs) return controlla(RIPRESA.ritornoMs);
    perso();
  }
  /** La rete o la pagina sono tornate: un battito con una finestra di ms se il collegamento sembra aperto; altrimenti
   *  subito un tentativo nuovo (anche al posto di uno ancora in apertura, partito sulla rete di prima). Un tentativo
   *  partito da meno di spintaMs al ritorno della pagina resta: dalla cache del browser arrivano di fila
   *  visibilitychange e pageshow, e il secondo non deve buttare via il collegamento aperto dal primo. Con la rete
   *  tornata o cambiata (reteMs) no: il tentativo in apertura può essere sulla rete di prima. */
  function subito(ms){
    if (closed) return;
    if (ws?.readyState === 1) return controlla(ms);
    if (ms === RIPRESA.ritornoMs && ws?.readyState === 0 && Date.now() - partito < RIPRESA.spintaMs) return;
    stacca(); open();
  }
  /** Un messaggio a collegamento chiuso: la persona c'è, si prova subito (non al posto di un tentativo in corso, e al
   *  più uno ogni spintaMs per i tocchi di fila). */
  function spinta(){
    if (closed || ws || Date.now() - partito < RIPRESA.spintaMs) return;
    open();
  }
  /** «offline»: la rete non c'è, qualunque cosa abbia detto l'ultima GET. */
  const giu = () => { if (closed) return; perche = 'attesa'; if (ws) perso(); else di(perche); };
  const tornata = () => subito(RIPRESA.reteMs);
  const visibile = () => {
    if (!nascosta()) return subito(RIPRESA.ritornoMs);
    clearTimeout(battito); clearTimeout(muto?.timer); battito = muto = null;   // pagina nascosta: niente battiti, nessun giudizio
  };
  const ripresa = () => { if (!nascosta()) subito(RIPRESA.ritornoMs); };   // «resume»: pagina sospesa e ripresa
  // pagina ripresa dalla cache del browser, o tornata dopo pagehide anche senza cache (il primo pageshow non conta)
  const dallaCache = (e) => { if (e?.persisted || andata) subito(RIPRESA.ritornoMs); };
  /** La pagina se ne va (si chiude, si ricarica, entra nella cache del browser): chiusura pulita, niente tentativi
   *  finché non torna (pageshow, visibilitychange, «online», un tocco). */
  const via = () => { if (closed) return; clearTimeout(retry); retry = null; stacca(1000); andata = true; };
  // Il tipo di rete (Chrome su Android: wifi, cellular…) cambiato davvero: la strada di prima può essere morta. Le stime
  // (rtt, downlink, effectiveType) cambiano di continuo e non contano; un browser che non dà il tipo non fa niente.
  const conn = typeof navigator !== 'undefined' ? navigator.connection : null;
  let tipo = conn?.type;
  const cambiata = () => {
    const t = conn?.type;
    if (typeof t !== 'string' || !t) return;
    const prima = tipo; tipo = t;
    if (typeof prima === 'string' && prima !== t) subito(RIPRESA.reteMs);
  };
  win.addEventListener?.('online', tornata); win.addEventListener?.('pageshow', dallaCache); win.addEventListener?.('offline', giu);
  win.addEventListener?.('pagehide', via);
  doc?.addEventListener?.('visibilitychange', visibile); doc?.addEventListener?.('resume', ripresa);
  try { conn?.addEventListener?.('change', cambiata); } catch { /* */ }
  function chiudi(){
    closed = true;
    clearTimeout(retry); clearTimeout(verifica); retry = verifica = null;
    win.removeEventListener?.('online', tornata); win.removeEventListener?.('pageshow', dallaCache); win.removeEventListener?.('offline', giu);
    win.removeEventListener?.('pagehide', via);
    doc?.removeEventListener?.('visibilitychange', visibile); doc?.removeEventListener?.('resume', ripresa);
    try { conn?.removeEventListener?.('change', cambiata); } catch { /* */ }
    stacca();
  }
  /** Manda un messaggio al tavolo. → true se è partito. A collegamento chiuso → false e un tentativo subito; dopo un
   *  messaggio partito il tavolo ha mossaMs per rispondere (uno stato o un errore: services/table/src/durable.js).
   *  Non per i messaggi che possono aspettare una lega (LENTI): il tavolo chiede alla lega, o è in fila dietro la
   *  consegna del rapporto di fine partita, e la risposta può arrivare dopo mossaMs senza che la rete sia morta. */
  function send(msg){
    if (ws?.readyState !== 1){ spinta(); return false; }
    try { ws.send(JSON.stringify(msg)); } catch { perso(); return false; }
    if (!LENTI.has(msg?.t)) aspetta(RIPRESA.mossaMs);
    return true;
  }
  open();
  return {
    send,
    /** ricorda: false al tavolo aperto a tutti, dove il nome è quello dell'animale e non è il nome di questo telefono. */
    hello(n, { ricorda = true } = {}){ if (ricorda){ myName = n; saveName(n); } send(ciao(n)); },
    /** Il nome di questo telefono cambia senza dirlo al tavolo (un posto ripreso tiene il suo nome, backlog 11): i
     *  saluti dopo (ogni ricollegamento) lo mandano, e il tavolo non rinomina il posto con il nome di prima. */
    nome(n){ myName = n; saveName(n); },
    close: chiudi,
  };
}

// ---------- il tavolo di casa: contro il computer senza rete (fase 6 della roadmap) ----------
/** Il codice del tavolo che gira in questa pagina. Ha la «O», che i codici dei tavoli veri non usano: nessun tavolo in
 *  rete può chiamarsi così, e chi lo scrive in «Hai un codice?» non entra da nessuna parte. */
export const CODICE_CASA = 'DASOL';
const CHIAVE_CASA = 'desco.casa';
/** La rete non c'è: fetch non è arrivato a nessun server (TypeError), o il browser lo dice. */
export const senzaRete = (e) => e instanceof TypeError || (typeof navigator !== 'undefined' && navigator.onLine === false);
/** Butta via il tavolo di casa salvato: la prossima partita comincia da un tavolo nuovo. */
export const azzeraCasa = (deposito = store) => deposito.set(CHIAVE_CASA, '');
/**
 * Il tavolo di casa: lo stesso tavolo del server (services/table/src/table.js) dentro questa pagina, per giocare contro
 * il computer quando la rete non c'è. Stessa forma di connectTable (send, hello, nome, close), stessi messaggi, stessi
 * stati: la pagina non sa la differenza. Il tavolo si salva sul dispositivo a ogni cambio, così una pagina ricaricata
 * riprende la partita. Qui siede una persona sola: niente TV, niente inviti, niente lega, e il risultato non va da
 * nessuna parte (i risultati che contano li scrive solo il server). Prove: test/hub/casa.test.mjs.
 * games: GAMES di games/index.js. adesso, deposito, dopo, annulla: per le prove (orologio e archivio finti).
 */
export function connectCasa({ games, name, onState, onError, onLink, adesso = Date.now, deposito = store, dopo = setTimeout, annulla = clearTimeout }){
  let table = null;
  try { const t = JSON.parse(deposito.get(CHIAVE_CASA) || 'null'); if (t?.v === 1 && t.code === CODICE_CASA) table = t; } catch { /* archivio rovinato: tavolo nuovo */ }
  if (!table) table = createTable(CODICE_CASA, adesso());
  const att = { role: 'p' };
  let closed = false, sveglia = null, coda = Promise.resolve(), myName = name;
  const online = () => new Set(att.id ? [att.id] : []);
  const dici = () => {
    if (closed) return;
    const st = stateFor(table, att, { games, online: online(), now: adesso() });
    if (st.me) store.set(`desco.seduto.${CODICE_CASA}`, '1');
    onState?.(st);
  };
  const serial = (fn) => (coda = coda.then(fn, fn).catch(() => {}));
  /** Salva e punta la sveglia alla prossima cosa che il tavolo deve fare da solo (la mossa di un computer, il mazzo). */
  function salva(){
    deposito.set(CHIAVE_CASA, JSON.stringify(table));
    annulla(sveglia); sveglia = null;
    const w = closed ? null : wakeAt(table, adesso());
    if (w != null) sveglia = dopo(batti, Math.max(0, w - adesso()));
  }
  const batti = () => serial(() => {
    if (closed) return;
    const now = adesso();
    const cambiato = tick(table, { games, now }), mosso = presence(table, online(), now);
    salva();
    if (cambiato || mosso) dici();
  });
  function send(msg){
    if (closed) return false;
    const m = JSON.parse(JSON.stringify(msg));   // come sul filo: solo dati
    serial(async () => {
      if (closed) return;
      const r = await handle(table, att, m, { games, now: adesso(), online: online() });
      if (!r.ok) onError?.({ t: 'errore', code: r.error, msg: r.msg });
      const mosso = presence(table, online(), adesso());
      salva();
      if (r.changed || mosso) dici();
    });
    return true;
  }
  onLink?.('ok');
  if (myName || store.get(`desco.seduto.${CODICE_CASA}`)) send(ciao(myName || '')); else serial(dici);
  return {
    send,
    hello(n){ myName = n; saveName(n); send(ciao(n)); },
    nome(n){ myName = n; saveName(n); },
    close(){ closed = true; annulla(sveglia); sveglia = null; },
  };
}
