// Desco · «Fai un giro di prova»: la guida a passi sopra il gioco vero. Il tavolo è quello di prova-tavolo.js (gira
// in questa pagina, senza rete); l'interfaccia è quella di sempre: le stesse carte, gli stessi gesti. La guida dice
// una cosa alla volta, accende il punto da toccare e lascia passare solo la mossa del passo.
// I passi di ogni gioco stanno in games/prove.js. Un passo è uno di questi:
//   { dice, mostra? }                 una cosa da guardare; si va avanti con «Avanti»
//   { dice, mossa, mostra?, bene? }   una mossa da fare: mossa(st) sceglie tra st.legal quella giusta (null: il passo
//                                     si salta); passa solo quella. mostra: i punti da toccare, in ordine
//   { dice, aspetta: true }           giocano i computer, fino a quando tocca di nuovo a te (aspetta: (st) => vero:
//                                     fino a quando lo dice la funzione)
//   { dice, fine: true }              l'ultimo: «Gioca» e «Ricomincia»
// dice e mostra possono essere funzioni dello stato (st, mossa). mostra: un selettore CSS o un elenco.
// creaGuida è pura (si prova in node, test/hub/prova.test.mjs); montaGuida disegna il riquadro e l'anello.
import { creaTavoloProva, CODICE_PROVA } from './prova-tavolo.js';

export { CODICE_PROVA };
const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Dove si tocca per fare una mossa, se il passo non lo dice: la carta, o il pulsante con il nome della mossa. */
export const bersaglioDi = (a) => (a?.card ? `[data-play="${a.card}"]` : a?.type ? `[data-act="${a.type}"]` : null);
const tenta = (fn) => { try { return fn(); } catch { return null; } };
const alzateDi = (ui, sel) => (ui.alzate ? ui.alzate(sel) : typeof sel === 'string' ? [sel] : Array.isArray(sel) ? sel : sel?.carte || sel?.cards || []) || [];
/**
 * I punti da toccare, in ordine, per fare una mossa con l'interfaccia del gioco (ui.tap, ui.bersagli, ui.lascia,
 * ui.act: le stesse funzioni che usa il telefono). Prova le strade che ha chi gioca: un tocco sulla carta; due tocchi
 * sulla stessa carta; la carta e poi un punto d'arrivo acceso; un pulsante. → elenco di selettori, o null.
 */
export function strada(ui, st, mossa){
  if (!ui || !mossa) return null;
  const carta = (k) => `[data-play="${k}"]`, arrivo = (k) => `[data-drop="${k}"]`;
  const fatta = (r) => !!r && uguali(r.action ?? (r.type ? r : null), mossa);
  const carte = [mossa.card, ...(mossa.cards || [])].filter((x) => typeof x === 'string');
  if (carte.length){
    // le carte della mossa si toccano una dopo l'altra (si alzano); poi, se serve, il punto d'arrivo
    let sel = null; const tocchi = [];
    for (const k of carte){
      const r = tenta(() => ui.tap?.(st, k, sel));
      tocchi.push(carta(k));
      if (fatta(r)) return tocchi;
      if (!r || !('sel' in r)){ sel = undefined; break; }
      sel = r.sel;
    }
    if (sel !== undefined){
      if (carte.length === 1 && fatta(tenta(() => ui.tap(st, carte[0], sel)))) return [...tocchi, carta(carte[0])];
      const su = alzateDi(ui, sel);
      for (const d of tenta(() => ui.bersagli?.(st, su)) || []) if (fatta(tenta(() => ui.lascia(st, su, d, sel)))) return [...tocchi, arrivo(d)];
    }
  }
  if (fatta(tenta(() => ui.act?.(st, mossa.type, null)))) return [`[data-act="${mossa.type}"]`];
  return null;
}
const lista = (x) => (x == null ? [] : Array.isArray(x) ? x.filter(Boolean) : [x]);

/** Pause della guida (ms): quanto resta il «Fatto», ogni quanto gioca un computer. */
export const TEMPI = Object.freeze({ bene: 700, computer: 1100 });

/**
 * tavolo: creaTavoloProva(). passi: l'elenco del gioco. emetti(st, { daCapo }): lo stato da disegnare.
 * ui: l'interfaccia del gioco (games/<id>/ui.js): da lì la guida ricava dove toccare per la mossa del passo.
 * cambia(): la guida è cambiata (ridisegnare il riquadro). dopo(fn, ms): un timer (nelle prove: subito).
 * Un passo con `va(action, st)` accetta ogni mossa che va bene a quella funzione (testo libero: «Nomi, cose, città»).
 * → { passo(), avanti(), indietro(), ricomincia(), manda(msg), chiudi() }
 */
export function creaGuida({ tavolo, passi, zitte = [], ui = null, emetti = () => {}, cambia = () => {}, dopo = (fn, ms) => setTimeout(fn, ms) }){
  let i = -1, attesa = null, fase = 'fermo', chiusa = false, giro = 0;
  const copie = [];   // copie[k]: il tavolo all'ingresso nel passo k
  const st = () => tavolo.stato();
  const val = (x, ...a) => (typeof x === 'function' ? x(...a) : x);
  const lecita = (a, s) => !!a && (s.legal || []).some((x) => uguali(x, a));

  function entra(k){
    i = k; attesa = null; fase = 'fermo';
    copie[i] = tavolo.salva(); copie.length = i + 1;
    const p = passi[i], s = st();
    if (p.mossa){
      attesa = p.mossa(s);
      // la mossa del passo non c'è (il giro è andato in un altro modo): il passo si salta
      if (!lecita(attesa, s)){ if (i < passi.length - 1) return entra(i + 1); attesa = null; }
    }
    if (p.aspetta){ fase = 'aspetta'; cambia(); return giocano(giro); }
    cambia();
  }
  /** I computer giocano, una mossa alla volta, finché tocca a te o la partita è finita. */
  function giocano(g){
    dopo(() => {
      if (chiusa || g !== giro || fase !== 'aspetta') return;
      const p = passi[i];
      const basta = tavolo.finita() || (typeof p.aspetta === 'function' ? p.aspetta(st()) : tavolo.toccaAMe());
      if (basta || !tavolo.avanza()){ fase = 'fermo'; return i < passi.length - 1 ? entra(i + 1) : cambia(); }
      emetti(st(), {});
      giocano(g);
    }, TEMPI.computer);
  }
  const api = {
    /** Che cosa mostrare adesso. */
    passo(){
      const p = passi[i] || {}, s = st();
      const mostra = lista(val(p.mostra, s, attesa));
      const tutti = fase === 'bene' ? [] : mostra.length ? mostra : (attesa && strada(ui, s, attesa)) || lista(bersaglioDi(attesa));
      return {
        // la stessa carta due volte di fila: un punto solo, da toccare due volte
        tocchi: tutti.length === 2 && tutti[0] === tutti[1] ? 2 : 1,
        i, n: passi.length, testo: fase === 'bene' ? (val(p.bene, s) || 'Fatto.') : val(p.dice, s, attesa),
        bersagli: tutti.length === 2 && tutti[0] === tutti[1] ? [tutti[0]] : tutti,
        attesa: fase === 'fermo' ? attesa : null, mossa: !!attesa && fase === 'fermo', aspetta: fase === 'aspetta', bene: fase === 'bene', fine: !!p.fine,
        puoAvanti: fase === 'fermo' && !attesa && !p.fine && i < passi.length - 1,
        puoIndietro: i > 0 && fase !== 'bene',
      };
    },
    avanti(){ if (api.passo().puoAvanti) entra(i + 1); },
    /** Al passo di prima che non sia un'attesa dei computer: il tavolo torna com'era lì. */
    indietro(){
      let k = i - 1;
      while (k > 0 && (passi[k].aspetta || !copie[k])) k--;
      if (k < 0 || !copie[k]) return;
      giro++;
      tavolo.ripristina(copie[k]);
      emetti(st(), { daCapo: true });
      entra(k);
    },
    ricomincia(){
      giro++;
      tavolo.ripristina(copie[0]);
      emetti(st(), { daCapo: true });
      entra(0);
    },
    /** Un messaggio del telefono. Passa solo la mossa del passo. → { ok } oppure { ok: false, msg } */
    async manda(msg){
      if (chiusa || msg?.t !== 'mossa') return { ok: true, ignorato: true };
      // mosse che il telefono manda da solo (il tempo scaduto dei Mimi): nel giro non contano e non danno avvisi
      if (zitte.includes(msg.action?.type) && !uguali(msg.action, attesa)) return { ok: true, ignorato: true };
      if (fase === 'aspetta' || fase === 'bene') return { ok: false, msg: 'Aspetta un momento.' };
      if (!attesa) return { ok: false, msg: passi[i]?.fine ? 'Il giro di prova è finito.' : 'Prima tocca «Avanti».' };
      if (!(passi[i].va ? passi[i].va(msg.action, st()) : uguali(msg.action, attesa))) return { ok: false, msg: val(passi[i].altra, st(), attesa) || 'Per ora fai la mossa evidenziata.' };
      const r = await tavolo.manda(msg);
      if (!r.ok) return r;
      const g = giro;
      fase = 'bene'; attesa = null;
      emetti(st(), {});
      cambia();
      dopo(() => { if (!chiusa && g === giro && fase === 'bene'){ fase = 'fermo'; if (i < passi.length - 1) entra(i + 1); else cambia(); } }, TEMPI.bene);
      return { ok: true };
    },
    chiudi(){ chiusa = true; giro++; },
  };
  copie[0] = tavolo.salva();
  entra(0);
  return api;
}

// ---------- nel browser ----------
const ICO = {
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
  capo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Il riquadro della guida e l'anello sul punto da toccare. Sta fuori da #app: i ridisegni del gioco non lo toccano. */
export function montaGuida({ guida, radice = document.getElementById('app'), nome = '', esci, gioca }){
  const box = document.createElement('aside');
  box.className = 'guida-prova';
  box.setAttribute('aria-label', `Giro di prova${nome ? ` · ${nome}` : ''}`);
  document.body.append(box);
  document.documentElement.dataset.prova = 'si';
  let anelli = [], vivo = true, ultimo = '', quadro = 0;

  function disegna(){
    const p = guida.passo();
    const chiave = JSON.stringify([p.i, p.testo, p.tocchi, p.mossa, p.aspetta, p.bene, p.fine, p.puoAvanti, p.puoIndietro]);
    if (chiave === ultimo) return;
    ultimo = chiave;
    const azioni = p.fine
      ? `<button type="button" class="bt vetro" data-guida="ricomincia">Ricomincia</button><button type="button" class="bt primario" data-guida="gioca">Gioca</button>`
      : `<button type="button" class="bt vetro" data-guida="indietro"${p.puoIndietro ? '' : ' disabled'}>Indietro</button>${p.puoAvanti ? '<button type="button" class="bt primario" data-guida="avanti">Avanti</button>' : `<span class="guida-stato">${p.aspetta ? 'Aspetta…' : p.bene ? '' : p.tocchi === 2 ? 'Tocca 2 volte' : 'Tocca a te'}</span>`}`;
    box.className = `guida-prova${p.bene ? ' bene' : ''}${p.mossa ? ' mossa' : ''}`;
    box.innerHTML = `<div class="guida-testa"><span class="guida-conto"><span class="solo-voce">Passo </span>${p.i + 1} di ${p.n}</span>
      <button type="button" class="guida-tondo" data-guida="ricomincia" aria-label="Ricomincia il giro di prova">${ICO.capo}</button>
      <button type="button" class="guida-tondo" data-guida="esci" aria-label="Chiudi il giro di prova">${ICO.x}</button></div>
      <p class="guida-testo" role="status">${esc(p.testo)}</p>
      <div class="guida-azioni">${azioni}</div>`;
  }
  // ciò che il riquadro preferisce non coprire, con un peso (si rimisura al più ogni 300 ms)
  let utili = null, utiliQuando = 0;
  function daNonCoprire(){
    const out = [];
    for (const [sel, peso] of UTILI){
      for (const e of radice.querySelectorAll(sel)){
        const r = e.getBoundingClientRect();
        if (r.width && r.height && r.bottom > 0 && r.top < innerHeight) out.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, peso });
      }
    }
    return out;
  }
  /** L'anello segue i punti accesi a ogni fotogramma: le carte si muovono, la pagina scorre, lo schermo gira. */
  function segui(){
    if (!vivo) return;
    const p = guida.passo();
    const el = [...new Set(p.bersagli)].map((s) => { try { return radice.querySelector(s) || document.querySelector(`dialog[open] ${s}`); } catch { return null; } }).filter(Boolean);
    // più carte da alzare: da destra a sinistra, perché una carta alzata copre il bordo di quella alla sua destra
    let carte = 0; while (carte < el.length && el[carte].matches('[data-play]')) carte++;
    if (carte > 1) el.splice(0, carte, ...el.slice(0, carte).sort((x, y) => y.getBoundingClientRect().left - x.getBoundingClientRect().left));
    while (anelli.length < el.length){ const a = document.createElement('div'); a.className = 'guida-anello'; a.setAttribute('aria-hidden', 'true'); document.body.append(a); anelli.push(a); }
    while (anelli.length > el.length) anelli.pop().remove();
    let alto = Infinity, basso = -Infinity;
    el.forEach((e, k) => {
      const r = e.getBoundingClientRect(), a = anelli[k];
      // una carta coperta in parte dalle vicine (mano a ventaglio, carte alzate): l'anello prende solo la striscia che
      // si tocca davvero, cercata con qualche punto lungo la carta
      let sx = r.left, larga = r.width, m = 6;
      if (e.matches('[data-play]') && r.width > 0){
        const y = Math.min(innerHeight - 2, r.top + r.height * 0.75), viste = [];
        for (let q = 0; q < 10; q++){ const x = r.left + (q + 0.5) * r.width / 10; const sopra = document.elementFromPoint(x, y); if (sopra === e || e.contains(sopra)) viste.push(q); }
        if (viste.length && viste.length < 10){ sx = r.left + viste[0] * r.width / 10; larga = (viste[viste.length - 1] - viste[0] + 1) * r.width / 10; m = 2; }
      }
      a.style.transform = `translate(${Math.round(sx - m)}px, ${Math.round(r.top - 6)}px)`;
      a.style.width = `${Math.round(larga + 2 * m)}px`; a.style.height = `${Math.round(r.height + 12)}px`;
      a.dataset.n = el.length > 1 ? String(k + 1) : '';
      a.classList.toggle('solo', el.length === 1);   // un punto solo: il resto dello schermo si abbassa
      alto = Math.min(alto, r.top); basso = Math.max(basso, r.bottom);
    });
    // il riquadro non copre mai un punto acceso e, fra i posti possibili (in basso, in alto, nei vuoti fra i punti),
    // prende quello che copre meno ciò che serve a capire il passo: il nastro «Tocca a te», le carte in mano e in tavola,
    // i nomi (revisione del 13/12: prima evitava solo il punto acceso e copriva la mano o il posto di cui parlava)
    const h = innerHeight, mio = box.offsetHeight + 16, rett = el.map((e) => e.getBoundingClientRect());
    const bx = box.getBoundingClientRect();
    const ora = performance.now();
    if (!utili || ora - utiliQuando > 300){ utiliQuando = ora; utili = daNonCoprire(); }
    const copre = (t) => {
      const b = { left: bx.left, right: bx.right, top: t, bottom: t + mio - 16 };
      let c = 0;
      for (const r of rett){
        const i = incrocio(b, r);
        if (i <= 0) continue;
        // un punto grande quanto mezzo schermo (nel Burraco sul telefono si cala toccando tutto il tavolo) si può coprire
        // in parte, se il suo centro resta libero: altrimenti il riquadro finiva sempre sopra le carte in mano
        const meta = (r.top + r.bottom) / 2;
        if (r.height < h * 0.4 || (meta > b.top - 24 && meta < b.bottom + 24)) return Infinity;
        c += i;
      }
      for (const u of utili) c += incrocio(b, u) * u.peso;
      return c;
    };
    const posti = [{ lato: 'sotto', t: h - mio + 8 }, { lato: 'sopra', t: 8 }];
    const bordi = [0, ...rett.flatMap((r) => [r.top, r.bottom]).sort((x, y) => x - y), h];
    // nei vuoti fra i punti accesi (anche fra il bordo e un punto) si prova un posto ogni 12 px
    for (let k = 0; k < bordi.length; k += 2){
      for (let t = Math.max(8, bordi[k] + 8); t + mio - 8 <= Math.min(h, bordi[k + 1]); t += 12) posti.push({ lato: 'mezzo', t: Math.round(t) });
    }
    for (const q of posti) q.c = copre(q.t);
    let scelta = posti.reduce((a, b) => (b.c < a.c ? b : a));
    // non salta di qua e di là mentre le carte si muovono: resta dov'è se lì copre poco più del posto migliore
    const tOra = box.dataset.lato === 'sotto' ? h - mio + 8 : box.dataset.lato === 'sopra' ? 8 : parseFloat(box.style.top);
    if (box.dataset.lato && Number.isFinite(tOra)){
      const cOra = copre(tOra);
      if (cOra !== Infinity && cOra <= scelta.c * 1.3 + 400) scelta = { lato: box.dataset.lato, t: tOra, c: cOra };
    }
    let lato = scelta.lato, top = lato === 'mezzo' ? `${Math.round(scelta.t)}px` : '';
    if (scelta.c === Infinity){
      // schermo pieno (telefono piccolo): il riquadro sta in basso e l'anello di ciò che finisce sotto si accorcia
      // alla parte che resta in vista e che si può toccare
      lato = 'sotto'; top = '';
      const tetto = h - mio;
      el.forEach((e, k) => { const r = rett[k]; if (r.bottom > tetto && r.top + 40 < tetto) anelli[k].style.height = `${Math.round(tetto - r.top + 2)}px`; });
    }
    if (box.dataset.lato !== lato) box.dataset.lato = lato;
    if (box.style.top !== top) box.style.top = top;
    quadro = requestAnimationFrame(segui);
  }
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-guida]');
    if (!b || b.disabled) return;
    const che = b.dataset.guida;
    if (che === 'avanti') guida.avanti();
    else if (che === 'indietro') guida.indietro();
    else if (che === 'ricomincia') guida.ricomincia();
    else if (che === 'esci') esci?.();
    else if (che === 'gioca') gioca?.();
  });
  disegna();
  quadro = requestAnimationFrame(segui);
  return {
    disegna,
    smonta(){ vivo = false; cancelAnimationFrame(quadro); box.remove(); anelli.forEach((a) => a.remove()); anelli = []; delete document.documentElement.dataset.prova; },
  };
}

// Che cosa il riquadro della guida preferisce non coprire (oltre ai punti accesi, che non copre mai), con un peso.
const UTILI = [['.nastro', 3], ['[data-play]', 2], ['.carta', 1.2], ['.cartella .num', 1.2], ['.bt', .8], ['[data-evita]', 1.2], ['.chi-fa', 1], ['.chi-nome', 1], ['.pedina', .6], ['.conta', .6]];
const incrocio = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/**
 * Il «collegamento» del giro di prova: la stessa forma di connectTable (net.js), ma il tavolo è in questa pagina.
 * prova: { posti, opzioni, seme, passi } di games/prove.js. onState(st, { daCapo }) · onError({ msg })
 */
export function connettiProva({ games, gioco, prova, ui = null, nome, animale, onState, onError, monta = montaGuida, titolo = '', esci, gioca }){
  let guida = null, vista = null, chiuso = false;
  creaTavoloProva({ games, gioco, posti: prova.posti, opzioni: prova.opzioni || {}, seme: prova.seme, nome: nome || 'Tu', animale, altri: prova.altri || null, prepara: prova.prepara || null }).then((tavolo) => {
    if (chiuso) return;
    onState(tavolo.stato(), { daCapo: true });
    guida = creaGuida({ tavolo, passi: prova.passi, zitte: prova.zitte || [], ui, emetti: (st, o) => { if (!chiuso) onState(st, o || {}); }, cambia: () => vista?.disegna() });
    vista = monta({ guida, nome: titolo, esci, gioca });
  }).catch((e) => onError?.({ msg: e.message }));
  return {
    send(msg){ guida?.manda(msg).then((r) => { if (!r.ok && !chiuso) onError?.({ code: 'prova', msg: r.msg }); }); },
    hello(){}, nome(){},
    close(){ chiuso = true; guida?.chiudi(); vista?.smonta(); },
  };
}
