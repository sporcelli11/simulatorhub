// Collegamento a un tavolo: WebSocket verso il tavolo autorevole, con ripresa automatica. Il giocatore è un
// «ospite»: una chiave casuale salvata sul telefono lo fa ritrovare al suo posto se la pagina si ricarica.
// Prove: test/hub/rete.test.mjs (ripresa con orologio finto), tools/e2e/hub-rete.mjs (rete tolta nel browser).
const store = {
  get(k){ try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v){ try { localStorage.setItem(k, v); } catch { /* navigazione privata */ } },
};
let memKey = null;
export function guestKey(){
  let k = store.get('tavolata.chiave') || memKey;
  if (!k){
    const b = new Uint8Array(16); crypto.getRandomValues(b);
    k = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    store.set('tavolata.chiave', k); memKey = k;
  }
  return k;
}
export const savedName = () => store.get('tavolata.nome') || '';
export const saveName = (n) => store.set('tavolata.nome', n);

export async function createTableOnline(){
  const r = await fetch('/api/tavoli', { method: 'POST' });
  if (!r.ok) throw new Error('Non riesco ad aprire un tavolo. Riprova tra poco.');
  return (await r.json()).code;
}

/** Ripresa del collegamento (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1, voce 1): attesa prima del
 *  tentativo dopo n fallimenti di fila, 800 ms, 1,6 s, 3,2 s, 6,4 s, poi sempre 8 s; un tentativo che in 10 s non si
 *  apre si lascia (rete ferma: altrimenti resterebbe appeso per minuti); battito ogni 20 s; un collegamento che non
 *  risponde al battito entro 6 s si chiude e si riprende. */
export const RIPRESA = Object.freeze({ primaMs: 400, massimoMs: 8000, aperturaMs: 10000, battitoMs: 20000, rispostaMs: 6000, salutoMs: 3000 });
export const attesaRipresa = (n) => Math.min(RIPRESA.massimoMs, RIPRESA.primaMs * 2 ** n);

/**
 * role: 'tv' oppure 'p'. onState(stato) · onError({code,msg}) · onLink('ok'|'attesa'|'assente')
 * Un buco di rete non chiude mai il tavolo sullo schermo: 'attesa' e nuovi tentativi senza fine, subito quando torna
 * la rete («online») o la pagina (visibilitychange, pageshow dalla cache). 'assente' solo dopo un 404 vero del
 * tavolo: una GET nuova a /api/tavoli/CODICE che risponde { error: 'non-trovato' } (un 404 di un proxy o di un portale
 * Wi-Fi non conta). Al collegamento il tavolo manda subito uno stato senza «me» (non sa ancora chi sei): dopo il
 * saluto quello stato aspetta la risposta (fino a 3 s), così chi è seduto non vede «Partita in corso» per un attimo.
 */
export function connectTable({ code, role, name, onState, onError, onLink }){
  let ws = null;            // il collegamento di adesso, in apertura o aperto; null tra un tentativo e l'altro
  let closed = false;       // la pagina l'ha chiuso, oppure il tavolo non c'è: niente più tentativi
  let fails = 0;            // tentativi falliti di fila: l'attesa cresce con questi
  let retry = null, limite = null, ping = null, muto = null, verifica = null, myName = name;
  let saluto = null;        // saluto mandato e risposta non ancora arrivata: { stato, timer }
  const url = `${location.origin.replace(/^http/, 'ws')}/api/tavoli/${code}/ws?role=${role}`;
  const hello = () => {
    if (role !== 'p' || !(myName || store.get(`tavolata.seduto.${code}`))) return;
    send({ t: 'ciao', name: myName || '', key: guestKey() });
    saluto = { stato: null, timer: setTimeout(risposto, RIPRESA.salutoMs) };
  };
  /** La risposta al saluto è arrivata (o non arriva): lo stato tenuto da parte, se c'è, passa alla pagina. */
  function risposto(){ if (!saluto) return; clearTimeout(saluto.timer); const st = saluto.stato; saluto = null; if (st) onState?.(st); }
  function open(){
    if (closed || ws) return;
    clearTimeout(retry); retry = null;
    const sock = ws = new WebSocket(url);
    limite = setTimeout(() => { if (sock === ws && sock.readyState === 0) perso(); }, RIPRESA.aperturaMs);
    sock.onopen = () => {
      if (sock !== ws) return;
      clearTimeout(limite); limite = null;
      fails = 0; onLink?.('ok'); hello();
      ping = setInterval(controlla, RIPRESA.battitoMs);
    };
    sock.onmessage = (e) => {
      if (sock !== ws) return;
      clearTimeout(muto); muto = null;          // ogni messaggio dice che il collegamento è vivo
      if (e.data === 'pong') return;
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'stato'){
        if (saluto && !m.me){ saluto.stato = m; return; }   // il tavolo non sa ancora chi sei: si aspetta la risposta
        if (saluto){ clearTimeout(saluto.timer); saluto = null; }
        if (m.me) store.set(`tavolata.seduto.${code}`, '1');
        onState?.(m);
      } else if (m.t === 'errore'){ risposto(); onError?.(m); }
    };
    sock.onclose = () => { if (sock === ws) perso(); };
  }
  /** Lascia il collegamento di adesso, senza aspettarne la chiusura (con la rete ferma close() resta in sospeso). */
  function stacca(){
    const sock = ws; ws = null;
    clearTimeout(limite); clearInterval(ping); clearTimeout(muto); clearTimeout(saluto?.timer); limite = ping = muto = saluto = null;
    if (sock && sock.readyState < 2) try { sock.close(); } catch { /* */ }
  }
  /** Il collegamento non serve più (chiuso, muto, appeso, rete giù): lo si lascia e si riprova. */
  function perso(){
    stacca();
    if (closed) return;
    fails++; onLink?.('attesa');
    retry = setTimeout(open, attesaRipresa(fails));
    cerca();
  }
  /** Il tavolo c'è ancora? Una GET nuova: solo un 404 del tavolo dice di no. Senza risposta in 8 s si lascia perdere. */
  function cerca(){
    if (verifica) return;
    const stop = typeof AbortController === 'function' ? new AbortController() : null;
    verifica = setTimeout(() => stop?.abort(), RIPRESA.massimoMs);
    Promise.resolve().then(() => fetch(`/api/tavoli/${code}`, { cache: 'no-store', signal: stop?.signal }))
      .then(async (r) => r.status === 404 && (await r.json())?.error === 'non-trovato')
      .catch(() => false)
      .then((manca) => {
        clearTimeout(verifica); verifica = null;
        if (!manca || closed || ws?.readyState === 1) return;
        chiudi(); onLink?.('assente');
      });
  }
  /** Un battito: se entro 6 s non arriva niente, il collegamento è muto (galleria, Wi-Fi cambiato) e si riprende. */
  function controlla(){
    if (!ws || ws.readyState !== 1 || muto) return;
    try { ws.send('ping'); } catch { return perso(); }
    muto = setTimeout(() => { muto = null; perso(); }, RIPRESA.rispostaMs);
  }
  /** La rete o la pagina sono tornate: un battito se il collegamento sembra aperto; altrimenti subito un tentativo
   *  nuovo (anche al posto di uno ancora in apertura, partito sulla rete di prima). */
  function subito(){
    if (closed) return;
    if (ws?.readyState === 1) return controlla();
    stacca(); open();
  }
  const giu = () => { if (ws && !closed) perso(); };
  const visibile = () => { if (doc?.visibilityState !== 'hidden') subito(); };
  const dallaCache = (e) => { if (e?.persisted) subito(); };   // pagina ripresa dalla cache del browser (indietro)
  const win = typeof window !== 'undefined' ? window : globalThis, doc = typeof document !== 'undefined' ? document : null;
  win.addEventListener?.('online', subito); win.addEventListener?.('pageshow', dallaCache); win.addEventListener?.('offline', giu);
  doc?.addEventListener?.('visibilitychange', visibile);
  function chiudi(){
    closed = true;
    clearTimeout(retry); clearTimeout(verifica); retry = verifica = null;
    win.removeEventListener?.('online', subito); win.removeEventListener?.('pageshow', dallaCache); win.removeEventListener?.('offline', giu);
    doc?.removeEventListener?.('visibilitychange', visibile);
    stacca();
  }
  function send(msg){ try { ws?.readyState === 1 && ws.send(JSON.stringify(msg)); } catch { /* si riprova al rientro */ } }
  open();
  return {
    send,
    hello(n){ myName = n; saveName(n); send({ t: 'ciao', name: n, key: guestKey() }); },
    close: chiudi,
  };
}
