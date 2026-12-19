// Cavadduzzu · interfaccia. Non applica regole: disegna la vista e propone le mosse valide.
// TV: l'ippodromo di paese. Quattro corsie, una per seme, con le 7 stazioni coperte e il traguardo; il cavallo del
// mazzo corre lungo la sua corsia (si sposta con un transform, una stazione alla volta). Sotto ogni corsia le pedine di
// chi lo ha scelto. In alto la carta appena scoperta e la telecronaca, in dialetto quando il cavallo arriva vicino.
// Telefono: prima della corsa quattro pulsanti grandi con i cavalli («Scegli il tuo cavallo»); durante la corsa il tuo
// cavallo e a che stazione è; chi tiene il mazzo ha «Scopri». Niente posta: vince chi ha scelto il cavallo che arriva.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, tuoTurno, chiFa, chi as chiDi, pedina, targhetta, scena, rigaFine, chiRiga, voceChi } from '../../apps/hub/src/frasi.js';
import { coppaFine, unaVolta } from '../../apps/hub/src/figurine.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { suitOf } from '../../packages/engine/src/cards.js';
import { SEMI, CAVALLO } from './rules.js';
import { arena } from '../../apps/hub/src/arene.js';

const NOMI = { D: 'denari', C: 'coppe', S: 'spade', B: 'bastoni' };
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const can = (st, type) => (st.legal || []).some((a) => a.type === type);
const cavallo = (seme, opts) => cardHTML(`${seme}${CAVALLO}`, opts);
const elenco = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] || '');

/** La telecronaca della corsa: chi è in testa, chi è a una stazione dal traguardo, il testa a testa. Testo semplice. */
function cronaca(v){
  if (v.phase === 'puntata') return 'I cavalli sono ai nastri di partenza.';
  if (v.phase === 'over') return `Ha vinto il cavallo di ${NOMI[v.vince]}!`;
  if (!v.ultima) return 'Pronti… si parte!';
  const max = Math.max(...SEMI.map((s) => v.pos[s]));
  const testa = SEMI.filter((s) => v.pos[s] === max);
  const uscito = NOMI[suitOf(v.ultima)];
  if (max === v.stazioni - 1) return `Curri, curri! ${elenco(testa.map((s) => NOMI[s]))} a una stazione dal traguardo!`;
  if (testa.length > 1) return `Avanza ${uscito}. Testa a testa tra ${elenco(testa.map((s) => NOMI[s]))}!`;
  return `Avanza ${uscito}. In testa c’è il cavallo di ${NOMI[testa[0]]}.`;
}

function corsie(st){
  const v = st.view, me = st.me?.seat;
  const avanza = v.ultima ? suitOf(v.ultima) : null;
  return SEMI.map((seme) => {
    const pos = v.pos[seme], chi = v.scelte.flatMap((x, i) => (x === seme ? [i] : []));
    // chi ha scelto il cavallo che è appena avanzato salta in tribuna, una volta per carta
    const tifo = (html) => (html && seme === avanza ? unaVolta(html, `cv-tifo-${v.uscite.length}`, { classe: 'au-salta' }) : html);
    const vince = v.vince === seme;
    const stazioni = Array.from({ length: v.stazioni }, (_, k) => `<span class="cv-stazione${k < pos ? ' passata' : ''}">${backHTML()}</span>`).join('');
    return `<div class="cv-corsia${vince ? ' cv-vince' : ''}${me != null && v.mio === seme ? ' cv-mia' : ''}" role="group" aria-label="Cavallo di ${NOMI[seme]}: stazione ${pos} di ${v.stazioni}">
      <span class="cv-nome">${NOMI[seme]}</span>
      <div class="cv-pista" style="--cv-n: ${v.stazioni}">${stazioni}<span class="cv-traguardo" aria-hidden="true"></span>
        <span class="cv-cavallo" style="--cv-pos: ${pos}">${cavallo(seme, { extra: 'cv-carta' })}</span></div>
      <span class="cv-tifosi">${tifo(chi.map((p) => pedina(st, p)).join(''))}</span>
    </div>`;
  }).join('');
}

/** Le scene: il cavallo appena avanzato (livello 2) e il vincitore (livello 3). Una volta sola ciascuna. */
function scene(st){
  const v = st.view;
  if (v.phase === 'over') return scena({ livello: 3, titolo: `Vince ${NOMI[v.vince]}!`, carte: [`${v.vince}${CAVALLO}`], chiave: `cv-vince-${v.uscite.length}`, figura: 'traguardo' });
  if (v.ultima && v.pos[suitOf(v.ultima)] === v.stazioni - 1) return scena({ livello: 2, titolo: 'Curri!', chiave: `cv-curri-${v.uscite.length}` });
  return '';
}

export default {
  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  moment(st){
    const v = st.view;
    if (v.phase === 'puntata') return v.chiAspetta.length ? `Si scelgono i cavalli <small>${v.chiAspetta.length === 1 ? 'manca uno' : `mancano ${v.chiAspetta.length}`}</small>` : '';
    if (v.phase === 'corsa') return chiFa(chiDi(st, v.mazziere), { testo: `Scopre ${esc(nameOf(st, v.mazziere))}` });
    return '';
  },

  avanza(st){ return []; },

  conti(st){ return ''; },

  /** L'arena (arene.js): l'ippodromo di paese. La bandiera del giudice sventola a ogni carta scoperta; all'arrivo,
   *  il lampo del fotofinish. */
  arena(st){
    const v = st.view;
    return arena('ippodromo', { mossa: v.uscite.length || null, grande: v.phase === 'over' ? v.vince : null });
  },

  table(st){
    const v = st.view;
    const ultima = v.ultima ? `<div class="cv-uscita">${cardHTML(v.ultima)}<span class="cv-uscita-nome">Avanza ${NOMI[suitOf(v.ultima)]}</span></div>` : `<div class="cv-uscita cv-mazzo">${backHTML()}<span class="cv-uscita-nome">${v.restano} carte</span></div>`;
    return `<div class="cv">
      <div class="cv-testa">${ultima}<p class="cv-cronaca" aria-live="polite">${esc(cronaca(v))}</p></div>
      <div class="cv-ippodromo">${corsie(st)}</div>${scene(st)}
    </div>`;
  },

  hand(st){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento('');
    if (v.phase === 'puntata'){
      if (can(st, 'punta')){
        const btns = SEMI.map((s) => `<button class="cv-scegli" type="button" data-act="punta:${s}" aria-label="Scegli il cavallo di ${NOMI[s]}">${cavallo(s, { tag: 'span' })}<b>${NOMI[s]}</b></button>`).join('');
        return `${momento('Scegli il tuo cavallo', { turno: true })}<div class="mano-scorre cv-scelte">${btns}</div>`;
      }
      const altri = v.chiAspetta.map((p) => esc(nameOf(st, p)));
      return `${momento(`Hai scelto ${NOMI[v.mio]}`)}<div class="mano-scorre cv-mio">${cavallo(v.mio)}<p class="cv-riga">${altri.length ? `Aspetti ${elenco(altri)}.` : 'Si parte!'}</p></div>`;
    }
    const pos = v.pos[v.mio];
    const riga = v.phase === 'over' ? (v.vince === v.mio ? 'Il tuo cavallo ha vinto!' : `Ha vinto ${NOMI[v.vince]}. Il tuo è arrivato alla stazione ${pos}.`)
      : pos === v.stazioni - 1 ? 'Curri! Al tuo cavallo manca una stazione.' : pos === 0 ? 'Il tuo cavallo è ancora alla partenza.' : `Il tuo cavallo è alla stazione ${pos} di ${v.stazioni}.`;
    const go = can(st, 'scopri');
    const btn = go ? `<button class="btn" type="button" data-act="scopri" aria-label="Scopri una carta">${icona('gioca')}Scopri</button>` : '';
    const hint = go ? tuoTurno() : v.phase === 'corsa' ? chiFa(chiDi(st, v.mazziere), { testo: `Scopre ${esc(nameOf(st, v.mazziere))}` }) : '';
    return `${momento(hint, { turno: go })}<div class="mano-scorre cv-mio">${cavallo(v.mio)}<p class="cv-riga">${riga}</p></div>${azioni([btn])}`;
  },

  tap(){ return { sel: null }; },

  act(st, name){
    const [type, seme] = String(name).split(':');
    if (type === 'scopri') return can(st, 'scopri') ? { type: 'scopri' } : null;
    if (type === 'punta') return (st.legal || []).find((a) => a.type === 'punta' && a.seme === seme) || null;
    return null;
  },

  result(st){
    const r = st.status.result, me = st.me?.seat;
    const title = r.winners.length ? (me != null && r.winners.includes(me) ? 'Hai vinto' : r.winners.length === 1 ? `Vince ${esc(nameOf(st, r.winners[0]))}` : `Vincono insieme ${r.winners.map((p) => esc(nameOf(st, p))).join(', ')}`) : 'Nessuno aveva scelto il vincitore';
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2><p class="cv-fine-nota">${cavallo(r.vince, { tag: 'span', extra: 'mini-faccia' })} Ha vinto il cavallo di ${NOMI[r.vince]}.</p>
      <ol class="fine-punti">${r.ranking.map((p) => `<li${rigaFine({ vince: r.winners.includes(p), mio: p === me })} aria-label="${voceChi(st, [p])}: ${NOMI[st.view.scelte[p]]}"><span class="fine-chi">${chiRiga(st, [p])}</span>${targhetta(NOMI[st.view.scelte[p]], { tono: r.winners.includes(p) ? 'ok' : 'spento' })}</li>`).join('')}</ol>`;
  },
};
