// Diecimila · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): i posti con i punti, al centro i dadi dell'ultimo lancio, quelli messi da parte nel turno e i punti del
// turno. hand(): «Lancia»; dopo il lancio i dadi si toccano (data-play = posto del dado nel lancio) e «Tieni» li mette
// da parte se fanno punti; poi «Rilancia» o «Mi fermo».
import { esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, conta, rigaFine, chiRiga, voceChi, pedina, nomeDi, segniPosto, conSegno, valoreFine, chiFa, chi as chiDi } from '../../apps/hub/src/frasi.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';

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

function centro(st){
  const v = st.view, l = v.last;
  if (l?.tipo === 'perso' && !v.lancio){
    return `<div class="dc-lancio dc-perso" data-k="dc-l-${l.n}">${l.dadi.map((n) => dadoHTML(n)).join('')}</div>
      <p class="dc-nota"><b>Niente punti</b>${l.persi ? chiFa(chiDi(st, l.seat), { testo: `${esc(nomeDi(st, l.seat))} perde ${l.persi}` }) : ''}</p>`;
  }
  if (l?.tipo === 'fermati' && !v.lancio){
    return `<p class="dc-nota"><b>+${l.punti}</b>${chiFa(chiDi(st, l.seat), { testo: `${esc(nomeDi(st, l.seat))} si ferma` })}</p>`;
  }
  if (!v.lancio) return `<p class="dc-nota">${v.daLanciare === 6 ? 'Sei dadi da lanciare' : `${v.daLanciare} dadi da lanciare`}</p>`;
  const presi = new Set(v.presi || []);
  const liberi = v.lancio.map((n, i) => (presi.has(i) ? '' : dadoHTML(n))).join('');
  return `<div class="dc-lancio" data-k="dc-l-${l?.n || 0}">${liberi || '<span class="dc-nota"><b>Mano piena</b> · si rilanciano tutti e sei</span>'}</div>`;
}

function daParte(v){
  if (!v.parte.length) return '';
  return `<div class="dc-parte" role="group" aria-label="Dadi messi da parte">${v.parte.map((g) => `<span class="dc-gruppo">${g.dadi.map((n) => dadoHTML(n, { extra: 'dc-mini' })).join('')}<b class="dc-vale">${g.punti}</b></span>`).join('')}</div>`;
}

export default {
  moment(st){
    const v = st.view;
    return v.turn != null ? tocca(st, v.turn) : '';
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
        ${conta('punti', v.punti[seat], puntiN(v.punti[seat]), { piccola: true })}
      </div>`;
    }).join('');
    const turno = v.turn != null && (v.puntiTurno || v.parte.length)
      ? `<p class="dc-turno" role="img" aria-label="${puntiN(v.puntiTurno)} in questo turno"><b>${v.puntiTurno}</b> <span>nel turno</span></p>` : '';
    return `<div class="dc${v.seats > 4 ? ' dc-tanti' : ''}">
      <div class="dc-posti">${posti}</div>
      <div class="dc-centro">${centro(st)}${daParte(v)}${turno}</div>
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
    const frase = v.servono > v.puntiTurno ? `Per entrare servono ${v.servono}` : `${v.puntiTurno} nel turno`;
    return `${momento(frase, { turno: true })}${azioni([
      ha(st, 'fermati') ? `<button class="btn" type="button" data-act="fermati">Mi fermo</button>` : '',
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
    const titolo = r.winners.length > 1 ? 'Pari' : io === r.winners[0] ? 'Hai vinto' : `Vince ${esc(nomeDi(st, r.winners[0]))}`;
    return `${coppaFine()}<h2 class="fine-titolo">${titolo}</h2><ol class="fine-punti">${r.ranking.map((p) => `<li${rigaFine({ vince: r.winners.includes(p), mio: p === io })} aria-label="${voceChi(st, [p])}: ${puntiN(r.points[p])}"><span class="fine-chi">${chiRiga(st, [p])}</span>${valoreFine(r.points[p])}</li>`).join('')}</ol>`;
  },
};
