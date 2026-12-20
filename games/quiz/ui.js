// Quiz delle feste · interfaccia. Non applica regole: disegna la vista e propone le mosse valide (st.legal).
// table(): la domanda grande, le quattro risposte (sulla TV) e i posti. Finché la domanda è aperta ogni posto ha solo
//   il segno di chi ha risposto; dopo, la risposta giusta si accende, sotto ogni risposta le pedine di chi l'ha scelta
//   e al posto della fila la classifica breve (i primi 5, «+1» su chi ha appena preso il punto). Sul telefono le
//   risposte sono i pulsanti della mano: nel tavolo restano domanda e posti.
// hand(): quattro pulsanti grandi con la lettera e il testo intero; dopo, giusta o sbagliata. Il punteggio è nella barra.
// frames(): la scoperta in due tempi. Quando la domanda si chiude, per ATTESA ms tutto resta fermo con «Tutti hanno
//   risposto» (o «Domanda chiusa», se l'ha chiusa il capotavola); poi la giusta si accende. Il fotogramma è solo
//   dell'interfaccia (view.svela non esiste nelle regole) e tiene i punti di prima: nella barra del telefono il punto
//   nuovo non anticipa la risposta.
// Scene (scena.js, livello 2, rare): «Ultima domanda» quando si apre l'ultima, «Tutti giusti!» e «Nessuno!» alla
//   scoperta. Nessun conto alla rovescia: il motore non ha orologio e non dà punti per la velocità.
// Tocchi: data-act="rispondi:2", "chiudi", "avanti".
import { esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, rigaFine, tuoTurno, valoreFine, chiRiga, voceChi, pedina, nomeDi, computerDi, conta, capoChi, chiFa } from '../../apps/hub/src/frasi.js';
import { scena, chiaveScena } from '../../apps/hub/src/scena.js';
import { colonneFine } from '../../apps/hub/src/fuoco.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { soloVoce } from '../../apps/hub/src/dati.js';
import { figurinaUnaVolta, unaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';

export const LETTERE = Object.freeze(['A', 'B', 'C', 'D']);
const puntiTesto = (n) => (n === 1 ? '1 punto' : `${n} punti`);
const posti = (v) => Array.from({ length: v.seats }, (_, i) => i);
/** I posti dal primo all'ultimo: più punti prima, a pari punti chi siede prima. */
export const classifica = (punti) => punti.map((_, i) => i).sort((a, b) => punti[b] - punti[a] || a - b);
const mossa = (st, type, r) => (st.legal || []).find((a) => a.type === type && (r == null || a.r === r)) || null;
/** Da quanti posti i nomi lasciano il posto alle sole pedine (style.css, .qz-tanti). */
const TANTI = 13;
/** ms del primo tempo della scoperta: la domanda chiusa, prima che la giusta si accenda. */
export const ATTESA = 900;
/** Quante pedine al più sotto una risposta (poi «+5»); quanti nella classifica breve della scoperta. */
export const PEDINE = 8, PRIMI = 5;
/** Chi ha risposto giusto (a domanda chiusa). */
const giusti = (v) => (v.giusta == null ? [] : posti(v).filter((p) => v.scelte[p] === v.giusta));
/** Chi non ha ancora risposto. */
const mancanti = (v) => posti(v).filter((p) => !v.risposto[p]);

/** «Manca Bruno», «Mancano Bruno e Carla», con le loro pedine (1 o 2 posti). HTML sicuro. */
function manca(st, seats){
  const testo = `${seats.length > 1 ? 'Mancano' : 'Manca'} ${seats.map((p) => esc(nomeDi(st, p))).join(' e ')}`;
  return `<span class="chi-fa">${seats.map((p) => pedina(st, p)).join('')}<span class="chi-fa-testo">${testo}</span></span>`;
}

function domandaN(v){
  return conta('giro', `${v.numero} di ${v.tot}`, `Domanda ${v.numero} di ${v.tot}`, { parola: 'domanda', prima: true });
}

/** Le pedine di chi ha scelto la risposta i (a domanda chiusa): al più PEDINE, poi «+5». '' se nessuno. */
function chiHaScelto(st, i){
  const v = st.view, chi = posti(v).filter((p) => v.scelte[p] === i);
  if (!chi.length) return '';
  const oltre = chi.length - PEDINE;
  return `<span class="qz-chi" aria-hidden="true">${chi.slice(0, PEDINE).map((p) => pedina(st, p)).join('')}${oltre > 0 ? `<span class="qz-altri">+${oltre}</span>` : ''}</span>`;
}

/** Le quattro risposte sul tavolo (la TV): a domanda chiusa la giusta accesa, quanti hanno scelto ognuna e, sotto, le
 *  loro pedine («hai messo B?!»). */
function risposteHTML(st){
  const v = st.view;
  // la spunta della risposta giusta si disegna una volta, quando la domanda si chiude (figurine.js)
  const chiusa = v.giusta != null;
  return `<ol class="qz-risposte">${v.risposte.map((t, i) => {
    const quanti = chiusa ? v.scelte.filter((r) => r === i).length : 0;
    const voce = chiusa ? `${LETTERE[i]}: ${t}. ${i === v.giusta ? 'Giusta. ' : ''}Scelta da ${quanti}` : `${LETTERE[i]}: ${t}`;
    return `<li class="qz-r${chiusa ? (i === v.giusta ? ' qz-giusta' : ' qz-spenta') : ''}" aria-label="${esc(voce)}"><span class="qz-lettera" aria-hidden="true">${LETTERE[i]}</span><span class="qz-r-testo" aria-hidden="true">${esc(t)}</span>${chiusa ? `<span class="qz-quanti" aria-hidden="true">${i === v.giusta ? figurinaUnaVolta('giusto', `qz-giusta-${v.numero}`, { classe: 'qz-fig' }) : ''}${quanti}</span>${chiHaScelto(st, i)}` : ''}</li>`;
  }).join('')}</ol>`;
}

/** A domanda aperta, i posti in ordine: chi ha risposto ha la spunta (mai che cosa ha risposto). */
function postiHTML(st){
  const v = st.view;
  const righe = posti(v).map((p) => {
    const nome = `${esc(nomeDi(st, p))}${computerDi(st, p) ? ' (computer)' : ''}`;
    const io = st.me?.seat === p ? ' qz-io' : '';
    return `<li class="qz-posto${v.risposto[p] ? ' qz-fatto' : ''}${io}" aria-label="${nome}: ${v.risposto[p] ? 'ha risposto' : 'non ha ancora risposto'}">${pedina(st, p)}<span class="qz-nome" aria-hidden="true">${esc(nomeDi(st, p))}</span><span class="qz-segno" aria-hidden="true">${v.risposto[p] ? icona('spunta') : ''}</span></li>`;
  }).join('');
  const quanti = v.risposto.filter(Boolean).length;
  return `<ul class="qz-posti" aria-label="Hanno risposto ${quanti} di ${v.seats}">${righe}</ul>`;
}

/**
 * A domanda chiusa, al posto della fila: la classifica breve (i primi PRIMI con nome e punti; «+1» che salta una volta
 * su chi ha appena preso il punto), sotto «Giusta per 4 su 6». I punti sono quelli della vista: qui nessun conto.
 * Le etichette rare «Tutti giusti!» e «Nessuno!» nascono qui, accanto alla classifica.
 */
function classificaHTML(st){
  const v = st.view, su = giusti(v);
  const righe = classifica(v.punti).slice(0, PRIMI).map((p) => {
    const nome = `${esc(nomeDi(st, p))}${computerDi(st, p) ? ' (computer)' : ''}`;
    const io = st.me?.seat === p ? ' qz-io' : '';
    const punto = su.includes(p);
    return `<li class="qz-posto ${punto ? 'qz-su' : 'qz-giu'}${io}" aria-label="${nome}: ${puntiTesto(v.punti[p])}${punto ? ', risposta giusta' : ''}">${pedina(st, p)}<span class="qz-nome" aria-hidden="true">${esc(nomeDi(st, p))}</span><b class="qz-punti" aria-hidden="true">${v.punti[p]}</b>${punto ? `<span class="qz-piu" aria-hidden="true">${unaVolta('+1', `qz-piu-${v.numero}-${p}`, { classe: 'au-salta' })}</span>` : ''}</li>`;
  }).join('');
  const esito = su.length ? `Giusta per ${su.length} su ${v.seats}` : 'Giusta per nessuno';
  const raro = su.length === v.seats ? scena({ livello: 2, titolo: 'Tutti giusti!', chiave: chiaveScena('qz-tutti', v.numero) })
    : !su.length ? scena({ livello: 2, titolo: 'Nessuno!', chiave: chiaveScena('qz-nessuno', v.numero) }) : '';
  return `<div class="qz-fondo">${raro}<ol class="qz-posti qz-classifica" aria-label="Classifica">${righe}</ol><p class="qz-esito" data-evita>${esito}</p></div>`;
}

/** Chi fa andare avanti (il capotavola): «Avanti: decide Anna». */
function decide(st){
  const p = capoChi(st);
  return p ? chiFa(p, { ico: 'corona', testo: `Avanti: decide ${esc(p.nome)}` }) : 'Avanti: decide il capotavola';
}

/** Il primo tempo della scoperta (frames): «Tutti hanno risposto» o «Domanda chiusa»; '' fuori dal fotogramma. */
const svelaTesto = (v) => (v.svela === 'tutti' ? 'Tutti hanno risposto' : v.svela ? 'Domanda chiusa' : '');

export default {
  /** La scoperta in due tempi: la domanda appena chiusa resta ferma ATTESA ms (risposte neutre, posti fermi, i punti
   *  di prima), poi la giusta si accende. Solo quando dalla domanda aperta si passa alla sua scoperta. */
  frames(prev, next){
    const p = prev?.view, v = next?.view;
    if (!p || !v || p.phase !== 'domanda' || v.phase !== 'scoperta' || p.numero !== v.numero) return [{ state: next, ms: 0 }];
    const svela = v.scelte.every((r) => r != null) ? 'tutti' : 'chiusa';
    const ferma = { ...next, legal: [], view: { ...v, phase: 'domanda', giusta: null, scelte: null, punti: p.punti, svela } };
    return [{ state: ferma, ms: ATTESA }, { state: next, ms: 0 }];
  },

  /** I tuoi punti nella barra del telefono. */
  conti(st){
    const n = st.view.punti[st.me?.seat] ?? 0;
    return conta('punti', n, puntiTesto(n));
  },

  /** TV, in alto: «domanda 3 di 10». */
  avanza(st){ return [domandaN(st.view)]; },

  /** TV, in basso. Domanda aperta: «Rispondete dal telefono <small>3 di 6</small>»; quando ne mancano uno o due (e
   *  qualcuno ha già risposto) chi manca: «Manca Bruno <small>5 di 6</small>». Primo tempo della scoperta: «Tutti hanno
   *  risposto» o «Domanda chiusa». Domanda chiusa: chi fa andare avanti. */
  moment(st){
    const v = st.view;
    if (v.phase === 'domanda'){
      if (v.svela) return svelaTesto(v);
      const fatti = v.risposto.filter(Boolean).length, via = mancanti(v);
      const conto = `<small>${fatti} di ${v.seats}</small>`;
      return fatti > 0 && via.length <= 2 ? `${manca(st, via)} ${conto}` : `Rispondete dal telefono ${conto}`;
    }
    return v.phase === 'scoperta' ? decide(st) : '';
  },

  /** L'arena (arene.js): lo studio del quiz. Il campanello suona a ogni risposta data; alla fine, i riflettori. */
  arena(st){
    const v = st.view, date = (v.risposto || []).filter(Boolean).length;
    return arena('studio', { mossa: date ? `${v.numero}-${date}` : null, grande: v.phase === 'over' ? 'fine' : null });
  },

  table(st){
    const v = st.view, chiusa = v.giusta != null;
    // «Ultima domanda» quando si apre l'ultima: il segno resta finché nessuno ha risposto (l'ultima cosa successa)
    const ultima = v.phase === 'domanda' && !v.svela && v.tot > 1 && v.numero === v.tot && !v.risposto.some(Boolean)
      ? scena({ livello: 2, titolo: 'Ultima domanda', chiave: chiaveScena('qz-ultima', v.tot) }) : '';
    return `<div class="qz qz-${v.phase === 'domanda' ? 'aperta' : 'chiusa'}${v.seats >= TANTI ? ' qz-tanti' : ''}">
      <p class="qz-numero">Domanda ${v.numero} di ${v.tot}</p>
      <p class="qz-testo" data-evita>${ultima}${esc(v.domanda)}</p>
      ${risposteHTML(st)}
      ${chiusa ? classificaHTML(st) : postiHTML(st)}
    </div>`;
  },

  hand(st){
    const v = st.view, mia = v.mia ?? null, chiusa = v.giusta != null;
    const pulsanti = v.risposte.map((t, i) => {
      const m = mossa(st, 'rispondi', i);
      const stato = chiusa ? (i === v.giusta ? ' qz-giusta' : i === mia ? ' qz-errata' : ' qz-spenta') : i === mia ? ' qz-scelta' : mia != null ? ' qz-spenta' : '';
      const segno = chiusa && i === v.giusta ? icona('spunta') : chiusa && i === mia ? icona('chiudi') : '';
      const voce = chiusa ? (i === v.giusta ? ', giusta' : i === mia ? ', la tua, sbagliata' : '') : i === mia ? ', la tua' : '';
      const dentro = `<span class="qz-lettera" aria-hidden="true">${LETTERE[i]}</span><span class="qz-btn-testo">${esc(t)}${soloVoce(voce)}</span>${segno ? `<span class="qz-btn-segno" aria-hidden="true">${segno}</span>` : ''}`;
      // si tocca solo finché la mossa c'è; poi è una riga da leggere, non un pulsante spento
      return m ? `<button class="qz-btn${stato}" type="button" data-act="rispondi:${i}">${dentro}</button>` : `<div class="qz-btn${stato}">${dentro}</div>`;
    }).join('');
    let frase, turno = false, nastro = false;
    const btns = [];
    if (v.svela){
      // il primo tempo della scoperta (frames): niente «Tocca a te» a chi non ha risposto, nessun pulsante
      frase = mia == null ? svelaTesto(v) : `Hai risposto <small>${svelaTesto(v)}</small>`;
    } else if (!chiusa){
      const quanti = `${v.risposto.filter(Boolean).length} di ${v.seats}`;
      if (mia == null){ frase = tuoTurno(); turno = true; nastro = true; }
      else {
        frase = `Hai risposto <small>Hanno risposto ${quanti}</small>`;
        if (mossa(st, 'chiudi')) btns.push(`<button class="btn chiaro" type="button" data-act="chiudi" aria-label="Chiudi la domanda">${icona('chiudi')}Chiudi</button>`);
      }
    } else {
      const avanti = mossa(st, 'avanti');
      // la tua risposta: la spunta che si disegna o la croce che scuote la testa, una volta (figurine.js)
      const esito = mia == null ? 'Non hai risposto' : mia === v.giusta ? `<b class="qz-esito-su">${figurinaUnaVolta('giusto', `qz-mia-${v.numero}`, { classe: 'qz-fig' })}Risposta giusta</b>` : `<b class="qz-esito-giu">${figurinaUnaVolta('sbagliato', `qz-mia-${v.numero}`, { classe: 'qz-fig' })}Risposta sbagliata</b>`;
      frase = avanti ? esito : `${esito} <small>${decide(st)}</small>`;
      if (avanti){ turno = true; btns.push(`<button class="btn" type="button" data-act="avanti">${icona('avanti')}${v.numero === v.tot ? 'Classifica' : 'Avanti'}</button>`); }
    }
    return `${momento(frase, { turno, nastro, alto: true })}<div class="qz-mano">${pulsanti}</div>${btns.length ? azioni(btns) : ''}`;
  },

  tap(){ return { sel: null }; },
  act(st, act){
    const [type, r] = String(act).split(':');
    return mossa(st, type, type === 'rispondi' ? Number(r) : null);
  },

  result(st){
    const r = st.status.result, me = st.me?.seat;
    const max = Math.max(...r.points);
    const titolo = r.draw ? `Primi pari con ${puntiTesto(max)}` : me != null && r.winners[0] === me ? 'Hai vinto' : `Vince ${esc(nomeDi(st, r.winners[0]))}`;
    return `${coppaFine()}<h2 class="fine-titolo">${titolo}</h2>
      <ol class="fine-punti${colonneFine(classifica(r.points).length)}">${classifica(r.points).map((p) => `<li${rigaFine({ vince: r.winners.includes(p), mio: p === me })} aria-label="${voceChi(st, [p])}: ${puntiTesto(r.points[p])}"><span class="fine-chi">${chiRiga(st, [p])}</span>${valoreFine(r.points[p])}</li>`).join('')}</ol>`;
  },
};
