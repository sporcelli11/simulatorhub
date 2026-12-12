// Backgammon · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavoliere visto dal proprio lato (la propria casa in basso a destra; sulla TV quella del Bianco), con la
// barra in mezzo e le pedine uscite a destra; sopra e sotto i due giocatori con i dadi e la distanza che manca.
// Sul telefono di chi muove le punte si toccano (data-play = numero della punta, «barra», «fuori»): un tocco sulla
// pedina la muove se c'è un solo dado buono, altrimenti accende gli arrivi e il secondo tocco sceglie.
// hand(): «Lancia», «Passo», «Avanti».
import { esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, conta, rigaFine, chiRiga, voceChi, pedina, nomeDi, valoreFine } from '../../apps/hub/src/frasi.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';
import { destinazione } from './rules.js';

const PUNTINI = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const dadoHTML = (n, extra = '') => `<span class="bg-dado${extra}" role="img" aria-label="${n}">${(PUNTINI[n] || []).map((p) => `<i class="bg-p bg-p${p}"></i>`).join('')}</span>`;
const ped = (posto, extra = '') => `<i class="bg-ped bg-${posto === 0 ? 'b' : 'n'}${extra}"></i>`;
const COLORE = ['Bianco', 'Nero'];
const TIPO = { semplice: 'Partita semplice', gammon: 'Gammon: vale doppio', backgammon: 'Backgammon: vale triplo' };
const muovi = (st) => (st?.legal || []).filter((a) => a.type === 'muovi');
const ha = (st, tipo) => (st?.legal || []).some((a) => a.type === tipo);
const scelta = (sel) => (sel && typeof sel === 'object' && sel.da != null ? sel.da : null);
const puntiN = (n) => (n === 1 ? '1 punto' : `${n} punti`);
/** Le mosse dalla casella scelta, con l'arrivo: [{ mossa, a }]. */
const arriviDa = (st, da) => muovi(st).filter((m) => String(m.da) === String(da)).map((m) => ({ mossa: m, a: destinazione(st.me.seat, m.da, m.dado) }));

/** I dadi di un giocatore: quelli del turno (i già usati spenti) o il dado dell'apertura. */
function dadiDi(v, seat){
  if (v.phase === 'apertura'){
    const d = v.apertura.lanci[seat];
    return d ? dadoHTML(d) : '';
  }
  if (!v.dadi || v.turn !== seat || v.phase === 'riepilogo') return '';
  const tutti = v.dadi[0] === v.dadi[1] ? [v.dadi[0], v.dadi[0], v.dadi[0], v.dadi[0]] : v.dadi.slice();
  const resto = v.resto.slice();
  return tutti.map((d) => { const i = resto.indexOf(d); if (i >= 0){ resto.splice(i, 1); return dadoHTML(d); } return dadoHTML(d, ' bg-usato'); }).join('');
}

function giocatore(st, seat){
  const v = st.view, turno = v.turn === seat && v.phase !== 'riepilogo';
  return `<div class="bg-chi${turno ? ' turno' : ''}" data-k="bg-chi-${seat}">
    <span class="chi">${pedina(st, seat)}<span class="chi-nome">${esc(nomeDi(st, seat))}</span></span>
    ${ped(seat, ' bg-segno')}
    <span class="bg-dadi">${dadiDi(v, seat)}</span>
    ${v.punti > 1 ? conta('punti', v.punteggio[seat], `${puntiN(v.punteggio[seat])} su ${v.punti}`, { piccola: true }) : ''}
    <span class="bg-pip" role="img" aria-label="Mancano ${v.pip[seat]} passi"><b>${v.pip[seat]}</b></span>
  </div>`;
}

function pila(posto, n, max = 5){
  if (!n) return '';
  const viste = Math.min(n, max);
  return Array.from({ length: viste }, (_, i) => (i === viste - 1 && n > max ? `<i class="bg-ped bg-${posto === 0 ? 'b' : 'n'} bg-tante">${n}</i>` : ped(posto))).join('');
}

function tavola(st, sel, tocchi){
  const v = st.view, io = st.me?.seat, sotto = io === 1 ? 1 : 0, sopra = 1 - sotto;
  const da = tocchi ? scelta(sel) : null;
  const mosse = tocchi ? muovi(st) : [];
  const partenze = new Set(mosse.map((m) => String(m.da)));
  const arrivi = new Set(da != null ? arriviDa(st, da).map((x) => String(x.a)) : []);
  const ultima = new Set(v.mosse.reduce((a, m) => a.concat([String(m.da), String(m.a)]), []));
  // la fila di sopra e quella di sotto, da sinistra a destra, viste dal posto «sotto»
  const alto = sotto === 0 ? [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24] : [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  const basso = sotto === 0 ? [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] : [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24];
  const cella = (k, classi, dentro, voce) => {
    const stato = `${String(da) === k ? ' bg-scelta' : ''}${arrivi.has(k) ? ' bg-arrivo' : ''}${da == null && partenze.has(k) ? ' bg-parte' : ''}${ultima.has(k) ? ' bg-ultima' : ''}`;
    return tocchi
      ? `<button type="button" class="${classi}${stato}" data-play="${k}" data-k="bg-${k}" aria-label="${voce}${arrivi.has(k) ? ': muovi qui' : ''}"${partenze.has(k) || arrivi.has(k) ? '' : ' tabindex="-1"'}>${dentro}</button>`
      : `<span class="${classi}${stato}" data-k="bg-${k}" role="img" aria-label="${voce}">${dentro}</span>`;
  };
  const punta = (n, su, i) => {
    const p = v.punte[n - 1];
    const voce = `Punta ${n}${p.n ? `, ${p.n} ${p.n === 1 ? 'pedina' : 'pedine'} del ${COLORE[p.posto]}` : ', vuota'}`;
    return cella(String(n), `bg-punta ${su ? 'bg-su' : 'bg-giu'} ${i % 2 ? 'bg-scuro' : 'bg-chiaro'}`, `<i class="bg-tri"></i><span class="bg-pila">${pila(p.posto, p.n)}</span>`, voce);
  };
  const riga = (lista, su) => {
    const c = lista.map((n, i) => punta(n, su, i));
    const chi = su ? sopra : sotto;
    const barra = su
      ? `<span class="bg-barra bg-su" role="img" aria-label="Barra del ${COLORE[chi]}: ${v.barra[chi]}"><span class="bg-pila">${pila(chi, v.barra[chi], 4)}</span></span>`
      : cella('barra', 'bg-barra bg-giu', `<span class="bg-pila">${pila(chi, v.barra[chi], 4)}</span>`, `La tua barra: ${v.barra[chi]} ${v.barra[chi] === 1 ? 'pedina' : 'pedine'}`);
    const fuoriDentro = `<span class="bg-uscite">${v.fuori[chi] ? `${ped(chi)}<b>${v.fuori[chi]}</b>` : ''}</span>`;
    const fuori = su
      ? `<span class="bg-fuori bg-su" role="img" aria-label="Pedine uscite del ${COLORE[chi]}: ${v.fuori[chi]}">${fuoriDentro}</span>`
      : cella('fuori', 'bg-fuori bg-giu', fuoriDentro, `Pedine uscite: ${v.fuori[chi]}`);
    return `${c.slice(0, 6).join('')}${barra}${c.slice(6).join('')}${fuori}`;
  };
  return `<div class="bg-tavola" role="group" aria-label="Tavoliere">${riga(alto, true)}${riga(basso, false)}</div>`;
}

export default {
  moment(st){
    const v = st.view;
    if (v.phase === 'riepilogo') return v.esito ? `Vince ${esc(nomeDi(st, v.esito.vincitore))}` : '';
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  conti(st){
    const v = st.view, io = st.me?.seat;
    if (io == null) return '';
    return (v.punti > 1 ? conta('punti', v.punteggio[io], `${puntiN(v.punteggio[io])} su ${v.punti}`) : '')
      + conta('traguardo', v.pip[io], `Ti mancano ${v.pip[io]} passi`, { parola: 'passi' });
  },

  avanza(st){
    const v = st.view;
    return v.punti > 1 ? [conta('giro', v.partita, `Partita ${v.partita}`, { parola: 'partita', prima: true }), `<span class="avanza-traguardo">si vince a ${v.punti}</span>`] : [];
  },

  table(st, sel){
    const v = st.view, io = st.me?.seat, sopra = io === 1 ? 0 : 1;
    const tocchi = io != null && v.phase === 'mossa' && v.turn === io;
    const nota = v.phase === 'riepilogo' && v.esito ? `<p class="bg-nota"><b>${TIPO[v.esito.tipo]}</b></p>`
      : v.phase === 'apertura' && v.apertura.pari ? '<p class="bg-nota">Pari: si rilancia</p>' : '';
    return `<div class="bg${io != null ? ' da-telefono' : ''}">
      ${giocatore(st, sopra)}
      ${tavola(st, sel, tocchi)}${nota}
      ${giocatore(st, 1 - sopra)}
    </div>`;
  },

  hand(st, sel){
    const v = st.view, io = st.me?.seat;
    if (io == null) return momento('Stai guardando');
    const colore = `<p class="bg-colore">${ped(io, ' bg-segno')}<span>Giochi con il ${COLORE[io]}</span></p>`;
    if (v.phase === 'riepilogo'){
      const e = v.esito;
      return `${momento(e.vincitore === io ? `Hai vinto: ${puntiN(e.valore)}` : `${nomeDi(st, e.vincitore)} vince: ${puntiN(e.valore)}`)}${azioni([
        ha(st, 'avanti') ? `<button class="btn" type="button" data-act="avanti">Avanti</button>` : ''])}`;
    }
    const mio = v.turn === io;
    if (!mio) return `${momento(tocca(st, v.turn))}${colore}`;
    if (ha(st, 'lancia')){
      return `${momento(v.phase === 'apertura' ? 'Lancia: chi fa di più comincia' : 'Tocca a te', { turno: true, nastro: true })}${colore}${azioni([`<button class="btn" type="button" data-act="lancia">Lancia</button>`])}`;
    }
    if (ha(st, 'passa')){
      return `${momento('Non puoi muovere', { turno: true })}${colore}${azioni([`<button class="btn" type="button" data-act="passa">Passo</button>`])}`;
    }
    const frase = scelta(sel) != null ? 'Tocca dove va' : v.barra[io] ? 'Rientra dalla barra' : 'Tocca una pedina';
    return `${momento(frase, { turno: true })}${colore}`;
  },

  /** Tocco su una punta, sulla barra o sull'uscita: sceglie la pedina, poi l'arrivo. */
  tap(st, k, sel){
    const da = scelta(sel);
    if (da != null){
      if (String(da) === k) return { sel: null };
      const buona = arriviDa(st, da).find((x) => String(x.a) === k);
      if (buona) return { action: buona.mossa, sel: null };
    }
    const mie = arriviDa(st, k);
    if (!mie.length) return { sel: null };
    const arrivi = new Set(mie.map((x) => String(x.a)));
    if (arrivi.size === 1) return { action: mie[0].mossa, sel: null };
    return { sel: { da: mie[0].mossa.da } };
  },

  alzate(sel){ const da = scelta(sel); return da != null ? [String(da)] : []; },

  act(st, name){
    if (['lancia', 'passa', 'avanti'].includes(name) && ha(st, name)) return { action: { type: name }, sel: null };
    return null;
  },

  result(st){
    const r = st.status.result, io = st.me?.seat, w = r.winners[0];
    const titolo = io === w ? 'Hai vinto' : `Vince ${esc(nomeDi(st, w))}`;
    const ordine = w === 1 ? [1, 0] : [0, 1];
    return `${coppaFine()}<h2 class="fine-titolo">${titolo}</h2><p class="fine-nota">${TIPO[r.tipo] || ''}</p><ol class="fine-punti">${ordine.map((p) => `<li${rigaFine({ vince: p === w, mio: p === io })} aria-label="${voceChi(st, [p])}: ${puntiN(r.points[p])}"><span class="fine-chi">${chiRiga(st, [p])}</span>${valoreFine(r.points[p])}</li>`).join('')}</ol>`;
  },
};
