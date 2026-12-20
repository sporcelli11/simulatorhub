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
//   scoperta, «Spareggio» quando comincia, «Vince Anna» quando qualcuno indovina allo spareggio.
// Il tempo (dal 20/12/2026): orologio.js. Un numero grande sopra la domanda che scende; allo scadere il telefono che ha
//   «chiudi» la manda da sé (pulsante nascosto data-qz-auto) e gli altri spengono i pulsanti.
// La velocità: alla scoperta il «+3», «+2», «+1» di guadagni (il motore li ha già contati) e il lampo su chi ha dato
//   per primo la risposta giusta (view.primo).
// Lo spareggio (view.spareggio): sulla TV «Spareggio» al posto del numero e solo i posti dei primi pari; sui telefoni
//   degli altri la domanda senza pulsanti.
// Tocchi: data-act="rispondi:2", "chiudi", "avanti".
import { esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, rigaFine, tuoTurno, valoreFine, chiRiga, voceChi, pedina, nomeDi, computerDi, conta, capoChi, chiFa } from '../../apps/hub/src/frasi.js';
import { scena, chiaveScena } from '../../apps/hub/src/scena.js';
import { colonneFine } from '../../apps/hub/src/fuoco.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { soloVoce } from '../../apps/hub/src/dati.js';
import { figurinaUnaVolta, unaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';
import { tempoDi, POCO } from './orologio.js';
import { SPAREGGI } from './rules.js';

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
/** Chi risponde alla domanda aperta: tutti, o allo spareggio solo i primi pari. */
const chiRisponde = (v) => (v.spareggio ? v.spareggio.chi : posti(v));
/** Chi non ha ancora risposto (tra chi risponde). */
const mancanti = (v) => chiRisponde(v).filter((p) => !v.risposto[p]);
/** «Anna e Bruno», «Anna, Bruno e Carla». */
const nomiDi = (st, seats) => { const n = seats.map((p) => esc(nomeDi(st, p))); return n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}` : n[0] || ''; };

/** Il tempo che resta, grande sopra la domanda (orologio.js lo fa scendere). '' senza tempo o a domanda chiusa. */
function tempoHTML(st){
  const v = st.view;
  if (!v.tempo || v.phase !== 'domanda' || v.svela) return '';
  const t = tempoDi(st);
  return `<div class="qz-tempo${t.resta <= POCO ? ' qz-poco' : ''}${t.scaduto ? ' qz-scaduto' : ''}"${t.fine != null ? ` data-qz-fine="${t.fine}"` : ''} role="timer" aria-label="Secondi per rispondere">${icona('orologio')}<span class="qz-tempo-n">${t.resta}</span></div>`;
}

/** Dopo «Avanti» comincia lo spareggio? (ultima domanda, spareggio acceso, primi pari) */
function versoSpareggio(st){
  const v = st.view;
  if (v.spareggio) return v.spareggio.vince == null && v.spareggio.n < SPAREGGI;
  if (v.numero !== v.tot || v.q !== v.tot || (st.table?.options?.spareggio ?? 'si') !== 'si') return false;
  const max = Math.max(...v.punti);
  return v.punti.filter((x) => x === max).length > 1;
}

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
  const righe = chiRisponde(v).map((p) => {
    const nome = `${esc(nomeDi(st, p))}${computerDi(st, p) ? ' (computer)' : ''}`;
    const io = st.me?.seat === p ? ' qz-io' : '';
    return `<li class="qz-posto${v.risposto[p] ? ' qz-fatto' : ''}${io}" aria-label="${nome}: ${v.risposto[p] ? 'ha risposto' : 'non ha ancora risposto'}">${pedina(st, p)}<span class="qz-nome" aria-hidden="true">${esc(nomeDi(st, p))}</span><span class="qz-segno" aria-hidden="true">${v.risposto[p] ? icona('spunta') : ''}</span></li>`;
  }).join('');
  const quanti = v.risposto.filter(Boolean).length;
  return `<ul class="qz-posti" aria-label="Hanno risposto ${quanti} di ${chiRisponde(v).length}">${righe}</ul>`;
}

/**
 * A domanda chiusa, al posto della fila: la classifica breve (i primi PRIMI con nome e punti; «+1» che salta una volta
 * su chi ha appena preso il punto), sotto «Giusta per 4 su 6». I punti sono quelli della vista: qui nessun conto.
 * Le etichette rare «Tutti giusti!» e «Nessuno!» nascono qui, accanto alla classifica.
 */
function classificaHTML(st){
  const v = st.view, su = giusti(v), tutti = chiRisponde(v);
  const lista = v.spareggio ? classifica(v.punti).filter((p) => tutti.includes(p)) : classifica(v.punti).slice(0, PRIMI);
  const righe = lista.map((p) => {
    const nome = `${esc(nomeDi(st, p))}${computerDi(st, p) ? ' (computer)' : ''}`;
    const io = st.me?.seat === p ? ' qz-io' : '';
    const piu = v.guadagni ? v.guadagni[p] : su.includes(p) ? 1 : 0;
    const rapido = v.velocita && !v.spareggio && p === v.primo;
    return `<li class="qz-posto ${piu ? 'qz-su' : 'qz-giu'}${rapido ? ' qz-rapido' : ''}${io}" aria-label="${nome}: ${puntiTesto(v.punti[p])}${piu ? `, ${rapido ? 'il più rapido, ' : ''}più ${piu}` : ''}">${pedina(st, p)}<span class="qz-nome" aria-hidden="true">${esc(nomeDi(st, p))}</span><b class="qz-punti" aria-hidden="true">${v.punti[p]}</b>${piu ? `<span class="qz-piu" aria-hidden="true">${rapido ? icona('lampo') : ''}${unaVolta(`+${piu}`, `qz-piu-${v.q}-${p}`, { classe: 'au-salta' })}</span>` : ''}</li>`;
  }).join('');
  const esito = su.length ? `Giusta per ${su.length} su ${tutti.length}` : 'Giusta per nessuno';
  const sp = v.spareggio;
  const raro = sp ? (sp.vince != null ? scena({ livello: 2, titolo: `Vince ${esc(nomeDi(st, sp.vince))}`, chiave: chiaveScena('qz-vince', v.q) })
      : scena({ livello: 2, titolo: 'Nessuno!', sotto: sp.n < SPAREGGI ? 'Un’altra domanda' : 'Vincono insieme', chiave: chiaveScena('qz-nessuno', v.q) }))
    : su.length === v.seats ? scena({ livello: 2, titolo: 'Tutti giusti!', chiave: chiaveScena('qz-tutti', v.numero) })
    : !su.length ? scena({ livello: 2, titolo: 'Nessuno!', chiave: chiaveScena('qz-nessuno', v.numero) }) : '';
  return `<div class="qz-fondo">${raro}<ol class="qz-posti qz-classifica" aria-label="Classifica">${righe}</ol><p class="qz-esito" data-evita>${esito}</p></div>`;
}

/** Chi fa andare avanti (il capotavola): «Avanti: decide Anna». */
function decide(st){
  const p = capoChi(st);
  return p ? chiFa(p, { ico: 'corona', testo: `Avanti: decide ${esc(p.nome)}` }) : 'Avanti: decide il capotavola';
}

/** Il primo tempo della scoperta (frames): «Tutti hanno risposto», «Tempo scaduto» o «Domanda chiusa»; '' fuori dal fotogramma. */
const svelaTesto = (v) => (v.svela === 'tutti' ? 'Tutti hanno risposto' : v.svela === 'tempo' ? 'Tempo scaduto' : v.svela ? 'Domanda chiusa' : '');

export default {
  /** La scoperta in due tempi: la domanda appena chiusa resta ferma ATTESA ms (risposte neutre, posti fermi, i punti
   *  di prima), poi la giusta si accende. Solo quando dalla domanda aperta si passa alla sua scoperta. */
  frames(prev, next){
    const p = prev?.view, v = next?.view;
    if (!p || !v || p.phase !== 'domanda' || v.phase !== 'scoperta' || p.numero !== v.numero) return [{ state: next, ms: 0 }];
    const svela = chiRisponde(v).every((p) => v.scelte[p] != null) ? 'tutti' : tempoDi(prev).scaduto ? 'tempo' : 'chiusa';
    const ferma = { ...next, legal: [], view: { ...v, phase: 'domanda', giusta: null, scelte: null, punti: p.punti, svela } };
    return [{ state: ferma, ms: ATTESA }, { state: next, ms: 0 }];
  },

  /** I tuoi punti nella barra del telefono. */
  conti(st){
    const n = st.view.punti[st.me?.seat] ?? 0;
    return conta('punti', n, puntiTesto(n));
  },

  /** TV, in alto: «domanda 3 di 10»; allo spareggio, «spareggio». */
  avanza(st){ return [st.view.spareggio ? conta('giro', 'Spareggio', 'Spareggio', { parola: '' }) : domandaN(st.view)]; },

  /** TV, in basso. Domanda aperta: «Rispondete dal telefono <small>3 di 6</small>»; quando ne mancano uno o due (e
   *  qualcuno ha già risposto) chi manca: «Manca Bruno <small>5 di 6</small>». Primo tempo della scoperta: «Tutti hanno
   *  risposto» o «Domanda chiusa». Domanda chiusa: chi fa andare avanti. */
  moment(st){
    const v = st.view;
    if (v.phase === 'domanda'){
      if (v.svela) return svelaTesto(v);
      const fatti = v.risposto.filter(Boolean).length, via = mancanti(v);
      const conto = `<small>${fatti} di ${chiRisponde(v).length}</small>`;
      if (v.spareggio && !fatti) return `Spareggio: rispondono ${nomiDi(st, v.spareggio.chi)}`;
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
    const apre = v.phase === 'domanda' && !v.svela && !v.risposto.some(Boolean);
    const ultima = apre && v.spareggio ? scena({ livello: 2, titolo: 'Spareggio', sotto: nomiDi(st, v.spareggio.chi), chiave: chiaveScena('qz-spareggio', v.q) })
      : apre && v.tot > 1 && v.numero === v.tot && v.q === v.tot ? scena({ livello: 2, titolo: 'Ultima domanda', chiave: chiaveScena('qz-ultima', v.tot) }) : '';
    return `<div class="qz qz-${v.phase === 'domanda' ? 'aperta' : 'chiusa'}${v.seats >= TANTI ? ' qz-tanti' : ''}${v.spareggio ? ' qz-spareggio' : ''}">
      <p class="qz-numero">${v.spareggio ? 'Spareggio' : `Domanda ${v.numero} di ${v.tot}`}</p>
      ${tempoHTML(st)}
      <p class="qz-testo" data-evita>${ultima}${esc(v.domanda)}</p>
      ${risposteHTML(st)}
      ${chiusa ? classificaHTML(st) : postiHTML(st)}
    </div>`;
  },

  hand(st){
    const v = st.view, mia = v.mia ?? null, chiusa = v.giusta != null;
    const fuori = !!v.spareggio && !v.spareggio.chi.includes(st.me?.seat);
    const scaduto = !chiusa && !v.svela && tempoDi(st).scaduto;
    const pulsanti = v.risposte.map((t, i) => {
      const m = scaduto ? null : mossa(st, 'rispondi', i);
      const stato = chiusa ? (i === v.giusta ? ' qz-giusta' : i === mia ? ' qz-errata' : ' qz-spenta') : i === mia ? ' qz-scelta' : mia != null || fuori ? ' qz-spenta' : '';
      const segno = chiusa && i === v.giusta ? icona('spunta') : chiusa && i === mia ? icona('chiudi') : '';
      const voce = chiusa ? (i === v.giusta ? ', giusta' : i === mia ? ', la tua, sbagliata' : '') : i === mia ? ', la tua' : '';
      const dentro = `<span class="qz-lettera" aria-hidden="true">${LETTERE[i]}</span><span class="qz-btn-testo">${esc(t)}${soloVoce(voce)}</span>${segno ? `<span class="qz-btn-segno" aria-hidden="true">${segno}</span>` : ''}`;
      // si tocca solo finché la mossa c'è; poi è una riga da leggere, non un pulsante spento
      return m ? `<button class="qz-btn${stato}" type="button" data-act="rispondi:${i}">${dentro}</button>` : `<div class="qz-btn${stato}">${dentro}</div>`;
    }).join('');
    let frase, turno = false, nastro = false, auto = '';
    const btns = [];
    if (v.svela){
      // il primo tempo della scoperta (frames): niente «Tocca a te» a chi non ha risposto, nessun pulsante
      frase = mia == null ? svelaTesto(v) : `Hai risposto <small>${svelaTesto(v)}</small>`;
    } else if (!chiusa){
      const quanti = `${v.risposto.filter(Boolean).length} di ${chiRisponde(v).length}`;
      // allo scadere il telefono che ha «chiudi» la manda da sé (orologio.js)
      if (v.tempo && mossa(st, 'chiudi')) auto = '<button type="button" data-act="chiudi" data-qz-auto hidden tabindex="-1" aria-hidden="true"></button>';
      if (fuori){ frase = `Spareggio tra ${nomiDi(st, v.spareggio.chi)} <small>Guarda la TV</small>`; }
      else if (scaduto && mia == null){ frase = 'Tempo scaduto'; }
      else if (mia == null){ frase = tuoTurno(); turno = true; nastro = true; }
      else {
        frase = `Hai risposto <small>Hanno risposto ${quanti}</small>`;
        if (mossa(st, 'chiudi')) btns.push(`<button class="btn chiaro" type="button" data-act="chiudi" aria-label="Chiudi la domanda">${icona('chiudi')}Chiudi</button>`);
      }
    } else {
      const avanti = mossa(st, 'avanti');
      // la tua risposta: la spunta che si disegna o la croce che scuote la testa, una volta (figurine.js)
      const piu = v.guadagni?.[st.me?.seat] || 0;
      const giusta = `Risposta giusta${piu > 1 || v.velocita ? ` <span class="qz-esito-piu">+${piu}</span>` : ''}`;
      const esito = fuori ? (v.spareggio.vince != null ? `Vince ${esc(nomeDi(st, v.spareggio.vince))}` : 'Spareggio: nessuno')
        : mia == null ? 'Non hai risposto' : mia === v.giusta ? `<b class="qz-esito-su">${figurinaUnaVolta('giusto', `qz-mia-${v.q}`, { classe: 'qz-fig' })}${giusta}</b>` : `<b class="qz-esito-giu">${figurinaUnaVolta('sbagliato', `qz-mia-${v.q}`, { classe: 'qz-fig' })}Risposta sbagliata</b>`;
      frase = avanti ? esito : `${esito} <small>${decide(st)}</small>`;
      const finita = v.spareggio ? !versoSpareggio(st) : v.numero === v.tot && !versoSpareggio(st);
      if (avanti){ turno = true; btns.push(`<button class="btn" type="button" data-act="avanti">${icona('avanti')}${finita ? 'Classifica' : versoSpareggio(st) && !v.spareggio ? 'Spareggio' : 'Avanti'}</button>`); }
    }
    return `${momento(frase, { turno, nastro, alto: true })}<div class="qz-mano${scaduto ? ' qz-scaduto' : ''}">${pulsanti}</div>${btns.length ? azioni(btns) : ''}${auto}`;
  },

  tap(){ return { sel: null }; },
  act(st, act){
    const [type, r] = String(act).split(':');
    return mossa(st, type, type === 'rispondi' ? Number(r) : null);
  },

  result(st){
    const r = st.status.result, me = st.me?.seat;
    const max = Math.max(...r.points);
    const sp = st.view?.spareggio;
    const titolo = r.draw ? `Primi pari con ${puntiTesto(max)}` : me != null && r.winners[0] === me ? 'Hai vinto' : `Vince ${esc(nomeDi(st, r.winners[0]))}`;
    const dopo = sp && sp.vince != null && !r.draw ? '<p class="qz-fine-sotto">Allo spareggio</p>' : '';
    return `${coppaFine()}<h2 class="fine-titolo">${titolo}</h2>${dopo}
      <ol class="fine-punti${colonneFine(classifica(r.points).length)}">${classifica(r.points).map((p) => `<li${rigaFine({ vince: r.winners.includes(p), mio: p === me })} aria-label="${voceChi(st, [p])}: ${puntiTesto(r.points[p])}"><span class="fine-chi">${chiRiga(st, [p])}</span>${valoreFine(r.points[p])}</li>`).join('')}</ol>`;
  },
};
