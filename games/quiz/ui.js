// Quiz delle feste · interfaccia. Non applica regole: disegna la vista e propone le mosse valide (st.legal).
// table(): la domanda grande, le quattro risposte (sulla TV) e i posti. Finché la domanda è aperta ogni posto ha solo
//   il segno di chi ha risposto; dopo, la risposta giusta si accende, ogni risposta dice quanti l'hanno scelta e i posti
//   diventano la classifica. Sul telefono le risposte sono i pulsanti della mano: nel tavolo restano domanda e posti.
// hand(): quattro pulsanti grandi con la lettera e il testo intero; dopo, giusta o sbagliata. Il punteggio è nella barra.
// Tocchi: data-act="rispondi:2", "chiudi", "avanti".
import { esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, rigaFine, tuoTurno, valoreFine, chiRiga, voceChi, pedina, nomeDi, computerDi, conta, capoChi, chiFa } from '../../apps/hub/src/frasi.js';
import { colonneFine } from '../../apps/hub/src/fuoco.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { soloVoce } from '../../apps/hub/src/dati.js';
import { figurinaUnaVolta, coppaFine } from '../../apps/hub/src/figurine.js';

export const LETTERE = Object.freeze(['A', 'B', 'C', 'D']);
const puntiTesto = (n) => (n === 1 ? '1 punto' : `${n} punti`);
const posti = (v) => Array.from({ length: v.seats }, (_, i) => i);
/** I posti dal primo all'ultimo: più punti prima, a pari punti chi siede prima. */
export const classifica = (punti) => punti.map((_, i) => i).sort((a, b) => punti[b] - punti[a] || a - b);
const mossa = (st, type, r) => (st.legal || []).find((a) => a.type === type && (r == null || a.r === r)) || null;
/** Da quanti posti i nomi lasciano il posto alle sole pedine (style.css, .qz-tanti). */
const TANTI = 13;

function domandaN(v){
  return conta('giro', `${v.numero} di ${v.tot}`, `Domanda ${v.numero} di ${v.tot}`, { parola: 'domanda', prima: true });
}

/** Le quattro risposte sul tavolo (la TV): a domanda chiusa la giusta accesa e quanti hanno scelto ognuna. */
function risposteHTML(v){
  // la spunta della risposta giusta si disegna una volta, quando la domanda si chiude (figurine.js)
  const chiusa = v.giusta != null;
  return `<ol class="qz-risposte">${v.risposte.map((t, i) => {
    const quanti = chiusa ? v.scelte.filter((r) => r === i).length : 0;
    const voce = chiusa ? `${LETTERE[i]}: ${t}. ${i === v.giusta ? 'Giusta. ' : ''}Scelta da ${quanti}` : `${LETTERE[i]}: ${t}`;
    return `<li class="qz-r${chiusa ? (i === v.giusta ? ' qz-giusta' : ' qz-spenta') : ''}" aria-label="${esc(voce)}"><span class="qz-lettera" aria-hidden="true">${LETTERE[i]}</span><span class="qz-r-testo" aria-hidden="true">${esc(t)}</span>${chiusa ? `<span class="qz-quanti" aria-hidden="true">${i === v.giusta ? figurinaUnaVolta('giusto', `qz-giusta-${v.numero}`, { classe: 'qz-fig' }) : ''}${quanti}</span>` : ''}</li>`;
  }).join('')}</ol>`;
}

/** I posti: a domanda aperta chi ha risposto (solo il segno); poi la classifica, con chi ha preso il punto. */
function postiHTML(st){
  const v = st.view, chiusa = v.giusta != null;
  const ordine = chiusa ? classifica(v.punti) : posti(v);
  const righe = ordine.map((p) => {
    const nome = `${esc(nomeDi(st, p))}${computerDi(st, p) ? ' (computer)' : ''}`;
    const io = st.me?.seat === p ? ' qz-io' : '';
    if (!chiusa){
      return `<li class="qz-posto${v.risposto[p] ? ' qz-fatto' : ''}${io}" aria-label="${nome}: ${v.risposto[p] ? 'ha risposto' : 'non ha ancora risposto'}">${pedina(st, p)}<span class="qz-nome" aria-hidden="true">${esc(nomeDi(st, p))}</span><span class="qz-segno" aria-hidden="true">${v.risposto[p] ? icona('spunta') : ''}</span></li>`;
    }
    const su = v.scelte[p] === v.giusta;
    return `<li class="qz-posto ${su ? 'qz-su' : 'qz-giu'}${io}" aria-label="${nome}: ${puntiTesto(v.punti[p])}${su ? ', risposta giusta' : ''}">${pedina(st, p)}<span class="qz-nome" aria-hidden="true">${esc(nomeDi(st, p))}</span><b class="qz-punti" aria-hidden="true">${v.punti[p]}</b></li>`;
  }).join('');
  const quanti = v.risposto.filter(Boolean).length;
  return `<ul class="qz-posti" aria-label="${chiusa ? 'Classifica' : `Hanno risposto ${quanti} di ${v.seats}`}">${righe}</ul>`;
}

/** Chi fa andare avanti (il capotavola): «Avanti: decide Anna». */
function decide(st){
  const p = capoChi(st);
  return p ? chiFa(p, { ico: 'corona', testo: `Avanti: decide ${esc(p.nome)}` }) : 'Avanti: decide il capotavola';
}

export default {
  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  /** I tuoi punti nella barra del telefono. */
  conti(st){
    const n = st.view.punti[st.me?.seat] ?? 0;
    return conta('punti', n, puntiTesto(n));
  },

  /** TV, in alto: «domanda 3 di 10». */
  avanza(st){ return [domandaN(st.view)]; },

  /** TV, in basso: quanti hanno risposto; a domanda chiusa, chi fa andare avanti. */
  moment(st){
    const v = st.view;
    if (v.phase === 'domanda') return `Hanno risposto ${v.risposto.filter(Boolean).length} di ${v.seats}`;
    return v.phase === 'scoperta' ? decide(st) : '';
  },

  table(st){
    const v = st.view;
    return `<div class="qz qz-${v.phase === 'domanda' ? 'aperta' : 'chiusa'}${v.seats >= TANTI ? ' qz-tanti' : ''}">
      <p class="qz-numero">Domanda ${v.numero} di ${v.tot}</p>
      <p class="qz-testo">${esc(v.domanda)}</p>
      ${risposteHTML(v)}
      ${postiHTML(st)}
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
    if (!chiusa){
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
