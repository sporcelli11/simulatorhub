// Scala 40 · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone solo mosse valide.
// table(st, sel): il tavolo comune (TV, e in piccolo sul telefono): giocatori con carte in mano, punti e apertura;
// i giochi calati di tutti, raggruppati per chi li ha calati; tallone e ultima carta del pozzo; a fine mano le carte
// rimaste e i punti. hand(st, sel): la mano sul telefono, i giochi preparati per l'apertura e i pulsanti.
//
// Selezione (sel): le carte toccate nella mano, come identità separate da virgole ('H7#1,H8#1,J2'), oppure null.
// data-play: l'identità di una carta della mano (la sceglie o la toglie) oppure 'meld:<id>' (un gioco in tavola:
// con una sola carta scelta, se c'è una sola mossa possibile su quel gioco, la fa).
// data-act: tallone · pozzo · apri · avanti · togli|<i> · cala|<id,id,…>|<jolly come, o vuoto> ·
//   attacca|<id>|<gioco>|<come> · sostituisci|<id>|<gioco> · scarta|<id>.
// Le carte doppie si riconoscono dalla faccia: la mossa usa la copia che le regole propongono (stesso disegno).
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, tocca, daLeCarte } from '../../apps/hub/src/frasi.js';
const FR52 = { deck: 'fr52' }; // dorso del mazzo francese da 52 (proporzione e colore francesi)
import { cardName } from '../../packages/engine/src/cards.js';
import { face, faceOfAs, isJolly, meldPoints, UNA_MANO } from './rules.js';

const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const names = (st, seats) => seats.map((s) => esc(nameOf(st, s))).join(', ');
const SYM = { H: '♥', Q: '♦', F: '♣', P: '♠' };
const keyOf = (id) => (isJolly(id) ? 'J' : face(id));
const facesKey = (ids) => ids.map(keyOf).sort().join(',');
/** 'H7' → '7♥', 'H14' → 'A♥' (asso dopo il re). */
export function shortName(as){
  const v = Number(as.slice(1));
  const r = v === 1 || v === 14 ? 'A' : v === 11 ? 'J' : v === 12 ? 'Q' : v === 13 ? 'K' : String(v);
  return `${r}${SYM[as[0]] || ''}`;
}
const longName = (id) => (isJolly(id) ? 'jolly' : cardName(face(id)));
const asName = (as) => `${cardName(faceOfAs(as))}${Number(as.slice(1)) === 14 ? ' (dopo il re)' : ''}`;
const points = (n) => (n === 1 ? '1 punto' : `${n} punti`);
const cardsText = (n) => (n === 1 ? '1 carta' : `${n} carte`);

export const parseSel = (sel) => (sel ? String(sel).split(',').filter(Boolean) : []);
const myPool = (v) => { const st = new Set((v.stage || []).flatMap((m) => m.cards.map((c) => c.id))); return (v.mano || []).filter((id) => !st.has(id)); };
const myTurn = (st) => st.me?.seat != null && st.view.turn === st.me.seat && st.view.phase === 'gioca';

/** Un gioco calato: carte sovrapposte; sul jolly la carta che rappresenta. */
function meldHTML(m, { target = false, small = false } = {}){
  const cards = m.cards.map((c) => (isJolly(c.id)
    ? `<span class="s4-jolly">${cardHTML(c.id)}<span class="s4-vale">${shortName(c.as)}</span></span>`
    : cardHTML(c.id))).join('');
  const label = `${m.kind === 'scala' ? 'scala' : 'combinazione'}: ${m.cards.map((c) => shortName(c.as)).join(' ')}`;
  return `<div class="s4-gioco ${small ? 's4-piccolo' : ''} ${target ? 's4-bersaglio' : ''}" ${target ? `data-play="meld:${m.id}" role="button" tabindex="0"` : ''} aria-label="${label}">${cards}</div>`;
}
const miniMeld = (m) => `<span class="s4-mini">${m.cards.map((c) => shortName(c.as)).join(' ')}</span>`;

function lastText(st){
  const l = st.view.last;
  if (!l) return '';
  const who = esc(nameOf(st, l.seat));
  if (l.type === 'pesca') return l.da === 'pozzo' ? `${who} ha preso dal pozzo ${longName(l.card)}.` : `${who} ha pescato dal tallone.`;
  if (l.type === 'apri') return `${who} ha aperto con ${points(l.points)}!`;
  if (l.type === 'cala') return `${who} ha calato un gioco.`;
  if (l.type === 'attacca') return `${who} ha attaccato ${longName(l.card)}${l.owner !== l.seat ? ` a un gioco di ${esc(nameOf(st, l.owner))}` : ''}.`;
  if (l.type === 'sostituisci') return `${who} ha preso il jolly mettendo ${longName(l.card)}.`;
  if (l.type === 'scarta') return `${who} ha scartato ${longName(l.card)}.${l.rimescola ? ' Il tallone è finito: il pozzo è stato rimescolato.' : ''}`;
  return '';
}

/** Che cosa è successo, scritto sul tavolo accanto al pozzo (non è il momento: quello è nel cassetto e sulla TV). */
function tableText(st){
  const v = st.view, s = v.summary;
  if (v.phase === 'pesca' || v.phase === 'gioca') return lastText(st);
  if (!s) return '';
  let text = s.closer != null ? `${esc(nameOf(st, s.closer))} ha chiuso${s.inMano ? ' in mano: punti doppi' : ''}!` : 'Tallone e pozzo finiti: nessuno ha chiuso, ognuno paga le carte che ha.';
  if (s.out.length) text += ` ${s.out.length === 1 ? 'Esce' : 'Escono'} ${names(st, s.out)}.`;
  if (s.final && s.winners) text += s.winners.length > 1 ? ` Vincono ${names(st, s.winners)}.` : ` Vince ${names(st, s.winners)}.`;
  return text;
}

function summaryHTML(st){
  const v = st.view, s = v.summary;
  if (!s) return '';
  const single = v.limit === UNA_MANO;
  const rows = s.hands.map((h, p) => {
    if (!h) return '';
    const closed = s.closer === p;
    const rest = h.length ? h.map((id) => cardHTML(id, { tag: 'span', extra: 'mini-faccia' })).join('') : '<span class="s4-nessuna">nessuna carta</span>';
    const note = closed ? 'ha chiuso' : !s.opened[p] ? 'non aveva aperto' : '';
    return `<tr class="${closed ? 's4-chiude' : ''} ${s.out.includes(p) ? 's4-esce' : ''}"><th scope="row">${esc(nameOf(st, p))}<small>${note}</small></th>
      <td class="s4-resto">${rest}</td><td class="s4-num">${closed ? '0' : `+${s.points[p]}`}</td>${single ? '' : `<td class="s4-num"><b>${s.scores[p]}</b>${s.out.includes(p) ? '<small>eliminato</small>' : ''}</td>`}</tr>`;
  }).join('');
  return `<div class="s4-riepilogo"><h3>Fine della mano ${s.hand}</h3>
    <table class="s4-conti"><thead><tr><th></th><th scope="col">Carte rimaste</th><th scope="col">Mano</th>${single ? '' : `<th scope="col">Totale (si esce a ${v.limit})</th>`}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

/** Le mosse valide che corrispondono alla selezione: giochi, attacchi, sostituzioni, scarto. */
function selMoves(st, ids){
  const legal = st.legal || [];
  const k = facesKey(ids);
  const groups = ids.length >= 3 ? legal.filter((a) => (a.type === 'prepara' || a.type === 'cala') && facesKey(a.cards) === k) : [];
  const one = ids.length === 1 ? keyOf(ids[0]) : null;
  const attach = one ? legal.filter((a) => a.type === 'attacca' && keyOf(a.card) === one) : [];
  const subst = one ? legal.filter((a) => a.type === 'sostituisci' && keyOf(a.card) === one) : [];
  const discard = one ? legal.find((a) => a.type === 'scarta' && keyOf(a.card) === one) || null : null;
  return { groups, attach, subst, discard };
}

function players(st){
  const v = st.view, me = st.me?.seat;
  return Array.from({ length: v.seats }, (_, p) => {
    const out = v.out[p];
    const status = out ? 'eliminato' : v.opened[p] ? 'ha aperto' : 'deve aprire';
    const score = v.limit === UNA_MANO ? '' : `<span class="s4-punti">${points(v.scores[p])}</span>`;
    return `<div class="s4-posto ${v.turn === p ? 's4-turno' : ''} ${out ? 's4-fuori' : ''}">
      <span class="s4-nome">${esc(nameOf(st, p))}${p === me ? ' (tu)' : ''}</span>
      ${p === v.dealer && !out ? '<span class="s4-etichetta">mazziere</span>' : ''}
      ${out ? '' : `<span class="s4-carte">${backHTML({ extra: 'mini', deck: 'fr52' })} ${cardsText(v.handCounts[p])}</span>`}
      ${score}<span class="s4-aperto ${v.opened[p] ? 'si' : ''}">${status}</span>
    </div>`;
  }).join('');
}

export default {
  /** Il momento della TV (tv.js): di chi è il turno e che cosa deve fare; il riepilogo della mano. */
  moment(st){
    const v = st.view;
    if (v.phase === 'pesca') return `${tocca(st, v.turn)} <small>pesca</small>`;
    if (v.phase === 'gioca') return tocca(st, v.turn);
    if (v.phase === 'riepilogo') return `Fine della mano <small>${daLeCarte(st)}</small>`;
    return '';
  },

  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  table(st, sel){
    const v = st.view, n = v.seats;
    const ids = myTurn(st) ? parseSel(sel) : [];
    const targets = new Set(ids.length === 1 ? (st.legal || []).filter((a) => (a.type === 'attacca' || a.type === 'sostituisci') && keyOf(a.card) === keyOf(ids[0])).map((a) => a.meld) : []);
    const owners = [];
    for (const m of v.melds) if (!owners.includes(m.owner)) owners.push(m.owner);
    const groups = owners.map((p) => `<div class="s4-gruppo"><span class="s4-di">${esc(nameOf(st, p))}</span>
      <div class="s4-giochi">${v.melds.filter((m) => m.owner === p).map((m) => meldHTML(m, { target: targets.has(m.id) })).join('')}</div></div>`).join('');
    const pozzo = v.pozzo ? cardHTML(v.pozzo) : '<span class="s4-vuoto"></span>';
    const centre = v.summary && (v.phase === 'riepilogo' || v.phase === 'over') ? summaryHTML(st)
      : `<div class="s4-calate" aria-label="Giochi calati">${groups || '<p class="s4-niente">Nessun gioco in tavola. Per aprire servono 40 punti.</p>'}</div>`;
    const limit = v.limit === UNA_MANO ? 'Una mano sola' : `Mano ${v.hand} · si esce a ${v.limit}`;
    const density = v.melds.length > 14 ? 's4-d2' : v.melds.length > 8 ? 's4-d1' : '';
    return `<div class="s4 s4-n${n} ${density}">
      <div class="s4-giocatori">${players(st)}</div>
      <div class="s4-centro">
        ${centre}
        <div class="s4-lato">
          <div class="s4-mazzi">
            <div class="s4-mazzo">${v.talloneCount ? backHTML(FR52) : '<span class="s4-vuoto"></span>'}<span>tallone · ${v.talloneCount}</span></div>
            <div class="s4-mazzo s4-pozzo">${pozzo}<span>pozzo</span></div>
          </div>
          ${tableText(st) ? `<p class="s4-ultima">${tableText(st)}</p>` : ''}
          <p class="s4-regola">${limit}</p>
        </div>
      </div>
    </div>`;
  },

  hand(st, sel){
    const v = st.view, seat = st.me?.seat, legal = st.legal || [];
    if (seat == null) return `${momento('Guardi la partita.')}${azioni()}`;
    if (v.out[seat] && v.phase !== 'riepilogo') return `${momento('Sei eliminato: guardi la partita fino alla fine.')}${azioni()}`;
    const can = (type) => legal.some((a) => a.type === type);
    const turn = myTurn(st);
    const pool = myPool(v);
    const ids = turn ? parseSel(sel).filter((id) => pool.includes(id)) : [];
    const cardsRow = `<div class="s4-mano">${pool.map((id) => (turn
      ? cardHTML(id, { tag: 'button', extra: ids.includes(id) ? 'scelta' : '', attrs: `type="button" data-play="${id}" aria-pressed="${ids.includes(id)}"` })
      : cardHTML(id))).join('')}</div>`;
    let hint = '', btns = [], extra = '', go = false;

    if (v.phase === 'riepilogo'){
      const s = v.summary, mine = s.points[seat];
      hint = s.closer === seat ? 'Hai chiuso!' : v.out[seat] ? `Paghi ${points(mine)}: sei eliminato.` : `Paghi ${points(mine)}.`;
      if (s.final && s.winners?.includes(seat)) hint += ' Hai vinto la partita!';
      if (can('avanti')){ go = true; btns = [`<button class="btn" type="button" data-act="avanti">${s.final ? 'Vedi la classifica' : 'Dai le carte'}</button>`]; }
      else hint += `<small>${daLeCarte(st)}.</small>`;
      return `${momento(hint, { turno: go })}${azioni(btns)}`;
    }
    if (v.turn !== seat) hint = tocca(st, v.turn);
    else if (v.phase === 'pesca'){
      go = true; hint = 'Tocca a te: pesca una carta';
      const poz = legal.find((a) => a.type === 'pesca' && a.da === 'pozzo');
      btns = [legal.some((a) => a.da === 'tallone') ? '<button class="btn" type="button" data-act="tallone">Pesca dal tallone</button>' : '',
        poz ? `<button class="btn chiaro s4-btn-carta" type="button" data-act="pozzo">Prendi ${v.pozzo ? cardHTML(v.pozzo, { tag: 'span', extra: 'mini-faccia' }).replace(' data-card=', ' data-faccia=') : ''}</button>` : ''];
      if (!poz && v.pozzo) hint += `<small>${v.opened[seat] ? 'Lo scarto si prende solo se lo usi subito in un gioco.' : v.options?.aperturaConScarto ? 'Lo scarto si prende solo se apri subito usandolo.' : 'Lo scarto si prende solo dopo aver aperto.'}</small>`;
    } else {
      go = true;
      const opened = v.opened[seat];
      const must = v.must && !(v.stage || []).some((m) => m.cards.some((c) => c.id === v.must)) ? v.must : null;
      const { groups, attach, subst, discard } = selMoves(st, ids);
      if (!opened && (v.stage || []).length){
        extra = `<div class="s4-apertura"><p>Apertura: <b>${v.stagePoints}</b> punti su 40${v.options?.aperturaSenzaJolly ? ' (senza jolly)' : ''}</p>${(v.stage || []).map((m, i) => `<div class="s4-preparato">${meldHTML(m, { small: true })}<span>${points(meldPoints(m))}</span>
          <button class="btn chiaro s4-btn-piccolo" type="button" data-act="togli|${i}">Togli</button></div>`).join('')}</div>`;
      }
      if (can('apri')) btns.push('<button class="btn" type="button" data-act="apri">Apri: cala i giochi</button>');
      for (const a of groups){
        const jolly = a.jolly ? ` con il jolly come ${asName(a.jolly)}` : '';
        btns.push(`<button class="btn" type="button" data-act="cala|${ids.join(',')}|${a.jolly || ''}">${a.type === 'prepara' ? 'Prepara per l’apertura' : 'Cala'}${jolly}</button>`);
      }
      for (const a of attach){
        const m = v.melds.find((x) => x.id === a.meld);
        const v14 = Number(a.as.slice(1));
        const how = isJolly(a.card) ? ` come ${shortName(a.as)}` : Number(face(a.card).slice(1)) === 1 ? (v14 === 14 ? ' dopo il re' : ' prima del 2') : '';
        btns.push(`<button class="btn chiaro s4-btn-gioco" type="button" data-act="attacca|${ids[0]}|${a.meld}|${a.as}">Attacca${how} a ${miniMeld(m)}</button>`);
      }
      for (const a of subst){
        const m = v.melds.find((x) => x.id === a.meld);
        btns.push(`<button class="btn chiaro s4-btn-gioco" type="button" data-act="sostituisci|${ids[0]}|${a.meld}">Prendi il jolly da ${miniMeld(m)}</button>`);
      }
      if (discard) btns.push(`<button class="btn chiaro" type="button" data-act="scarta|${ids[0]}">${v.mano.length === 1 ? 'Scarta e chiudi' : 'Scarta'}</button>`);
      if (must) hint = `Devi usare subito ${longName(must)}${isJolly(must) ? '' : ' preso dal pozzo'}: calalo o attaccalo.`;
      else if (!ids.length) hint = opened ? 'Tocca a te: cala, attacca o scarta' : 'Tocca a te: prepara i giochi o scarta';
      else if (ids.length === 1 && !discard && !attach.length && !subst.length) hint = legal.some((a) => a.type === 'scarta') ? 'Questa carta si attacca a un gioco in tavola: non si può scartare.' : 'Con questa carta adesso non si può fare niente.';
      else if (ids.length >= 2 && !groups.length) hint = ids.length === 2 ? 'Un gioco ha almeno tre carte.' : 'Queste carte non formano un gioco valido.';
      else hint = 'Scegli che cosa fare';
    }
    const tools = turn && ids.length >= 2 ? '<div class="mano-strumenti"><button type="button" class="btn-testo" data-play="via">Togli la scelta (' + ids.length + ')</button></div>' : '';
    return `${momento(hint, { turno: go })}${tools}<div class="mano-scorre s4-zona">${cardsRow}${extra}</div>${azioni(btns)}`;
  },

  /** Tocco su una carta della mano (la sceglie o la toglie) o su un gioco in tavola ('meld:<id>'). */
  tap(st, key, sel){
    if (!myTurn(st)) return { sel: null };
    const ids = parseSel(sel).filter((id) => myPool(st.view).includes(id));
    key = String(key);
    if (key === 'via') return { sel: null };
    if (key.startsWith('meld:')){
      if (ids.length !== 1) return { sel: ids.join(',') || null };
      const meld = key.slice(5);
      const options = (st.legal || []).filter((a) => (a.type === 'attacca' || a.type === 'sostituisci') && a.meld === meld && keyOf(a.card) === keyOf(ids[0]));
      return options.length === 1 ? { action: options[0], sel: null } : { sel: ids.join(',') };
    }
    if (!myPool(st.view).includes(key)) return { sel: ids.join(',') || null };
    const next = ids.includes(key) ? ids.filter((id) => id !== key) : [...ids, key];
    return { sel: next.join(',') || null };
  },

  /** Che cosa tenere della selezione dopo un aggiornamento: le carte ancora in mano, solo nel proprio turno. */
  keep(st, sel){
    if (!myTurn(st)) return null;
    const pool = myPool(st.view);
    return parseSel(sel).filter((id) => pool.includes(id)).join(',') || null;
  },

  act(st, name){
    const legal = st.legal || [];
    const [type, a1, a2, a3] = String(name).split('|');
    if (type === 'tallone' || type === 'pozzo') return legal.find((a) => a.type === 'pesca' && a.da === type) || null;
    if (type === 'apri' || type === 'avanti') return legal.find((a) => a.type === type) || null;
    if (type === 'togli') return legal.find((a) => a.type === 'togli' && a.i === Number(a1)) || null;
    if (type === 'cala'){
      const k = facesKey(parseSel(a1)), jolly = a2 || null;
      return legal.find((a) => (a.type === 'prepara' || a.type === 'cala') && facesKey(a.cards) === k && a.jolly === jolly) || null;
    }
    if (type === 'attacca') return legal.find((a) => a.type === 'attacca' && keyOf(a.card) === keyOf(a1 || '') && a.meld === a2 && a.as === a3) || null;
    if (type === 'sostituisci') return legal.find((a) => a.type === 'sostituisci' && keyOf(a.card) === keyOf(a1 || '') && a.meld === a2) || null;
    if (type === 'scarta') return legal.find((a) => a.type === 'scarta' && keyOf(a.card) === keyOf(a1 || '')) || null;
    return null;
  },

  result(st){
    const r = st.status.result, me = st.me?.seat;
    const title = r.draw ? `Pari: ${names(st, r.winners)}` : me != null && r.winners[0] === me ? 'Hai vinto' : `Vince ${esc(nameOf(st, r.winners[0]))}`;
    const val = (p) => (r.single ? `${points(r.points[p])} in mano` : `${points(r.scores[p])}`);
    return `<h2 class="fine-titolo">${title}</h2><p class="s4-fine-nota">${r.single ? 'Una mano sola: vince chi chiude.' : `Dopo ${r.hands === 1 ? 'una mano' : `${r.hands} mani`}. Meno punti è meglio.`}</p>
      <ol class="fine-punti">${r.ranking.map((p) => `<li><span>${esc(nameOf(st, p))}${p === me ? ' (tu)' : ''}</span><b>${val(p)}</b></li>`).join('')}</ol>`;
  },
};
