// Quiz · interfaccia. Non applica regole: disegna la vista e propone le mosse valide (st.legal).
// table(): in testa il tempo, poi la domanda grande, le quattro risposte (sulla TV) e i posti. Tra la domanda e la
//   scoperta non si sposta niente: ogni cosa ha il suo posto anche quando è vuota (il tempo diventa «Prossima domanda 5»,
//   le pedine si posano sul bordo delle risposte, la classifica breve prende il posto della fila).
// hand(): quattro pulsanti grandi con la lettera e il testo intero; dopo, giusta o sbagliata. Il punteggio è nella barra.
// frames(): la scoperta in tre colpi (scoperta.js): «Tutti hanno risposto»; le pedine sulla risposta che hanno scelto,
//   ancora senza un verdetto; le sbagliate che si spengono; poi lo stato vero, con la giusta e i punti. I fotogrammi sono
//   solo dell'interfaccia (view.svela, view.spente e view.resta non esistono nelle regole) e tengono i punti di prima.
//   Con una TV collegata il telefono tiene d'oro la tua risposta e dice «Guarda la TV»: il verdetto arriva insieme.
// Il tempo (dal 22/12/2026) lo tiene il tavolo (rules.js, automatica; orologio-tavolo.js): nessun telefono manda niente
//   allo scadere. Il capotavola tocca il tempo per andare avanti prima («Avanti 5») e, senza fretta, per chiudere.
// Le insegne («Ultima domanda», «Spareggio», «Tutti giusti!», «Nessuno!», «In testa: Anna», «Vince Anna») stanno accanto
//   al tempo, in un posto loro: prima erano etichette che coprivano la domanda e i nomi e restavano sulla domanda dopo.
// La velocità: alla scoperta il «+3», «+2», «+1» di guadagni e il lampo su chi ha dato per primo la risposta giusta.
// Lo spareggio (view.spareggio): sulla TV solo i posti dei primi pari; gli altri rispondono per gioco.
// Tocchi: data-act="rispondi:2", "chiudi", "avanti".
import { esc } from '../../apps/hub/src/cards.js';
import { momento, rigaFine, tuoTurno, valoreFine, chiRiga, voceChi, pedina, nomeDi, computerDi, conta } from '../../apps/hub/src/frasi.js';
import { colonneFine } from '../../apps/hub/src/fuoco.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { soloVoce } from '../../apps/hub/src/dati.js';
import { figurinaUnaVolta, unaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';
import { tempoTavolo } from '../../apps/hub/src/orologio-tavolo.js';
import { CORTA, fattoreRitmo } from '../../apps/hub/src/coda.js';
import { durata } from '../../apps/hub/src/motion.js';
import { passiScoperta } from './scoperta.js';
import quiz, { SPAREGGI } from './rules.js';
import { segnoArgomento } from './segni.js';

export const LETTERE = Object.freeze(['A', 'B', 'C', 'D']);
const puntiTesto = (n) => (n === 1 ? '1 punto' : `${n} punti`);
const posti = (v) => Array.from({ length: v.seats }, (_, i) => i);
/** I posti dal primo all'ultimo: più punti prima, a pari punti chi siede prima. */
export const classifica = (punti) => punti.map((_, i) => i).sort((a, b) => punti[b] - punti[a] || a - b);
const mossa = (st, type, r) => (st.legal || []).find((a) => a.type === type && (r == null || a.r === r)) || null;
/** Da quanti posti i nomi lasciano il posto alle sole pedine, e da quanti le pedine si fanno piccole (style.css). */
const TANTI = 7, FOLLA = 11;
/** Sotto questi secondi il tempo si accende. */
export const POCO = 5;
/** Quante pedine al più su una risposta (poi «+5»); quanti nella classifica breve della scoperta. */
export const PEDINE = 6, PEDINE_TEL = 4, PRIMI = 4;
/** La TV è collegata: la scoperta si guarda lì. */
const conTv = (st) => (st.table?.tv || 0) > 0;
/** Chi ha risposto giusto (a domanda chiusa). */
const giusti = (v) => (v.giusta == null ? [] : posti(v).filter((p) => v.scelte[p] === v.giusta));
/** Chi risponde alla domanda aperta: tutti, o allo spareggio solo i primi pari. */
const chiRisponde = (v) => (v.spareggio ? v.spareggio.chi : posti(v));
/** Quanti hanno risposto, tra chi conta (allo spareggio gli altri rispondono per gioco). */
const hanno = (v) => chiRisponde(v).filter((p) => v.risposto[p]).length;
/** Chi non ha ancora risposto (tra chi risponde). */
const mancanti = (v) => chiRisponde(v).filter((p) => !v.risposto[p]);
/** «Anna e Bruno», «Anna, Bruno e Carla». */
const nomiDi = (st, seats) => { const n = seats.map((p) => esc(nomeDi(st, p))); return n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}` : n[0] || ''; };

/** Dopo «Avanti» comincia lo spareggio? (ultima domanda, spareggio acceso, primi pari) */
function versoSpareggio(st){
  const v = st.view;
  if (v.spareggio) return v.spareggio.vince == null && v.spareggio.n < SPAREGGI;
  if (v.numero !== v.tot || v.q !== v.tot || (st.table?.options?.spareggio ?? 'si') !== 'si') return false;
  const max = Math.max(...v.punti);
  return v.punti.filter((x) => x === max).length > 1;
}

/** Che cosa viene dopo la scoperta: lo dice il tempo, così «Ultima domanda» si legge prima della domanda e non sopra. */
function dopo(st){
  const v = st.view, sp = versoSpareggio(st);
  if (v.spareggio) return sp ? 'Un’altra domanda' : 'Classifica';
  if (v.numero === v.tot) return sp ? 'Spareggio' : 'Classifica';
  return v.numero === v.tot - 1 ? 'Ultima domanda' : 'Prossima domanda';
}

/** Il tempo, sempre nello stesso posto: i secondi per rispondere, fermi durante la scoperta, poi quanto manca alla
 *  domanda dopo. Per chi può mandare avanti il quiz (il capotavola) è un pulsante. */
function tempoHTML(st){
  const v = st.view, t = v.svela ? null : tempoTavolo(st), chiusa = v.giusta != null;
  const act = chiusa && mossa(st, 'avanti') ? 'avanti' : !chiusa && v.mia != null && mossa(st, 'chiudi') ? 'chiudi' : '';
  const n = v.svela ? v.resta : t ? t.resta : chiusa ? null : v.tempo || null;
  const parola = act === 'chiudi' ? 'Chiudi' : act === 'avanti' ? 'Avanti' : chiusa ? dopo(st) : v.tempo ? '' : 'Nessun limite di tempo';
  const poco = !chiusa && !v.svela && n != null && n <= POCO;
  const cls = `qz-tempo${chiusa ? ' qz-prossima' : ''}${act ? ' qz-tocca' : ''}${poco ? ' poco' : ''}${v.svela ? ' scaduto' : ''}`;
  const dati = t ? ` data-orologio="${t.fine}" data-poco="${chiusa ? 0 : POCO}"` : '';
  const dentro = `${icona(act === 'chiudi' ? 'chiudi' : act === 'avanti' ? 'avanti' : 'orologio')}${parola ? `<span class="qz-tempo-parola">${parola}</span>` : ''}${n != null ? `<span class="qz-tempo-n" data-orologio-n>${n}</span>` : ''}`;
  if (act) return `<button type="button" class="${cls}" data-act="${act}"${dati} aria-label="${act === 'chiudi' ? 'Chiudi la domanda' : `Avanti: ${dopo(st).toLowerCase()}`}">${dentro}</button>`;
  return `<div class="${cls}"${dati} data-evita role="timer" aria-label="${chiusa ? dopo(st) : v.tempo ? 'Secondi per rispondere' : 'Nessun limite di tempo'}">${dentro}</div>`;
}

/** Chi è in testa da solo con questa domanda e prima non lo era (null se non è cambiato niente, o all'ultima domanda). */
export function nuovoPrimo(v){
  if (!v.guadagni || v.spareggio || v.numero === 1 || v.numero === v.tot) return null;
  const solo = (p) => { const max = Math.max(...p), chi = posti(v).filter((i) => p[i] === max); return chi.length === 1 ? chi[0] : null; };
  const ora = solo(v.punti);
  return ora != null && ora !== solo(v.punti.map((x, i) => x - v.guadagni[i])) ? ora : null;
}

/** L'insegna accanto al tempo: { testo, grido, chiave }. grido: succede di rado e si vede bene (sulla TV solo questi:
 *  «domanda 3 di 10» è già nella barra in alto). */
function insegna(st){
  const v = st.view, sp = v.spareggio;
  if (v.giusta != null){
    const su = giusti(v), primo = nuovoPrimo(v);
    if (sp) return { testo: sp.vince != null ? `Vince ${nomeDi(st, sp.vince)}` : 'Nessuno!', grido: true };
    if (!su.length) return { testo: 'Nessuno!', grido: true };
    if (su.length === v.seats) return { testo: 'Tutti giusti!', grido: true };
    if (primo != null) return { testo: `In testa: ${nomeDi(st, primo)}`, grido: true };
  } else if (sp) return { testo: 'Spareggio', grido: true };
  else if (v.tot > 1 && v.numero === v.tot) return { testo: 'Ultima domanda', grido: true };
  return { testo: `Domanda ${v.numero} di ${v.tot}`, grido: false };
}
/** Il livello della domanda: tre punti, accesi uno, due o tre. */
function livelloHTML(v){
  const nome = quiz.options.difficolta.names[['facile', 'media', 'difficile'][v.livello - 1]];
  return nome ? `<span class="qz-livello" role="img" aria-label="${esc(`Difficoltà: ${nome}`)}">${[1, 2, 3].map((l) => `<i${l <= v.livello ? ' class="qz-acceso"' : ''}></i>`).join('')}</span>` : '';
}
/** L'argomento della domanda, con il suo disegno: resta in vista dalla domanda alla scoperta. */
function argomentoHTML(v){
  const nome = quiz.options.categoria.names[v.categoria];
  return nome ? `<p class="qz-argomento" data-evita>${segnoArgomento(v.categoria)}<span>${esc(nome)}</span>${livelloHTML(v)}</p>` : '';
}
function insegnaHTML(st){
  const x = insegna(st), t = esc(x.testo);
  return `<p class="qz-numero${x.grido ? ' qz-grido' : ''}"${x.grido ? ' data-evita' : ''}>${x.grido ? unaVolta(t, `qz-insegna-${st.view.q}-${st.view.giusta != null ? 'dopo' : 'prima'}`, { classe: 'qz-posa' }) : t}</p>`;
}

/** «Manca Bruno», «Mancano Bruno e Carla», con le loro pedine (1 o 2 posti). HTML sicuro. */
function manca(st, seats){
  const testo = `${seats.length > 1 ? 'Mancano' : 'Manca'} ${seats.map((p) => esc(nomeDi(st, p))).join(' e ')}`;
  return `<span class="chi-fa">${seats.map((p) => pedina(st, p)).join('')}<span class="chi-fa-testo">${testo}</span></span>`;
}

function domandaN(v){
  return conta('giro', `${v.numero} di ${v.tot}`, `Domanda ${v.numero} di ${v.tot}`, { parola: 'domanda', prima: true });
}

/** Le pedine di chi ha scelto la risposta i: al più PEDINE, poi «+5». '' finché le scelte sono segrete o se nessuno. */
function chiHaScelto(st, i, max = PEDINE){
  const v = st.view, chi = v.scelte ? posti(v).filter((p) => v.scelte[p] === i) : [];
  if (!chi.length) return '';
  const oltre = chi.length - max;
  const dentro = `${chi.slice(0, max).map((p) => pedina(st, p)).join('')}${oltre > 0 ? `<span class="qz-altri">+${oltre}</span>` : ''}`;
  return `<span class="qz-chi" aria-hidden="true">${unaVolta(dentro, `qz-chi-${v.q}-${i}`, { classe: 'qz-salta' })}</span>`;
}
/** Una risposta è spenta: a domanda chiusa tutte tranne la giusta, durante la scoperta quelle già tolte (view.spente). */
const spenta = (v, i) => (v.giusta != null ? i !== v.giusta : !!v.spente?.includes(i));

/** Una risposta che sulla TV non sta in una riga alla misura piena: si scrive un po' più piccola, perché le pedine sul
 *  bordo coprirebbero la seconda riga. */
const lunga = (t) => t.length > 19;

/** Le quattro risposte sul tavolo (la TV): prima le pedine di chi le ha scelte («hai messo B?!»), poi la giusta accesa. */
function risposteHTML(st){
  const v = st.view, chiusa = v.giusta != null;
  return `<ol class="qz-risposte">${v.risposte.map((t, i) => {
    const giusta = chiusa && i === v.giusta;
    const voce = `${LETTERE[i]}: ${t}${chiusa ? `. ${giusta ? 'Giusta. ' : ''}Scelta da ${v.scelte.filter((r) => r === i).length}` : ''}`;
    // la spunta della risposta giusta si disegna una volta, quando la domanda si chiude (figurine.js)
    return `<li class="qz-r${giusta ? ' qz-giusta' : spenta(v, i) ? ' qz-spenta' : ''}" data-evita aria-label="${esc(voce)}"><span class="qz-lettera" aria-hidden="true">${LETTERE[i]}</span><span class="qz-r-testo${lunga(t) ? ' qz-lunga' : ''}" aria-hidden="true">${esc(t)}</span><span class="qz-r-segno" aria-hidden="true">${giusta ? figurinaUnaVolta('giusto', `qz-giusta-${v.q}`, { classe: 'qz-fig' }) : ''}</span>${chiHaScelto(st, i)}</li>`;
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
  const quanti = hanno(v);
  return `<ul class="qz-posti" aria-label="Risposte: ${quanti} su ${chiRisponde(v).length}">${righe}</ul>`;
}

/**
 * A domanda chiusa, al posto della fila: la classifica breve (i primi PRIMI con nome e punti; «+1» che salta una volta
 * su chi ha appena preso il punto). I punti sono quelli della vista: qui nessun conto.
 */
function classificaHTML(st){
  const v = st.view, tutti = chiRisponde(v);
  const lista = v.spareggio ? classifica(v.punti).filter((p) => tutti.includes(p)) : classifica(v.punti).slice(0, PRIMI);
  const righe = lista.map((p) => {
    const nome = `${esc(nomeDi(st, p))}${computerDi(st, p) ? ' (computer)' : ''}`;
    const io = st.me?.seat === p ? ' qz-io' : '';
    const piu = v.guadagni?.[p] || 0;
    const rapido = v.velocita && !v.spareggio && p === v.primo;
    return `<li class="qz-posto ${piu ? 'qz-su' : 'qz-giu'}${rapido ? ' qz-rapido' : ''}${io}" aria-label="${nome}: ${puntiTesto(v.punti[p])}${piu ? `, ${rapido ? 'il più rapido, ' : ''}più ${piu}` : ''}">${pedina(st, p)}<span class="qz-nome" aria-hidden="true">${esc(nomeDi(st, p))}</span><b class="qz-punti" aria-hidden="true">${v.punti[p]}</b>${piu ? `<span class="qz-piu" aria-hidden="true">${rapido ? icona('lampo') : ''}${unaVolta(`+${piu}`, `qz-piu-${v.q}-${p}`, { classe: 'au-salta' })}</span>` : ''}</li>`;
  }).join('');
  return `<ol class="qz-posti qz-classifica" aria-label="Classifica">${righe}</ol>`;
}

/** Come si è chiusa la domanda (frames): «Tutti hanno risposto», «Tempo scaduto» o «Domanda chiusa»; '' fuori dal fotogramma. */
const svelaTesto = (v) => (v.svela === 'tutti' ? 'Tutti hanno risposto' : v.svela === 'tempo' ? 'Tempo scaduto' : v.svela ? 'Domanda chiusa' : '');

/** Un passo che dura più di CORTA si manda a pezzi uguali: la coda (coda.js, attesaDi) accorcia a CORTA ogni scena che ne
 *  ha un'altra dietro, e qui i passi sono in fila. Un pezzo uguale a quello di prima non cambia niente sullo schermo. */
function pezzi(state, ms){
  const n = Math.ceil(ms / CORTA);
  return Array.from({ length: n }, () => ({ state, ms: ms / n / fattoreRitmo(state) }));
}

/**
 * I fotogrammi della scoperta (senza DOM, per le prove). I tempi sono quelli che il tavolo ha già contato (rules.pausa),
 * anche con il ritmo «calmo»: per questo si divide per il ritmo, che la coda moltiplica. passo: false = meno movimento:
 * la risposta si vede subito; il telefono con una TV collegata aspetta fermo, per non dire il verdetto prima della TV.
 */
export function fotogrammi(prev, next, passo = true){
  const p = prev?.view, v = next?.view, tel = next?.me?.seat != null, tv = conTv(next || {});
  if (!p || !v || p.phase !== 'domanda' || v.phase !== 'scoperta' || p.q !== v.q || (!passo && !(tel && tv))) return [{ state: next, ms: 0 }];
  const t = tempoTavolo(prev), resta = p.tempo ? (t ? t.resta : p.tempo) : null;
  const svela = chiRisponde(v).every((x) => v.scelte[x] != null) ? 'tutti' : t && t.resta <= 0 ? 'tempo' : 'chiusa';
  const comune = { ...v, phase: 'domanda', giusta: null, guadagni: null, primo: null, punti: p.punti, spareggio: p.spareggio, risposto: v.scelte.map((r) => r != null), svela, resta };
  const passi = passiScoperta(v, { breve: tel && !tv });
  const fermo = (x) => ({ ...next, legal: [], view: { ...comune, passo: x.passo, scelte: x.passo === 'chiusa' ? null : v.scelte, spente: x.spente } });
  if (!passo) return [...pezzi(fermo(passi[0]), passi.reduce((n, x) => n + x.ms, 0)), { state: next, ms: 0 }];
  return [...passi.flatMap((x) => pezzi(fermo(x), x.ms)), { state: next, ms: 0 }];
}

/** La classifica della fine. */
function classificaFine(st){
  const r = st.status.result, me = st.me?.seat, lista = classifica(r.points);
  return `<ol class="fine-punti${colonneFine(lista.length)}">${lista.map((p) => `<li${rigaFine({ vince: r.winners.includes(p), mio: p === me })} aria-label="${voceChi(st, [p])}: ${puntiTesto(r.points[p])}"><span class="fine-chi">${chiRiga(st, [p])}</span>${valoreFine(r.points[p])}</li>`).join('')}</ol>`;
}

export default {
  frames(prev, next){ return fotogrammi(prev, next, typeof document === 'undefined' || durata('--dur-base') > 0); },

  /** I tuoi punti nella barra del telefono. */
  conti(st){
    const n = st.view.punti[st.me?.seat] ?? 0;
    return conta('punti', n, puntiTesto(n));
  },

  /** TV, in alto: «domanda 3 di 10»; allo spareggio, «spareggio». */
  avanza(st){ return [st.view.spareggio ? conta('giro', 'Spareggio', 'Spareggio', { parola: '' }) : domandaN(st.view)]; },

  /** TV, in basso. Domanda aperta: «Rispondete dal telefono <small>3 di 6</small>»; quando ne mancano uno o due (e
   *  qualcuno ha già risposto) chi manca: «Manca Bruno <small>5 di 6</small>». Durante la scoperta un colpo alla volta,
   *  poi la risposta giusta (con la lettera se è lunga: su due righe la frase alzerebbe tutto il tavolo). */
  moment(st){
    const v = st.view;
    if (v.svela) return v.passo === 'scelte' ? 'Le vostre risposte' : v.passo === 'spente' ? 'La risposta giusta è…' : svelaTesto(v);
    if (v.phase === 'domanda'){
      const fatti = hanno(v), via = mancanti(v);
      const conto = `<small>${fatti} di ${chiRisponde(v).length}</small>`;
      if (v.spareggio && !fatti) return `Contano le risposte di ${nomiDi(st, v.spareggio.chi)}`;
      return fatti > 0 && via.length <= 2 ? `${manca(st, via)} ${conto}` : `Rispondete dal telefono ${conto}`;
    }
    return v.phase === 'scoperta' ? `La risposta giusta è ${v.risposte[v.giusta].length > 22 ? 'la ' : ''}<span class="qz-ecco">${v.risposte[v.giusta].length > 22 ? LETTERE[v.giusta] : esc(v.risposte[v.giusta])}</span>` : '';
  },

  /** L'arena (arene.js): lo studio del quiz. Il campanello suona a ogni risposta data; alla fine, i riflettori. */
  arena(st){
    const v = st.view, date = (v.risposto || []).filter(Boolean).length;
    return arena('studio', { mossa: date ? `${v.q ?? v.numero}-${date}` : null, grande: v.phase === 'over' ? 'fine' : null });
  },

  table(st){
    const v = st.view, chiusa = v.giusta != null;
    return `<div class="qz qz-${chiusa ? 'chiusa' : 'aperta'}${chiRisponde(v).length >= TANTI ? ' qz-tanti' : ''}${chiRisponde(v).length >= FOLLA ? ' qz-folla' : ''}${v.spareggio ? ' qz-spareggio' : ''}">
      <div class="qz-testa"><div class="qz-dove">${argomentoHTML(v)}${insegnaHTML(st)}</div>${tempoHTML(st)}</div>
      <p class="qz-testo" data-evita>${esc(v.domanda)}</p>
      ${risposteHTML(st)}
      ${chiusa ? classificaHTML(st) : postiHTML(st)}
    </div>`;
  },

  hand(st){
    const v = st.view, mia = v.mia ?? null, chiusa = v.giusta != null;
    const fuori = !!v.spareggio && !v.spareggio.chi.includes(st.me?.seat);
    const t = chiusa || v.svela ? null : tempoTavolo(st), scaduto = !!t?.scaduto;
    const pulsanti = v.risposte.map((r, i) => {
      const m = scaduto || v.svela ? null : mossa(st, 'rispondi', i);
      const stato = chiusa && i === v.giusta ? ' qz-giusta' : chiusa && i === mia ? ' qz-errata' : i === mia ? ' qz-scelta' : mia != null || chiusa || spenta(v, i) ? ' qz-spenta' : '';
      const segno = chiusa && i === v.giusta ? icona('spunta') : chiusa && i === mia ? icona('chiudi') : '';
      const voce = chiusa ? (i === v.giusta ? ', giusta' : i === mia ? ', la tua, sbagliata' : '') : i === mia ? ', la tua' : '';
      // chi ha scelto che cosa si guarda sulla TV; senza una TV (si gioca lontani) le pedine stanno qui
      const dentro = `<span class="qz-lettera" aria-hidden="true">${LETTERE[i]}</span><span class="qz-btn-testo">${esc(r)}${soloVoce(voce)}</span>${conTv(st) ? '' : chiHaScelto(st, i, PEDINE_TEL)}<span class="qz-btn-segno" aria-hidden="true">${segno}</span>`;
      // si tocca solo finché la mossa c'è; poi è una riga da leggere, non un pulsante spento
      return m ? `<button class="qz-btn${stato}" type="button" data-act="rispondi:${i}">${dentro}</button>` : `<div class="qz-btn${stato}">${dentro}</div>`;
    }).join('');
    let frase, turno = false;
    if (v.svela){
      // durante la scoperta: niente «Tocca a te» a chi non ha risposto, nessun pulsante, nessun verdetto prima della TV
      const poi = conTv(st) ? 'Guarda la TV' : mia == null ? '' : svelaTesto(v);
      frase = `${mia == null ? svelaTesto(v) : 'Hai risposto'}${poi ? ` <small>${poi}</small>` : ''}`;
    } else if (!chiusa){
      if (scaduto && mia == null) frase = 'Tempo scaduto';
      else if (mia != null) frase = `Hai risposto <small>Risposte: ${hanno(v)} su ${chiRisponde(v).length}</small>`;
      else if (fuori) frase = `Spareggio tra ${nomiDi(st, v.spareggio.chi)} <small>Rispondi per gioco</small>`;
      else { frase = tuoTurno(); turno = true; }
    } else {
      // la tua risposta: la spunta che si disegna o la croce che scuote la testa, una volta (figurine.js)
      const piu = v.guadagni?.[st.me?.seat] || 0, sp = v.spareggio;
      const su = piu ? ` <span class="qz-esito-piu">+${piu}</span>` : '';
      frase = mia == null ? 'Non hai risposto' : mia === v.giusta ? `<b class="qz-esito-su">${figurinaUnaVolta('giusto', `qz-mia-${v.q}`, { classe: 'qz-fig' })}Risposta giusta${su}</b>` : `<b class="qz-esito-giu">${figurinaUnaVolta('sbagliato', `qz-mia-${v.q}`, { classe: 'qz-fig' })}Risposta sbagliata</b>`;
      if (sp && sp.vince !== st.me?.seat) frase += ` <small>${sp.vince != null ? `Vince ${esc(nomeDi(st, sp.vince))}` : 'Nessuno l’ha indovinata'}</small>`;
    }
    return `${momento(frase, { turno, nastro: turno, alto: true })}<div class="qz-mano"${t ? ` data-orologio="${t.fine}"` : ''}>${pulsanti}</div>`;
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
    if (!max) return `<h2 class="fine-titolo">Nessuno ha fatto punti</h2>${classificaFine(st)}`;
    const titolo = r.draw ? `Parità in testa con ${puntiTesto(max)}` : me != null && r.winners[0] === me ? 'Hai vinto' : `Vince ${esc(nomeDi(st, r.winners[0]))}`;
    const allo = sp && sp.vince != null && !r.draw ? '<p class="qz-fine-sotto">Allo spareggio</p>' : '';
    return `${coppaFine()}<h2 class="fine-titolo">${titolo}</h2>${allo}
      ${classificaFine(st)}`;
  },
};
