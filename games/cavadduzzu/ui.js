// Cavadduzzu · interfaccia. Non applica regole: disegna la vista e propone le mosse valide.
// TV: l'ippodromo di paese. In alto la carta appena scoperta e la telecronaca (una frase nuova a ogni carta); sotto, una
// fila sola di stazioni come sul tavolo vero e quattro corsie alte uguali, con il cavallo (cavalli.js) che galoppa verso
// il traguardo con un transform, la folla dietro di lui e a destra le pedine di chi l'ha scelto (tre, poi «+4»).
// L'arrivo è un fotogramma suo (frames): il cavallo taglia il traguardo, si vede chi ha vinto, e solo dopo viene il foglio
// della fine, o nel palio la classifica.
// Telefono: prima i quattro cavalli da scegliere; durante la corsa «Curri!», il pulsante grande per tifare. I tocchi si
// contano qui (sel) e ne parte uno solo per carta, con dentro il numero: le regole non ne accettano di più.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, pedina, targhetta, rigaFine, chiRiga, voceChi, valoreFine, conta, nomeDi } from '../../apps/hub/src/frasi.js';
import { coppaFine, unaVolta } from '../../apps/hub/src/figurine.js';
import { colonneFine } from '../../apps/hub/src/fuoco.js';
import { suitOf } from '../../packages/engine/src/cards.js';
import { SEMI, TEMPI, postiCavalli } from './rules.js';
import { cavalloSVG } from './cavalli.js';
import { arena } from '../../apps/hub/src/arene.js';

const NOMI = { D: 'denari', C: 'coppe', S: 'spade', B: 'bastoni' };
/** Nella telecronaca e sulle corsie il seme è il nome del cavallo: «Coppe raggiunge Spade». */
const nome = (s) => NOMI[s][0].toUpperCase() + NOMI[s].slice(1);
const ORDINE = ['', 'primo', 'secondo', 'terzo', 'quarto'], ORDINE_F = ['', 'prima', 'seconda', 'terza'];
const elenco = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] || '');
/** «Anna, Bruno e altri 6»: al più max nomi. Testo semplice. */
const pochi = (l, max = 3) => (l.length > max + 1 ? `${l.slice(0, max).join(', ')} e altri ${l.length - max}` : elenco(l));
const stazioni = (n) => (n === 1 ? 'una stazione' : `${n} stazioni`);
/** Il numero della carta scoperta, diverso da una corsa all'altra del palio: la chiave di ciò che si anima una volta. */
const passo = (v) => ((v.corsa ?? 1) - 1) * 100 + v.uscite.length;
const inCorsa = (v) => v.phase === 'corsa';

/** La telecronaca: il fatto nuovo di questa carta, mai due volte la stessa frase di fila. Testo semplice. */
export function cronaca(v){
  if (!v.ultima) return 'Si parte!';
  const c = suitOf(v.ultima), io = nome(c), qui = v.pos[c], altri = SEMI.filter((s) => s !== c);
  if (v.vince) return `Vince ${nome(v.vince)}!`;
  if (v.indietro) return `Si gira una stazione: ${nome(v.indietro)} torna indietro!`;
  const max = Math.max(...altri.map((s) => v.pos[s])), testa = altri.filter((s) => v.pos[s] === max);
  if (qui === v.stazioni - 1) return `Curri, curri! A ${io} manca una stazione!`;
  if (qui > max) return qui - 1 === max ? `${io} passa in testa!` : `${io} allunga: ha ${stazioni(qui - max)} di vantaggio.`;
  if (qui === max) return `${io} raggiunge ${elenco(testa.map(nome))} in testa!`;
  if (qui === 1) return `Parte anche ${io}, a ${stazioni(max - qui)} dalla testa.`;
  return `${io} avanza: è a ${stazioni(max - qui)} dalla testa.`;
}

/** Il cavallo sulla pista: la posizione è un transform; chi si è appena mosso galoppa (o rincula) una volta. */
function inPista(v, seme, classe = ''){
  const mosso = v.indietro === seme ? 'cv-rincula' : !v.indietro && v.ultima && suitOf(v.ultima) === seme ? 'cv-galoppa' : '';
  return `<span class="cv-cavallo${classe}" data-k="cv-cavallo-${seme}" style="--cv-pos: ${v.pos[seme]}">${unaVolta(cavalloSVG(seme), `cv-passo-${seme}-${mosso && passo(v)}-${mosso}`, { classe: mosso })}</span>`;
}

/** La folla dietro al cavallo: spenta finché nessuno tifa per lui; a ogni «Curri!» si accende e salta. */
function folla(v, seme){
  const t = (v.tifo || []).filter(([p]) => v.scelte[p] === seme), n = t.reduce((s, [, x]) => s + x, 0);
  const quanto = !n ? 0 : n < 5 ? 1 : n < 13 ? 2 : 3;
  return `<span class="cv-folla cv-tifo-${quanto}" aria-hidden="true">${unaVolta('<i></i>', `cv-folla-${seme}-${passo(v)}-${t.length}`, { classe: n ? 'cv-ola' : '' })}</span>`;
}

/** Chi ha scelto il cavallo: fino a tre pedine, poi quanti altri sono. Chi tifa salta. */
function tribuna(st, seme){
  const v = st.view, chi = v.scelte.flatMap((x, i) => (x === seme ? [i] : [])), tifa = new Set((v.tifo || []).map(([p]) => p));
  const salta = (html, k, si) => unaVolta(html, `cv-tifa-${k}-${si ? passo(v) : 'no'}`, { classe: si ? 'cv-salta' : '' });
  const visti = chi.slice(0, chi.length > 4 ? 3 : 4), resto = chi.slice(visti.length);
  return `<span class="cv-tifosi">${visti.map((p) => salta(pedina(st, p), p, tifa.has(p))).join('')}${resto.length ? salta(`<b class="cv-altri">+${resto.length}</b>`, `altri-${seme}`, resto.some((p) => tifa.has(p))) : ''}</span>`;
}

const emblema = (seme) => `<span class="cv-seme cv-seme-${seme}" aria-hidden="true"><svg viewBox="0 0 40 40">${{ D: '<use href="#nap-sole" x="2" y="2" width="36" height="36"/>', C: '<use href="#nap-coppa" x="7" y="2" width="26" height="36"/>',
  S: '<use href="#nap-spadina" x="13" y="-1" width="14" height="42" transform="rotate(40 20 20)"/>', B: '<use href="#nap-bastoncino" x="12" y="1" width="16" height="38" transform="rotate(24 20 20)"/>' }[seme]}</svg></span>`;

function corsie(st){
  const v = st.view, me = st.me?.seat;
  return SEMI.map((seme) => {
    const classi = `${v.vince === seme ? ' cv-vince' : ''}${me != null && v.mio === seme ? ' cv-mia' : ''}`;
    return `<div class="cv-corsia cv-c-${seme}${classi}" data-evita role="group" aria-label="${nome(seme)}: stazione ${v.pos[seme]} di ${v.stazioni}">
      <span class="cv-nome">${emblema(seme)}<b>${nome(seme)}</b></span>
      <div class="cv-pista">${folla(v, seme)}<span class="cv-traguardo" aria-hidden="true"></span>${inPista(v, seme)}</div>
      ${tribuna(st, seme)}
    </div>`;
  }).join('');
}

/** Le sette stazioni in fila sopra le corsie: coperte, o girate con la variante. */
function fila(v){
  const max = Math.max(...SEMI.map((s) => v.pos[s]));
  const carte = Array.from({ length: v.stazioni }, (_, k) => {
    const c = v.girate?.[k];
    if (!c) return `<span class="cv-stazione${k < max ? ' passata' : ''}">${backHTML()}</span>`;
    const nuova = v.indietro && k === v.girate.length - 1;
    return `<span class="cv-stazione girata" data-gira>${unaVolta(cardHTML(c, { tag: 'span' }), `cv-gira-${v.corsa}-${k}`, { classe: nuova ? 'cv-gira' : '' })}</span>`;
  });
  return `<div class="cv-fila" aria-hidden="true"><div class="cv-pista">${carte.join('')}</div></div>`;
}

/** Sul telefono con la TV accesa la pista è una sola: davanti il tuo cavallo, dietro gli altri tre come ombre. */
function pistaSola(v){
  return `<div class="cv-corsia cv-una cv-c-${v.mio}" role="group" aria-label="Il tuo cavallo, ${nome(v.mio)}: stazione ${v.pos[v.mio]} di ${v.stazioni}">
    <div class="cv-pista">${folla(v, v.mio)}<span class="cv-traguardo" aria-hidden="true"></span>${SEMI.filter((s) => s !== v.mio).map((s, i) => inPista(v, s, ` cv-ombra cv-ombra-${i}`)).join('')}${inPista(v, v.mio)}</div></div>`;
}

/** Il palio: la classifica fra una corsa e l'altra, dal primo all'ultimo. */
function classifica(st){
  const v = st.view, me = st.me?.seat, ordine = v.punti.map((_, i) => i).sort((a, b) => v.punti[b] - v.punti[a] || a - b), n = ordine.length;
  const colonne = n > 10 ? 3 : n > 5 ? 2 : 1;
  return `<ol class="cv-classifica cv-colonne-${colonne}" style="--cv-righe: ${Math.ceil(n / colonne)}">${ordine.map((p) => `<li data-k="cv-riga-${p}"${p === me ? ' class="mio"' : ''}>${chiRiga(st, [p])}${unaVolta(`<span class="cv-piu">+${v.guadagno[p]}</span>`, `cv-piu-${v.corsa}-${p}`, { classe: 'au-salta' })}${valoreFine(v.punti[p])}</li>`).join('')}</ol>`;
}

/** L'arrivo appena successo (il fotogramma di frames): chi ha vinto e chi l'aveva scelto, al posto della telecronaca. */
function vittoria(st){
  const v = st.view, chi = v.scelte.flatMap((x, i) => (x === v.vince ? [i] : []));
  const sotto = chi.length ? `${chi.slice(0, 5).map((p) => pedina(st, p)).join('')}<span>${chi.length > 1 ? 'L’avevano scelto' : 'L’aveva scelto'} ${esc(pochi(chi.map((p) => nomeDi(st, p))))}</span>` : '<span>Nessuno l’aveva scelto</span>';
  return `<div class="cv-vittoria">${unaVolta(`<b class="cv-vittoria-nome">Vince ${nome(v.vince)}!</b><span class="cv-vittoria-chi">${sotto}</span>`, `cv-vince-${passo(v)}`, { classe: 'cv-annuncio' })}</div>`;
}

function testa(st){
  const v = st.view;
  if (v.foto) return `<div class="cv-testa">${cartaUscita(v)}${vittoria(st)}</div>`;
  if (v.phase === 'arrivo') return `<div class="cv-testa cv-sola"><p class="cv-cronaca">Classifica dopo la ${ORDINE_F[v.corsa]} corsa<small>Tra poco parte la ${ORDINE_F[v.corsa + 1]}</small></p></div>`;
  if (v.phase === 'puntata'){
    const mancano = v.chiAspetta;
    return `<div class="cv-testa cv-scelta"><p class="cv-cronaca" aria-live="polite">${v.corsa > 1 ? `${ORDINE_F[v.corsa][0].toUpperCase()}${ORDINE_F[v.corsa].slice(1)} corsa: s` : 'S'}cegliete il cavallo</p>
      <p class="cv-mancano"><span>${mancano.length === 1 ? 'Manca' : 'Mancano'}</span>${mancano.slice(0, 6).map((p) => pedina(st, p)).join('')}${mancano.length > 6 ? `<b class="cv-altri">+${mancano.length - 6}</b>` : ''}</p></div>`;
  }
  return `<div class="cv-testa">${cartaUscita(v)}<p class="cv-cronaca" aria-live="polite">${unaVolta(esc(cronaca(v)), `cv-dice-${passo(v)}-${v.indietro || ''}`, { classe: 'cv-dice' })}</p></div>`;
}
const cartaUscita = (v) => `<div class="cv-uscita${v.ultima ? '' : ' cv-mazzo'}">${v.ultima ? cardHTML(v.ultima) : backHTML()}</div>`;

/** Quello che il giocatore legge del suo cavallo. Testo semplice. */
function ilMio(v){
  const pos = v.pos[v.mio], posto = postiCavalli(v.pos)[v.mio];
  if (v.vince) return v.vince === v.mio ? 'Il tuo cavallo ha vinto!' : `Il tuo è arrivato ${ORDINE[posto]}`;
  if (v.indietro === v.mio) return 'Torni indietro di una stazione';
  if (!v.ultima) return 'Si parte!';
  if (pos === v.stazioni - 1) return 'Ti manca una stazione!';
  return posto === 1 ? 'Il tuo cavallo è in testa' : pos === 0 ? 'Il tuo cavallo non è partito' : `Il tuo cavallo è ${ORDINE[posto]}`;
}

/** L'ordine d'arrivo dei quattro cavalli, con il posto (la fine). */
function ordineArrivo(pos){
  const posti = postiCavalli(pos);
  return `<ol class="cv-arrivo">${[...SEMI].sort((a, b) => posti[a] - posti[b]).map((s) => `<li${posti[s] === 1 ? ' class="cv-primo"' : ''} aria-label="${nome(s)}, ${ORDINE[posti[s]]}">${cavalloSVG(s)}<b>${posti[s]}º</b></li>`).join('')}</ol>`;
}

export default {
  /** L'arrivo e il passo indietro si vedono prima di andare avanti (gli stessi tempi di rules.pausa). Una scena sola per
   *  stato: con due la coda (coda.js) accorcerebbe la prima. Il tifo non apre fotogrammi: la carta è la stessa. */
  frames(prev, next){
    const a = prev?.view, b = next.view;
    if (!a || a.phase !== 'corsa' || a.corsa !== b.corsa || b.uscite.length <= a.uscite.length) return [{ state: next, ms: 0 }];
    if (b.vince) return [{ state: { ...next, legal: [], table: { ...next.table, phase: 'partita' }, view: { ...b, foto: true } }, ms: TEMPI.arrivo }, { state: next, ms: 0 }];
    if (b.indietro) return [{ state: { ...next, view: { ...b, indietro: null, girate: b.girate.slice(0, -1), pos: { ...b.pos, [b.indietro]: b.pos[b.indietro] + 1 } } }, ms: TEMPI.indietro }, { state: next, ms: 0 }];
    return [{ state: next, ms: 0 }];
  },

  /** La TV racconta tutto in alto, accanto alla carta: qui sotto resta solo il posto dell'orologio della scelta. */
  moment(){ return ''; },

  avanza(st){
    const v = st.view;
    return v.corse > 1 ? [conta('giro', v.corsa, `Corsa ${v.corsa} di ${v.corse}`, { parola: 'corsa', prima: true })] : [];
  },

  /** Nel palio, i tuoi punti. */
  conti(st){
    const v = st.view;
    if (!v.punti) return '';
    const n = v.punti[st.me.seat];
    return conta('punti', n, `${n} ${n === 1 ? 'punto' : 'punti'}`);
  },

  /** L'arena (arene.js): l'ippodromo di paese. La bandiera del giudice sventola a ogni carta scoperta; all'arrivo, il
   *  lampo del fotofinish. */
  arena(st){
    const v = st.view;
    return arena('ippodromo', { mossa: v.uscite.length ? passo(v) : null, grande: v.vince ? `${v.vince}${v.corsa > 1 ? `-${v.corsa}` : ''}` : null });
  },

  /** Mentre si sceglie e fra una corsa e l'altra il telefono ha solo la mano: il tavolo, vuoto, non si vede (style.css). */
  compatto(st){ const v = st.view; return st.me?.seat != null && !v.foto && (v.phase === 'puntata' || v.phase === 'arrivo'); },

  table(st){
    const v = st.view, seduto = st.me?.seat != null, conTv = seduto && st.table.tv > 0;
    const classe = `cv cv-${v.phase}${v.foto ? ' cv-foto' : ''}`;
    // sul telefono la scelta e la classifica stanno nella mano; con la TV anche la telecronaca resta lì
    if (this.compatto(st)) return '';
    if (conTv) return `<div class="${classe}">${pistaSola(v)}</div>`;
    if (v.phase === 'arrivo' && !v.foto) return `<div class="${classe}">${testa(st)}${classifica(st)}</div>`;
    return `<div class="${classe}">${testa(st)}<div class="cv-ippodromo">${fila(v)}${corsie(st)}</div></div>`;
  },

  /** La scelta in corso è il conto dei tocchi di «Curri!»: vale finché dura la corsa. */
  keep(st, sel){ return inCorsa(st.view) ? sel : null; },

  hand(st, sel){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento('');
    if (v.phase === 'puntata'){
      const palio = v.corse > 1 ? `<p class="cv-riga">${ORDINE_F[v.corsa][0].toUpperCase()}${ORDINE_F[v.corsa].slice(1)} corsa di ${v.corse}</p>` : '';
      if (v.mio == null){
        const btns = SEMI.map((s) => `<button class="cv-scegli cv-c-${s}" type="button" data-act="punta:${s}" aria-label="Scegli il cavallo di ${NOMI[s]}">${cavalloSVG(s)}<span class="cv-scegli-nome">${emblema(s)}<b>${nome(s)}</b></span></button>`).join('');
        return `${momento('Scegli il tuo cavallo', { turno: true })}${palio}<div class="mano-scorre cv-scelte">${btns}</div>`;
      }
      const altri = v.chiAspetta.map((p) => nomeDi(st, p));
      return `${momento(`Hai scelto ${nome(v.mio)}`)}${palio}<div class="mano-scorre cv-mio cv-c-${v.mio}">${cavalloSVG(v.mio)}<p class="cv-riga">${altri.length ? `Aspetti ${esc(pochi(altri))}.` : 'Si parte!'}</p></div>`;
    }
    if (v.phase === 'arrivo' && !v.foto){
      const g = v.guadagno[seat];
      return `${momento(g ? `Hai preso ${g} ${g === 1 ? 'punto' : 'punti'}` : 'Questa volta niente punti')}<p class="cv-riga">Tra poco parte la ${ORDINE_F[v.corsa + 1]} corsa.</p><div class="mano-scorre">${classifica(st)}</div>`;
    }
    if (v.vince) return `${momento(ilMio(v))}<div class="mano-scorre cv-mio cv-c-${v.mio}">${cavalloSVG(v.mio)}<p class="cv-riga">Vince ${nome(v.vince)}!</p></div>`;
    const tocchi = sel?.tocchi || 0;
    return `${momento(ilMio(v))}<div class="cv-tifo${st.table.tv > 0 ? '' : ' cv-stretto'}"><button class="cv-curri cv-c-${v.mio}" type="button" data-act="curri" aria-label="Curri! Tifa per ${nome(v.mio)}">${unaVolta(cavalloSVG(v.mio), `cv-tocco-${v.corsa}-${tocchi}`, { classe: tocchi ? 'cv-scalpita' : '' })}<b>Curri!</b></button>
      <p class="cv-riga">Il tifo ${st.table.tv > 0 ? 'si vede sulla TV' : 'accende la folla'}, ma non fa correre il cavallo.</p></div>`;
  },

  tap(){ return { sel: null }; },

  act(st, name, sel){
    const [type, seme] = String(name).split(':');
    if (type === 'punta') return (st.legal || []).find((a) => a.type === 'punta' && a.seme === seme) || null;
    if (type === 'curri') return tifa(st, sel);
    return null;
  },

  result(st){
    const r = st.status.result, v = st.view, me = st.me?.seat, w = r.winners;
    const righe = `<ol class="fine-punti${colonneFine(r.ranking.length)}">${r.ranking.map((p) => rigaRisultato(st, r, p)).join('')}</ol>`;
    if (w.length){
      const title = me != null && w.includes(me) ? 'Hai vinto' : w.length > 3 ? `Vincono ${w.length} persone` : `${w.length > 1 ? 'Vincono' : 'Vince'} ${esc(elenco(w.map((p) => nomeDi(st, p))))}`;
      return `${coppaFine()}<h2 class="fine-titolo">${title}</h2>${ordineArrivo(r.pos)}${righe}`;
    }
    // nessuno aveva scelto il cavallo che ha vinto: niente coppa e niente nastro (il titolo è il primo della fine:
    // style.css), e si dice chi ci è andato più vicino. Nel palio vuol dire che nessuno ha fatto punti
    if (r.punti) return `<h2 class="fine-titolo">Nessuno ha fatto punti</h2>${ordineArrivo(r.pos)}${righe}`;
    const posti = postiCavalli(r.pos), meglio = Math.min(...v.scelte.map((s) => posti[s])), vicini = r.ranking.filter((p) => posti[v.scelte[p]] === meglio);
    const semi = [...new Set(vicini.map((p) => v.scelte[p]))];
    const chi = vicini.length > 1 ? `Più vicini di tutti sono ${esc(pochi(vicini.map((p) => nomeDi(st, p))))}` : `Più vicino di tutti ${vicini[0] === me ? 'sei tu' : `è ${esc(nomeDi(st, vicini[0]))}`}`;
    const arrivo = semi.length > 1 ? `sono arrivati ${ORDINE[meglio].replace(/o$/, 'i')}` : `è arrivato ${ORDINE[meglio]}`;
    return `<h2 class="fine-titolo">Vince ${nome(r.vince)}!</h2><p class="cv-fine-nota">Nessuno l’aveva scelto. ${chi}: ${elenco(semi.map(nome))} ${arrivo}.</p>${ordineArrivo(r.pos)}${righe}`;
  },
};

/** Una riga della fine: nel palio i punti, in una corsa sola il cavallo scelto e il posto in cui è arrivato. */
function rigaRisultato(st, r, p){
  const s = st.view.scelte[p], posto = postiCavalli(r.pos)[s], vince = r.winners.includes(p);
  const voce = r.punti ? `${r.punti[p]} ${r.punti[p] === 1 ? 'punto' : 'punti'}` : `${NOMI[s]}, ${ORDINE[posto]}`;
  return `<li${rigaFine({ vince, mio: p === st.me?.seat })} aria-label="${voceChi(st, [p])}: ${voce}"><span class="fine-chi">${chiRiga(st, [p])}</span>${r.punti ? valoreFine(r.punti[p]) : targhetta(`${nome(s)} · ${posto}º`, { tono: vince ? 'ok' : 'spento' })}</li>`;
}

/** Un tocco su «Curri!»: il cavallo scalpita sempre; al tavolo parte al più un tifo per carta scoperta, con i tocchi fatti
 *  dall'ultimo, e mai a meno di due secondi da quello di prima (le regole ne accettano uno per carta). */
const OGNI_MS = 2000;
export function tifa(st, sel, ora = Date.now()){
  const v = st.view, me = st.me?.seat;
  if (me == null || !inCorsa(v) || v.vince) return null;
  const prima = sel?.tocchi ? sel : { tocchi: 0, mandati: 0, quando: -Infinity }, tocchi = prima.tocchi + 1;
  if (v.tifo?.some(([p]) => p === me) || ora - prima.quando < OGNI_MS) return { sel: { ...prima, tocchi } };
  return { action: { type: 'tifa', tocchi: String(Math.min(9, tocchi - prima.mandati)) }, sel: { tocchi, mandati: tocchi, quando: ora } };
}
