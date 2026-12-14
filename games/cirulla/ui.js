// Cirulla · interfaccia. È quella della Scopa (games/scopa/ui.js, creaScopaUI) con i pezzi della Cirulla, e come lei
// non applica regole: disegna la vista e propone le mosse valide del tavolo.
// - Le bussate: chi può bussare vede sopra la mano «Busso» (data-act="bussa"); con la matta (il sette di coppe) un
//   pulsante per ogni valore che fa bussare (data-act="bussa-<valore>"). Toccare una carta senza bussare è giocare: la
//   bussata si perde, come al tavolo vero. Le carte bussate si vedono scoperte al posto di chi ha bussato.
// - La matta che vale un altro numero ha l'anello d'oro, e sotto la tavola la targhetta «La matta vale 4».
// - Regia (13 §12): «Busso» con le tre carte e le scope (livello 2), i 15 o 30 del mazziere all'inizio della smazzata
//   con le quattro carte (livello 2), le scene della Scopa per scopa e settebello; nel conto le righe di piccola,
//   grande e bussate; a fine partita il cappotto (tutti i denari).
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { chiFa, chi as chiDi, scena, targhetta, nomeDi } from '../../apps/hub/src/frasi.js';
import { creaScopaUI } from '../scopa/ui.js';
import { MATTA } from './rules.js';

const scopeN = (n) => `${n} ${n === 1 ? 'scopa' : 'scope'}`;
const bussate = (st) => (st.legal || []).filter((a) => a.type === 'bussa');
/** La bussata è l'ultima cosa successa (dopo, nessuno ha ancora giocato). */
const bussataOra = (v) => !!v.bussata && v.phase === 'play' && v.bussata.n > (v.last?.n ?? 0);
const nomeParte = (st, t) => Array.from({ length: st.view.seats }, (_, i) => i).filter((i) => st.view.teams[i] === t).map((i) => nomeDi(st, i)).join(' e ');

/** Le scope di una bussata dalla mano che si vede: 10 con tre carte uguali (13 con la scelta «13 scope» se sono
 *  basse), altrimenti 3. Lo dice il motore nella bussata fatta; qui serve solo per scrivere il pulsante prima. */
function scopeDi(st, a){
  const r = (st.view.hand || []).map((c) => (c === MATTA && a.valore != null ? a.valore : Number(c.slice(1))));
  if (r.length !== 3) return 3;
  const tris = r[0] === r[1] && r[1] === r[2];
  return tris ? (st.view.rules?.bussate === 'somma' && r[0] * 3 <= 9 ? 13 : 10) : 3;
}

export default creaScopaUI({
  id: 'cirulla',

  momento(st){
    const v = st.view;
    if (!bussataOra(v)) return null;
    const b = v.bussata, io = st.me?.seat === b.seat;
    const testo = `${io ? 'Bussi' : `${esc(nomeDi(st, b.seat))} bussa`}: ${scopeN(b.scope)}`;
    return chiFa(chiDi(st, b.seat), { testo, anello: 'prende' });
  },

  /** Le carte di un altro posto: quelle bussate scoperte, le altre coperte. */
  dorsi(st, seat){
    const v = st.view, sc = v.scoperte?.[seat] || [];
    return sc.map((c) => cardHTML(c, { tag: 'span', extra: `cr-scoperta mini-faccia${c === MATTA && v.matta != null ? ' cr-matta' : ''}` })).join('')
      + backHTML({ extra: 'mini' }).repeat(Math.max(0, v.handCounts[seat] - sc.length));
  },

  classeCarta(st, carta){
    return carta === MATTA && st.view.matta != null ? 'cr-matta' : '';
  },

  piede(st){
    const m = st.view.matta;
    return m == null ? '' : `<span class="cr-vale">${targhetta(`La matta vale ${m}`, { tono: 'attenzione', voce: `Il sette di coppe, la matta, vale ${m}` })}</span>`;
  },

  /** Le scene della Cirulla: la bussata appena fatta e, all'inizio della smazzata, i 15 o 30 del mazziere. */
  segni(st){
    const v = st.view;
    if (v.phase !== 'play' || v.showMove) return '';
    let out = '';
    if (v.mazziere && !v.last){
      const m = v.mazziere, io = st.me?.seat === m.seat;
      out += scena({ livello: 2, titolo: m.scope === 2 ? '30 in tavola' : '15 in tavola', sotto: `${io ? 'Tu' : nomeDi(st, m.seat)}: ${scopeN(m.scope)}`,
        carte: m.carte.slice(0, 3), chiave: `cr-${v.deal}-mazziere` });
    }
    if (bussataOra(v)){
      const b = v.bussata, io = st.me?.seat === b.seat;
      const sotto = [io ? '' : nomeDi(st, b.seat), scopeN(b.scope), b.valore != null ? `matta ${b.valore}` : ''].filter(Boolean).join(' · ');
      out += scena({ livello: 2, titolo: 'Busso', sotto, carte: b.carte, chiave: `cr-${v.deal}-bussa-${b.n}` });
    }
    return out;
  },

  righe(st, s, { row, cell }){
    const piu = (n) => (n ? ` <span class="sc-punto">+${n}</span>` : '');
    return [
      row('Piccola', (t) => `<td class="${s.piccola?.[t] ? 'sc-vince' : ''}">${s.piccola?.[t] ? `fino al ${s.piccola[t]}${piu(s.piccola[t])}` : '—'}</td>`),
      row('Grande', (t) => `<td class="${s.grande === t ? 'sc-vince' : ''}">${s.grande === t ? `sì${piu(5)}` : '—'}</td>`),
      row('Bussate', (t) => `<td class="${s.bussate?.[t] ? 'sc-vince' : ''}">${s.bussate?.[t] || 0}${piu(s.bussate?.[t])}</td>`),
      s.cappotto != null && row('Cappotto', (t) => cell(t, s.cappotto === t ? 'tutti i denari' : '—', false)),
    ].filter(Boolean);
  },

  presi(st, s, t){
    return [s.piccola?.[t] && `Piccola +${s.piccola[t]}`, s.grande === t && 'Grande +5',
      s.bussate?.[t] && `Bussate +${s.bussate[t]}`, s.cappotto === t && 'Cappotto'];
  },

  /** Chi può bussare: «Busso», oppure con la matta un pulsante per ogni valore che fa bussare. */
  sopraMano(st, sel){
    const bs = bussate(st);
    if (!bs.length || sel) return '';
    if (bs.length === 1 && bs[0].valore == null){
      return `<div class="barra-azioni cr-bussa"><button class="btn" type="button" data-act="bussa" aria-label="Busso: ${scopeN(scopeDi(st, bs[0]))}">Busso</button></div>`;
    }
    return `<div class="cr-valori" role="group" aria-label="Busso: quanto vale la matta">${bs.map((a) => `<button class="chip cr-valore" type="button" data-act="bussa-${a.valore}" aria-label="La matta vale ${a.valore}: ${scopeN(scopeDi(st, a))}"><b>${a.valore}</b><span>${scopeN(scopeDi(st, a))}</span></button>`).join('')}</div>`;
  },

  fraseMano(st, sel){
    const bs = bussate(st);
    if (!bs.length || sel) return null;
    if (bs.length === 1 && bs[0].valore == null) return `Puoi bussare: ${scopeN(scopeDi(st, bs[0]))}`;
    return 'Busso: quanto vale la matta?';
  },

  act(st, name){
    const m = /^bussa(?:-(\d+))?$/.exec(name || '');
    if (!m) return null;
    const valore = m[1] == null ? null : Number(m[1]);
    return bussate(st).find((a) => (a.valore ?? null) === valore) || null;
  },

  fine(st){
    const v = st.view, t = v.summary?.cappotto;
    return st.status?.result?.cappotto && t != null ? `<p class="cr-cappotto">Cappotto: ${esc(nomeParte(st, t))} ${v.seats === 4 ? 'hanno' : 'ha'} preso tutti i denari.</p>` : '';
  },
});
