// Nomi, cose, città · interfaccia. Non applica regole: disegna la vista e manda le mosse; le parole le giudica il motore.
// table(): la TV (e la testa del telefono). L'alfabeto che corre, la lettera e chi sta scrivendo, il conto finale, la lettura
//   una parola alla volta, il voto sulle parole che gli elenchi non hanno, le parole con i punti, la parola contestata, la
//   classifica della manche.
// hand(): sul telefono un campo per categoria e «Finito» (o «Non so altro»); nella lettura le parole di adesso, se esistono
//   e «Contesta»; i voti; la classifica. «Avanti» c'è solo per chi può mandare avanti il tavolo (il capotavola).
// Testo libero (mosse `libere`, packages/engine/src/match.js). main.js chiama:
//   campo(st, radice)  all'evento change di un campo: manda tutte le parole scritte («scrivi»). Qui sotto, in fondo, un
//                      ascolto dell'evento input fa partire quel change anche mentre si scrive: se lo schermo si spegne o il
//                      tempo finisce, la parola a metà è già al tavolo;
//   act(st, 'finito', sel, radice)  «Finito» o «Non so altro»: manda le parole dei campi;
//   dopo(st, radice)   dopo ogni disegno: con «Stop subito» manda le parole a manche chiusa («consegna»); con il conto
//                      prepara l'ultimo salvataggio, poco prima che il tempo finisca.
// I campi hanno un id con la manche: da un disegno all'altro restano gli stessi (motion.js, morph), con il fuoco, il cursore
// e il testo; alla manche dopo sono campi nuovi, vuoti.
// Il tempo lo tiene il tavolo (orologio-tavolo.js): nessuno schermo chiude niente.
// SICUREZZA: le parole degli altri passano SEMPRE da esc().
import { esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, rigaFine, conta, pedina, chiRiga, valoreFine, targhetta, GUARDI, nomeDi, aNome, voceChi } from '../../apps/hub/src/frasi.js';
import { scena, chiaveScena } from '../../apps/hub/src/scena.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { tempoTavolo } from '../../apps/hub/src/orologio-tavolo.js';
import { CATEGORIE, LETTERE, MAX, PUNTI } from './rules.js';
import { unaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';

const who = (st, seat) => esc(nomeDi(st, seat));
const nomeCat = (id) => CATEGORIE[id] || id;
const puntiTesto = (n) => (n === 1 ? '1 punto' : `${n} punti`);
const can = (st, type) => (st.legal || []).some((a) => a.type === type);
const io = (st) => st.me?.seat ?? null;
/** La conferma di «Stop» (il capotavola ferma la manche): la scelta in corso. */
const STOP = 'stop';

/** Le parole scritte nei campi, una per categoria; dove il campo non c'è vale quella che il tavolo ha già. */
function daiCampi(st, radice){
  const v = st.view, mie = v.mie || [];
  return v.categorie.map((_, c) => {
    const el = radice?.querySelector?.(`[data-campo="${c}"]`);
    return String(el ? el.value : mie[c] || '').slice(0, MAX);
  });
}

// ---------- pezzi ----------
/** Il conto alla rovescia (orologio-tavolo.js riscrive il numero); '' se il tavolo non sta contando. */
function conto(st, classe = ''){
  const t = tempoTavolo(st);
  // uno stato arrivato a tempo già finito: niente «0», sta per cambiare tutto
  if (!t || !(st.table.orologio.restano > 0)) return '';
  return `<span class="nc-conto${classe ? ` ${classe}` : ''}${t.resta <= 5 ? ' poco' : ''}" data-k="nc-conto-${esc(String(t.chiave ?? ''))}" data-evita data-orologio="${t.fine}" data-poco="5" role="timer" aria-label="Secondi"><span data-orologio-n>${t.resta}</span></span>`;
}
const chi = (st, seat) => `<span class="nc-chi">${pedina(st, seat)}<span class="nc-nome">${io(st) === seat ? 'Tu' : who(st, seat)}</span></span>`;
const elenco = (st, seats) => seats.map((i) => chi(st, i)).join('');
const nomi = (st, seats) => seats.map((i) => who(st, i)).join(' e ');
/** Le parole di una scheda; dopo «è la stessa» sono due: «Mela / Mele». */
const testo = (g) => g.testi.map(esc).join(' / ');
/** Perché una parola non vale, in due o tre parole; '' se vale. */
const PERCHE_NO = { iniziale: (l) => `Non comincia con la ${l}`, corta: () => 'Troppo corta', annullata: () => 'Non vale' };
const perche = (g, lettera) => (PERCHE_NO[g.stato] ? targhetta(PERCHE_NO[g.stato](lettera), { tono: 'errore' }) : '');
/** Il perché dei punti (la stessa corrispondenza di giudica() nel motore: qui si leggono i punti già dati). */
export const PERCHE = Object.freeze({ [PUNTI.sola]: 'l’unica valida', [PUNTI.unica]: 'diversa', [PUNTI.doppia]: 'uguale' });
/** Che cosa dicono gli elenchi (rules.js, ESITI) mentre si legge: la parola esiste, oppure si voterà. Niente quando vale ma può
 *  essere un errore di battitura, e niente senza elenchi. */
const daVotare = (g) => g.stato === 'vale' && !g.decisa && (g.esito === 'no' || g.esito === 'altrove');
const esiste = (g) => (g.stato !== 'vale' ? '' : daVotare(g) ? targhetta('Si vota', { tono: 'attenzione' }) : g.esito === 'si' ? targhetta('Esiste', { ico: 'spunta', tono: 'ok' }) : '');
/** Perché si vota. */
const DUBBIO = { no: 'Non la troviamo', altrove: 'È di un’altra categoria' };
/** C'è una parola che si può contestare? (La TV non ha le mosse: lo legge dalle schede.) */
const incerta = (g) => g.stato === 'vale' && !g.decisa && (g.esito == null || g.esito === 'forse');
const voceScheda = (st, g, lettera) => `${testo(g)}, ${nomi(st, g.posti)}${daVotare(g) ? ', si vota' : g.stato === 'vale' && g.esito === 'si' ? ', esiste' : ''}${g.stato !== 'vale' ? `, ${PERCHE_NO[g.stato](lettera).toLowerCase()}` : g.punti == null ? '' : `, ${puntiTesto(g.punti)}, ${PERCHE[g.punti] || ''}`}`;

/**
 * Quanto può essere alta una parola sulla TV (vh): la più lunga delle parole di questa lettura, quante sono insieme e quante
 * colonne hanno. Una lettera del carattere dei titoli è larga circa 0,64 volte la sua altezza.
 */
export function altezzaParola(testi, quante = testi.length){
  const col = quante > 2 ? 2 : 1, righe = Math.ceil(quante / col);
  const lungo = Math.max(1, ...testi.map((t) => [...t].length));
  const larga = (col === 1 ? 150 : 68) / (lungo * .64);
  return Math.max(4.2, Math.min(27, 46 / righe - (righe > 1 ? 7 : 12), larga)).toFixed(1);
}

/**
 * Quanto è grande la parola in una scheda dei punti (em della scheda): la più lunga senza spazi sta su una riga sola. Le schede
 * sono larghe `larga` em, meno i punti dove stanno accanto; sotto `min` la scritta non si leggerebbe da lontano (32 px).
 */
const SCHEDE = { 1: { larga: 8.4, min: .58 }, 2: { larga: 11.8, min: .66 }, 3: { larga: 10.4, min: .86 }, 4: { larga: 11, min: .97 }, 5: { larga: 9.8, min: 1 } };
export function grandeScheda(testi, col){
  const lungo = Math.max(1, ...testi.flatMap((t) => t.split(/[\s-]+/)).map((t) => [...t].length)), { larga, min } = SCHEDE[col];
  return Math.max(min, Math.min(col === 5 ? 1.15 : 1.5, larga / (lungo * .64))).toFixed(2);
}

/** La classifica in corsa: i punti delle manche finite più quelli delle categorie già aperte. */
const totali = (v) => v.punti.map((p, i) => p + (v.parziali?.[i] || 0));
const ordineTot = (tot) => tot.map((_, i) => i).sort((a, b) => tot[b] - tot[a] || a - b);
function classifica(st, { quanti = Infinity } = {}){
  const v = st.view, tot = totali(v), mio = io(st);
  const ordine = ordineTot(tot), n = ordine.length;
  return `<ol class="nc-classifica${n > 10 ? ' nc-tre' : n > 5 ? ' nc-due' : ''}" aria-label="Classifica">${ordine.slice(0, quanti).map((i) => `<li class="${i === mio ? 'nc-mia' : ''}" aria-label="${who(st, i)}: ${puntiTesto(tot[i])}, ${puntiTesto(v.parziali[i])} in questa manche">${chi(st, i)}<span class="nc-piu" aria-hidden="true">+${v.parziali[i]}</span><b aria-hidden="true">${tot[i]}</b></li>`).join('')}</ol>`;
}
/** L'alfabeto che corre: le 18 lettere due volte, poi il punto di domanda. Quale uscirà non lo sa nemmeno questa pagina. */
const rullo = (v) => `<div class="nc-rullo" data-evita role="img" aria-label="Sta per uscire la lettera">${unaVolta(`<span class="nc-corre">${['?', ...LETTERE, ...LETTERE, '?'].map((l) => `<i>${l}</i>`).join('')}</span>`, `nc-rullo-${v.manche}`)}</div>`;
/** Chi ha tutto tranne una parola, se è uno solo: lo dice la TV. */
function quasiFinito(v){
  const uno = v.scritte.map((x, i) => (x === v.categorie.length - 1 && !v.consegnato[i] ? i : -1)).filter((i) => i >= 0);
  return uno.length === 1 ? uno[0] : null;
}
/** La domanda sulla parola contestata e i due voti. */
const domanda = (k) => (k.con ? { titolo: `È la stessa di «${esc(k.con)}»?`, tieni: 'No, sono diverse', togli: 'Sì, è la stessa' } : { titolo: 'Vale?', tieni: 'Vale', togli: 'Non vale' });
const verdetto = (k) => (k.con ? (k.esito === 'togli' ? { testo: 'È la stessa!', ok: false } : { testo: 'Sono diverse!', ok: true }) : k.esito === 'togli' ? { testo: 'Non vale!', ok: false } : { testo: 'Vale!', ok: true });
/** Una riga sotto il verdetto: come si è deciso. */
function comeDeciso(st, k){
  if (k.risposte) return k.esito === 'togli' ? `${nomi(st, k.posti)} ${k.posti.length > 1 ? 'sono' : 'è'} d’accordo` : `${nomi(st, k.posti)} ${k.posti.length > 1 ? 'la tengono' : 'la tiene'}`;
  const v = Object.values(k.voti), si = v.filter((x) => x === 'tieni').length;
  return si * 2 === v.length ? 'Parità: la parola resta com’è' : `${Math.max(si, v.length - si)} a ${Math.min(si, v.length - si)}`;
}
const voti = (k, che) => Object.keys(k.voti).map(Number).filter((i) => k.voti[i] === che);

/** Il tuo ultimo «consegna» mandato: una volta per manche (si rimanda solo se dopo 4 secondi il tavolo non l'ha avuto). */
let consegnata = { chiave: '', at: 0 };
/** Il conto per cui è già pronto l'ultimo salvataggio. */
let salvataggio = '';

export default {
  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  /** Nella barra del telefono: i tuoi punti. */
  conti(st){
    const v = st.view, n = v.punti[st.me.seat] + (v.parziali?.[st.me.seat] || 0);
    return conta('punti', n, puntiTesto(n));
  },

  /** Sulla TV, accanto al nome del gioco: la manche. */
  avanza(st){
    const v = st.view;
    return [conta('giro', `${v.manche} di ${v.manches}`, `Manche ${v.manche} di ${v.manches}`, { parola: 'manche', prima: true })];
  },

  /** Sulla TV, la riga in basso. */
  moment(st){
    const v = st.view;
    if (v.phase === 'lettera') return 'Che lettera esce?';
    if (v.phase === 'scrivi'){
      const q = quasiFinito(v);
      return q == null ? 'Una parola per categoria' : `${esc(aNome(nomeDi(st, q)).replace(/^a/, 'A'))} ne manca una!`;
    }
    if (v.phase === 'consegna') return v.primo != null ? `Stop! Ha finito ${who(st, v.primo)}` : 'Stop! Si finisce qui';
    if (v.phase !== 'confronto') return '';
    if (v.atto === 'voto' || v.atto === 'dubbi') return 'Si vota sul telefono';
    if (v.atto === 'autore') return `Decide ${nomi(st, v.caso.posti)}`;
    if (v.atto === 'verdetto') return comeDeciso(st, v.caso);
    if (v.atto === 'classifica') return v.manche + 1 >= v.manches ? 'Ora l’ultima lettera' : 'Ora un’altra lettera';
    if (v.titolo) return 'Si leggono le parole';
    if (v.atto === 'contesta' && !v.schede.length) return 'Nessuno ha scritto niente';
    const qui = v.atto === 'lettura' ? v.ora.map((k) => v.schede[k]) : v.schede;
    return qui.some(incerta) ? 'Non ti convince? Contestala dal telefono' : v.atto === 'contesta' ? 'I punti di tutti' : 'Si leggono le parole';
  },

  /** L'arena (arene.js): la lavagna. La matita scrive a ogni lettera nuova; quando qualcuno dice stop, una nuvola di
   *  gesso. */
  arena(st){
    const v = st.view;
    return arena('lavagna', { mossa: v.manche || null, grande: v.primo != null ? v.manche : null });
  },

  table(st){
    const v = st.view, n = v.categorie.length;
    // una manche nuova (dalla seconda): «Manche 3» o «Ultima manche», mentre l'alfabeto corre
    if (v.phase === 'lettera'){
      const manche = v.manche > 1 ? scena({ livello: 2, titolo: v.manche >= v.manches ? 'Ultima manche' : `Manche ${v.manche}`, chiave: chiaveScena('nc-manche', v.manche) }) : '';
      return `<div class="nc nc-f-lettera${v.manche === 1 ? ' nc-prima' : ''}">${manche}${rullo(v)}</div>`;
    }
    // la lettera nuova salta fuori una volta a ogni manche (figurine.js); le scene non la coprono (data-evita)
    const lettera = `<div class="nc-lettera" data-evita role="img" aria-label="Lettera ${v.lettera}">${unaVolta(v.lettera, `nc-lettera-${v.manche}`, { classe: 'au-salta' })}</div>`;
    if (v.phase === 'confronto'){
      if (v.atto === 'classifica') return `<div class="nc nc-f-classifica"><div class="nc-testa" data-evita>${lettera}<h3 class="nc-categoria">La classifica</h3></div><div class="nc-corpo">${classifica(st)}</div></div>`;
      const testa = `<div class="nc-testa" data-evita>${lettera}<h3 class="nc-categoria">${unaVolta(esc(nomeCat(v.categorie[v.cat])), `nc-cat-${v.manche}-${v.cat}`, { classe: 'au-salta' })}</h3><span class="nc-passo">${v.cat + 1} di ${n}</span></div>`;
      const dentro = v.caso ? this.casoTV(st) : v.atto === 'lettura' ? this.letturaTV(st) : v.atto === 'dubbi' ? this.dubbiTV(st) : this.lavagnaTV(st);
      return `<div class="nc nc-f-${v.caso ? 'caso' : v.titolo ? 'titolo' : v.atto}">${testa}<div class="nc-corpo">${dentro}</div></div>`;
    }
    // si scrive: la lettera e chi sta scrivendo (quante parole buone ha già, chi ha finito); nel conto, il numero enorme
    const tot = totali(v), punti = tot.some((x) => x > 0), q = quasiFinito(v), t = v.phase === 'consegna' ? conto(st, 'nc-grande') : '';
    const posti = Array.from({ length: v.seats }, (_, i) => {
      const segno = v.primo === i ? targhetta('Finito', { ico: 'spunta', tono: 'ok' }) : v.consegnato[i] ? targhetta('A posto', { tono: 'spento' }) : punti ? `<b class="nc-tot" aria-hidden="true">${tot[i]}</b>` : '';
      return `<li class="nc-posto${v.primo === i ? ' nc-primo' : ''}${q === i ? ' nc-quasi' : ''}" aria-label="${who(st, i)}: ${v.scritte[i]} di ${n}">${chi(st, i)}${segno}
        <span class="nc-scritte" aria-hidden="true">${v.categorie.map((_, k) => `<i class="${k < v.scritte[i] ? 'nc-si' : ''}"></i>`).join('')}</span></li>`;
    }).join('');
    // «Stop!» (livello 3) con chi ha finito: fuori dalla testa, così la targa non nasce sulla lettera né sul conto
    const stop = v.phase === 'consegna' ? scena({ livello: 3, titolo: 'Stop!', sotto: v.primo != null ? `Ha finito ${nomeDi(st, v.primo)}` : '', figura: 'stop', chiave: chiaveScena('nc-stop', v.manche) }) : '';
    return `<div class="nc nc-f-${v.phase}${t ? ' nc-conta' : ''}${n > 5 ? ' nc-sette' : ''}${v.seats > 12 ? ' nc-tanti' : v.seats > 5 ? ' nc-molti' : ''}">${stop}
      <div class="nc-testa">${lettera}${t}<p class="nc-categorie" data-evita>${v.categorie.map((id) => `<span>${esc(nomeCat(id))}</span>`).join('')}</p></div>
      <ul class="nc-posti">${posti}</ul>
    </div>`;
  },

  /** La lettura: le parole di adesso, enormi, con chi le ha scritte; sotto, quelle già lette. */
  letturaTV(st){
    const v = st.view;
    if (v.titolo) return '';
    const ora = v.ora.map((k) => v.schede[k]), gia = v.schede.filter((_, k) => !v.ora.includes(k));
    const h = altezzaParola(ora.map((g) => g.testi.join(' / ')));
    return `<ul class="nc-ora nc-ora-${ora.length > 2 ? 'due' : 'una'}" style="--nc-w:${h}vh">${ora.map((g) => `<li class="nc-parola-ora nc-${g.stato}" data-evita data-k="nc-ora-${v.manche}-${v.cat}-${g.posti[0]}" aria-label="${voceScheda(st, g, v.lettera)}"><span class="nc-parola">${testo(g)}</span><span class="nc-autori">${elenco(st, g.posti)}${g.posti.length > 1 ? targhetta('Uguali!', { tono: 'attenzione' }) : ''}${perche(g, v.lettera)}${esiste(g)}</span></li>`).join('')}</ul>
      <ul class="nc-gia${gia.length > 9 ? ' nc-fitte' : ''}">${gia.map((g) => `<li class="nc-${g.stato}">${testo(g)}</li>`).join('')}</ul>`;
  },

  /** Tutte le parole della categoria con i punti, nell'ordine in cui sono state lette: un voto non sposta le schede. */
  lavagnaTV(st){
    const v = st.view, n = v.schede.length;
    if (!n) return '<p class="nc-niente">Nessuna parola</p>';
    const vuoti = v.vuoti?.length ? `<p class="nc-vuoti"><span>Niente</span>${v.vuoti.map((i) => chi(st, i)).join('')}</p>` : '';
    const col = n <= 4 ? 2 : n <= 9 ? 3 : n <= 12 ? 4 : 5;
    return `<ul class="nc-voci nc-col-${col}${n > 9 ? ' nc-tante' : ''}${n <= 2 ? ' nc-poche' : ''}">${v.schede.map((g) => `<li class="nc-voce nc-${g.stato}" data-k="nc-voce-${v.manche}-${v.cat}-${g.posti[0]}" aria-label="${voceScheda(st, g, v.lettera)}"><span class="nc-parola" style="--nc-p:${grandeScheda(g.testi, n <= 2 ? 1 : col)}em">${testo(g)}</span>${g.stato === 'vale' ? `<b class="nc-punti">${unaVolta(`+${g.punti}`, `nc-p-${v.manche}-${v.cat}-${g.posti[0]}-${g.punti}`, { classe: 'au-salta' })}</b>` : perche(g, v.lettera)}<span class="nc-autori">${elenco(st, g.posti)}</span></li>`).join('')}</ul>${vuoti}`;
  },

  /** Le parole che gli elenchi non hanno, tutte insieme. Una sola è grande come una parola contestata; se sono di più ognuna ha la
   *  sua scheda, con le pedine di chi ha votato (in tante, solo quanti sono; da 7 in su restano la parola e i voti: di chi è e
   *  perché si vota lo dice il telefono). */
  dubbiTV(st){
    const v = st.view, n = v.dubbi.length, lati = [['tieni', 'Vale', 'nc-ok'], ['togli', 'Non vale', 'nc-ko']];
    const chiVota = (d, che) => Object.keys(d.voti).map(Number).filter((i) => d.voti[i] === che);
    const testa = `<div class="nc-domanda" data-evita><b>${n === 1 ? 'Vale?' : 'Quali valgono?'}</b>${conto(st)}</div>`;
    if (n === 1){
      const d = v.dubbi[0], g = v.schede[d.k], h = Math.min(18, Number(altezzaParola([g.testi.join(' / ')], 1)));
      return `<div class="nc-caso-parola" data-evita style="--nc-w:${h}vh"><span class="nc-parola">${testo(g)}</span><span class="nc-autori">${elenco(st, g.posti)}<span class="nc-dubbio">${DUBBIO[g.esito]}</span></span></div>${testa}<div class="nc-lati" data-evita>${lati.map(([che, nome, classe]) => `<div class="nc-lato ${classe}"><b>${nome}</b><span class="nc-pedine">${chiVota(d, che).map((i) => `<span data-k="nc-voto-${i}">${pedina(st, i)}</span>`).join('')}</span></div>`).join('')}</div>`;
    }
    const col = n <= 4 ? 2 : n <= 9 ? 3 : 5, facce = n <= 4 && v.seats <= 5, misura = (g) => grandeScheda([g.testi.join(' / ').replace(/[\s-]/g, 'x')], col);
    return `${testa}<ul class="nc-voci nc-col-${col}${n > 2 ? ' nc-strette' : ''}${n > 6 ? ' nc-senza' : ''}${n > 9 ? ' nc-tante' : ''} nc-dubbi" data-evita>${v.dubbi.map((d) => {
      const g = v.schede[d.k];
      return `<li class="nc-voce" data-k="nc-dubbio-${v.manche}-${v.cat}-${g.posti[0]}" aria-label="${testo(g)}, ${nomi(st, g.posti)}: ${DUBBIO[g.esito]}"><span class="nc-parola" style="--nc-p:${n > 2 ? misura(g) : grandeScheda(g.testi, col)}em">${testo(g)}</span><span class="nc-autori">${elenco(st, g.posti)}${n <= 4 ? `<span class="nc-dubbio">${DUBBIO[g.esito]}</span>` : ''}</span><span class="nc-urna">${lati.map(([che, nome, classe]) => { const c = chiVota(d, che); return `<span class="${classe}"><b>${nome}</b>${facce ? `<span class="nc-pedine">${c.map((i) => pedina(st, i)).join('')}</span>` : `<i>${c.length}</i>`}</span>`; }).join('')}</span></li>`;
    }).join('')}</ul>`;
  },

  /** La parola contestata: enorme, la domanda, le pedine di qua e di là; poi il verdetto. */
  casoTV(st){
    const v = st.view, k = v.caso, d = domanda(k), h = Math.min(20, Number(altezzaParola([k.testo], 1)));
    const testaCaso = `<div class="nc-caso-parola" data-evita style="--nc-w:${h}vh"><span class="nc-parola">${esc(k.testo)}</span><span class="nc-autori">${elenco(st, k.posti)}</span></div>`;
    if (v.atto === 'verdetto'){
      const x = verdetto(k);
      return `${testaCaso}<p class="nc-verdetto ${x.ok ? 'nc-ok' : 'nc-ko'}" data-evita>${unaVolta(x.testo, `nc-verdetto-${v.manche}-${v.k}`, { classe: 'au-salta' })}</p>`;
    }
    if (v.atto === 'autore') return `${testaCaso}<div class="nc-domanda" data-evita><b>${k.con ? d.titolo : 'La togli o la tieni?'}</b>${conto(st)}</div>`;
    const lato = (che, classe) => `<div class="nc-lato ${classe}"><b>${d[che]}</b><span class="nc-pedine">${voti(k, che).map((i) => `<span data-k="nc-voto-${i}">${pedina(st, i)}</span>`).join('')}</span></div>`;
    return `${testaCaso}<div class="nc-domanda" data-evita><b>${d.titolo}</b>${conto(st)}</div><div class="nc-lati" data-evita>${lato('tieni', 'nc-ok')}${lato('togli', 'nc-ko')}</div>`;
  },

  /** sel: 'stop' quando il capotavola sta confermando che ferma la manche; { contesta } con la parola toccata quando si può
   *  dire sia «non vale» sia «è la stessa». */
  hand(st, sel){
    const v = st.view, seat = io(st);
    if (seat == null) return momento(GUARDI);
    const mie = v.mie || [], tv = (st.table?.tv || 0) > 0;
    const campi = (fermi) => `<div class="mano-scorre nc-campi" data-entra=".7" data-k="nc-campi-${v.manche}">${v.categorie.map((id, c) => `<label class="nc-campo${v.sbagliate?.[c] ? ' nc-sbagliata' : ''}"><span class="nc-etichetta">${esc(nomeCat(id))}</span>
      <input id="nc-${v.manche}-${c}" data-campo="${c}" type="text" inputmode="text" maxlength="${MAX}" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="${c + 1 < v.categorie.length ? 'next' : 'done'}" placeholder="${v.lettera ? `${v.lettera}…` : ''}" value="${esc(mie[c] || '')}"${fermi ? ' readonly' : ''}></label>`).join('')}</div>`;
    const lista = () => `<ul class="mano-scorre nc-mie">${v.categorie.map((id, c) => `<li><span class="nc-etichetta">${esc(nomeCat(id))}</span><b>${esc(mie[c] || '')}</b></li>`).join('')}</ul>`;
    // «Finito» quando il tavolo ha tutte le parole buone; altrimenti «Non so altro». Decide act(), con i campi di adesso
    const pronto = () => (v.consegnato[seat] ? '<button class="btn chiaro" type="button" disabled>Sei a posto</button>'
      : `<button class="btn" type="button" data-act="finito">${can(st, 'finito') ? `${icona('spunta')}Finito` : 'Non so altro'}</button>`);

    if (v.phase === 'lettera') return `${momento('Esce la lettera…')}${campi(true)}${azioni(['<button class="btn chiaro" type="button" disabled>Preparati</button>'])}`;
    if (v.phase === 'scrivi'){
      if (sel === STOP && can(st, 'avanti')){
        return `${momento(v.conto ? `Vuoi dare a tutti gli ultimi ${v.conto} secondi?` : 'Vuoi fermare la manche per tutti?', { turno: true, nastro: false })}${campi(false)}${azioni([
          '<button class="btn" type="button" data-act="avanti">Ferma</button>',
          '<button class="btn chiaro" type="button" data-act="annulla">Annulla</button>'])}`;
      }
      return `${momento(v.consegnato[seat] ? 'Aspetta gli altri, o scrivi ancora' : `Parole con la ${v.lettera}`, { turno: !v.consegnato[seat], nastro: false })}${campi(false)}${azioni([pronto(),
        can(st, 'avanti') ? '<button class="btn chiaro nc-btn-stop" type="button" data-act="stop" aria-label="Ferma la manche per tutti">Stop</button>' : ''])}`;
    }
    if (v.phase === 'consegna'){
      const stop = v.primo != null && v.primo !== seat ? `Stop! Ha finito ${who(st, v.primo)}` : v.primo === seat ? 'Hai finito per primo' : 'Stop! Ultime parole';
      const salta = can(st, 'avanti') ? '<button class="btn chiaro" type="button" data-act="avanti" aria-label="Avanti senza aspettare chi manca">Non aspettare</button>' : '';
      if (v.conto && v.primo !== seat) return `${momento(`${stop}${conto(st, 'nc-piccolo')}`, { turno: true, nastro: false })}${campi(false)}${azioni([pronto()])}`;
      // «Stop subito»: chi non ha ancora consegnato tiene i campi (fermi): dopo() legge da lì le parole e le manda
      return `${momento(`${stop}${conto(st, 'nc-piccolo')}`)}${v.consegnato[seat] ? lista() : campi(true)}${azioni([salta])}`;
    }
    if (v.atto === 'classifica') return `${momento(v.manche + 1 >= v.manches ? 'Ora l’ultima lettera' : 'Ora un’altra lettera')}<div class="mano-scorre nc-foglio" data-elenco>${classifica(st)}</div>${azioni([this.avanti(st)])}`;
    if (v.caso) return this.casoMano(st, seat);
    if (v.atto === 'dubbi') return this.dubbiMano(st, seat);
    return this.paroleMano(st, seat, sel, tv);
  },

  /** «Avanti» nel confronto, un passo alla volta: al tavolo ce l'ha solo il capotavola (services/table toglie la mossa agli
   *  altri); se non è collegato passa al primo giocatore collegato. */
  avanti: (st) => (st.legal || []).some((a) => a.type === 'leggi' && a.k === st.view.k) ? '<button class="btn chiaro" type="button" data-act="leggi">Avanti</button>' : '',

  /** Il telefono mentre si leggono le parole, e dopo con i punti: ogni parola di un altro ha «Contesta». */
  paroleMano(st, seat, sel, tv){
    const v = st.view, lettura = v.atto === 'lettura', scelte = (st.legal || []).filter((a) => a.type === 'contesta');
    const riga = (g, grande) => {
      const s = g.posti[0], mosse = scelte.filter((a) => a.seat === s), sola = mosse.some((a) => a.con == null), stesse = mosse.filter((a) => a.con != null), aperta = sel?.contesta === s && stesse.length > 0;
      const esito = g.stato !== 'vale' ? perche(g, v.lettera) : g.punti == null ? esiste(g) : `<b class="nc-punti">+${g.punti}</b>`;
      const tasto = aperta || !mosse.length ? '' : `<button class="nc-contesta" type="button" data-act="contesta:${s}" aria-label="Contesta ${testo(g)}">Contesta</button>`;
      const scegli = aperta ? `<span class="nc-scelte">${sola ? `<button class="nc-contesta" type="button" data-act="nonvale:${s}">Non vale</button>` : ''}${stesse.map((a) => `<button class="nc-contesta" type="button" data-act="stessa:${s}:${a.con}">È la stessa di «${esc(v.schede.find((x) => x.posti[0] === a.con)?.testi[0] || '')}»</button>`).join('')}</span>` : '';
      return `<li class="nc-riga nc-${g.stato}${grande ? ' nc-adesso' : ''}${g.posti.includes(seat) ? ' nc-mia' : ''}" data-k="nc-riga-${v.manche}-${v.cat}-${s}"${grande ? ' data-evita' : ''}><span class="nc-parola">${testo(g)}</span>${esito}${tasto}<span class="nc-autori">${elenco(st, g.posti)}</span>${scegli}</li>`;
    };
    const ora = lettura ? v.ora.map((k) => v.schede[k]) : v.schede, mia = v.mie[v.cat];
    const sotto = lettura ? (mia && !ora.some((g) => g.posti.includes(seat)) ? `<p class="nc-tua"><span>La tua</span><b>${esc(mia)}</b></p>` : '')
      : v.vuoti?.length ? `<p class="nc-vuoti"><span>Niente</span>${v.vuoti.map((i) => chi(st, i)).join('')}</p>` : '';
    const titolo = lettura ? (tv ? 'Guarda la TV' : 'Si leggono le parole') : scelte.length ? 'Quale non ti convince?' : 'I punti di tutti';
    const grandi = lettura && ora.length <= 2;
    return `${momento(titolo)}<div class="mano-scorre nc-foglio" data-elenco>${ora.length ? `<ul class="nc-righe${grandi ? ' nc-grandi' : ''}">${ora.map((g) => riga(g, grandi)).join('')}</ul>` : v.titolo ? `<p class="nc-niente">${esc(nomeCat(v.categorie[v.cat]))} con la ${v.lettera}</p>` : lettura ? '' : '<p class="nc-niente">Nessuna parola</p>'}${sotto}</div>${azioni([this.avanti(st)])}`;
  },

  /** Il voto sulle parole che gli elenchi non hanno: una riga per parola con «Vale» e «Non vale»; la propria la votano gli altri. */
  dubbiMano(st, seat){
    const v = st.view, mosse = (st.legal || []).filter((a) => a.type === 'giudica'), t = conto(st, 'nc-piccolo');
    const righe = v.dubbi.map((d) => {
      const g = v.schede[d.k], s = g.posti[0], mia = g.posti.includes(seat), mio = d.voti[seat], vota = mosse.some((a) => a.seat === s);
      const sotto = vota ? `<span class="nc-scelte"><button class="nc-contesta" type="button" data-act="giudica:${s}:tieni" aria-label="Vale: ${testo(g)}">Vale</button><button class="nc-contesta" type="button" data-act="giudica:${s}:togli" aria-label="Non vale: ${testo(g)}">Non vale</button></span>`
        : `<span class="nc-come">${mia ? 'Difendila a voce!' : mio ? `Hai votato: ${mio === 'togli' ? 'non vale' : 'vale'}` : ''}</span>`;
      return `<li class="nc-riga nc-dubbia${mia ? ' nc-mia' : ''}" data-k="nc-dubbio-${v.manche}-${v.cat}-${s}"><span class="nc-parola">${testo(g)}</span><span class="nc-autori">${elenco(st, g.posti)}<span class="nc-dubbio">${DUBBIO[g.esito]}</span></span>${sotto}</li>`;
    }).join('');
    const mie = v.dubbi.every((d) => v.schede[d.k].posti.includes(seat));
    const titolo = mosse.length ? (v.dubbi.length > 1 ? 'Quali valgono?' : 'Vale?') : mie ? 'Votano gli altri' : 'Aspetta gli altri voti';
    return `${momento(`${titolo}${t}`, { turno: mosse.length > 0, nastro: false })}<div class="mano-scorre nc-foglio" data-elenco><ul class="nc-righe${v.dubbi.length <= 2 ? ' nc-centrate' : ''}">${righe}</ul></div>${azioni([])}`;
  },

  /** La parola contestata sul telefono: chi vota, chi l'ha scritta, il verdetto. */
  casoMano(st, seat){
    const v = st.view, k = v.caso, d = domanda(k), mia = k.posti.includes(seat), vota = can(st, 'vota');
    const parola = `<p class="nc-in-causa" data-evita><b class="nc-parola">${esc(k.testo)}</b><span class="nc-autori">${elenco(st, k.posti)}</span></p>`;
    const due = (togli, tieni) => azioni([`<button class="btn" type="button" data-act="vota:tieni">${tieni}</button>`, `<button class="btn chiaro" type="button" data-act="vota:togli">${togli}</button>`]);
    if (v.atto === 'verdetto'){
      const x = verdetto(k);
      return `${momento(comeDeciso(st, k))}<div class="mano-scorre nc-foglio nc-centro">${parola}<p class="nc-verdetto ${x.ok ? 'nc-ok' : 'nc-ko'}" data-evita>${x.testo}</p></div>${azioni([this.avanti(st)])}`;
    }
    const t = conto(st, 'nc-piccolo'), autore = v.atto === 'autore';
    if (autore){
      const dice = k.con ? `Per ${who(st, k.chi)} è la stessa di «${esc(k.con)}»` : `Per ${who(st, k.chi)} non vale`;
      const corpo = `<div class="mano-scorre nc-foglio nc-centro">${parola}<p class="nc-come">${dice}</p></div>`;
      return vota ? `${momento(`${k.con ? 'Sei d’accordo?' : 'La togli o la tieni?'}${t}`, { turno: true, nastro: false })}${corpo}${due(k.con ? 'È la stessa' : 'La tolgo', k.con ? 'È diversa' : 'La tengo')}`
        : `${momento(`${mia ? 'Hai risposto' : `Decide ${nomi(st, k.posti)}`}${t}`)}${corpo}${azioni([])}`;
    }
    const mio = k.voti[seat];
    const corpo = `<div class="mano-scorre nc-foglio nc-centro">${parola}${mia ? '<p class="nc-difendi">Difendila a voce!</p>' : ''}<p class="nc-come">${mio ? `Hai votato: ${(mio === 'togli' ? d.togli : d.tieni).toLowerCase()}` : mia ? `La contesta ${who(st, k.chi)}` : k.con ? d.titolo : `Per ${who(st, k.chi)} non vale`}</p></div>`;
    return vota ? `${momento(`${k.con ? 'È la stessa parola?' : 'Vale?'}${t}`, { turno: true, nastro: false })}${corpo}${due(k.con ? 'È la stessa' : 'Non vale', k.con ? 'È diversa' : 'Vale')}`
      : `${momento(`${mia ? 'Votano gli altri' : 'Si vota'}${t}`)}${corpo}${azioni([])}`;
  },

  keep(st, sel){
    if (sel === STOP) return st.view?.phase === 'scrivi' && can(st, 'avanti') ? STOP : null;
    return sel?.contesta != null && sel.cat === st.view?.cat && (st.legal || []).some((a) => a.type === 'contesta' && a.seat === sel.contesta && a.con != null) ? sel : null;
  },
  tap(){ return { sel: null }; },

  /** Le parole dei campi vanno al tavolo (restano anche se la pagina si ricarica o lo schermo si spegne). */
  campo(st, radice){
    if (st?.me?.seat == null || !['scrivi', 'consegna'].includes(st.view?.phase) || !can(st, 'scrivi')) return null;
    const parole = daiCampi(st, radice);
    return JSON.stringify(parole) === JSON.stringify(st.view.mie) ? null : { type: 'scrivi', parole };
  },

  /** Dopo il disegno. «Stop subito» e non hai consegnato: le parole dei campi partono subito. → [mosse]. Con il conto: si
   *  prepara un ultimo salvataggio poco prima della fine, per la parola che si sta ancora scrivendo. */
  dopo(st, radice){
    const v = st?.view;
    if (st?.me?.seat == null || st.table?.phase !== 'partita' || v?.phase !== 'consegna') return [];
    const chiave = `${st.table.code}:${st.table.played}:${v.manche}`, ora = Date.now();
    if (!can(st, 'consegna')){
      const t = can(st, 'scrivi') ? tempoTavolo(st, ora) : null;
      if (t && salvataggio !== chiave){
        salvataggio = chiave;
        for (const prima of ULTIMI) setTimeout(() => salvaCampi(), Math.max(0, t.fine - ora - prima))?.unref?.();
      }
      return [];
    }
    if (consegnata.chiave === chiave && ora - consegnata.at < 4000) return [];
    consegnata = { chiave, at: ora };
    return [{ type: 'consegna', parole: daiCampi(st, radice) }];
  },

  /** data-act → mossa. «stop» chiede conferma (sel), «finito» porta le parole dei campi: se sono tutte scritte è «finito»,
   *  altrimenti «Non so altro». «contesta» apre la scelta solo quando c'è una parola quasi uguale. */
  act(st, act, sel, radice){
    const [type, a, b] = String(act).split(':'), legal = st.legal || [];
    const fai = (m) => (m ? { action: m, sel: null } : null);
    if (type === 'stop') return can(st, 'avanti') ? { sel: STOP } : null;
    if (type === 'annulla') return { sel: null };
    if (type === 'finito'){
      if (!can(st, 'scrivi')) return null;
      const parole = daiCampi(st, radice), nuove = JSON.stringify(parole) !== JSON.stringify(st.view.mie);
      const tutte = nuove ? parole.every((x) => x.trim()) : can(st, 'finito');
      return fai({ type: tutte ? 'finito' : 'basta', parole });
    }
    if (type === 'avanti') return can(st, 'avanti') ? fai({ type: 'avanti' }) : null;
    if (type === 'leggi') return fai(legal.find((x) => x.type === 'leggi' && x.k === st.view.k));
    if (type === 'vota') return fai(legal.find((x) => x.type === 'vota' && x.voto === a));
    if (type === 'giudica') return fai(legal.find((x) => x.type === 'giudica' && x.seat === Number(a) && x.voto === b));
    const mosse = legal.filter((x) => x.type === 'contesta' && x.seat === Number(a));
    if (type === 'contesta' && mosse.some((x) => x.con != null)) return { sel: { contesta: Number(a), cat: st.view.cat } };
    if (type === 'contesta' || type === 'nonvale') return fai(mosse.find((x) => x.con == null));
    if (type === 'stessa') return fai(mosse.find((x) => x.con === Number(b)));
    return null;
  },

  result(st){
    const r = st.status.result, me = st.me?.seat;
    const title = !r.winners.length ? 'Nessuno ha fatto punti' : r.draw ? `Parità in testa: ${r.winners.map((s) => who(st, s)).join(', ')}` : (r.winners[0] === me ? 'Hai vinto' : `Vince ${who(st, r.winners[0])}`);
    return `${r.winners.length ? coppaFine() : ''}<h2 class="fine-titolo">${title}</h2>
      <ol class="fine-punti nc-fine${r.ranking.length > 12 ? ' nc-tre' : r.ranking.length > 6 ? ' nc-due' : ''}" aria-label="Classifica">${r.ranking.map((s, k) => `<li${rigaFine({ vince: r.winners.includes(s), mio: s === me })} aria-label="${k + 1}°, ${voceChi(st, [s])}: ${puntiTesto(r.punti[s])}"><span class="fine-chi"><span class="nc-pos">${k + 1}°</span>${chiRiga(st, [s])}</span>${valoreFine(r.punti[s])}</li>`).join('')}</ol>`;
  },
};

// ---------- le parole si salvano mentre si scrive ----------
/** Quanto si aspetta dopo l'ultimo tasto (ms), e al più quanto si resta senza salvare se si continua a scrivere. Ogni
 *  salvataggio è una mossa nel registro e una scrittura del tavolo: non a ogni lettera. */
export const SALVA = Object.freeze({ fermo: 1200, alPiu: 4000 });
/** Quanto prima della fine del conto si salva ancora (ms): due volte, la seconda per gli ultimi tasti. */
const ULTIMI = [800, 250];
/** Fa partire il change del primo campo: main.js legge tutti i campi e, se qualcosa è cambiato, lo manda (ui.campo). Il campo
 *  non perde il fuoco né il cursore: il disegno che torna dal tavolo tiene lo stesso elemento (motion.js). */
export function salvaCampi(doc = globalThis.document){
  doc?.querySelector?.('.nc-campo input[data-campo]')?.dispatchEvent(new Event('change', { bubbles: true }));
}
/** L'ascolto dell'evento input: salva quando ci si ferma, o dopo un po' se non ci si ferma. */
export function ascoltaCampi(doc, { salva = () => salvaCampi(doc), timer = setTimeout, ferma = clearTimeout, ora = Date.now } = {}){
  let attesa = null, dal = 0;
  const vai = () => { if (attesa == null) return; ferma(attesa); attesa = null; salva(); };
  doc.addEventListener('input', (e) => {
    if (!e.target?.matches?.('.nc-campo input[data-campo]')) return;
    const adesso = ora();
    if (attesa == null) dal = adesso; else ferma(attesa);
    attesa = timer(vai, Math.max(0, Math.min(SALVA.fermo, dal + SALVA.alPiu - adesso)));
  });
  // lo schermo che si spegne o l'app che si chiude: subito
  doc.addEventListener('visibilitychange', () => { if (doc.visibilityState === 'hidden') vai(); });
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') ascoltaCampi(document);
