// Mimi · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// La TV è un teatrino (table): il sipario è chiuso tra un turno e l'altro e aperto mentre si mima. A squadre i Gialli e
//   gli Azzurri stanno ai lati con i punti; ognuno per sé i giocatori sono in fila sotto il palco.
//   - prima del «Via»: la parola rimasta del turno appena finito («Che cos'era?»), le parole indovinate, chi mima adesso;
//   - mentre si mima: solo il tempo, enorme, le stelle delle parole fatte e i punti. Gli occhi devono stare su chi mima:
//     la parola indovinata riempie il centro per meno di un secondo e se ne va;
//   - la parola da rubare (opzione «furto»): chi può rubare e il tempo;
//   - alla fine (frames) l'ultima parola si scopre prima del risultato.
// Il telefono (hand) di chi mima: «Via», poi la parola enorme con «Indovinata» e «Passo»; ognuno per sé, al posto di
//   «Indovinata», le pedine: si tocca chi l'ha detta. Il telefono degli altri è un cartello a tutto schermo che si legge
//   con la coda dell'occhio: «Indovina!», «Guarda bene», «Ruba la parola!».
// Il tempo lo tiene il tavolo (rules.automatica) e lo fa scendere apps/hub/src/orologio-tavolo.js: qui non si manda
//   niente allo scadere, e a tempo finito i pulsanti di chi mima si spengono.
// Tocchi (data-act): "mm-via" (la mossa «via»: "via" è il «Via!» del tavolo), "indovinata", "mm-da:3" (l'ha detta il posto
//   3), "passo", "mm-annulla", "mm-si" e "mm-no" (il furto), "avanti". Mai "tempo": è dell'app (il tempo per mossa del
//   salotto), e fino al 22/12/2026 fermava il gioco al primo turno.
import { esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, rigaFine, conta, pedina, tuoTurno, GUARDI, valoreFine, chiRiga, voceChi, segniPosto, conSegno, nomeDi, scollegatoDi, dettagli, tocca } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { tempoTavolo, mmss } from '../../apps/hub/src/orologio-tavolo.js';
import { unaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { colonneFine } from '../../apps/hub/src/fuoco.js';
import { arena } from '../../apps/hub/src/arene.js';

/** I nomi delle squadre: 0 i posti pari (il tondo giallo), 1 i dispari (il quadrato azzurro), come le coppie. */
export const SQUADRE = Object.freeze(['Gialli', 'Azzurri']);
/** La squadra con l'articolo: «i Gialli», «gli Azzurri» (prima la fine diceva «Vincono i Azzurri»). */
export const conArticolo = (team) => (team ? 'gli Azzurri' : 'i Gialli');
const ConArticolo = (team) => (team ? 'Gli Azzurri' : 'I Gialli');
const segno = (team) => `<span class="squadra${team ? ' b' : ''}" role="img" aria-label="${team ? 'Squadra azzurra' : 'Squadra gialla'}"></span>`;
/** Il segno della squadra solo per l'occhio (dove la frase dice già la squadra). */
const segnoMuto = (team) => `<span class="squadra${team ? ' b' : ''}" aria-hidden="true"></span>`;
const who = (st, seat) => esc(nomeDi(st, seat));
export const paroleText = (n) => (n === 1 ? '1 parola' : `${n} parole`);
const puntiText = (n) => (n === 1 ? '1 punto' : `${n} punti`);
export const passiText = (n) => (n === 1 ? '1 passo' : `${n} passi`);
/** «3 parole · 2 passi»; i passi solo se ce ne sono. */
export const contoText = (parole, passi) => `${paroleText(parole)}${passi ? ` · ${passiText(passi)}` : ''}`;
/** Nel riepilogo del turno, quante parole indovinate si scrivono al più; le altre sono «e altre 4». */
export const ULTIME = 3;
/** Gli ultimi secondi: il tempo si accende (POCO) e, dove si può rubare, «Passo» si spegne (SENZA_PASSO), così agli
 *  altri non resta una parola che nessuno ha mimato. */
export const POCO = 10, SENZA_PASSO = 5;
/** Quanto si guarda l'ultima parola della partita prima del risultato. */
export const SVELA_MS = 4500;
const soli = (v) => v.modo === 'soli';
const postiDi = (v, team) => v.teams.map((t, i) => (t === team ? i : -1)).filter((i) => i >= 0);
const haMossa = (st, type) => (st.legal || []).some((a) => a.type === type);
/** Una parola lunga («direttore d’orchestra») si scrive più piccola; un proverbio ancora di più. */
const lunga = (t) => (t.length > 20 ? ' mm-lunghissima' : t.length > 13 ? ' mm-lunga' : t.length > 8 ? ' mm-media' : '');
/** Nel giro di prova (prova-tavolo.js) il tavolo sta fermo ad aspettare chi prova: lì l'orologio non scende. */
const orologio = (st) => (st.table?.code === 'PROVA' ? null : tempoTavolo(st));

/** Il tempo: fermo sul tempo intero prima del «Via», poi quello del tavolo. poco: da quanti secondi si accende. */
function tempoHTML(st, { poco = POCO } = {}){
  const v = st.view, t = v.phase === 'mima' || v.phase === 'furto' ? orologio(st) : null;
  const resta = t ? t.resta : v.tempo;
  // il tempo del furto lo sa solo il tavolo: senza orologio (giro di prova) non si inventa
  if (!t && v.phase === 'furto') return '';
  if (!t) return `<div class="mm-tempo${v.phase === 'mima' ? '' : ' mm-fermo'}" role="img" aria-label="${v.tempo} secondi a turno"><span class="mm-tempo-n">${mmss(resta)}</span></div>`;
  return `<div class="mm-tempo${t.resta <= poco ? ' poco' : ''}${t.scaduto ? ' scaduto' : ''}" data-evita data-orologio="${t.fine}" data-poco="${poco}" data-formato="mmss" role="timer" aria-label="Tempo"><span class="mm-tempo-n" data-orologio-n>${mmss(resta)}</span></div>`;
}

/** Una squadra: segno, nome, punti e, prima del «Via», chi c'è (con chi mima acceso). Quando i punti salgono il numero
 *  salta (motion.js, data-k). */
function squadraHTML(st, team){
  const v = st.view, mia = st.me?.seat != null && v.teams[st.me.seat] === team;
  const attiva = v.phase === 'furto' ? v.squadra !== team : v.squadra === team;
  const posti = postiDi(v, team);
  const membri = v.phase === 'pronti' ? `<span class="mm-membri${posti.length > 4 ? ' mm-tanti' : ''}">${posti.map((i) => `<span class="mm-chi chi${conSegno(st, i)}${i === v.mimo ? ' mm-mima' : ''}">${pedina(st, i, { classe: i === v.mimo ? 'turno' : '' })}<span class="chi-nome">${who(st, i)}</span>${segniPosto(st, i)}</span>`).join('')}</span>` : '';
  return `<div class="mm-squadra mm-sq${team}${attiva ? ' mm-di-turno' : ''}${mia ? ' mm-mia' : ''}" data-evita role="group" aria-label="${SQUADRE[team]}: ${puntiText(v.punti[team])}">
    <span class="mm-sq-nome">${segno(team)}<span>${SQUADRE[team]}</span>${mia ? '<small class="mm-tu">tu</small>' : ''}</span>
    <b class="mm-punti" data-k="mm-punti-${team}">${v.punti[team]}</b>${membri}
  </div>`;
}

/** Ognuno per sé: i giocatori in fila con i loro punti. Chi ha appena indovinato salta avanti una volta. */
function filaHTML(st){
  const v = st.view, n = v.da?.length || 0, ultimo = v.phase === 'mima' && n ? v.da[n - 1] : null;
  return `<div class="mm-fila mm-n${v.seats}" data-evita role="list" aria-label="I punti">${v.punti.map((p, i) => {
    const ped = pedina(st, i, { classe: i === v.mimo ? 'turno' : '' });
    return `<div class="mm-gioc${i === v.mimo ? ' mm-mima' : ''}${i === st.me?.seat ? ' mm-mia' : ''}" role="listitem" data-k="mm-g-${i}" aria-label="${who(st, i)}: ${puntiText(p)}">${i === ultimo ? unaVolta(ped, `mm-seg-${v.turno}-${n}`, { classe: 'mm-avanti' }) : ped}<b class="mm-gioc-punti" data-k="mm-gp-${i}">${p}</b><span class="mm-gioc-nome${conSegno(st, i)}">${who(st, i)}${segniPosto(st, i)}</span></div>`;
  }).join('')}</div>`;
}

/** Le parole indovinate in un turno finito, a pillole: al più ULTIME, poi «e altre 4». */
function pillole(parole){
  if (!parole.length) return '';
  const altre = parole.length - ULTIME;
  return `<span class="mm-parole" role="list">${parole.slice(0, ULTIME).map((p) => `<span class="mm-pillola" role="listitem">${esc(p)}</span>`).join('')}${altre > 0 ? `<span class="mm-altre">e altre ${altre}</span>` : ''}</span>`;
}

/** Il titolo della parola scoperta: com'è finito il turno. */
const titoloSvelata = (u) => (u.come === 'rubata' ? `Rubata ${u.team ? 'dai Gialli' : 'dagli Azzurri'}!` : u.come === 'tempo' ? 'Tempo! Che cos’era?' : 'Che cos’era?');
/** «Che cos’era?»: la parola rimasta in mano quando il turno è finito, scoperta a tutti. La parola salta fuori un attimo
 *  dopo il titolo, una volta sola. conto: sotto, quante parole ha fatto indovinare chi ha mimato, e quali. */
function svelataHTML(st, { conto = false } = {}){
  const v = st.view, u = v.ultimo;
  if (!u || u.saltato || !u.era) return '';
  const k = v.phase === 'svelata' ? 'fine' : v.turno;
  const sotto = conto ? `<p class="mm-ultimo-chi">${u.team == null ? pedina(st, u.seat) : segnoMuto(u.team)}<span>${who(st, u.seat)}: ${contoText(u.parole.length, u.passi)}</span></p>${pillole(u.parole)}` : '';
  return `<div class="mm-svelata${u.come === 'rubata' ? ' mm-rubata' : ''}" data-evita><p class="mm-svelata-titolo">${titoloSvelata(u)}</p>${unaVolta(`<b class="mm-era${lunga(u.era)}">${esc(u.era)}</b>`, `mm-era-${k}`, { classe: 'mm-scopri' })}${sotto}</div>`;
}

/** Chi mima adesso, in grande: la pedina con l'anello, «Mima Anna», «per i Gialli». */
function prossimoHTML(st){
  const v = st.view, io = st.me?.seat === v.mimo;
  const per = soli(v) ? '<span class="mm-per">Indovinano tutti</span>' : `<span class="mm-per">${segnoMuto(v.squadra)}<span>per ${conArticolo(v.squadra)}</span></span>`;
  return `<div class="mm-prossimo" data-evita>${pedina(st, v.mimo, { classe: 'turno' })}<span class="mm-prossimo-testo"><b class="mm-prossimo-nome${nomeDi(st, v.mimo).length > 9 ? ' mm-nome-lungo' : ''}">${io ? 'Tocca a te mimare' : `${who(st, v.mimo)} mima`}</b>${per}</span>${segniPosto(st, v.mimo)}</div>`;
}

/** Il centro del palco, fase per fase. */
function centro(st){
  const v = st.view;
  if (v.phase === 'over') return '';
  if (v.phase === 'svelata') return `<div class="mm-centro">${svelataHTML(st, { conto: true })}</div>`;
  if (v.phase === 'furto') return `<div class="mm-centro"><p class="mm-ruba">${ConArticolo(1 - v.squadra)} possono rubare!</p>${tempoHTML(st, { poco: 5 })}</div>`;
  if (v.phase === 'mima'){
    const n = v.indovinate.length, p = v.indovinate[n - 1];
    // una stella per parola: il conto si vede senza leggere. L'ultima salta fuori; la parola passa davanti e se ne va
    const stelle = n ? `<p class="mm-stelle" role="img" aria-label="${paroleText(n)}">${v.indovinate.map((_, i) => (i === n - 1 ? unaVolta(icona('punti'), `mm-st-${v.turno}-${n}`, { classe: 'au-salta' }) : icona('punti'))).join('')}</p>` : '';
    const scoppio = p ? unaVolta(`<b class="mm-era${lunga(p)}"><span>${esc(p)}</span></b>`, `mm-sc-${v.turno}-${n}`, { classe: 'mm-scoppio' }) : '';
    return `<div class="mm-centro"><div class="mm-tempo-posto">${tempoHTML(st)}${scoppio}</div>${stelle}</div>`;
  }
  const era = svelataHTML(st, { conto: true });
  return `<div class="mm-centro${era ? ' mm-con-era' : ''}">${era}${prossimoHTML(st)}${era ? '' : tempoHTML(st)}</div>`;
}

/** Il teatrino: il fondale e i due teli. Il telo resta lo stesso da un disegno all'altro (data-k): quando cambia la fase
 *  scorre (transizione in style.css), non si ridisegna. */
const PALCO = '<div class="mm-palco" data-k="mm-palco" aria-hidden="true"><i class="mm-telo mm-telo-sx" data-k="mm-telo-sx"></i><i class="mm-telo mm-telo-dx" data-k="mm-telo-dx"></i><i class="mm-mantovana"></i></div>';

// ---------- telefono ----------
/** Il cartello a tutto schermo di chi non mima: un'icona o la pedina, una parola enorme, una riga. */
const cartello = ({ capo, titolo, sotto = '', tono = '' }) => `<div class="mm-cartello${tono ? ` mm-tono-${tono}` : ''}" aria-live="polite"><span class="mm-cartello-capo">${capo}</span><b class="mm-cartello-titolo">${titolo}</b>${sotto ? `<span class="mm-cartello-sotto">${sotto}</span>` : ''}</div>`;

/** Il telefono di chi non mima, fase per fase. */
function altroTelefono(st){
  const v = st.view, seat = st.me.seat, mio = soli(v) ? null : v.teams[seat], mia = soli(v) || mio === v.squadra;
  if (v.phase === 'svelata') return svelataHTML(st);
  if (v.phase === 'mima'){
    if (soli(v)) return cartello({ capo: icona('voce'), titolo: 'Indovina!', sotto: `${who(st, v.mimo)} mima: indovina prima degli altri`, tono: 'indovina' });
    return mia ? cartello({ capo: icona('voce'), titolo: 'Indovina!', sotto: `${who(st, v.mimo)} mima: di’ la risposta ad alta voce`, tono: 'indovina' })
      : cartello({ capo: icona('occhio'), titolo: 'Guarda bene', sotto: v.ruba ? 'Alla fine potete rubare la parola' : `Indovinano ${conArticolo(v.squadra)}`, tono: 'guarda' });
  }
  if (v.phase === 'furto') return mia ? cartello({ capo: icona('clessidra'), titolo: 'Silenzio!', sotto: `Rispondono ${conArticolo(1 - v.squadra)}`, tono: 'guarda' })
    : cartello({ capo: icona('voce'), titolo: 'Ruba la parola!', sotto: 'Avete una sola risposta', tono: 'indovina' });
  const sotto = soli(v) ? 'Indovinate tutti' : mia ? 'Indovinate voi' : `Indovinano ${conArticolo(v.squadra)}`;
  return `${svelataHTML(st)}${cartello({ capo: pedina(st, v.mimo, { classe: 'turno' }), titolo: `${who(st, v.mimo)} mima`, sotto: `${mio == null ? '' : segnoMuto(v.squadra)}<span>${sotto}</span>${segniPosto(st, v.mimo)}`, tono: mia ? 'nostro' : '' })}`;
}

/** Il telefono di chi mima mentre il tempo scorre: la parola e i pulsanti. */
function mimoTelefono(st){
  const v = st.view, p = v.parola, t = orologio(st);
  const parola = `<p class="mm-parola${lunga(p.testo)}" aria-live="polite">${esc(p.testo)}</p>`;
  if (v.phase === 'furto'){
    return `<p class="mm-domanda" aria-live="polite">L’hanno detta?</p>${parola}
      <div class="mm-pulsanti"><button class="btn chiaro mm-btn" type="button" data-act="mm-no">No</button><button class="btn mm-btn" type="button" data-act="mm-si">${icona('spunta')}Sì</button></div>`;
  }
  // a tempo finito i pulsanti si spengono da soli (il segno prima dei pulsanti prende le classi `poco` e `scaduto` dal
  // battito di orologio-tavolo.js; il tavolo rifiuterebbe comunque la mossa)
  const fine = t ? `<i class="mm-fine${t.resta <= SENZA_PASSO ? ' poco' : ''}${t.scaduto ? ' scaduto' : ''}${v.ruba ? ' mm-ruba-dopo' : ''}" data-orologio="${t.fine}" data-poco="${SENZA_PASSO}" aria-hidden="true"></i>` : '';
  const passo = '<button class="btn chiaro mm-btn mm-passo" type="button" data-act="passo">Passo</button>';
  if (!soli(v)) return `${momento(esc(p.categoria), { turno: true, nastro: false })}${parola}${fine}
      <div class="mm-pulsanti">${passo}<button class="btn mm-btn" type="button" data-act="indovinata">${icona('spunta')}Indovinata</button></div>`;
  const altri = v.punti.map((_, i) => i).filter((i) => i !== v.mimo);
  const ultimo = v.da.at(-1);
  const annulla = haMossa(st, 'annulla') ? `<button class="btn chiaro mm-btn mm-annulla" type="button" data-act="mm-annulla" aria-label="Annulla il punto di ${who(st, ultimo)}">Annulla</button>` : '';
  return `${momento(esc(p.categoria), { turno: true, nastro: false })}${parola}${fine}
      <div class="mm-pulsanti mm-chi-dice"><p class="mm-chi-dice-titolo">Chi l’ha detta?</p><div class="mm-pedine mm-p${altri.length}">${altri.map((i) => `<button class="mm-pedina-bt" type="button" data-act="mm-da:${i}" data-k="mm-da-${i}" aria-label="L’ha detta ${who(st, i)}">${pedina(st, i)}<span>${who(st, i)}</span></button>`).join('')}</div>
      <div class="mm-sotto${annulla ? '' : ' mm-solo-passo'}">${passo}${annulla}</div></div>`;
}

const turnoN = (v) => conta('giro', `${v.turno} di ${v.turni}`, `Turno ${v.turno} di ${v.turni}`, { parola: 'turno', prima: true });

export default {
  /** L'ultimo turno della partita: prima del risultato si scopre la parola rimasta, come a ogni altro turno. */
  frames(prev, next){
    const v = next?.view;
    if (v?.phase !== 'over' || !prev?.view || prev.view.phase === 'over' || !next.table || !v.ultimo?.era) return [{ state: next, ms: 0 }];
    return [{ state: { ...next, legal: [], table: { ...next.table, phase: 'partita' }, view: { ...v, phase: 'svelata' } }, ms: SVELA_MS }, { state: next, ms: 0 }];
  },

  /** A che punto è la partita: nella barra del telefono e in quella della TV. */
  conti(st){ return turnoN(st.view); },
  avanza(st){ return [turnoN(st.view)]; },

  /** TV, in basso: prima del «Via» chi lo dà; durante il turno chi indovina. */
  moment(st){
    const v = st.view;
    if (v.phase === 'pronti') return `${tocca(st, v.mimo)} <small>dà il via dal telefono</small>`;
    if (v.phase === 'furto') return 'Una sola risposta <small>a voce</small>';
    if (v.phase !== 'mima') return '';
    return `<span class="chi-fa">${soli(v) ? icona('voce') : segnoMuto(v.squadra)}<span class="chi-fa-testo">Indovinano ${soli(v) ? 'tutti' : conArticolo(v.squadra)}</span></span> <small>a voce</small>`;
  },

  /** L'arena (arene.js): il salotto con l'albero di Natale. Le maschere del teatro si inchinano a ogni «Via»; alla fine
   *  si accendono le luci. */
  arena(st){
    const v = st.view, ferma = v.phase === 'pronti' || v.phase === 'over' || v.phase === 'svelata';
    return arena('albero', { mossa: ferma ? null : v.turno, grande: v.phase === 'over' ? 'fine' : null });
  },

  table(st){
    const v = st.view, seduto = st.me?.seat != null;
    const classi = `mm mm-f-${v.phase} ${soli(v) ? 'mm-soli' : 'mm-squadre'}${v.phase === 'mima' || v.phase === 'furto' ? ' mm-aperto' : ''}${seduto ? ' mm-seduto' : ''}${seduto && st.me.seat === v.mimo ? ' mm-io-mimo' : ''}`;
    if (soli(v)) return `<div class="${classi}">${PALCO}${centro(st)}${filaHTML(st)}</div>`;
    return `<div class="${classi}">${PALCO}${squadraHTML(st, 0)}${centro(st)}${squadraHTML(st, 1)}</div>`;
  },

  hand(st){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento(GUARDI);
    if (v.phase === 'over') return '';
    if (seat === v.mimo && v.phase === 'pronti'){
      return `${svelataHTML(st)}${momento(tuoTurno(), { turno: true })}<div class="mm-pronti"><button class="btn mm-btn mm-via" type="button" data-act="mm-via">${icona('gioca')}Via</button><p class="mm-consiglio">Fai solo gesti, senza parlare</p></div>`;
    }
    if (seat === v.mimo && v.parola) return mimoTelefono(st);
    // il capotavola salta il turno (o lo chiude senza aspettare il tempo) se il telefono del mimo è sparito
    const btn = scollegatoDi(st, v.mimo) && haMossa(st, 'avanti') ? `<button class="btn chiaro" type="button" data-act="avanti">${v.phase === 'pronti' ? 'Salta il turno' : 'Chiudi il turno'}</button>` : '';
    return `${altroTelefono(st)}${btn ? azioni([btn]) : ''}`;
  },

  tap(){ return { sel: null }; },

  /** Nome dell'azione (data-act) → mossa, solo se in questo momento è valida. A tempo scaduto chi mima non segna più. */
  act(st, act){
    const [nome, posto] = String(act).split(':');
    const type = { 'mm-via': 'via', 'mm-da': 'indovinata', 'mm-annulla': 'annulla', 'mm-si': 'rubata', 'mm-no': 'salva' }[nome] || nome;
    if (st.view?.phase === 'mima' && type !== 'avanti' && orologio(st)?.scaduto) return null;
    return (st.legal || []).find((m) => m.type === type && (posto == null || m.da === Number(posto))) || null;
  },

  result(st){
    const r = st.status.result, v = st.view, me = st.me?.seat;
    // chi ha fatto indovinare di più, nei dettagli (chiusi sul telefono, aperti sulla TV)
    const mimi = r.fatte.map((n, s) => ({ n, s })).sort((a, b) => b.n - a.n || a.s - b.s)
      .map(({ n, s }) => `<li aria-label="${who(st, s)}: ${paroleText(n)}"><span class="fine-chi"><span class="chi-riga">${pedina(st, s)}<span>${who(st, s)}</span></span></span><span class="mm-fine-n">${n}</span></li>`).join('');
    const elenco = dettagli('Parole mimate bene', `<ol class="mm-fine-mimi${r.fatte.length > 8 ? ' mm-due' : ''}">${mimi}</ol>`);
    if (soli(v)){
      const ordine = r.points.map((_, s) => s).sort((a, b) => r.points[b] - r.points[a] || a - b), max = Math.max(...r.points);
      const titolo = r.draw ? `Parità in testa con ${puntiText(max)}` : r.winners[0] === me ? 'Hai vinto' : `Vince ${who(st, r.winners[0])}`;
      const righe = ordine.map((s) => `<li${rigaFine({ vince: r.winners.includes(s), mio: s === me })} aria-label="${voceChi(st, [s])}: ${puntiText(r.points[s])}"><span class="fine-chi">${chiRiga(st, [s])}</span>${valoreFine(r.points[s])}</li>`).join('');
      return `${coppaFine()}<h2 class="fine-titolo">${titolo}</h2><ol class="fine-punti${colonneFine(ordine.length)}">${righe}</ol>`;
    }
    const mine = me != null ? v.teams[me] : null;
    const ordine = [0, 1].sort((a, b) => r.points[b] - r.points[a] || a - b);
    const titolo = r.draw ? `Parità: ${r.points[0]} a ${r.points[1]}` : r.winners[0] === mine ? 'Avete vinto' : `Vincono ${conArticolo(r.winners[0])}`;
    const nomi = (team) => postiDi(v, team).map((s) => who(st, s)).join(', ');
    const righe = ordine.map((t) => `<li${rigaFine({ vince: r.winners.includes(t), mio: t === mine })} aria-label="${SQUADRE[t]} (${nomi(t)}): ${puntiText(r.points[t])}"><span class="fine-chi mm-fine-sq">${segno(t)}<span class="mm-fine-nomi"><span class="mm-fine-nome">${SQUADRE[t]}</span><small>${nomi(t)}</small></span></span>${valoreFine(r.points[t])}</li>`).join('');
    return `${coppaFine()}<h2 class="fine-titolo">${titolo}</h2><ol class="fine-punti">${righe}</ol>${elenco}`;
  },
};
