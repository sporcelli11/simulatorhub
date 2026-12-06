// Cucù · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): tutti i giocatori in griglia (fino a 20, leggibili da
// lontano), le vite a pillola, chi tocca, i re mostrati, la scoperta finale (pelle «Sul tavolo», 09). Sul telefono il
// tuo posto non c'è: le tue vite e la mano sono nella barra (conti), la tua carta nella mano. hand(): la propria carta
// e due pulsanti grandi, senza frasi di spiegazione (stanno nelle regole). Le vite sono segnalini senza alcun valore.
// Gesti (10 §4): niente pulsanti «Tengo», «Scambio», «Dal mazzo». La tua carta si trascina **sul posto del vicino** per
// scambiarla (punto d'arrivo posto:<n> nel tavolo); un tocco la alza e accende il vicino, un secondo tocco la tiene. Il
// mazziere trascina il mazzo sulla sua carta (punto d'arrivo «mia»), o la carta sul mazzo, o tocca il mazzo.
// Valori di data-act: mazzo (il mazzo), avanti; tengo e scambio restano per la tastiera e le prove. Scelta: la tua carta.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, prossimaMano, azioni, evento, rigaFine, conta, pedina, toccoCarta, GUARDI, targhetta, valoreFine, chiFa, chi as chiDi, chiRiga, manoN, segniPosto, conSegno, voceChi } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { soloVoce } from '../../apps/hub/src/dati.js';
import { rankOf } from '../../packages/engine/src/cards.js';

const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const names = (st, seats) => seats.map((s) => esc(nameOf(st, s))).join(', ');
const RANK = ['', 'l’asso', 'il 2', 'il 3', 'il 4', 'il 5', 'il 6', 'il 7', 'il fante', 'il cavallo', 'il re'];
const livesText = (n) => (n === 1 ? '1 vita' : `${n} vite`);
const can = (st, type) => (st.legal || []).some((a) => a.type === type);
// i punti dei gesti (gesti.js): il posto di un giocatore, il mazzo del mazziere, la propria carta
export const POSTO = 'posto:';
export const MAZZO = 'mazzo';
export const MIA = 'mia';
const mossa = (st, type) => (st.legal || []).find((a) => a.type === type) || null;
/** Le mosse che si fanno con la carta: tenerla, scambiarla con il vicino, cambiarla con il mazzo. */
const mosseCarta = (st) => (st.legal || []).filter((a) => a.type === 'tengo' || a.type === 'scambio' || a.type === 'mazzo');
/** La tua carta, se nel tuo turno ci si può fare qualcosa. */
const cartaMia = (st) => (st.view?.card && mossa(st, 'tengo') ? st.view.card : null);
/** Gesti (10 §3): la tua carta va sul posto del vicino (scambio) o sul mazzo (mazziere); il mazzo va sulla tua carta. */
function bersagli(st, carte){
  if (carte.length !== 1) return [];
  const mia = cartaMia(st), v = st.view;
  if (carte[0] === MAZZO) return mia && mossa(st, 'mazzo') ? [MIA] : [];
  if (!mia || carte[0] !== mia) return [];
  if (mossa(st, 'scambio') && v.next != null) return [`${POSTO}${v.next}`];
  if (mossa(st, 'mazzo')) return [MAZZO];
  return [];
}
/** Colonne della griglia: in 20 restano quattro righe da cinque. */
export const colsFor = (n) => (n <= 4 ? n : n <= 6 ? 3 : n <= 8 ? 4 : n <= 10 ? 5 : n <= 12 ? 4 : 5);

/** Le vite di un posto: pillola con il cuore e il numero (09 §2.3); a 0 vite niente pillola (il posto dice «fuori»). */
const vite = (lives, max, opts = {}) => (lives > 0 ? conta('vita', lives, `${livesText(lives)} su ${max}`, { ...opts, classe: 'cu-vite' }) : '');

/** Che cosa è appena successo, in una frase. */
function lastText(st){
  const v = st.view, l = v.last;
  if (!l) return '';
  const who = esc(nameOf(st, l.seat));
  if (l.type === 'tiene') return `${who} tiene la sua carta.`;
  if (l.type === 'scambia') return `${who} ha scambiato con ${esc(nameOf(st, l.to))}.`;
  if (l.type === 'cucu') return `Cucù! ${esc(nameOf(st, l.to))} ha il re: niente scambio.`;
  if (l.type === 'mazzo') return `${who} ha cambiato la carta con il mazzo.`;
  if (l.type === 'mazzo-re') return `Dal mazzo è uscito un re: ${who} tiene la sua carta.`;
  if (l.type === 'mazziere-re') return `Il mazziere ${who} ha un re: la mano si chiude subito.`;
  return '';
}

/** Il momento della TV (tv.js): di chi è il turno; a fine mano chi fa partire la prossima (la corona di chi decide:
 *  il mazziere della mano dopo ha la sua targhetta al posto). */
function moment(st){
  const v = st.view;
  if (v.phase === 'giro') return `${tocca(st, v.turn)} <small>${v.turn === v.dealer ? 'tiene o cambia con il mazzo' : 'tiene o scambia'}</small>`;
  if (!v.summary) return '';
  return v.summary.final ? 'Fine della partita' : prossimaMano(st);
}

/** A fine mano, sul tavolo: chi ha la carta più bassa e perde le vite, chi esce, chi vince. */
function summaryText(st){
  const v = st.view, s = v.summary;
  if (!s) return '';
  if (s.replay) return 'Tutti all’ultima vita e pari: si rigioca la mano.';
  let text = `${lastText(st) && st.view.last?.type !== 'tiene' ? `${lastText(st)} ` : ''}La più bassa è ${RANK[s.low]}: ${s.losers.length === 1 ? 'perde una vita' : 'perdono una vita'} ${names(st, s.losers)}.`;
  if (s.out.length && !s.together) text += ` ${s.out.length === 1 ? 'Esce' : 'Escono'} ${names(st, s.out)}.`;
  if (s.final) text += s.winners.length > 1 ? ` Vincono insieme ${names(st, s.winners)}!` : ` Vince ${names(st, s.winners)}!`;
  return text;
}

// Lo stato di un posto (14 §1): una targhetta di una o due parole, sempre dello stesso colore per lo stesso stato. Le
// vite perse o guadagnate sono una targhetta con il cuore («−1 vita» nel tono dell'errore, «+1 vita» in quello che va):
// piatta, diversa dalla pillola delle vite, così la variazione non sembra un secondo conto (revisione del 06/12). La
// frase intera, dove la parola non basta, va al lettore di schermo.
const VITE = { '-2': ['−2 vite', 'perde due vite'], '-1': ['−1 vita', 'perde una vita'], 1: ['+1 vita', 'guadagna una vita'] };
const viteDelta = (d) => targhetta(VITE[d][0], { ico: 'vita', tono: d > 0 ? 'ok' : 'errore', voce: VITE[d][1], classe: 'cu-delta' });
const MOSSA = {
  tiene: ['Tiene'], scambia: ['Scambiato', 'ha scambiato'], bloccato: ['Niente scambio', 'ha chiesto lo scambio: cucù, niente scambio'],
  mazzo: ['Dal mazzo', 'ha cambiato con il mazzo'], 'mazzo-re': ['Tiene', 're nel mazzo: tiene'],
};
function badge(st, seat){
  const v = st.view, p = v.players[seat], s = v.summary;
  const fuori = (voce) => targhetta('Fuori', { voce });
  if (s){
    if (s.replay) return p.in ? targhetta('Si rigioca', { tono: 'attenzione' }) : fuori();
    const d = s.delta[seat];
    if (s.out.includes(seat)) return s.together ? targhetta('Vince insieme', { tono: 'ok' }) : d === -2 ? `${viteDelta(-2)}${fuori('due vite perse: fuori')}` : fuori();
    if (VITE[d]) return viteDelta(d);
    return p.out ? fuori() : (s.winners || []).includes(seat) ? targhetta('Vince', { tono: 'ok' }) : targhetta('Salvo', { ico: 'spunta', tono: 'ok' });
  }
  if (p.out) return fuori();
  if (v.turn === seat) return targhetta('Sceglie', { ico: 'clessidra', tono: 'attenzione' });
  if (p.shown) return targhetta('Cucù!', { tono: 'attenzione', voce: 'ha il re: cucù' });
  const m = MOSSA[p.act];
  return m ? targhetta(m[0], { voce: m[1] || '' }) : '';
}

export default {
  moment,

  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  /** I tuoi conti nella barra (09 §4): le tue vite e a che mano si è (il numero sopra la parola, come gli altri). */
  conti(st){
    const v = st.view;
    return vite(v.players[st.me.seat].lives, v.maxLives) + conta('giro', v.hand, `Mano ${v.hand}`, { parola: 'mano', prima: true });
  },

  /** A che punto è la partita, sulla TV (tv.js): la mano. Il mazziere ha la sua targhetta al posto. */
  avanza(st){
    return [manoN(st.view.hand)];
  },

  table(st){
    const v = st.view, n = v.seats, me = st.me?.seat, s = v.summary;
    // sul telefono il tuo posto non è al tavolo (la tua carta è nella mano, le tue vite nella barra) e i posti partono
    // da chi ti segue: il vicino con cui scambi è il primo, in alto a sinistra
    const seats = me == null ? Array.from({ length: n }, (_, seat) => seat) : Array.from({ length: n - 1 }, (_, k) => (me + 1 + k) % n);
    // il posto del vicino è il punto d'arrivo della tua carta quando puoi scambiare
    const vicino = me != null && mossa(st, 'scambio') && v.next != null ? v.next : null;
    const cols = colsFor(seats.length), rows = Math.ceil(seats.length / cols);
    const tiles = seats.map((seat) => {
      const p = v.players[seat];
      const card = !p.in ? '<span class="cu-carta-vuota"></span>' : p.card ? cardHTML(p.card) : backHTML();
      const lost = s && !s.replay && s.delta[seat] < 0, won = s && (s.winners || []).includes(seat);
      const cls = ['cu-posto', v.turn === seat ? 'turno' : '', p.out && !(s && p.in) ? 'cu-fuori' : '', lost ? 'cu-perde' : '', won ? 'cu-vince' : '', p.shown && !s ? 'cu-mostra' : '', seat === v.dealer ? 'cu-mazziere' : ''].filter(Boolean).join(' ');
      return `<div class="${cls}"${seat === vicino ? ` data-drop="${POSTO}${seat}"` : ''}>
        <div class="cu-carta">${card}</div>
        <div class="cu-dati">
          <span class="cu-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="cu-nome chi-nome">${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>
          ${seat === v.dealer && !p.out ? targhetta('Mazziere', { ico: 'mazziere', tono: 'attenzione' }) : ''}
          ${vite(p.lives, v.maxLives, { piccola: true })}
          <span class="cu-stato">${badge(st, seat)}</span>
        </div>${p.shown && !s ? evento('Cucù!', `cu-${v.hand}-${seat}`) : ''}
      </div>`;
    }).join('');
    const cut = v.cut ? `<div class="cu-taglio">${cardHTML(v.cut)}<span class="cu-taglio-nome">Dal mazzo</span></div>` : '';
    return `<div class="cu cu-c${cols} cu-r${rows}">
      <div class="cu-testa">
        <div class="cu-info">
          ${v.phase === 'giro' && lastText(st) ? `<p class="cu-ultima">${lastText(st)}</p>` : s ? `<p class="cu-ultima">${summaryText(st)}</p>` : ''}
          <p class="cu-nota">La carta più bassa perde una vita. Il re dice «cucù» e non si scambia. Vite: segnalini senza valore.</p>
        </div>${cut}
      </div>
      <div class="cu-giocatori">${tiles}</div>
    </div>`;
  },

  hand(st, sel){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento(GUARDI);
    const p = v.players[seat], s = v.summary;
    // nel tuo turno la carta si tocca e si trascina (data-play); alzata dal primo tocco quando può anche andare altrove
    const mia = cartaMia(st), alzata = mia && sel === mia;
    const carta = mia ? cardHTML(mia, { tag: 'button', extra: `gioca${alzata ? ' scelta' : ''}`, attrs: `type="button" data-play="${esc(mia)}" aria-pressed="${alzata}"` })
      : v.card ? cardHTML(v.card) : p.in ? backHTML() : '';
    // il mazzo del mazziere: si trascina sulla sua carta (che allora si accende) o si tocca; è anche il punto d'arrivo della carta
    const mazzo = mia && seat === v.dealer && can(st, 'mazzo')
      ? `<button class="cu-mazzo" type="button" data-trascina="${MAZZO}" data-drop="${MAZZO}" data-act="mazzo" aria-label="Cambia con il mazzo">${backHTML({ extra: 'pila' })}${backHTML()}</button>` : '';
    const mine = `<div class="cu-gioco"><div class="cu-mia"${mazzo ? ` data-drop="${MIA}"` : ''}>${carta}</div>${mazzo}</div>`;
    let hint = '', spiega = '', go = false;
    const btns = [];
    if (v.phase === 'giro'){
      if (!p.in) hint = 'Sei fuori';
      else if (can(st, 'tengo')){
        go = true;
        // alzata: il secondo tocco la tiene (con «Un tocco» anche quando tenerla è l'unica mossa: la tiene subito)
        hint = alzata ? 'Tocca ancora per tenerla' : 'Tocca a te';
        const nextName = v.next != null ? esc(nameOf(st, v.next)) : '';
        // solo quando conta: chi segue ha già mostrato il re, lo scambio non passerebbe
        if (seat !== v.dealer && v.next != null && v.players[v.next].shown) spiega = `<p class="cu-spiega">${chiFa(chiDi(st, v.next), { testo: `${nextName} ha il re` })}</p>`;
      } else hint = tocca(st, v.turn);
    } else if (s){
      const d = s.delta[seat];
      if (s.replay) hint = 'Si rigioca la mano';
      else if (s.together && s.winners.includes(seat)) hint = 'Vincete insieme!';
      else if (s.out.includes(seat)) hint = 'Sei fuori';
      // il verbo che si conosce già e le vite a pillola, rosse o verdi (14 §1: la parola resta accanto alla forma nuova)
      else if (d < 0) hint = `Perdi${conta('vita', -d, d === -2 ? 'Perdi due vite' : 'Perdi una vita', { tono: 'meno', classe: 'conta-momento' })}`;
      else if (d > 0) hint = `Guadagni${conta('vita', 1, 'Guadagni una vita', { tono: 'piu', classe: 'conta-momento' })}`;
      else if (!p.in) hint = 'Sei fuori';
      else hint = s.final && s.winners.includes(seat) ? 'Hai vinto!' : `<span class="chi-fa">${icona('spunta')}<span class="chi-fa-testo">Sei salvo</span></span>`;
      if (can(st, 'avanti')){ go = true; btns.push(`<button class="btn" type="button" data-act="avanti">${s.final ? 'Classifica' : 'Prossima mano'}</button>`); }
      else if (!s.final) hint += ` <small>${prossimaMano(st)}</small>`;
    }
    return `${momento(hint, { turno: go })}<div class="mano-scorre">${mine}${spiega}</div>${azioni(btns)}`;
  },

  /** La carta alzata resta alzata finché è il tuo turno e la carta è la tua (le mosse del Cucù non hanno carta). */
  keep(st, sel){ return sel != null && sel === cartaMia(st) ? sel : null; },

  /**
   * Tocco sulla tua carta (10 §1.3). Se tenerla è l'unica mossa: con «Un tocco» la tiene, con «Due tocchi» il primo la
   * alza e il secondo la tiene. Se può anche andare al vicino o al mazzo: il primo tocco la alza e accende dove può
   * andare, il secondo la tiene.
   */
  tap(st, card, sel){
    const mia = st && cartaMia(st);
    if (!mia || card !== mia) return { sel: null };
    return toccoCarta(st, card, sel, { mano: [mia], mosse: mosseCarta(st).length > 1 ? mosseCarta(st) : [mossa(st, 'tengo')], secondo: mossa(st, 'tengo') });
  },

  bersagli,

  /** Lasciata (o toccato il punto d'arrivo acceso con la carta alzata): la mossa di quel punto; altrove torna. */
  lascia(st, carte, chiave){
    if (!bersagli(st, carte).includes(String(chiave))) return null;
    const m = carte[0] === MAZZO || chiave === MAZZO ? mossa(st, 'mazzo') : mossa(st, 'scambio');
    return m ? { action: m, sel: null } : null;
  },

  act(st, name){
    const type = String(name);
    return ['tengo', 'scambio', 'mazzo', 'avanti'].includes(type) ? (st.legal || []).find((a) => a.type === type) || null : null;
  },

  result(st){
    const r = st.status.result, me = st.me?.seat, v = st.view;
    const title = r.draw ? `Vincono insieme: ${names(st, r.winners)}` : me != null && r.winners[0] === me ? 'Hai vinto' : `Vince ${esc(nameOf(st, r.winners[0]))}`;
    const s = v.summary;
    // l'ultima mano: ognuno con la faccia della sua carta (l'immagine vera al posto della parola «cavallo»)
    const ultimi = s ? (v.order || []).filter((p) => s.cards[p]) : [];
    // «Ultima mano» si legge (valutazione 11): l'icona del giro da sola non diceva che cosa sono quelle carte
    const last = ultimi.length ? `<p class="cu-fine-nota cu-ultima-mano"><span class="cu-ultima-titolo" aria-hidden="true">Ultima mano</span><span aria-hidden="true">${ultimi.map((p) => `<span class="cu-chi-carta">${esc(nameOf(st, p))}${cardHTML(s.cards[p], { tag: 'span', extra: 'mini-faccia' })}</span>`).join('')}</span>${soloVoce(`Ultima mano: ${ultimi.map((p) => `${nameOf(st, p)} ${RANK[rankOf(s.cards[p])].replace(/^l’|^il /, '')}`).join(', ')}`)}</p>` : '';
    // le vite con il cuore e la parola (14 §1); fuori, la targhetta; per chi legge con la voce, la riga dice «2 vite»
    const fine = (p) => (r.lives[p] > 0 ? livesText(r.lives[p]) : r.winners.includes(p) ? 'ultima vita' : 'fuori');
    const valore = (p) => (r.lives[p] > 0 ? valoreFine(r.lives[p], { ico: 'vita' }) : r.winners.includes(p) ? `<b class="fine-valore">${icona('vita')}<span class="fine-parola">ultima vita</span></b>` : targhetta('Fuori'));
    return `<h2 class="fine-titolo">${title}</h2><p class="cu-fine-nota">${conta('giro', r.hands, `Dopo ${r.hands === 1 ? 'una mano' : `${r.hands} mani`}`)}</p>
      <ol class="fine-punti">${r.ranking.map((p) => `<li${rigaFine({ vince: r.winners.includes(p), mio: p === me })} aria-label="${voceChi(st, [p])}: ${fine(p)}"><span class="fine-chi">${chiRiga(st, [p])}</span>${valore(p)}</li>`).join('')}</ol>${last}`;
  },
};
