// Mimi · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune. Sulla TV: le due squadre ai lati (segno, nome, parole indovinate, chi c'è), al centro chi
//   mima, il tempo grande e le parole del turno, che compaiono solo DOPO che sono state indovinate (la vista della TV
//   non ha mai la parola da mimare). Sul telefono lo stesso in piccolo: punti, tempo, chi mima.
// hand(): sul telefono. Al mimo: «Via», poi la parola enorme con la categoria e due pulsanti, «Indovinata» e «Passo».
//   Agli altri: chi mima e se indovinano loro. Al capotavola, se il telefono del mimo è sparito: «Chiudi il turno».
// Il tempo: orologio.js (conto alla rovescia locale a ogni schermo; allo scadere il telefono del mimo manda «tempo»;
//   entrando negli ultimi 10 secondi il tempo dà un solo impulso).
// moment() (la TV, in basso): prima del «Via» chi deve darlo, durante il turno chi indovina.
// Regia (13 §5): prima del «Via» il prossimo mimo in grande (pedina, «Mima Anna», «per i Gialli») e il riepilogo del
//   turno appena finito più piccolo; durante il turno il conto delle parole e dei passi («3 parole · 2 passi») e al
//   più le ultime 6 parole indovinate («e altre 4»). Mai la parola da mimare né quelle passate: la vista non le ha.
// Tocchi: data-act="mm-via" (la mossa «via»: data-act="via" è il «Via!» del tavolo), "indovinata", "passo", "tempo" (nascosto, lo tocca l'orologio), "avanti".
import { esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, rigaFine, conta, pedina, tuoTurno, scena, GUARDI, targhetta, valoreFine, chiFa, chi as chiDi, segniPosto, conSegno, nomeDi, scollegatoDi, dettagli, tocca } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { tempoDi, mmss, POCO } from './orologio.js';
import { figurinaUnaVolta, unaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';

/** I nomi delle squadre: 0 i posti pari (il tondo giallo), 1 i dispari (il quadrato azzurro), come le coppie. */
export const SQUADRE = Object.freeze(['Gialli', 'Azzurri']);
/** La squadra con l'articolo: «i Gialli», «gli Azzurri» (prima la fine diceva «Vincono i Azzurri»). */
export const conArticolo = (team) => (team ? 'gli Azzurri' : 'i Gialli');
const segno = (team) => `<span class="squadra${team ? ' b' : ''}" role="img" aria-label="${team ? 'Squadra azzurra' : 'Squadra gialla'}"></span>`;
const who = (st, seat) => esc(nomeDi(st, seat));
export const paroleText = (n) => (n === 1 ? '1 parola' : `${n} parole`);
export const passiText = (n) => (n === 1 ? '1 passo' : `${n} passi`);
/** «3 parole · 2 passi»; i passi solo se ce ne sono. */
export const contoText = (parole, passi) => `${paroleText(parole)}${passi ? ` · ${passiText(passi)}` : ''}`;
/** Durante il turno, quante parole indovinate si vedono al più (le ultime); le altre sono «e altre 4». */
export const ULTIME = 6;
const postiDi = (v, team) => v.teams.map((t, i) => (t === team ? i : -1)).filter((i) => i >= 0);
const haMossa = (st, type) => (st.legal || []).some((a) => a.type === type);
/** Una parola lunga («direttore d’orchestra») si scrive più piccola. */
const lunga = (t) => (t.length > 16 ? ' mm-lunga' : t.length > 9 ? ' mm-media' : '');

/** Il tempo: fermo sul tempo intero prima del «Via», poi il conto alla rovescia (lo aggiorna orologio.js). */
function tempoHTML(st){
  const v = st.view;
  if (v.phase !== 'mima') return `<div class="mm-tempo mm-fermo" role="img" aria-label="${v.tempo} secondi a turno">${icona('orologio')}<span class="mm-tempo-n">${mmss(v.tempo)}</span></div>`;
  const t = tempoDi(st);
  return `<div class="mm-tempo${t.resta <= POCO ? ' mm-poco' : ''}${t.scaduto ? ' mm-scaduto' : ''}"${t.fine != null ? ` data-mm-fine="${t.fine}"` : ''} role="timer" aria-label="Tempo">${icona('orologio')}<span class="mm-tempo-n">${mmss(t.resta)}</span></div>`;
}

/** Una squadra: segno, nome, parole indovinate e (sulla TV) chi c'è, con chi mima acceso. */
function squadraHTML(st, team){
  const v = st.view, mia = st.me?.seat != null && v.teams[st.me.seat] === team;
  const membri = postiDi(v, team).map((i) => `<span class="mm-chi chi${conSegno(st, i)}${i === v.mimo ? ' mm-mima' : ''}">${pedina(st, i, { classe: i === v.mimo ? 'turno' : '' })}<span class="chi-nome">${who(st, i)}</span>${segniPosto(st, i)}</span>`).join('');
  return `<div class="mm-squadra mm-sq${team}${v.squadra === team ? ' mm-di-turno' : ''}${mia ? ' mm-mia' : ''}" role="group" aria-label="${SQUADRE[team]}: ${paroleText(v.punti[team])}">
    <span class="mm-sq-nome">${segno(team)}<span>${SQUADRE[team]}</span>${mia ? '<small class="mm-tu">tu</small>' : ''}</span>
    <b class="mm-punti" data-k="mm-punti-${team}">${v.punti[team]}</b>
    <span class="mm-membri${postiDi(v, team).length > 5 ? ' mm-tanti' : ''}">${membri}</span>
  </div>`;
}

/** Le parole di un turno, a pillole (solo quelle indovinate). Durante il turno (turno dato) al più le ULTIME, con
 *  «e altre 4» per quelle prima; nel riepilogo tutte. */
function pillole(parole, turno = null){
  if (!parole.length) return '';
  const da = turno == null ? 0 : Math.max(0, parole.length - ULTIME);
  const altre = da ? `<span class="mm-altre">e altre ${da}</span>` : '';
  return `<span class="mm-parole" role="list">${parole.slice(da).map((p, j) => {
    const pill = `<span class="mm-pillola" role="listitem">${esc(p)}</span>`;
    // mentre si mima, la parola appena indovinata salta fuori una volta (figurine.js): la chiave è il suo numero nel
    // turno, così quelle già viste restano ferme anche quando la prima esce dalla fila
    return turno == null ? pill : unaVolta(pill, `mm-p-${turno}-${da + j}`, { classe: 'au-salta' });
  }).join('')}${altre}</span>`;
}

/** Il prossimo mimo in grande, prima del «Via»: la pedina con l'anello, «Mima Anna», «per i Gialli». */
function prossimoHTML(st){
  const v = st.view;
  return `<p class="mm-chi-mima mm-grande">${pedina(st, v.mimo, { classe: 'turno' })}<span class="mm-grande-testo"><span class="mm-grande-nome">${st.me?.seat === v.mimo ? 'Mimi tu' : `Mima ${who(st, v.mimo)}`}</span><span class="mm-per">${segno(v.squadra)}<span>per ${conArticolo(v.squadra)}</span></span></span>${segniPosto(st, v.mimo)}</p>`;
}

/** Il centro: chi mima, il tempo, le parole indovinate nel turno (o quelle del turno appena finito). */
function centro(st){
  const v = st.view;
  if (v.phase === 'over') return '';
  if (v.phase === 'mima'){
    const mima = chiFa(chiDi(st, v.mimo), { testo: st.me?.seat === v.mimo ? 'Mimi tu' : `Mima ${who(st, v.mimo)}`, anello: 'turno' });
    const n = v.indovinate.length;
    // il conto: le parole indovinate (l'applauso una volta a ogni parola) e, se ci sono, i passi
    return `<div class="mm-centro"><p class="mm-chi-mima">${mima}${segno(v.squadra)}</p>${tempoHTML(st)}
      <p class="mm-conto">${n ? figurinaUnaVolta('applauso', `mm-ok-${v.turno}-${n}`, { classe: 'mm-fig' }) : ''}${conta('punti', n, paroleText(n), { parola: n === 1 ? 'parola' : 'parole' })}${v.passi ? `<span class="mm-passi">· ${passiText(v.passi)}</span>` : ''}</p>${pillole(v.indovinate, v.turno)}</div>`;
  }
  // tra un turno e l'altro: «Tempo!» una volta (scena, 13 §5), il turno appena finito (più piccolo) e il prossimo mimo
  // in grande
  const u = v.ultimo;
  const tempo = u && !u.saltato ? scena({ livello: 3, titolo: 'Tempo!', sotto: paroleText(u.parole.length), chiave: `mm-tempo-${v.turno}`, figura: 'clessidra' }) : '';
  const prima = u && !u.saltato ? `<div class="mm-ultimo"><p class="mm-ultimo-chi">${segno(u.team)}<span>${who(st, u.seat)}: ${contoText(u.parole.length, u.passi)}</span></p>${pillole(u.parole)}</div>` : '';
  return `<div class="mm-centro">${tempo}${prima}${prossimoHTML(st)}${tempoHTML(st)}</div>`;
}

/** Il segno della squadra solo per l'occhio (nel momento la frase dice già la squadra). */
const segnoMuto = (team) => `<span class="squadra${team ? ' b' : ''}" aria-hidden="true"></span>`;

const turnoN = (v) => conta('giro', `${v.turno} di ${v.turni}`, `Turno ${v.turno} di ${v.turni}`, { parola: 'turno', prima: true });

export default {
  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  /** A che punto è la partita: nella barra del telefono e in quella della TV. */
  conti(st){ return turnoN(st.view); },
  avanza(st){ return [turnoN(st.view)]; },

  /** TV, in basso: prima del «Via» «Tocca ad Anna <small>dà il via dal telefono</small>»; durante il turno
   *  «Indovinano i Gialli <small>a voce</small>». */
  moment(st){
    const v = st.view;
    if (v.phase === 'pronti') return `${tocca(st, v.mimo)} <small>dà il via dal telefono</small>`;
    if (v.phase === 'mima') return `<span class="chi-fa">${segnoMuto(v.squadra)}<span class="chi-fa-testo">Indovinano ${conArticolo(v.squadra)}</span></span> <small>a voce</small>`;
    return '';
  },

  /** L'arena (arene.js): l'albero di Natale. La clessidra si gira a ogni turno di mimo; alla fine si accendono le luci. */
  arena(st){
    const v = st.view;
    return arena('albero', { mossa: v.phase === 'pronti' || v.phase === 'over' ? null : v.turno, grande: v.phase === 'over' ? 'fine' : null });
  },

  table(st){
    const v = st.view;
    return `<div class="mm mm-f-${v.phase}${st.me?.seat != null ? ' mm-seduto' : ''}${st.me?.seat != null && st.me.seat === v.mimo ? ' mm-io-mimo' : ''}">${squadraHTML(st, 0)}${centro(st)}${squadraHTML(st, 1)}</div>`;
  },

  hand(st){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento(GUARDI);
    if (v.phase === 'over') return '';
    if (seat === v.mimo){
      if (v.phase === 'pronti'){
        return `${momento(tuoTurno(), { turno: true })}<div class="mm-pronti"><button class="btn mm-btn mm-via" type="button" data-act="mm-via">${icona('gioca')}Via</button></div>`;
      }
      // la parola: solo qui, solo adesso (view.parola c'è soltanto nella vista di chi mima)
      const p = v.parola;
      return `${momento(esc(p.categoria), { turno: true, nastro: false })}
        <p class="mm-parola${lunga(p.testo)}" aria-live="polite">${esc(p.testo)}</p>
        <div class="mm-pulsanti"><button class="btn chiaro mm-btn" type="button" data-act="passo">Passo</button><button class="btn mm-btn" type="button" data-act="indovinata">${icona('spunta')}Indovinata</button></div>
        ${haMossa(st, 'tempo') ? '<button type="button" data-act="tempo" hidden tabindex="-1" aria-hidden="true"></button>' : ''}`;
    }
    const mia = v.teams[seat] === v.squadra;
    const chi = chiFa(chiDi(st, v.mimo), { testo: `Mima ${who(st, v.mimo)}`, anello: 'turno' });
    // il capotavola chiude il turno (o lo salta) se il telefono del mimo è sparito: mossa di servizio «avanti»
    const assente = scollegatoDi(st, v.mimo);
    const btns = [];
    if (haMossa(st, 'avanti')){
      if (v.phase === 'mima') btns.push(`<button class="btn chiaro" type="button" data-act="avanti" data-mm-dopo${assente || tempoDi(st).tardi ? '' : ' hidden'}>Chiudi il turno</button>`);
      else if (assente) btns.push('<button class="btn chiaro" type="button" data-act="avanti">Salta il turno</button>');
    }
    return `${momento(`${chi} <small>${targhetta(mia ? 'Indovini tu' : 'Indovinano loro', { tono: mia ? 'ok' : 'spento' })}</small>`)}${azioni(btns)}`;
  },

  tap(){ return { sel: null }; },

  /** Nome dell'azione (data-act) → mossa, solo se in questo momento è valida. Il «Via» del mimo si chiama «mm-via»:
   *  data-act="via" è il «Via!» del capotavola che fa partire la partita (main.js). */
  act(st, act){
    const type = act === 'mm-via' ? 'via' : act;
    return (st.legal || []).find((m) => m.type === type) || null;
  },

  result(st){
    const r = st.status.result, v = st.view;
    const mine = st.me?.seat != null ? v.teams[st.me.seat] : null;
    const ordine = [0, 1].sort((a, b) => r.points[b] - r.points[a] || a - b);
    const title = r.draw ? `Pari: ${r.points[0]} a ${r.points[1]}` : mine == null ? `Vincono ${conArticolo(r.winners[0])}` : r.winners[0] === mine ? 'Avete vinto' : `Vincono ${conArticolo(r.winners[0])}`;
    const nomi = (team) => postiDi(v, team).map((s) => who(st, s)).join(', ');
    const righe = ordine.map((t) => `<li${rigaFine({ vince: r.winners.includes(t), mio: t === mine })} aria-label="${SQUADRE[t]} (${nomi(t)}): ${paroleText(r.points[t])}"><span class="fine-chi mm-fine-sq">${segno(t)}<span class="mm-fine-nomi"><span class="mm-fine-nome">${SQUADRE[t]}</span><small>${nomi(t)}</small></span></span>${valoreFine(r.points[t], { parola: r.points[t] === 1 ? 'parola' : 'parole' })}</li>`).join('');
    // chi ha fatto indovinare di più, nei dettagli (chiusi sul telefono, aperti sulla TV)
    const mimi = r.fatte.map((n, s) => ({ n, s })).sort((a, b) => b.n - a.n || a.s - b.s)
      .map(({ n, s }) => `<li aria-label="${who(st, s)}: ${paroleText(n)}"><span class="fine-chi"><span class="chi-riga">${pedina(st, s)}<span>${who(st, s)}</span></span></span><span class="mm-fine-n">${n}</span></li>`).join('');
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${righe}</ol>${dettagli('I mimi', `<ol class="mm-fine-mimi${r.fatte.length > 8 ? ' mm-due' : ''}">${mimi}</ol>`)}`;
  },
};
