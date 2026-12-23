// Backgammon · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavoliere visto dal proprio lato (la propria casa in basso a destra; sulla TV quella del Bianco), con la
// barra in mezzo e le pedine uscite a destra; sopra e sotto i due giocatori con i dadi e la distanza che manca.
// Sul telefono di chi muove le punte si toccano (data-play = numero della punta, «barra», «fuori»): un tocco sulla
// pedina la muove se c'è un solo dado buono, altrimenti accende gli arrivi e il secondo tocco sceglie.
// hand(): «Lancia» (e «Raddoppia»), «Accetta» e «Rifiuta», «Passo», «Avanti».
// Regia del tavolo (13 §5): il momento dice che cosa si aspetta («Si lancia un dado a testa», «lancia i dadi»,
// «rientra dalla barra», «muove»). I dadi entrano una volta a ogni lancio; quelli del turno appena finito restano spenti
// fino al lancio dopo (view.ultimoTurno), con le mosse segnate sul tavoliere. Etichette (livello 2) al riquadro di chi
// le fa, finché l'evento è l'ultima cosa successa (chiave view.last.n): «Comincia Anna» dopo l'apertura, «Doppio 4»,
// «Colpita!»; «Non può muovere» appena i dadi lasciano chi è di turno senza mosse (view.bloccato), prima di «Passo».
// Nel riepilogo di un incontro che continua, «Gammon!» o «Backgammon!» (livello 3).
// Il dado del raddoppio (negli incontri a punti, view.cubo): «×2», in mezzo alla barra finché è al centro, poi nel
// riquadro di chi lo tiene; mentre l'altro risponde, nel riquadro di chi raddoppia con il valore nuovo. Sul telefono
// «Raddoppia» accanto a «Lancia», «Accetta» e «Rifiuta» per chi risponde; etichette «Raddoppia», «Accetta», «Rifiuta» al
// riquadro di chi lo fa. Nella partita di Crawford il dado è spento e all'apertura la nota lo dice.
// Sulla TV i giocatori stanno ai lati del tavoliere, più largo, con i dadi grandi, «Uscite 7 di 15», i passi con la
// parola e la nota (style.css). Nessuna scena per una mossa normale.
import { esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, conta, rigaFine, chiRiga, voceChi, pedina, nomeDi, valoreFine, scena, comincia } from '../../apps/hub/src/frasi.js';
import { coppaFine, unaVolta } from '../../apps/hub/src/figurine.js';
import { destinazione } from './rules.js';

const PUNTINI = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const dadoHTML = (n, extra = '') => `<span class="bg-dado${extra}" role="img" aria-label="${n}">${(PUNTINI[n] || []).map((p) => `<i class="bg-p bg-p${p}"></i>`).join('')}</span>`;
const ped = (posto, extra = '') => `<i class="bg-ped bg-${posto === 0 ? 'b' : 'n'}${extra}"></i>`;
const COLORE = ['Bianco', 'Nero'];
const TIPO = { semplice: 'Partita semplice', gammon: 'Gammon: vale doppio', backgammon: 'Backgammon: vale triplo', rifiuto: 'Raddoppio rifiutato' };
/** Come è finita la partita, con il dado del raddoppio se valeva più di 1: «Gammon: vale doppio · dado a 2». */
const tipoTesto = (e) => `${TIPO[e.tipo] || ''}${e.cubo > 1 ? ` · dado a ${e.cubo}` : ''}`;
const muovi = (st) => (st?.legal || []).filter((a) => a.type === 'muovi');
const ha = (st, tipo) => (st?.legal || []).some((a) => a.type === tipo);
const scelta = (sel) => (sel && typeof sel === 'object' && sel.da != null ? sel.da : null);
const puntiN = (n) => (n === 1 ? '1 punto' : `${n} punti`);
/** Le mosse dalla casella scelta, con l'arrivo: [{ mossa, a }]. */
const arriviDa = (st, da) => muovi(st).filter((m) => String(m.da) === String(da)).map((m) => ({ mossa: m, a: destinazione(st.me.seat, m.da, m.dado) }));

const tuttiI = (dadi) => (dadi[0] === dadi[1] ? [dadi[0], dadi[0], dadi[0], dadi[0]] : dadi.slice());
/** Il numero dell'azione «lancia» che ha aperto il turno in corso: le mosse del turno vengono dopo (view.last.n). */
const tiro = (v) => (v.last?.n || 0) - v.mosse.length;

/**
 * I dadi di un giocatore: quelli del turno (i già usati spenti), che entrano una volta a ogni lancio; il dado
 * dell'apertura; mentre l'altro deve ancora lanciare, quelli del turno appena finito, tutti spenti (view.ultimoTurno).
 */
function dadiDi(v, seat){
  if (v.phase === 'apertura'){
    const d = v.apertura.lanci[seat];
    return d ? unaVolta(dadoHTML(d), `bg-apertura-${v.partita}-${v.apertura.pari}-${seat}`, { classe: 'au-dadi' }) : '';
  }
  if (v.phase === 'lancio'){
    const u = v.ultimoTurno;
    return u && u.posto === seat && u.dadi.length ? tuttiI(u.dadi).map((d) => dadoHTML(d, ' bg-usato')).join('') : '';
  }
  if (!v.dadi || v.turn !== seat || v.phase !== 'mossa') return '';
  const resto = v.resto.slice();
  const dadi = tuttiI(v.dadi).map((d) => { const i = resto.indexOf(d); if (i >= 0){ resto.splice(i, 1); return dadoHTML(d); } return dadoHTML(d, ' bg-usato'); }).join('');
  return unaVolta(dadi, `bg-tiro-${tiro(v)}`, { classe: 'au-dadi' });
}

/**
 * Le etichette (13 §5) al riquadro di un giocatore, finché il fatto è l'ultima cosa successa (view.last, chiave last.n):
 * «Comincia Anna» (dopo l'apertura, a chi comincia), «Doppio 4» (a chi lo lancia), «Colpita!» (a chi colpisce).
 * «Non può muovere» a chi è di turno appena i dadi non gli lasciano mosse (view.bloccato), anche dopo «Doppio 4» o
 * «Colpita!» (in coda); non sul suo telefono, dove lo dice la frase sopra «Passo». Nel riepilogo di un incontro che
 * continua «Gammon!» o «Backgammon!» (livello 3) a chi vince. Il nome sotto, tranne sul telefono di quel giocatore. A
 * partita finita niente: c'è il pannello della fine.
 */
function scenePosto(st, seat){
  const v = st.view, l = v.last;
  if (!l || v.phase === 'riepilogo' || v.phase === 'over') return fattoPosto(st, seat);
  const fermo = v.bloccato && v.turn === seat && st.me?.seat !== seat
    ? scena({ livello: 2, titolo: 'Non può muovere', sotto: nomeDi(st, seat), chiave: `bg-${l.n}-fermo` }) : '';
  return fattoPosto(st, seat) + fermo;
}

/** L'ultima cosa successa al posto (scenePosto): «Comincia Anna», «Doppio 4», «Colpita!», «Raddoppia», «Accetta»,
 *  «Rifiuta», «Gammon!». */
function fattoPosto(st, seat){
  const v = st.view, l = v.last;
  const sotto = st.me?.seat === seat ? '' : nomeDi(st, seat);
  if (v.phase === 'riepilogo'){
    const e = v.esito;
    if (e?.tipo === 'rifiuto') return l?.type === 'rifiuta' && l.posto === seat ? scena({ livello: 2, titolo: 'Rifiuta', sotto, chiave: `bg-${l.n}-rifiuta` }) : '';
    return e && e.vincitore === seat && (e.tipo === 'gammon' || e.tipo === 'backgammon')
      ? scena({ livello: 3, titolo: e.tipo === 'gammon' ? 'Gammon!' : 'Backgammon!', sotto, chiave: `bg-esito-${v.partita}` }) : '';
  }
  if (!l || v.phase === 'over') return '';
  if (l.type === 'lancia' && l.apertura && l.comincia === seat) return scena({ livello: 2, titolo: comincia(st, seat), chiave: `bg-${l.n}-comincia` });
  if (l.posto !== seat) return '';
  if (l.type === 'lancia' && !l.apertura && l.dadi[0] === l.dadi[1]) return scena({ livello: 2, titolo: `Doppio ${l.dadi[0]}`, sotto, chiave: `bg-${l.n}-doppio` });
  if (l.type === 'muovi' && l.colpita) return scena({ livello: 2, titolo: 'Colpita!', sotto, chiave: `bg-${l.n}-colpita` });
  if (l.type === 'raddoppia') return scena({ livello: 2, titolo: 'Raddoppia', sotto, chiave: `bg-${l.n}-raddoppia` });
  if (l.type === 'accetta') return scena({ livello: 2, titolo: 'Accetta', sotto, chiave: `bg-${l.n}-accetta` });
  return '';
}

/**
 * Il dado del raddoppio, «×2» (dove: 'centro' o il posto). Al centro sta in mezzo alla barra; poi nel riquadro di chi
 * lo tiene; mentre l'altro risponde, in quello di chi raddoppia, con il valore offerto. Spento nella partita di Crawford.
 */
function cubo(st, dove){
  const v = st.view, c = v.cubo;
  if (!c) return '';
  const offerto = v.phase === 'raddoppio' && v.offerta != null;
  const di = offerto ? v.offerta : c.di;
  if (dove === 'centro' ? di != null : di !== dove) return '';
  const valore = offerto ? c.valore * 2 : c.valore;
  const voce = v.crawford ? 'Partita di Crawford: si gioca senza raddoppio'
    : offerto ? `${nomeDi(st, di)} raddoppia: la partita varrebbe ${valore}`
    : `Dado del raddoppio a ${valore}${di != null ? `, di ${nomeDi(st, di)}` : ', al centro'}`;
  return `<span class="bg-cubo${dove === 'centro' ? ' bg-al-centro' : ''}${offerto ? ' bg-offerto' : ''}${v.crawford ? ' bg-spento' : ''}" role="img" aria-label="${esc(voce)}" data-evita>×${valore}</span>`;
}

/** Il riquadro di un giocatore. nota: la nota del tavolo, che sulla TV sta nel riquadro di chi è di turno. */
function giocatore(st, seat, nota = ''){
  const v = st.view, turno = v.turn === seat && v.phase !== 'riepilogo';
  const fuori = v.fuori[seat];
  return `<div class="bg-chi${turno ? ' turno' : ''}" data-k="bg-chi-${seat}">
    <span class="chi">${pedina(st, seat)}<span class="chi-nome">${esc(nomeDi(st, seat))}</span></span>
    ${ped(seat, ' bg-segno')}
    <span class="bg-dadi" data-evita>${dadiDi(v, seat)}</span>${cubo(st, seat)}
    ${v.punti > 1 ? conta('punti', v.punteggio[seat], `${puntiN(v.punteggio[seat])} su ${v.punti}`, { piccola: true }) : ''}
    <span class="bg-pip" role="img" aria-label="Mancano ${v.pip[seat]} passi"><b>${v.pip[seat]}</b><span class="bg-parola"> passi</span></span>
    ${fuori ? `<span class="bg-esce">Uscite ${fuori} di 15</span>` : ''}${nota}${scenePosto(st, seat)}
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
  // le mosse del turno in corso; mentre l'altro deve ancora lanciare, quelle del turno appena finito (view.ultimoTurno)
  const fatte = v.mosse.length ? v.mosse : (v.phase === 'lancio' && v.ultimoTurno?.mosse) || [];
  const ultima = new Set(fatte.reduce((a, m) => a.concat([String(m.da), String(m.a)]), []));
  // la fila di sopra e quella di sotto, da sinistra a destra, viste dal posto «sotto»
  const alto = sotto === 0 ? [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24] : [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  const basso = sotto === 0 ? [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] : [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24];
  const cella = (k, classi, dentro, voce) => {
    const stato = `${String(da) === k ? ' bg-scelta' : ''}${arrivi.has(k) ? ' bg-arrivo' : ''}${da == null && partenze.has(k) ? ' bg-parte' : ''}${ultima.has(k) ? ' bg-ultima' : ''}`;
    return tocchi
      ? `<button type="button" class="${classi}${stato}" data-play="${k}" data-k="bg-${k}" aria-label="${voce}${arrivi.has(k) ? ': muovi qui' : ''}"${partenze.has(k) || arrivi.has(k) ? '' : ' tabindex="-1"'}>${dentro}</button>`
      : `<span class="${classi}${stato}" data-k="bg-${k}" role="img" aria-label="${voce}">${dentro}</span>`;
  };
  // le pile di pedine (data-evita): le scene («Doppio 6», «Non può muovere») non le coprono; una punta vuota non ha
  // altezza e resta libera
  const punta = (n, su, i) => {
    const p = v.punte[n - 1];
    const voce = `Punta ${n}${p.n ? `, ${p.n} ${p.n === 1 ? 'pedina' : 'pedine'} del ${COLORE[p.posto]}` : ', vuota'}`;
    return cella(String(n), `bg-punta ${su ? 'bg-su' : 'bg-giu'} ${i % 2 ? 'bg-scuro' : 'bg-chiaro'}`, `<i class="bg-tri"></i><span class="bg-pila" data-evita>${pila(p.posto, p.n)}</span>`, voce);
  };
  const riga = (lista, su) => {
    const c = lista.map((n, i) => punta(n, su, i));
    const chi = su ? sopra : sotto;
    const barra = su
      ? `<span class="bg-barra bg-su" role="img" aria-label="Barra del ${COLORE[chi]}: ${v.barra[chi]}"><span class="bg-pila" data-evita>${pila(chi, v.barra[chi], 4)}</span></span>`
      : cella('barra', 'bg-barra bg-giu', `<span class="bg-pila" data-evita>${pila(chi, v.barra[chi], 4)}</span>`, `La tua barra: ${v.barra[chi]} ${v.barra[chi] === 1 ? 'pedina' : 'pedine'}`);
    const fuoriDentro = `<span class="bg-uscite">${v.fuori[chi] ? `${ped(chi)}<b>${v.fuori[chi]}</b>` : ''}</span>`;
    const fuori = su
      ? `<span class="bg-fuori bg-su" role="img" aria-label="Pedine uscite del ${COLORE[chi]}: ${v.fuori[chi]}">${fuoriDentro}</span>`
      : cella('fuori', 'bg-fuori bg-giu', fuoriDentro, `Pedine uscite: ${v.fuori[chi]}`);
    return `${c.slice(0, 6).join('')}${barra}${c.slice(6).join('')}${fuori}`;
  };
  return `<div class="bg-tavola" role="group" aria-label="Tavoliere">${riga(alto, true)}${riga(basso, false)}${cubo(st, 'centro')}</div>`;
}

export default {
  /** Sulla TV, per fase: l'apertura; chi lancia i dadi; chi risponde al raddoppio; chi non può muovere (deve dire «Passo»); chi muove (o rientra
   *  dalla barra); chi ha vinto la partita. */
  moment(st){
    const v = st.view;
    if (v.phase === 'riepilogo') return v.esito ? `Vince ${esc(nomeDi(st, v.esito.vincitore))}` : '';
    if (v.turn == null || v.phase === 'over') return '';
    if (v.phase === 'apertura') return 'Si lancia un dado a testa';
    if (v.phase === 'lancio') return `${tocca(st, v.turn)} <small>lancia i dadi</small>`;
    if (v.phase === 'raddoppio') return `${tocca(st, v.turn)} <small>risponde al raddoppio</small>`;
    if (v.bloccato) return `${tocca(st, v.turn)} <small>non può muovere</small>`;
    return `${tocca(st, v.turn)} <small>${v.barra[v.turn] ? 'rientra dalla barra' : 'muove'}</small>`;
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
    const nota = v.phase === 'riepilogo' && v.esito ? `<p class="bg-nota"><b>${tipoTesto(v.esito)}</b></p>`
      : v.phase === 'apertura' && v.apertura.pari ? '<p class="bg-nota">Parità: si rilancia</p>'
      : v.phase === 'apertura' && v.crawford ? '<p class="bg-nota">Partita di Crawford: si gioca senza raddoppio</p>' : '';
    // sul telefono la nota sta sotto il tavoliere; sulla TV nel riquadro di chi è di turno (chi rilancia, chi ha vinto)
    const tv = io == null, notaDi = (seat) => (tv && seat === v.turn ? nota : '');
    return `<div class="bg${io != null ? ' da-telefono' : ''}">
      ${giocatore(st, sopra, notaDi(sopra))}
      ${tavola(st, sel, tocchi)}${tv ? '' : nota}
      ${giocatore(st, 1 - sopra, notaDi(1 - sopra))}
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
    if (!mio){
      const attesa = v.phase === 'raddoppio' && v.offerta === io ? `<p class="bg-colore">Hai raddoppiato a ${v.cubo.valore * 2}</p>` : colore;
      return `${momento(tocca(st, v.turn))}${attesa}`;
    }
    if (ha(st, 'accetta')){
      const chi = nomeDi(st, v.offerta);
      return `${momento(`${esc(chi)} raddoppia a ${v.cubo.valore * 2}`, { turno: true, nastro: true })}<p class="bg-colore">Se rifiuti, ${esc(chi)} vince ${puntiN(v.cubo.valore)}</p>${azioni([
        `<button class="btn" type="button" data-act="accetta">Accetta</button>`, `<button class="btn secondario" type="button" data-act="rifiuta">Rifiuta</button>`])}`;
    }
    if (ha(st, 'lancia')){
      return `${momento(v.phase === 'apertura' ? 'Lancia: comincia chi fa il numero più alto' : 'Tocca a te', { turno: true, nastro: true })}${colore}${azioni([`<button class="btn" type="button" data-act="lancia">Lancia</button>`,
        ha(st, 'raddoppia') ? `<button class="btn secondario" type="button" data-act="raddoppia">Raddoppia</button>` : ''])}`;
    }
    if (ha(st, 'passa')){
      return `${momento('Non puoi muovere', { turno: true })}${colore}${azioni([`<button class="btn" type="button" data-act="passa">Passa</button>`])}`;
    }
    const frase = scelta(sel) != null ? 'Tocca la punta di arrivo' : v.barra[io] ? 'Rientra dalla barra' : 'Tocca una pedina';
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
    if (['lancia', 'raddoppia', 'accetta', 'rifiuta', 'passa', 'avanti'].includes(name) && ha(st, name)) return { action: { type: name }, sel: null };
    return null;
  },

  result(st){
    const r = st.status.result, io = st.me?.seat, w = r.winners[0];
    const titolo = io === w ? 'Hai vinto' : `Vince ${esc(nomeDi(st, w))}`;
    const ordine = w === 1 ? [1, 0] : [0, 1];
    return `${coppaFine()}<h2 class="fine-titolo">${titolo}</h2><p class="fine-nota">${tipoTesto(r)}</p><ol class="fine-punti">${ordine.map((p) => `<li${rigaFine({ vince: p === w, mio: p === io })} aria-label="${voceChi(st, [p])}: ${puntiN(r.points[p])}"><span class="fine-chi">${chiRiga(st, [p])}</span>${valoreFine(r.points[p])}</li>`).join('')}</ol>`;
  },
};
