// Tombola · interfaccia. Tabellone e premi sul tavolo comune (TV); cartelle sul telefono. I numeri escono da soli
// (rules.automatica): nessuno deve premere niente per mandare avanti il gioco.
// TV: a sinistra il numero uscito, la carta della figura e i numeri di prima, sempre nello stesso posto; al centro il
// tabellone, con la pedina di chi ha scelto «il suo numero»; a destra i premi, e accanto a quello in palio le pedine di
// chi è a un numero (senza dire quale). Dodici figure fanno succedere qualcosa nella stanza (scene.js).
// Telefono: «Ti serve il 37», i segni da mettere con il dito (se non li metti cadono da soli), il grido del premio.
// Quando si fa un premio la TV non lo dice subito: aspetta al più 3 secondi il grido di chi l'ha fatto (frames).
import { esc } from '../../apps/hub/src/cards.js';
import { momento, rigaFine, contaParola, conta, scena, targhetta, persone, voceChi, pedina } from '../../apps/hub/src/frasi.js';
import { unaVolta, figuraFine } from '../../apps/hub/src/figurine.js';
import { ricordo } from '../../apps/hub/src/store.js';
import { arena } from '../../apps/hub/src/arene.js';
import { CASA_MAX, PRIZES, FIGURA_MS, GRIDO_MS, PREMIO_MS } from './rules.js';
import { nomeNumero, inLettere, SCENA_DI } from './smorfie.js';
import { figuraSVG } from './figure-smorfia.js';
import { cartaScena, sfondoScena, resta, RESTANO, DIAVOLI } from './scene.js';

const PRIZE_NAMES = { ambo: 'Ambo', terno: 'Terno', quaterna: 'Quaterna', cinquina: 'Cinquina', tombola: 'Tombola', tombolino: 'Tombolino' };
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
/** L’articolo davanti al numero: «il 5», «l’8», «l’11», «l’80». */
const ilNumero = (n) => `${n === 1 || n === 8 || n === 11 || (n >= 80 && n <= 89) ? 'l’' : 'il '}${n}`;
const seatsOf = (p) => [...new Set(p.winners.map((w) => w.seat))];
/** I nomi di chi ha fatto un premio, al più tre: «Anna, Bruno e Carla», «Anna, Bruno e altri 5» (in 30 un ambo può essere
 *  di tante persone insieme). Testo semplice, non HTML. */
function nomi(st, seats){
  const n = seats.map((s) => nameOf(st, s));
  if (n.length > 3) return `${n.slice(0, 2).join(', ')} e altri ${n.length - 2}`;
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n.at(-1)}` : n[0] || '';
}
/** Le pedine in fila, al più `max`; le altre diventano «+3». */
const pedine = (st, seats, max, { classe = '' } = {}) => `<span class="tb-pedine${classe ? ` ${classe}` : ''}">${seats.slice(0, max).map((s) => pedina(st, s)).join('')}${seats.length > max ? `<span class="tb-altri" aria-hidden="true">+${seats.length - max}</span>` : ''}</span>`;

// ---- il numero e la sua figura ----
/** Il nome di un numero a questo tavolo (smorfie.js): la Smorfia di casa vale al posto di quella scelta. */
const nomeDi = (st, n) => nomeNumero(st.table?.options?.smorfia, st.view.casa, n);
/** Il numero di cui si parla adesso: con «Prima la figura» è quello che nessuno ha ancora letto (view.indovina). */
const diTurno = (v) => v.indovina ?? v.last;
/** Quante estrazioni si sono viste: la chiave di ciò che si anima una volta. Non il numero: con «Prima la figura» nella
 *  pagina non deve esserci, nemmeno in un attributo. */
const giro = (v) => v.drawn.length + (v.indovina != null ? 1 : 0);
/** La scena di questo numero (scene.js), o null. Se con lo stesso numero si fa un premio si vede il premio. */
function scenaOra(st){
  const v = st.view, n = diTurno(v);
  if (n == null || (v.indovina == null && v.prizes.some((p) => p.draw === v.drawn.length))) return null;
  return SCENA_DI[nomeDi(st, n)?.fig] || null;
}
const minuscola = (t) => t.replace(/^([’']?)([A-ZÀ-Ü])(?=[ ’'])/, (m, ap, a) => ap + a.toLowerCase());
const maiuscola = (t) => t.replace(/^([’']?)([a-zà-ü])/, (m, ap, a) => ap + a.toUpperCase());
/** La frase che legge chi tiene il banco, nel dialetto: «Novanta: ’a paura!»; senza nome, solo il numero. Con «Prima la
 *  figura»: «’A paura: novanta!». */
function chiamata(st){
  const n = st.view.last, x = nomeDi(st, n), num = inLettere(n);
  if (!x) return `${num}!`;
  return st.table.options?.primaFigura ? `${x.dial}: ${num.toLowerCase()}!` : `${num}: ${x.casa ? x.dial : minuscola(x.dial)}!`;
}

/**
 * La frase che la TV legge ad alta voce (la voce di sistema parla italiano, quindi il nome italiano): «Novanta: la paura!»,
 * «Ventidue: Zio Peppe!», «Sei!», e poi chi l'aveva scelto e i premi: «Il numero di Anna! Ambo di Bruno!». Con «Prima la
 * figura»: «La paura!» quando si vede la figura, «La paura: novanta!» quando compare il numero.
 * prima (facoltativo): lo stato mostrato prima; allora si dice solo ciò che è nuovo ('' se non c'è niente), così il
 * premio, che arriva qualche secondo dopo il numero, si legge da solo.
 */
export function annuncio(st, prima = null){
  const v = st?.view, p = prima?.view ?? null;
  if (!v?.drawn) return '';
  if (v.indovina != null) return p?.indovina === v.indovina ? '' : `${maiuscola(nomeDi(st, v.indovina)?.it || '')}!`;
  if (v.last == null) return '';
  const parti = [];
  if (!p || p.drawn.length !== v.drawn.length){
    const x = nomeDi(st, v.last), num = inLettere(v.last), figuraPrima = st.table?.options?.primaFigura;
    parti.push(!x ? `${num}!` : figuraPrima ? `${maiuscola(x.it)}: ${num.toLowerCase()}!` : `${num}: ${x.it}!`);
    const padroni = padroniDi(v, v.last);
    if (padroni.length) parti.push(`Il numero di ${nomi(st, padroni)}!`);
  }
  for (const x of v.prizes) if (x.draw === v.drawn.length && !p?.prizes.some((y) => y.prize === x.prize)) parti.push(`${PRIZE_NAMES[x.prize]} di ${nomi(st, seatsOf(x))}!`);
  return parti.join(' ');
}

/** La carta sotto il numero: la figura con il nome nel dialetto e in italiano; se il numero non ha nome, il numero in
 *  lettere. Sempre nello stesso posto e della stessa misura, così lo sguardo sa dove andare. Entra una volta. */
function cartaFigura(st){
  const v = st.view, n = diTurno(v);
  if (n == null) return '<span class="tb-carta-posto"><span class="tb-figura tb-muta"><b class="tb-fig-nome">Si comincia</b></span></span>';
  const x = nomeDi(st, n);
  if (!x) return `<span class="tb-carta-posto">${unaVolta(`<span class="tb-figura tb-muta" aria-hidden="true"><b class="tb-fig-nome${inLettere(n).length > 12 ? ' lunghissimo' : inLettere(n).length > 9 ? ' lungo' : ''}">${inLettere(n)}</b></span>`, `tb-fig-${giro(v)}`, { classe: 'au-carta' })}</span>`;
  const sc = scenaOra(st), prima = v.indovina != null ? v.last : v.drawn.at(-2) ?? null;
  const disegno = sc ? cartaScena(sc, { prima }) : figuraSVG(x.fig);
  const it = x.casa || x.it.toLowerCase() === x.dial.replace(/^[’']/, '').toLowerCase() ? '' : `<span class="tb-fig-it" aria-hidden="true">${esc(x.it)}</span>`;
  // il nome intero o la sua parola più lunga: la carta ha una misura sola e il nome ci deve stare
  const parola = Math.max(...x.dial.split(' ').map((p) => p.length)), lungo = parola > 11 ? ' lunghissimo' : x.dial.length > 12 || parola > 9 ? ' lungo' : '';
  const voce = `${v.indovina != null ? '' : `${n}: `}${esc(x.dial)}${it ? `, ${esc(x.it)}` : ''}`;
  return `<span class="tb-carta-posto">${unaVolta(`<span class="tb-figura${disegno ? '' : ' senza-disegno'}${sc ? ` tbs-carta-${sc}` : ''}" role="img" aria-label="${voce}">${disegno}<b class="tb-fig-nome${lungo}" aria-hidden="true">${esc(x.dial)}</b>${it}</span>`, `tb-fig-${giro(v)}`, { classe: 'au-carta' })}</span>`;
}
/** I 4 numeri usciti prima di quello nel disco, dal più recente (solo sulla TV: chi si è distratto vede che cosa è
 *  uscito prima). Prima del secondo numero non c'è. */
function prima(v){
  const nums = v.drawn.slice(-5, -1).reverse();
  // il posto c'è già da vuoto: il disco non si sposta quando arrivano i primi numeri
  if (!nums.length) return '<span class="tb-ancora-niente"></span>';
  // gli spazi fra i pezzi non contano nella fila (flex), ma tengono separati i numeri se il foglio non c'è
  return `<span class="tb-prima" role="img" aria-label="Prima: ${nums.join(', ')}"><span class="tb-prima-parola" aria-hidden="true">Prima</span> ${nums.map((n) => `<span class="tb-prima-n" aria-hidden="true">${n}</span>`).join(' ')}</span>`;
}

// ---- il mio numero (TOM-F1) ----
/** Chi ha scelto questo numero: [posti]. */
const padroniDi = (v, n) => Object.entries(v.numeri || {}).filter(([, x]) => x === n).map(([seat]) => Number(seat));
/** Il riquadro «Il mio numero» sul telefono. Non si chiede mai perché proprio quello. */
function mioNumero(st){
  const v = st.view, mio = v.numeri?.[st.me?.seat], uscito = mio != null && v.drawn.includes(mio);
  if (v.phase !== 'play') return '';
  return `<details class="tb-casa"><summary>Il mio numero${mio != null ? ` <small>${mio}</small>` : ''}</summary>
    <p class="tb-casa-nota">${uscito ? 'Il tuo numero è uscito.' : 'Scegli un numero: sul tabellone c’è la tua pedina, e quando esce lo sanno tutti.'}</p>
    ${uscito ? '' : `<div class="tb-casa-riga"><input id="tb-mio-n" type="number" inputmode="numeric" min="1" max="90" placeholder="31" aria-label="Il mio numero"><button class="btn chiaro" type="button" data-act="tb-mio">${mio != null ? 'Cambia' : 'Scegli'}</button></div>`}</details>`;
}

// ---- Smorfia di casa: i nomi di famiglia per qualche numero, scritti dal telefono e ricordati sul telefono ----
const CHIAVE_CASA = 'desco.smorfia';
/** I nomi di casa salvati su questo telefono l'ultima volta: { numero: nome }. */
function ricordati(){
  const x = ricordo.json(CHIAVE_CASA, {});
  return x && typeof x === 'object' && !Array.isArray(x) ? x : {};
}
function ricorda(voci){
  const x = ricordati();
  for (const v of voci){ const m = /^(\d{1,2})\s*(.*)$/.exec(v); if (!m) continue; if (m[2].trim()) x[m[1]] = m[2].trim(); else delete x[m[1]]; }
  ricordo.set(CHIAVE_CASA, JSON.stringify(x));
}
/** Il riquadro «Smorfia di casa» sul telefono: i nomi già scritti, un numero e un nome da aggiungere. */
function smorfiaCasa(st){
  const v = st.view;
  if (v.phase !== 'play') return '';
  const casa = Object.entries(v.casa || {}).sort((a, b) => a[0] - b[0]);
  const vecchi = Object.entries(ricordati()).filter(([n, nome]) => v.casa?.[n] !== nome);
  const elenco = casa.length ? `<ul class="tb-casa-elenco">${casa.map(([n, nome]) => `<li><b>${n}</b> ${esc(nome)} <button class="tb-casa-via" type="button" data-act="casa-via:${n}" aria-label="Togli il nome del ${n}">×</button></li>`).join('')}</ul>` : '<p class="tb-casa-nota">Ogni famiglia ha i suoi numeri. Scrivi il nome che date voi a un numero: quando esce, lo leggono tutti.</p>';
  return `<details class="tb-casa"><summary>Smorfia di casa${casa.length ? ` <small>${casa.length}</small>` : ''}</summary>${elenco}
    <div class="tb-casa-riga"><input id="tb-casa-n" type="number" inputmode="numeric" min="1" max="90" placeholder="22" aria-label="Numero">
    <input id="tb-casa-nome" type="text" maxlength="${CASA_MAX}" autocomplete="off" placeholder="Zio Peppe" aria-label="Nome del numero">
    <button class="btn chiaro" type="button" data-act="casa-scrivi">Scrivi</button></div>
    ${vecchi.length ? `<button class="btn chiaro" type="button" data-act="casa-ricorda">Rimetti i nomi dell’altra volta (${vecchi.length})</button>` : ''}</details>`;
}

/** Le due cose facoltative in un cassetto solo, sotto le cartelle: il mio numero e la Smorfia di casa. */
const iTuoiNumeri = (st) => (st.view.phase === 'play' ? `<details class="tb-casa tb-tuoi"><summary>I tuoi numeri</summary>${mioNumero(st)}${smorfiaCasa(st)}</details>` : '');

// ---- i segni sulle cartelle (TOM-D): li metti con il dito, e se non lo fai cadono da soli al numero dopo ----
const CHIAVE_SEGNO = 'desco.smorfia.segno';
const SEGNI = { fagiolo: 'Fagiolo', lenticchia: 'Lenticchia', mandarino: 'Buccia di mandarino', noce: 'Guscio di noce' };
const segnoScelto = () => { const x = ricordo.get(CHIAVE_SEGNO); return SEGNI[x] ? x : 'fagiolo'; };
// solo su questo telefono, solo per l'ultimo numero: il tavolo sa già chi l'ha, e un premio non si perde mai per lentezza
let messo = '', gridata = '';
const estrazione = (st) => `${st.table.code}:${st.table.played ?? 0}:${st.view.drawn.length}`;
const piattino = () => `<div class="tb-piattino" role="group" aria-label="Con che cosa segni">${Object.entries(SEGNI).map(([k, nome]) => `<button type="button" class="tb-segno-scelta${k === segnoScelto() ? ' scelto' : ''}" data-act="tb-segno:${k}" aria-label="${nome}" aria-pressed="${k === segnoScelto()}"><span class="tb-segno tb-s-${k}"></span></button>`).join('')}</div>`;

// ---- chi ha fatto un premio lo grida ----
/** I premi che questo telefono può gridare adesso: fatti con l'ultimo numero e non ancora gridati. In chiusura (la
 *  tombola che finisce la partita) il tavolo non prende più mosse: il grido resta sul telefono e la TV va avanti da sé. */
function daGridare(st){
  const v = st.view, io = st.me?.seat;
  if (io == null || v.indovina != null || gridata === estrazione(st)) return null;
  return v.prizes.filter((p) => p.draw === v.drawn.length && seatsOf(p).includes(io) && !v.gridi?.[p.prize]?.includes(io)).at(-1) || null;
}
/** Dove si vede il premio in fila con quello prima: gli stati intermedi dopo un'estrazione. → [{ state, ms }] */
function fotogrammi(prev, next){
  const p = prev?.view, v = next.view;
  if (!p?.drawn || !v?.drawn || v.drawn.length !== p.drawn.length + 1){
    // un grido nuovo accorcia l'attesa della TV (la coda fa posto a uno stato che ha una pausa sua, coda.js)
    const grida = (x) => Object.values(x?.gridi || {}).flat().length;
    return [{ state: next, ms: p?.drawn && v?.drawn && grida(v) > grida(p) ? 1 : 0 }];
  }
  const out = [];
  const passo = (view, ms) => out.push({ state: { ...next, table: { ...next.table, phase: 'partita' }, legal: [], view: { ...v, ...view } }, ms });
  const ferme = { prizes: p.prizes, nextPrize: p.nextPrize, vicini: p.vicini, gridi: p.gridi || {}, ...(v.cards ? { attesi: p.attesi || [] } : {}) };
  if (next.table.options?.primaFigura && nomeDi(next, v.last)) passo({ ...ferme, drawn: p.drawn, last: p.last, left: p.left, indovina: v.last }, FIGURA_MS);
  const nuovi = v.prizes.slice(p.prizes.length), io = next.me?.seat, chiude = v.phase !== 'play';
  const mio = io != null && nuovi.some((x) => seatsOf(x).includes(io));
  if (nuovi.length && (!mio || chiude)){
    // si aspetta solo una persona: il computer non grida
    const persona = nuovi.some((x) => seatsOf(x).some((s) => { const m = next.table.members?.find((y) => y.seat === s); return m && !m.bot; }));
    if (mio) passo({}, GRIDO_MS);
    else {
      if (persona || chiude) passo({ ...ferme, sospeso: true }, GRIDO_MS);
      nuovi.slice(0, -1).forEach((x, i) => passo({ prizes: v.prizes.slice(0, p.prizes.length + i + 1), nextPrize: nuovi[i + 1].prize, vicini: [], ...(v.cards ? { attesi: [] } : {}) }, PREMIO_MS));
    }
  }
  out.push({ state: next, ms: 0 });
  return out;
}

export default {
  annuncio,
  frames: fotogrammi,

  /** Sulla TV della Tombola non c'è la frase del momento (Sergio, 19/12: «queste info non devi mostrarle»): il numero lo
   *  dice il disco, il premio in palio è acceso nella lista. */
  moment(){ return ''; },

  /** A che punto è la partita, nella barra della TV: quanti numeri sono usciti («12 di 90»). */
  avanza(st){
    const n = st.view.drawn.length;
    return n ? [conta('giro', n, `${n} ${n === 1 ? 'numero uscito' : 'numeri usciti'} su 90`, { parola: 'di 90' })] : [];
  },

  /** I tuoi conti nella barra (09 §4): quanti numeri restano nel sacchetto («76 nel sacchetto»; senza l'icona del mazzo,
   *  che è delle carte). */
  conti(st){ return contaParola(st.view.left, 'nel sacchetto', `${st.view.left} ${st.view.left === 1 ? 'numero' : 'numeri'} nel sacchetto`); },

  /** L'arena (arene.js): il salotto della tombolata. Il panariello si scuote a ogni numero; alla tombola si apre il
   *  sipario. Sulla TV, in più: la stanza si abbassa quando si gioca per la tombola e a qualcuno manca un numero, e la
   *  gatta, la candela e la neve restano fino alla fine, dopo che sono uscite. */
  arena(st){
    const v = st.view, t = v.prizes.find((x) => x.prize === 'tombola');
    const base = arena('salotto', { mossa: v.last, grande: t ? t.number : null });
    if (st.me || !st.table) return base;
    const finale = v.nextPrize === 'tombola' && v.vicini?.length > 0;
    const uscite = new Set((v.drawn || []).map((n) => SCENA_DI[nomeDi(st, n)?.fig]));
    const rimaste = RESTANO.filter((x) => uscite.has(x)).map((x) => unaVolta(resta(x), `tb-resta-${x}`, { classe: `tb-resta tb-resta-${x}` })).join('');
    return `${finale ? '<span class="tb-buio" aria-hidden="true" data-k="tb-buio"></span>' : ''}${base}${rimaste ? `<div class="tb-stanza" aria-hidden="true" data-k="tb-stanza">${rimaste}</div>` : ''}`;
  },

  table(st){
    const v = st.view, drawn = new Set(v.drawn), tv = !st.me;
    let cells = '';
    for (let n = 1; n <= 90; n++){
      const padroni = padroniDi(v, n);
      cells += `<span class="tb-n${drawn.has(n) ? ' uscito' : ''}${v.last === n ? ' ultimo' : ''}${v.casa?.[n] ? ' di-casa' : ''}">${n}${padroni.length ? pedine(st, padroni, padroni.length > 2 ? 1 : 2, { classe: 'tb-mio' }) : ''}</span>`;
    }
    const prizes = [...PRIZES, ...(st.table.options.tombolino ? ['tombolino'] : [])].map((p) => {
      const won = v.prizes.find((x) => x.prize === p), nome = PRIZE_NAMES[p];
      // il premio fatto: il numero nel suo disco e le pedine di chi l'ha fatto; chi lo grida salta
      if (won){
        const gridato = v.gridi?.[p]?.length || 0, chi = pedine(st, seatsOf(won), 4);
        return `<li class="fatto" aria-label="${nome} con ${ilNumero(won.number)}: ${voceChi(st, seatsOf(won))}"><span>${nome} <span class="tb-con">${won.number}</span></span>${gridato ? unaVolta(chi, `tb-grido-${p}-${gridato}`, { classe: 'au-salta' }) : chi}</li>`;
      }
      // il premio in palio: le pedine di chi è a un numero (con l'ambo in palio no: ci sono quasi tutti). Il nome lo legge
      // solo il lettore di schermo; quale numero manca lo sa solo il telefono di chi aspetta
      if (v.nextPrize === p){
        const vicini = p === 'ambo' ? [] : v.vicini || [];
        return `<li class="prossimo${v.sospeso ? ' sospeso' : ''}" aria-label="${nome}, in palio${vicini.length ? `. A un numero: ${voceChi(st, vicini)}` : ''}"><span>${nome}</span>${vicini.length ? pedine(st, vicini, 4, { classe: 'tb-aspettano' }) : ''}</li>`;
      }
      return `<li><span>${nome}</span></li>`;
    }).join('');
    // il premio fatto con l'ultimo numero si annuncia una volta (13 §5) accanto al disco del numero, non sopra l'elenco
    // dei premi: la tombola di livello 3, gli altri di livello 2. Il segno c'è solo finché quel numero è l'ultimo uscito;
    // il premio che chiude la partita lo dice già la fine (livello 4). Se con lo stesso numero se ne fanno due, i
    // fotogrammi li mostrano in fila: qui si annuncia l'ultimo della lista
    const ora = v.indovina == null && st.table.phase !== 'fine' ? v.prizes.filter((x) => x.draw === v.drawn.length).at(-1) : null;
    const premioOra = ora ? scena({ livello: ora.prize === 'tombola' ? 3 : 2, titolo: `${PRIZE_NAMES[ora.prize]}!`, figura: ora.prize === 'tombola' ? 'coppa' : 'palline',
      sotto: nomi(st, seatsOf(ora)), chiave: `tb-${ora.prize}-${ora.number}` }) : '';
    // sul telefono, sotto il numero: il premio in palio e quelli che hai già fatto, in una fila sola
    const fatti = tv ? '' : v.prizes.filter((p) => seatsOf(p).includes(st.me?.seat)).map((p) => PRIZE_NAMES[p.prize].toLowerCase()).join(', ');
    const inPalio = tv ? '' : `<span class="tb-riga-premi">${v.nextPrize ? targhetta(`In palio: ${PRIZE_NAMES[v.nextPrize].toLowerCase()}`, { tono: 'attenzione', classe: 'tb-in-palio' }) : ''}${fatti ? targhetta(maiuscola(fatti), { ico: 'spunta', tono: 'ok', voce: `Hai fatto ${fatti}` }) : ''}</span>`;
    // lo sfondo della scena sta per primo e dietro: chi lo segue (tabellone, disco) si muove con lui (style.css)
    const sc = tv ? scenaOra(st) : null, padroni = v.indovina == null && v.last != null ? padroniDi(v, v.last) : [];
    const disco = `<span class="tb-numero">${v.indovina != null ? unaVolta('?', `tb-n-${giro(v)}-chi`, { classe: 'au-palla' }) : v.last == null ? '·' : unaVolta(String(v.last), `tb-n-${v.last}`, { classe: 'au-palla' })}</span>`;
    return `<div class="tb">${sc ? unaVolta(sfondoScena(sc), `tb-sc-${giro(v)}`, { classe: `tb-scena tbs-${sc}` }) : ''}
      <div class="tb-ultimo" data-evita><span class="tb-disco">${sc === 'diavoletti' ? DIAVOLI : ''}${disco}${padroni.length ? unaVolta(pedine(st, padroni, 3), `tb-padroni-${v.last}`, { classe: 'tb-padroni au-salta' }) : ''}</span>${cartaFigura(st)}${tv ? prima(v) : ''}<span class="tb-restano">${v.left} nel sacchetto</span>${inPalio}${premioOra}</div>
      <div class="tb-tabellone" data-evita role="img" aria-label="Tabellone: ${v.drawn.length} ${v.drawn.length === 1 ? 'numero uscito' : 'numeri usciti'}">${cells}</div>
      <div class="tb-lato"><h3>Premi</h3><ul class="tb-premi">${prizes}</ul></div>
    </div>`;
  },

  hand(st){
    const v = st.view, drawn = new Set(v.drawn), attesi = new Set(v.attesi || []);
    // l'ultimo numero aspetta il dito; quello prima, se non l'hai segnato, è appena caduto da solo
    const fatto = messo === estrazione(st), penultimo = v.drawn.at(-2);
    const cella = (n) => {
      if (!n) return '<span class="libera"></span>';
      const ora = v.last === n, manca = ora && !fatto;
      const c = !drawn.has(n) ? (attesi.has(n) ? 'num aspettato' : 'num') : manca ? 'num ora da-segnare' : `num segnato${ora ? ' ora' : ''}${ora || n === penultimo ? ' appena' : ''}`;
      return `<span class="${c}">${n}${manca ? `<button class="tb-dito" type="button" data-act="tb-segna" aria-label="Segna ${ilNumero(n)}"></button>` : ''}</span>`;
    };
    const cards = (v.cards || []).map((card, i) => {
      const hits = card.flat().filter((n) => n && drawn.has(n)).length;
      return `<div class="cartella" role="group" aria-label="Cartella ${i + 1}: ${hits} numeri su 15">${card.map((row) => row.map(cella).join('')).join('')}</div>`;
    }).join('');
    const grida = daGridare(st), mio = v.indovina == null ? v.prizes.filter((p) => p.draw === v.drawn.length && seatsOf(p).includes(st.me?.seat)).at(-1) : null;
    // che cosa aspetti: un numero solo si legge grande, due o tre si dicono, di più li mostrano le caselle
    const serve = [...attesi].map(ilNumero);
    const aspetti = serve.length === 1 ? `Ti serve ${serve[0]}` : serve.length <= 3 ? `Ti serve ${serve.slice(0, -1).join(', ')} o ${serve.at(-1)}` : 'Ti manca un numero';
    const uscito = v.last == null ? '' : `È uscito ${ilNumero(v.last)}`;
    // senza TV chi tiene il sacchetto legge ad alta voce: numero e nome stanno già sul disco e sulla carta, qui c'è solo che
    // cosa fare (la chiamata intera la sente il lettore di schermo). Con la TV collegata legge la TV: due voci si coprono
    const legge = st.me?.seat === v.banco && v.last != null && !st.table.tv && !!nomeDi(st, v.last);
    const testo = v.indovina != null ? 'Che numero è?' : v.last == null ? 'Il primo numero esce tra poco' : mio ? `Hai fatto ${PRIZE_NAMES[mio.prize].toLowerCase()}!`
      : serve.length ? `<span class="solo-voce">${uscito}. </span><span class="tb-serve${serve.length === 1 ? ' uno' : ''}">${aspetti}</span>`
      : legge ? `Leggi agli altri<span class="solo-voce">: ${esc(chiamata(st))}</span>` : uscito;
    // il grido prende il posto del piattino: il pollice è già lì, e le cartelle non si spostano
    const sotto = grida ? `<div class="barra-azioni tb-barra-grido"><button class="btn tb-grido" type="button" data-act="tb-grida:${grida.prize}">Grida: ${PRIZE_NAMES[grida.prize].toUpperCase()}!</button></div>` : piattino();
    return `${momento(testo, { turno: !!grida, nastro: !!mio })}<div class="mano-scorre cartelle${v.cards?.length === 1 ? ' tb-una' : ''} tb-con-${segnoScelto()}">${cards}${iTuoiNumeri(st)}</div>${sotto}`;
  },

  /** Dopo ogni disegno: con tante cartelle quella con il numero da segnare viene in vista (una volta per numero). Non
   *  manda mosse. */
  dopo(st, radice){
    const e = estrazione(st);
    if (this.inVista === e) return [];
    this.inVista = e;
    radice?.querySelector?.('.cartella .da-segnare')?.closest('.cartella')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    return [];
  },

  tap(){ return { sel: null }; },
  act(st, act, sel, radice){
    const a = String(act), leggiN = (id) => { const n = Number(radice?.querySelector?.(id)?.value); return Number.isInteger(n) && n >= 1 && n <= 90 ? n : null; };
    if (a === 'tb-segna'){ messo = estrazione(st); globalThis.navigator?.vibrate?.(15); return { sel: null }; }
    if (a.startsWith('tb-segno:')){ if (SEGNI[a.slice(9)]) ricordo.set(CHIAVE_SEGNO, a.slice(9)); return { sel: null }; }
    if (a.startsWith('tb-grida:')){
      // chi grida ha visto il numero: il segno va giù anche lui
      messo = gridata = estrazione(st);
      return st.view.phase === 'play' ? { action: { type: 'grido', premio: a.slice(9) }, sel: null } : { sel: null };
    }
    if (a === 'tb-mio'){ const n = leggiN('#tb-mio-n'); return n ? { type: 'numero', n: String(n) } : null; }
    const casa = (nomi) => { ricorda(nomi); return { type: 'casa', nomi }; };
    if (a === 'casa-scrivi'){
      const n = leggiN('#tb-casa-n'), el = radice?.querySelector?.('#tb-casa-nome'), nome = (el?.value || '').trim();
      if (!n || !nome) return null;
      el.value = ''; radice.querySelector('#tb-casa-n').value = '';
      return casa([`${n} ${nome}`]);
    }
    if (a.startsWith('casa-via:')) return casa([a.slice(9)]);
    if (a === 'casa-ricorda'){
      const voci = Object.entries(ricordati()).filter(([n, nome]) => st.view.casa?.[n] !== nome).slice(0, 90).map(([n, nome]) => `${n} ${nome}`.slice(0, 40));
      return voci.length ? { type: 'casa', nomi: voci } : null;
    }
    return null;
  },

  result(st){
    const prizes = st.status.result.prizes;
    const t = prizes.find((p) => p.prize === 'tombola');
    // chi l'ha fatta davvero è il numero: «90: l’ha fatta la paura»
    const x = t && nomeDi(st, t.number);
    const fatta = x ? `<p class="tb-fatta">${t.number}: ${/^(i|gli|le) /.test(x.it) ? 'l’hanno fatta' : 'l’ha fatta'} ${esc(x.it)}</p>` : '';
    // il premio e il numero che l'ha fatto (a pillola), poi chi l'ha fatto
    // la coppa se qualcuno ha fatto tombola, le palline se il sacchetto è finito prima
    const chi = (p) => { const s = seatsOf(p); return s.length > 3 ? `<span class="chi-riga">${pedine(st, s, 4)}</span>` : persone(st, s); };
    return `${figuraFine(t ? 'coppa' : 'palline')}<h2 class="fine-titolo">${t ? `Tombola di ${esc(nomi(st, seatsOf(t)))}` : 'Sacchetto finito'}</h2>${fatta}<ol class="fine-punti">${prizes.map((p) => `<li${rigaFine({ vince: p.prize === 'tombola', mio: st.me?.seat != null && seatsOf(p).includes(st.me.seat) })} aria-label="${PRIZE_NAMES[p.prize]} con ${ilNumero(p.number)}: ${voceChi(st, seatsOf(p))}"><span>${PRIZE_NAMES[p.prize]} <span class="tb-con">${p.number}</span></span><span class="fine-chi">${chi(p)}</span></li>`).join('')}</ol>`;
  },
};
