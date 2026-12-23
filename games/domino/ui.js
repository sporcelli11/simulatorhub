// Domino · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): i posti (quante tessere ha ognuno, i punti) e al centro la fila; il mucchio in un conto. Nel riepilogo le
// mani scoperte di tutti con i punti rimasti. hand(): le proprie tessere (data-play = la tessera): un tocco la gioca;
// se va su tutti e due gli estremi si alza e due pulsanti chiedono da che parte. «Pesca», «Passo», «Prossima mano».
// Regia del tavolo (13 §5): la fila è grande quanto lo spazio (cinque misure secondo quante tessere ha) e ai suoi lati
// ci sono i due numeri a cui si attacca (view.estremi). Sulla TV, da 14 tessere, la fila va su due righe come un testo
// (la prima metà sopra, il resto sotto; l'estremo sinistro all'inizio della prima, il destro alla fine della seconda),
// così le tessere restano grandi; sul telefono le tessere vanno a capo come prima. Al posto di chi ha appena mosso un'etichetta (livello 2):
// «Passo», «Pesca», «Ultima tessera» quando dopo una giocata gliene resta una. A mano finita, se la partita va avanti,
// «Domino!» con il nome di chi ha chiuso o «Gioco bloccato» (livello 3). Ognuna una volta sola e solo finché è
// l'ultima cosa successa.
import { esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, conta, contaParola, rigaFine, chiRiga, voceChi, pedina, nomeDi, segniPosto, conSegno, valoreFine, prossimaMano, chiFa, chi as chiDi, scena } from '../../apps/hub/src/frasi.js';
import { chiaveScena } from '../../apps/hub/src/scena.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';

// dove stanno i puntini di una metà (griglia 3×3, caselle 1-9)
const PUNTINI = { 0: [], 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const meta = (n) => `<span class="do-meta">${PUNTINI[n].map((p) => `<i class="do-p do-p${p}"></i>`).join('')}</span>`;
/** Una tessera: a a sinistra (o in alto se è in piedi), b a destra. */
export function tesseraHTML(a, b, { tag = 'span', extra = '', attrs = '' } = {}){
  return `<${tag} class="do-t${a === b ? ' do-doppio' : ''}${extra ? ` ${extra}` : ''}" ${attrs} ${tag === 'button' ? '' : 'role="img" '}aria-label="${a} e ${b}">${meta(a)}<span class="do-riga"></span>${meta(b)}</${tag}>`;
}
const DORSO = '<span class="do-t do-dorso" aria-hidden="true"></span>';
const nn = (t) => [Number(t[0]), Number(t[2])];
const gioca = (st) => (st?.legal || []).filter((a) => a.type === 'gioca');
const ha = (st, tipo) => (st?.legal || []).some((a) => a.type === tipo);
const tess = (n) => (n === 1 ? '1 tessera' : `${n} tessere`);
const puntiN = (n) => (n === 1 ? '1 punto' : `${n} punti`);

function fatto(st){
  const l = st.view.last;
  if (!l) return '';
  const io = st.me?.seat === l.seat, chi = esc(nomeDi(st, l.seat));
  const con = (t) => chiFa(chiDi(st, l.seat), { testo: t });
  if (l.type === 'passa') return con(io ? 'Hai passato' : `${chi} passa`);
  if (l.type === 'pesca') return con(io ? 'Hai pescato' : `${chi} pesca`);
  return '';
}

/** La misura delle tessere della fila secondo quante sono: do-taglia-1 fino a 5, do-taglia-2 fino a 9, do-taglia-3
 *  fino a 13, do-taglia-4 fino a 17, do-taglia-5 oltre (le misure in style.css, diverse per TV e telefono). */
export const tagliaFila = (n) => (n <= 5 ? 'do-taglia-1' : n <= 9 ? 'do-taglia-2' : n <= 13 ? 'do-taglia-3' : n <= 17 ? 'do-taglia-4' : 'do-taglia-5');
/** Da quante tessere la fila va su due righe sulla TV (style.css: .do-due-righe). */
export const DUE_RIGHE = 14;

/** Un estremo aperto della fila, accanto alla tessera in fondo: il numero a cui si attacca, grande. */
const estremo = (n, lato) => `<b class="do-estremo do-estremo-${lato}" data-evita role="img" aria-label="Estremo ${lato === 'sx' ? 'sinistro' : 'destro'}: ${n}">${n}</b>`;

/**
 * L'ultima mossa al posto di chi l'ha fatta (13 §5, livello 2), finché è l'ultima cosa successa e la mano è in corso:
 * «Passo», «Pesca», «Ultima tessera» (dopo una giocata gliene resta una). La tessera pescata non c'è: è sua. Sotto il
 * nome, tranne sul suo telefono (il posto è il suo). Chiave: la smazzata e il numero della mossa (view.last.n).
 */
function scenaPosto(st, seat){
  const v = st.view, l = v.last;
  if (v.phase !== 'gioco' || !l || l.seat !== seat) return '';
  const titolo = l.type === 'passa' ? 'Passo' : l.type === 'pesca' ? 'Pesca' : l.type === 'gioca' && v.quante[seat] === 1 ? 'Ultima tessera' : '';
  if (!titolo) return '';
  return scena({ livello: 2, titolo, sotto: st.me?.seat === seat ? '' : nomeDi(st, seat), chiave: chiaveScena('domino', v.smazzata, l.n) });
}

/** A mano finita, se la partita va avanti (13 §5, livello 3): «Domino!» con il nome di chi ha giocato l'ultima tessera,
 *  oppure «Gioco bloccato». A partita finita c'è il pannello della fine. */
function scenaFine(st){
  const v = st.view, e = v.esito;
  if (v.phase !== 'riepilogo' || !e) return '';
  const chiave = chiaveScena('domino', v.smazzata, 'fine');
  if (e.motivo === 'domino') return scena({ livello: 3, titolo: 'Domino!', sotto: nomeDi(st, v.last?.seat ?? e.chi), chiave });
  return scena({ livello: 3, titolo: 'Gioco bloccato', chiave });
}

export default {
  moment(st){
    const v = st.view;
    if (v.phase === 'riepilogo') return prossimaMano(st);
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  conti(st){
    const v = st.view, io = st.me?.seat;
    if (io == null) return '';
    return conta('punti', v.punti[io], `${puntiN(v.punti[io])} su ${v.obiettivo}`) + contaParola(v.mucchio, 'nel mucchio', `${tess(v.mucchio)} nel mucchio`);
  },

  avanza(st){
    const v = st.view;
    return [conta('giro', v.smazzata, `Mano ${v.smazzata}`, { parola: 'mano', prima: true }), `<span class="avanza-traguardo">si vince a ${v.obiettivo}</span>`];
  },

  table(st){
    const v = st.view, io = st.me?.seat, e = v.esito;
    const posti = Array.from({ length: v.seats }, (_, seat) => {
      const turno = v.phase === 'gioco' && v.turn === seat, vince = e && e.chi === seat;
      const mano = v.mani ? `<span class="do-scoperte">${v.mani[seat].map((t) => tesseraHTML(...nn(t), { extra: 'do-mini' })).join('') || '<b class="do-chiuso">Domino</b>'}</span>` : '';
      const dopo = e ? conta('punti', e.conti[seat], `${puntiN(e.conti[seat])} in mano`, { piccola: true, parola: 'in mano' }) : conta('mazzo', v.quante[seat], tess(v.quante[seat]), { piccola: true, parola: v.quante[seat] === 1 ? 'tessera' : 'tessere' });
      return `<div class="do-posto${turno ? ' turno' : ''}${vince ? ' prende' : ''}${seat === io ? ' mio' : ''}" data-k="do-posto-${seat}">
        <span class="chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="chi-nome">${esc(nomeDi(st, seat))}</span>${segniPosto(st, seat)}</span>
        <span class="do-conti conti-riga">${dopo}${conta('punti', v.punti[seat], `${puntiN(v.punti[seat])} nella partita`, { piccola: true })}</span>${mano}${scenaPosto(st, seat)}
      </div>`;
    }).join('');
    const n = v.fila.length, taglia = tagliaFila(n);
    const ultima = v.last?.type === 'gioca' ? v.last.tessera : null;
    const tessere = v.fila.map((x) => tesseraHTML(x.a, x.b, { extra: x.tessera === ultima ? 'do-ultima' : '', attrs: `data-k="do-f-${x.tessera}"` }));
    // da DUE_RIGHE tessere la fila in due metà (la prima più lunga se sono dispari): righe sulla TV, una fila sola altrove
    const due = n >= DUE_RIGHE, meta = Math.ceil(n / 2);
    const fila = !n ? '<p class="do-vuota">La prima tessera apre la fila</p>'
      : due ? `<div class="do-fila-riga">${tessere.slice(0, meta).join('')}</div><div class="do-fila-riga">${tessere.slice(meta).join('')}</div>`
        : tessere.join('');
    // i due numeri a cui si attacca, ai lati della fila: solo mentre si gioca la mano
    const lati = n && v.phase === 'gioco' && v.estremi ? [estremo(v.estremi[0], 'sx'), estremo(v.estremi[1], 'dx')] : ['', ''];
    const esito = e ? `<p class="do-esito" data-evita>${e.pari ? 'Parità: nessuno segna punti' : `${e.motivo === 'domino' ? 'Domino' : 'Gioco bloccato'}: ${e.chi === io ? 'prendi' : `${esc(nomeDi(st, e.chi))} prende`} <b>${puntiN(e.presi)}</b>`}</p>` : '';
    const nota = fatto(st);
    return `<div class="do do-${v.phase}${io != null ? ' da-telefono' : ''}${v.seats > 2 ? ' do-tanti' : ''}">
      <div class="do-posti">${posti}</div>
      <div class="t-centro do-centro">${esito}<div class="do-linea ${taglia}${due ? ' do-due-righe' : ''}">${lati[0]}<div class="do-fila" data-evita role="group" aria-label="La fila">${fila}</div>${lati[1]}</div>
        <p class="do-nota">${nota ? `<span>${nota}</span>` : ''}${contaParola(v.mucchio, 'nel mucchio', `${tess(v.mucchio)} nel mucchio`, { piccola: true })}</p>${scenaFine(st)}</div>
    </div>`;
  },

  hand(st, sel){
    const v = st.view, io = st.me?.seat;
    if (io == null) return momento('Stai guardando');
    if (v.phase === 'riepilogo'){
      const puoi = ha(st, 'avanti');
      return `${momento(puoi ? 'Fine della mano' : this.moment(st), { turno: puoi, nastro: false })}${azioni([puoi ? `<button class="btn" type="button" data-act="avanti">Prossima mano</button>` : ''])}`;
    }
    const mio = v.turn === io, mosse = gioca(st);
    const alzata = typeof sel === 'string' && mosse.some((a) => a.tessera === sel) ? sel : null;
    const tessere = v.mano.map((t) => {
      const buona = mosse.some((a) => a.tessera === t);
      return tesseraHTML(...nn(t), { tag: 'button', extra: `do-mia${buona ? ' gioca' : ''}${alzata === t ? ' scelta' : ''}`, attrs: `type="button" data-play="${t}"${mio && !buona ? ' aria-disabled="true"' : ''}` });
    }).join('');
    const frase = !mio ? tocca(st, v.turn) : alzata ? 'Da che parte?' : mosse.length ? 'Tocca a te' : ha(st, 'pesca') ? 'Non puoi giocare: pesca' : 'Non puoi giocare';
    const lati = alzata ? [
      `<button class="btn" type="button" data-act="lato:sx">A sinistra</button>`,
      `<button class="btn" type="button" data-act="lato:dx">A destra</button>`] : [];
    const btns = alzata ? lati : [
      mio && !mosse.length && ha(st, 'passa') ? `<button class="btn" type="button" data-act="passa">Passo</button>` : '',
      mio && ha(st, 'pesca') ? `<button class="btn${mosse.length ? ' chiaro' : ''}" type="button" data-act="pesca">Pesca</button>` : ''];
    return `${momento(frase, { turno: mio, nastro: mio && !alzata })}<div class="mano-scorre"><div class="do-mano" role="group" aria-label="Le tue tessere">${tessere}</div></div>${azioni(btns)}`;
  },

  tap(st, k, sel){
    const mosse = gioca(st).filter((a) => a.tessera === k);
    if (!mosse.length || sel === k) return { sel: null };
    if (mosse.length === 1) return { action: mosse[0], sel: null };
    return { sel: k };
  },

  alzate(sel){ return typeof sel === 'string' ? [sel] : []; },

  act(st, name, sel){
    if (name.startsWith('lato:')){
      const m = gioca(st).find((a) => a.tessera === sel && a.lato === name.slice(5));
      return m ? { action: m, sel: null } : { sel: null };
    }
    if (['pesca', 'passa', 'avanti'].includes(name) && ha(st, name)) return { action: { type: name }, sel: null };
    return null;
  },

  result(st){
    const r = st.status.result, io = st.me?.seat, w = r.winners[0];
    const ordine = r.points.map((_, p) => p).sort((a, b) => r.points[b] - r.points[a]);
    const titolo = io === w ? 'Hai vinto' : `Vince ${esc(nomeDi(st, w))}`;
    return `${coppaFine()}<h2 class="fine-titolo">${titolo}</h2><ol class="fine-punti">${ordine.map((p) => `<li${rigaFine({ vince: p === w, mio: p === io })} aria-label="${voceChi(st, [p])}: ${puntiN(r.points[p])}"><span class="fine-chi">${chiRiga(st, [p])}</span>${valoreFine(r.points[p])}</li>`).join('')}</ol>`;
  },
};
