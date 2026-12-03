// Collegamento a un tavolo: WebSocket verso il tavolo autorevole, con ripresa automatica. Il giocatore è un
// «ospite»: una chiave casuale salvata sul telefono lo fa ritrovare al suo posto se la pagina si ricarica.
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

/** role: 'tv' oppure 'p'. onState(stato) · onError({code,msg}) · onLink('ok'|'attesa'|'assente') */
export function connectTable({ code, role, name, onState, onError, onLink }){
  let ws = null, closed = false, tries = 0, ping = null, myName = name;
  const url = `${location.origin.replace(/^http/, 'ws')}/api/tavoli/${code}/ws?role=${role}`;
  const hello = () => { if (role === 'p' && (myName || store.get(`tavolata.seduto.${code}`))) send({ t: 'ciao', name: myName || '', key: guestKey() }); };
  function open(){
    if (closed) return;
    onLink?.(tries ? 'attesa' : 'ok');
    ws = new WebSocket(url);
    let opened = false;
    ws.onopen = () => { opened = true; tries = 0; onLink?.('ok'); hello(); ping = setInterval(() => { try { ws.send('ping'); } catch { /* */ } }, 20000); };
    ws.onmessage = (e) => {
      if (e.data === 'pong') return;
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'stato'){ if (m.me) store.set(`tavolata.seduto.${code}`, '1'); onState?.(m); }
      else if (m.t === 'errore') onError?.(m);
    };
    ws.onclose = () => {
      clearInterval(ping);
      if (closed) return;
      if (!opened && tries >= 2){ onLink?.('assente'); return; }      // il tavolo non esiste (o non c'è rete)
      tries++; onLink?.('attesa');
      setTimeout(open, Math.min(8000, 400 * 2 ** tries));
    };
  }
  function send(msg){ try { ws?.readyState === 1 && ws.send(JSON.stringify(msg)); } catch { /* si riprova al rientro */ } }
  open();
  return {
    send,
    hello(n){ myName = n; saveName(n); send({ t: 'ciao', name: n, key: guestKey() }); },
    close(){ closed = true; clearInterval(ping); try { ws?.close(); } catch { /* */ } },
  };
}
