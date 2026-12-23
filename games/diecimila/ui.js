// Diecimila · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): i posti con i punti, al centro i dadi dell'ultimo lancio, quelli messi da parte nel turno e i punti del
// turno. hand(): «Lancia»; dopo il lancio i dadi si toccano (data-play = posto del dado nel lancio) e «Tieni» li mette
// da parte se fanno punti; poi «Rilancia» o «Mi fermo».
// Regia del tavolo (13 §5): il turno è il protagonista. I dadi grandi entrano rotolando una volta a ogni lancio; mentre
// si sceglie, quelli che fanno punti restano accesi e gli altri si spengono (dalle mosse della vista, mai la somma
// migliore); accanto, fisso, «Nel turno» con i punti del turno. Sotto ogni totale una barra sottile verso il traguardo.
// Scene: lancio senza punti «Niente punti» (livello 3, con chi perde quanto); chi si ferma «+350» al suo posto e, se
// entra in partita con la soglia, «Bruno entra» (livello 2); chi apre l'ultimo giro «Ultimo giro» (livello 3).
import { esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, conta, rigaFine, chiRiga, voceChi, pedina, nomeDi, segniPosto, conSegno, valoreFine, chiFa, chi as chiDi, scena } from '../../apps/hub/src/frasi.js';
import { chiaveScena } from '../../apps/hub/src/scena.js';
import { coppaFine, unaVolta } from '../../apps/hub/src/figurine.js';

const PUNTINI = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
/** Un dado con la faccia n. tag 'button' per i dadi che si toccano. */
export function dadoHTML(n, { tag = 'span', extra = '', attrs = '' } = {}){
  return `<${tag} class="dc-dado${extra ? ` ${extra}` : ''}" ${attrs} ${tag === 'button' ? '' : 'role="img" '}aria-label="${n}">${(PUNTINI[n] || []).map((p) => `<i class="dc-p dc-p${p}"></i>`).join('')}</${tag}>`;
}
const ha = (st, tipo) => (st?.legal || []).some((a) => a.type === tipo);
const tieni = (st) => (st?.legal || []).filter((a) => a.type === 'tieni');
const scelti = (sel) => (sel && typeof sel === 'object' && Array.isArray(sel.dadi) ? sel.dadi : []);
const puntiN = (n) => (n === 1 ? '1 punto' : `${n} punti`);
const chiave = (valori) => valori.slice().sort().join('');
/** La mossa «tieni» che mette da parte gli stessi numeri dei dadi toccati (il tavolo vuole i dadi più a sinistra). */
function mossaScelta(st, sel){
  const v = st.view, ind = scelti(sel);
  if (!ind.length || !v.lancio) return null;
  const k = chiave(ind.map((i) => v.lancio[i]));
  const m = v.mosse.find((x) => chiave(x.valori) === k);
  return m ? { mossa: tieni(st).find((a) => a.dadi.join() === m.dadi.join()) || null, punti: m.punti } : null;
}

/** Il numero della mossa del lancio che si vede (view.last.n): in 'tieni' e per il lancio perso è l'ultima mossa; in
 *  'scelta' l'ultima mossa è il «tieni», che viene sempre subito dopo il suo lancio. 0 se non c'è. */
const lancioN = (v) => { const l = v.last; return !l ? 0 : l.tipo === 'tieni' ? l.n - 1 : l.n; };
/** I dadi di un lancio, che entrano rotolando una volta (figurine.js, unaVolta: un ridisegno non li rifà rotolare). */
const rotolano = (html, n) => (html ? unaVolta(html, `dc-lancio-${n}`, { classe: 'au-dadi' }) : '');

function centro(st){
  const v = st.view, l = v.last;
  if (l?.tipo === 'perso' && !v.lancio){
    return `<div class="dc-lancio dc-perso" data-evita data-k="dc-l-${l.n}">${rotolano(l.dadi.map((n) => dadoHTML(n)).join(''), l.n)}</div>
      <p class="dc-nota"><b>Niente punti</b>${l.persi ? chiFa(chiDi(st, l.seat), { testo: `${esc(nomeDi(st, l.seat))} perde ${l.persi}` }) : ''}</p>`;
  }
  if (l?.tipo === 'fermati' && !v.lancio){
    return `<p class="dc-nota"><b>+${l.punti}</b>${chiFa(chiDi(st, l.seat), { testo: `${esc(nomeDi(st, l.seat))} si ferma` })}</p>`;
  }
  if (!v.lancio) return `<p class="dc-nota">${v.daLanciare === 6 ? 'Sei dadi da lanciare' : `${v.daLanciare} dadi da lanciare`}</p>`;
  const presi = new Set(v.presi || []), n = lancioN(v);
  // mentre si sceglie: accesi i dadi dei numeri che compaiono in una mossa a punti (v.mosse, come il telefono), spenti
  // gli altri. Nessuna somma: quale insieme tenere lo sceglie chi gioca
  const buoni = v.phase === 'tieni' ? new Set(v.mosse.flatMap((m) => m.valori)) : null;
  const liberi = v.lancio.map((d, i) => (presi.has(i) ? '' : dadoHTML(d, { extra: buoni && !buoni.has(d) ? 'dc-muto' : '' }))).join('');
  return `<div class="dc-lancio${buoni ? ' dc-sceglie' : ''}" data-evita data-k="dc-l-${n}">${rotolano(liberi, n) || '<span class="dc-nota"><b>Mano piena</b> · si rilanciano tutti e sei</span>'}</div>`;
}

function daParte(v){
  if (!v.parte.length) return '';
  return `<div class="dc-parte" role="group" aria-label="Dadi messi da parte">${v.parte.map((g) => `<span class="dc-gruppo">${g.dadi.map((n) => dadoHTML(n, { extra: 'dc-mini' })).join('')}<b class="dc-vale">${g.punti}</b></span>`).join('')}</div>`;
}

/**
 * Le scene del centro (13 §5, livello 3), finché sono l'ultima cosa successa e la partita va avanti: il lancio senza
 * punti («Niente punti», sotto chi perde quanto) e chi apre l'ultimo giro fermandosi ai punti del traguardo («Ultimo
 * giro», sotto il nome). Chiave: il numero della mossa (view.last.n).
 */
function scenaCentro(st){
  const v = st.view, l = v.last;
  if (!l || v.phase === 'over') return '';
  const nome = nomeDi(st, l.seat);
  if (l.tipo === 'perso') return scena({ livello: 3, titolo: 'Niente punti', sotto: l.persi ? `${nome} perde ${l.persi}` : nome, chiave: chiaveScena('diecimila', l.n) });
  if (l.tipo === 'fermati' && l.ultimoGiro) return scena({ livello: 3, titolo: 'Ultimo giro', sotto: nome, chiave: chiaveScena('diecimila', l.n, 'giro') });
  return '';
}

/** Chi si ferma, al suo posto (livello 2): «+350» (sotto il nome, tranne sul suo telefono) e, se con questi punti entra
 *  in partita e c'è una soglia d'entrata, «Bruno entra». */
function scenaPosto(st, seat){
  const v = st.view, l = v.last;
  if (!l || v.phase === 'over' || l.tipo !== 'fermati' || l.seat !== seat) return '';
  const nome = nomeDi(st, seat);
  return scena({ livello: 2, titolo: `+${l.punti}`, sotto: st.me?.seat === seat ? '' : nome, chiave: chiaveScena('diecimila', l.n, 'ferma') })
    + (l.entrato && v.entrata > 0 ? scena({ livello: 2, titolo: `${nome} entra`, chiave: chiaveScena('diecimila', l.n, 'entra') }) : '');
}

/** Quanta strada ha fatto un posto verso il traguardo, da 0 a 1 con due decimali: la barra sotto il totale (si allunga
 *  con transform, l'unica proprietà che le transizioni dei giochi possono muovere insieme all'opacità). */
const strada = (v, seat) => Math.max(0, Math.min(1, Math.round(v.punti[seat] / v.traguardo * 100) / 100));

export default {
  /** La frase della TV: di chi è il turno e che cosa deve fare (dalla fase e da `puoFermarsi`/`servono` della vista). */
  moment(st){
    const v = st.view;
    if (v.turn == null) return '';
    const fa = v.phase === 'lancio' ? 'lancia' : v.phase === 'tieni' ? 'sceglie i dadi'
      : v.puoFermarsi ? 'rilancia o si ferma' : `deve rilanciare: per ${v.servonoPer || 'entrare'} servono ${v.servono}`;
    return `${tocca(st, v.turn)} <small>${fa}</small>`;
  },

  conti(st){
    const v = st.view, io = st.me?.seat;
    if (io == null) return '';
    return conta('punti', v.punti[io], `${puntiN(v.punti[io])} su ${v.traguardo}`);
  },

  avanza(st){
    const v = st.view;
    return [`<span class="avanza-traguardo">si vince a ${v.traguardo}</span>`, v.ultimoGiro ? '<span class="avanza-traguardo">ultimo giro</span>' : ''].filter(Boolean);
  },

  table(st){
    const v = st.view, io = st.me?.seat;
    const posti = Array.from({ length: v.seats }, (_, seat) => {
      const turno = v.turn === seat;
      return `<div class="dc-posto${turno ? ' turno' : ''}${seat === io ? ' mio' : ''}" data-k="dc-posto-${seat}">
        <span class="chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="chi-nome">${esc(nomeDi(st, seat))}</span>${segniPosto(st, seat)}</span>
        <span class="dc-tot">${conta('punti', v.punti[seat], puntiN(v.punti[seat]), { piccola: true })}<span class="dc-strada" aria-hidden="true"><i style="transform: scaleX(${strada(v, seat)})"></i></span></span>
        ${scenaPosto(st, seat)}
      </div>`;
    }).join('');
    // i punti del turno, fissi accanto ai dadi finché c'è un turno (anche a 0, così il riquadro non salta)
    const turno = v.turn != null
      ? `<p class="dc-turno" data-evita role="img" aria-label="${puntiN(v.puntiTurno)} in questo turno"><span>Nel turno</span> <b>${v.puntiTurno}</b></p>` : '';
    return `<div class="dc${v.seats > 4 ? ' dc-tanti' : ''}">
      <div class="dc-posti">${posti}</div>
      <div class="dc-centro"><div class="dc-gioco">${centro(st)}${daParte(v)}</div>${turno}${scenaCentro(st)}</div>
    </div>`;
  },

  hand(st, sel){
    const v = st.view, io = st.me?.seat;
    if (io == null) return momento('Stai guardando');
    const mio = v.turn === io;
    if (!mio) return momento(tocca(st, v.turn));
    if (v.phase === 'lancio'){
      return `${momento('Tocca a te', { turno: true, nastro: true })}${azioni([`<button class="btn" type="button" data-act="lancia">Lancia</button>`])}`;
    }
    if (v.phase === 'tieni'){
      const ind = scelti(sel), s = mossaScelta(st, sel);
      const buoni = new Set(v.mosse.reduce((a, m) => a.concat(m.valori), []));
      const dadi = v.lancio.map((n, i) => dadoHTML(n, { tag: 'button', extra: `${ind.includes(i) ? 'su' : ''}${buoni.has(n) ? '' : ' dc-muto'}`, attrs: `type="button" data-play="${i}" data-k="dc-d-${i}" aria-pressed="${ind.includes(i)}"` })).join('');
      const frase = !ind.length ? 'Tocca i dadi da tenere' : s ? `Fanno ${s.punti}` : 'Così non fanno punti';
      return `${momento(frase, { turno: true })}<div class="dc-mano" role="group" aria-label="I dadi del lancio">${dadi}</div>${azioni([
        `<button class="btn" type="button" data-act="tieni"${s?.mossa ? '' : ' disabled'}>Tieni</button>`])}`;
    }
    const frase = v.servono > v.puntiTurno ? `Per ${v.servonoPer || 'entrare'} servono ${v.servono}` : `${v.puntiTurno} nel turno`;
    return `${momento(frase, { turno: true })}${azioni([
      ha(st, 'fermati') ? `<button class="btn" type="button" data-act="fermati">Fermati</button>` : '',
      `<button class="btn${ha(st, 'fermati') ? ' chiaro' : ''}" type="button" data-act="lancia">Rilancia</button>`])}`;
  },

  /** Tocco su un dado del lancio: lo alza o lo riabbassa. */
  tap(st, k, sel){
    const v = st.view, i = Number(k);
    if (v.phase !== 'tieni' || !v.lancio || !(i >= 0 && i < v.lancio.length)) return { sel: null };
    const ind = scelti(sel);
    const nuovi = ind.includes(i) ? ind.filter((x) => x !== i) : [...ind, i].sort((a, b) => a - b);
    return { sel: nuovi.length ? { dadi: nuovi } : null };
  },

  alzate(sel){ return scelti(sel).map(String); },

  act(st, name, sel){
    if (name === 'tieni'){
      const s = mossaScelta(st, sel);
      return s?.mossa ? { action: s.mossa, sel: null } : null;
    }
    if ((name === 'lancia' || name === 'fermati') && ha(st, name)) return { action: { type: name }, sel: null };
    return null;
  },

  result(st){
    const r = st.status.result, io = st.me?.seat;
    const titolo = r.winners.length > 1 ? 'Parità' : io === r.winners[0] ? 'Hai vinto' : `Vince ${esc(nomeDi(st, r.winners[0]))}`;
    return `${coppaFine()}<h2 class="fine-titolo">${titolo}</h2><ol class="fine-punti">${r.ranking.map((p) => `<li${rigaFine({ vince: r.winners.includes(p), mio: p === io })} aria-label="${voceChi(st, [p])}: ${puntiN(r.points[p])}"><span class="fine-chi">${chiRiga(st, [p])}</span>${valoreFine(r.points[p])}</li>`).join('')}</ol>`;
  },
};
