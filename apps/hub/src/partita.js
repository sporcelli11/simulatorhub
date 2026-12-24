// Partita sul telefono · il guscio comune a tutti i giochi, nella pelle «Sul tavolo» (09 §2-§4), dall'alto in basso:
//   barra: «⋯» (tondo da 48, menu-tavolo) · nome del gioco · i tuoi conti come pillole icona + numero (ui.conti, se il
//   gioco ce l'ha). Niente pulsante TV: «Come giocate» si sceglie prima della partita (decisione dell'utente del 04/12);
//   il codice del tavolo sta nel menu «⋯»
//   tavolo: ui.table(st, sel), con le pedine degli altri; almeno il 32% dell'altezza, scorre dentro di sé
//   cassetto (.cassetto), sul panno: striscia sottile solo quando serve (S21: «La TV si è scollegata · Ricollega»), poi
//   ui.hand(st, sel), cioè il momento (.momento: una scritta di stato, nel tuo turno il nastro «Tocca a te»), la mano
//   e la .barra-azioni
//   fine: il risultato sul panno (nastro, righe con i punti), i dettagli chiusi, il piede fisso con due azioni. Il
//   tavolo non c'è più: la partita è finita. In modo TV, con la TV collegata, il telefono mostra solo il tuo risultato
//   in una riga e le azioni: la classifica è sulla TV (S28)
// Il contenuto di tavolo e mano lo disegna games/<id>/ui.js. Solo HTML: i gestori di data-act sono in main.js.
import { arenaDi, idArena } from './arene.js';
import { gameInfo } from '../../../games/catalog.js';
import { ICON } from './icons.js';
import { onAir } from './cast.js';
import { momento, capoChi, GUARDI } from './frasi.js';
import { pedinaHTML, soloVoce } from './dati.js';
import { esc, cardHTML } from './cards.js';
import { PULSANTE_PRESE } from './prese.js';
import { scena, chiaveScena } from './scena.js';
import { postiAperti } from './posti.js';

/** Il modo scelto per il tavolo all'apertura (08 §8.2): 'tv', 'telefoni' o 'computer'; null se non si sa. */
export function modoTavolo(code){
  try { return globalThis.sessionStorage?.getItem(`desco.modo.${code}`) ?? null; } catch { return null; }
}

// S21: tavoli in cui questo telefono ha visto almeno una TV collegata (table.tv > 0). Solo in memoria: dopo un
// ricaricamento la striscia torna quando la TV è stata vista di nuovo (nessun dato inventato).
const tvVista = new Set();
// lo stato in due parole con l'icona della TV (14 §1: uno stato è una parola, mai solo un colore); poi l'azione
const STRISCIA_TV = `<p class="tel-striscia"><span class="tel-striscia-stato">${ICON.tv}<span>TV scollegata</span></span><button class="btn-testo" type="button" data-act="cast">Ricollega</button></p>`;

/**
 * S21 · la striscia «TV scollegata · Ricollega»: solo al capotavola, solo in modo TV, solo se il tavolo è
 * passato da almeno una TV a nessuna. Sparisce quando la TV torna. → html o ''
 */
export function strisciaTV(r, st){
  const n = st?.table?.tv;
  if (typeof n !== 'number') return '';
  if (n > 0){ tvVista.add(r.code); return ''; }
  return tvVista.has(r.code) && st.me?.capo && modoTavolo(r.code) === 'tv' ? STRISCIA_TV : '';
}

/** G14: il tondo delle reazioni rapide, in alto a destra (apre il foglio con facce e frasi pronte). */
export const PULSANTE_REAZIONI = `<button class="tel-menu tel-reazioni" type="button" data-act="reazioni" aria-label="Invia una reazione" aria-haspopup="dialog">${ICON.reazione}</button>`;

/** Pausa e Riprendi per il capotavola, nella barra: i numeri della Tombola escono da soli (table.js, «pausa»). */
const pausaTondo = (fermo) => `<button class="tel-menu tel-pausa${fermo ? ' fermo' : ''}" type="button" data-act="voce-pausa" data-val="${fermo ? 'no' : 'si'}" aria-label="${fermo ? 'Riprendi i numeri' : 'Metti in pausa i numeri'}">${fermo ? ICON.gioca : ICON.pausa}</button>`;

/** Il tondo della TV (richiesta dell'utente del 14/12, dopo la prova con il Chromecast): con la TV collegata, in alto a
 *  destra, apre il foglio «La TV» (menu-tavolo.js, foglioTvHTML): «Torna alla scelta del gioco» per il capotavola,
 *  «Scollega la TV» per il telefono che la trasmette. Si vede solo dove c'è qualcosa da fare. */
export const tondoTv = (r, st) => {
  const air = onAir(r.code), capo = !!st?.me?.capo && st.table.tv > 0 && st.table.phase !== 'salotto';
  return air || capo ? `<button class="tel-menu tel-tv" type="button" data-act="foglio-tv" aria-label="TV collegata: scollega o torna alla scelta del gioco" aria-haspopup="dialog">${ICON.tv}</button>` : '';
};

/** Il pulsante del foglio «Controlla la partita» (mazzo sigillato), sotto il risultato. */
const PULSANTE_CONTROLLA = `<button class="btn chiaro controlla-evidente" type="button" data-act="controlla" aria-label="Controlla la partita">${ICON.lucchetto}Controlla</button>`;

/** Il piede della fine partita: due azioni con l'icona, sempre nello schermo (09 §2.1: icona + una o due parole). */
/**
 * La serata a fine partita (scelta D5): le partite giocate a questo tavolo e le vittorie di ognuno, da chi ne ha di più. Solo dalla
 * seconda partita (con una sola non c'è niente da sommare). → html o ''
 */
export function serataHTML(st){
  const s = st.table.serata;
  if (!s || s.partite < 2 || !s.voci?.length) return '';
  const nome = (id) => st.table.members.find((m) => m.id === id)?.name || '';
  const righe = [...s.voci].filter((v) => nome(v.id)).sort((a, b) => b.n - a.n)
    .map((v) => `<li><span class="fine-serata-nome">${esc(nome(v.id))}</span><b>${v.n}</b></li>`).join('');
  return `<section class="fine-serata" aria-label="La serata: ${s.partite} partite"><h3 class="fine-serata-titolo">${ICON.traguardo}<span>Serata</span><small>${s.partite} partite</small></h3><ol class="fine-serata-lista">${righe}</ol></section>`;
}

export function finePiede(st){
  return st.me?.capo
    ? `<button class="btn ancora-una" type="button" data-act="ancora">${ICON.gioca}Un’altra partita</button><button class="btn chiaro" type="button" data-act="cambia-gioco">${ICON.cambia}Cambia gioco</button>`
    // G14: chi non decide chiede «Ancora una?» al tavolo (la frase pronta sulla TV); le regole sono nel menu «⋯»
    : `${st.table?.reazioni !== false ? `<button class="btn ancora-una" type="button" data-act="reazione" data-r="ancora">${ICON.gioca}Un’altra partita?</button>` : ''}<button class="btn chiaro" type="button" data-act="esci">${ICON.esci}Esci</button>`;
}

/** Sotto il risultato, per chi non è il capotavola: chi decide se si gioca ancora. La corona vuol dire «chi decide»
 *  (icons.js); accanto «Decide», la pedina e il nome del capotavola (la frase intera per il lettore di schermo). Chi
 *  aspetta di sedersi ha la clessidra (una sola idea per icona). */
function decide(st, seduto){
  const c = capoChi(st);
  const chi = c ? `<span aria-hidden="true">Decide</span>${pedinaHTML({ nome: c.nome, colore: c.colore, animale: c.animale })}<span aria-hidden="true">${esc(c.nome)}</span>${soloVoce(`${c.nome} decide se continuare a giocare.`)}` : '<span>Decide il capotavola</span>';
  return `<p class="tel-fine-nota">${seduto ? ICON.corona : ICON.clessidra}${seduto ? chi : '<span>Entrerai alla prossima mano.</span>'}</p>`;
}

/**
 * S28 · il tuo risultato in una riga, dal risultato del gioco (ui.result): il titolo («Avete perso») nel nastro e, se
 * le righe sono due con punti numerici e una è la tua (li.mio), sotto il nastro i punti con la loro icona e la parola
 * («31 a 89 punti»). HTML sicuro (viene da ui.result). → { titolo, punti, figura? } (HTML; punti '' se non ci sono, figura solo se c'è)
 */
export function rigaRisultato(html){
  const titolo = (html.match(/<h2 class="fine-titolo">([\s\S]*?)<\/h2>/)?.[1] ?? '').trim();
  // la figurina animata sopra il titolo (figurine.js, figuraFine), se il gioco ce l'ha
  const figura = html.match(/<p class="fine-figura">[\s\S]*?<\/p>/)?.[0] ?? '';
  if (/\d/.test(titolo.replace(/<[^>]*>/g, ''))) return { titolo, punti: '', ...(figura ? { figura } : {}) };   // il titolo dice già i numeri («Patta: 60 pari», in 3 «Patta: 50 pari»)
  for (const [, lista] of html.matchAll(/<ol class="fine-punti[^"]*">([\s\S]*?)<\/ol>/g)){
    const righe = [...lista.matchAll(/<li(?: class="([^"]*)")?[^>]*>([\s\S]*?)<\/li>/g)].map(([, c = '', x]) => ({
      mio: /\bmio\b/.test(c),
      n: (x.match(/<span class="fine-n">([\s\S]*?)<\/span>/)?.[1] || '').trim(),
      ico: x.match(/<b class="fine-valore">(<svg[\s\S]*?<\/svg>)/)?.[1] || '',
      parola: (x.match(/<span class="fine-parola">([\s\S]*?)<\/span>/)?.[1] || '').trim(),
    }));
    const i = righe.findIndex((x) => x.mio);
    if (i >= 0 && righe.length === 2 && righe.every((x) => /^-?\d+$/.test(x.n))){
      const a = righe[i], b = righe[1 - i];
      return { titolo, ...(figura ? { figura } : {}), punti: `<p class="fine-segna">${a.ico}<b>${a.n}</b> a <b>${b.n}</b>${a.parola ? ` ${a.n !== '1' ? a.parola : (b.parola || a.parola)}` : ''}</p>` };
    }
  }
  return { titolo, punti: '', ...(figura ? { figura } : {}) };
}

/**
 * «Ultima presa» (01-voce-degli-utenti.md §6.1, voci 19 e 28; schemi P12 e P30): un chip sopra la mano che apre le
 * carte dell'ultima presa, solo nei giochi in cui la regola tradizionale permette di guardarla, con la fonte scritta in
 * docs/gaming-hub/ricerca/ (ULTIMA_PRESA: gioco → fonte). Il 06/12/2026 nessuna ricerca lo dice per nessun gioco, e per
 * lo Scopone dice il contrario: il chip non si vede da nessuna parte. I giochi con le prese e che cosa dice la ricerca
 * stanno in SENZA_FONTE; chi trova la fonte la scrive nella ricerca e sposta il gioco in ULTIMA_PRESA.
 */
export const ULTIMA_PRESA = Object.freeze({});
export const SENZA_FONTE = Object.freeze({
  briscola: 'carte-italiane.md, scheda 1: non dice se si può guardare l’ultima presa; la tabella delle famiglie (§0.3) scrive «prese fatte (coperte)»',
  tressette: 'carte-italiane.md, schede 8 e 9: non lo dice (il tavolo del Tressette mostra già l’ultima presa accanto a chi l’ha fatta, games/tressette/ui.js)',
  scopa: 'carte-italiane.md, scheda 19: non lo dice',
  scopone: 'carte-italiane.md, scheda 20: «Le prese già fatte restano coperte (la memoria è il gioco: non offrire lo storico)»',
  rubamazzo: 'carte-italiane.md, scheda 24, e giochi-delle-feste.md §5.8: si vede la carta in cima a ogni mazzetto (è già sul tavolo); dell’ultima presa non dicono',
  'scopa-15': 'regole-da-fonti-accertate.md §6 (Wikipedia, pagat): non lo dicono',
  cirulla: 'regole-da-fonti-accertate.md §7 (pagat, Wikipedia): non lo dicono',
  traversone: 'regole-da-fonti-accertate.md §8: Wikipedia «Durante il gioco è fatto divieto di guardare e contare le prese fatte, proprie e altrui, fatta eccezione per la prima mano»',
});
/** Le carte dell'ultima presa nella vista: la presa intera (Briscola, Tressette: lastTrick) oppure la carta giocata con
 *  le carte prese (Scopa, Scopone, Rubamazzo: last). → [carte] */
export function carteUltimaPresa(v){
  if (v?.lastTrick?.cards?.length) return v.lastTrick.cards.map((t) => t.card);
  if (v?.last?.take?.length) return [v.last.card, ...v.last.take];
  return [];
}
/** Il chip «Ultima presa» (un'azione: apre le carte) per il telefono seduto in partita, oppure ''. ammessi: le prove
 *  passano un elenco finto per vedere il chip. Le carte non hanno data-card: ogni carta compare una volta sola per
 *  disegno (motion.js e gesti.js la riconoscono da lì). */
export function chipUltimaPresa(st, { ammessi = ULTIMA_PRESA } = {}){
  if (!st?.table || !Object.hasOwn(ammessi, st.table.game)) return '';
  const carte = carteUltimaPresa(st.view);
  if (!carte.length) return '';
  const facce = carte.map((c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' }).replace(/ data-card="/, ' data-faccia="')).join('');
  return `<details class="ultima-presa" data-k="ultima-presa"><summary class="chip">${ICON.prese}<span>Ultima presa</span></summary><span class="ultima-presa-carte">${facce}</span></details>`;
}

/** r: rotta { code }, st: vista del giocatore, ui: interfaccia del gioco, sel: scelta in corso. → html
 *  bars: avvisi sopra a tutto (rete, errori); striscia: HTML di una striscia sottile del contesto, sopra il momento
 *  (`.tel-striscia`, vedi partita.css); se non la si passa, è quella della TV scollegata quando serve (S21). */
/**
 * Il nome del gioco nella barra del telefono (dopo ogni disegno, main.js): mai una parola spezzata. Se non sta intero
 * accanto ai conti (telefono stretto con tre conti a due cifre), si toglie alla vista e resta per chi legge con la voce;
 * il gioco si legge anche nel menu del tavolo. Si misura solo quando cambiano nome, conti o larghezza.
 */
let barraVista = '';
export function adattaBarra(radice = document){
  const g = radice.querySelector('.tel-gioco');
  if (!g) return;
  const chiave = `${g.textContent}|${radice.querySelector('.tel-conti')?.textContent || ''}|${innerWidth}`;
  if (chiave === barraVista.split('#')[0]) return g.classList.toggle('non-sta', barraVista.endsWith('#1'));
  g.classList.remove('non-sta');
  const parole = g.textContent.trim().split(/\s+/).length;
  const r = document.createRange();
  r.selectNodeContents(g);
  const righe = new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size;
  const via = g.scrollWidth > g.clientWidth + 1 || righe > Math.min(2, parole);
  g.classList.toggle('non-sta', via);
  barraVista = `${chiave}#${via ? 1 : 0}`;
}

/**
 * Telefono essenziale con la TV (ridondanze, scelta A dell'utente dell'08/12): quando la TV è collegata, nei giochi
 * con le prese il telefono tiene le carte in tavola, il momento («Tocca a te») e la mano; posti e conti degli altri, e
 * i tuoi nella barra, stanno solo sulla TV. Senza TV non cambia niente. Cucù, Sette e mezzo, Burraco, Scala 40 e
 * Mercante restano come sono: lì i posti sono il gioco (le carte da scambiare, i giochi a cui attaccare).
 */
export const ESSENZIALE_CON_TV = Object.freeze(['briscola', 'tressette', 'scopa', 'scopone', 'rubamazzo', 'scopa-15', 'cirulla']);
export function essenziale(st){
  return st?.table?.phase !== 'fine' && st?.me?.seat != null && st.table.tv > 0 && ESSENZIALE_CON_TV.includes(st.table.game);
}

/**
 * Tavolo «tutto in uno schermo» (richiesta dell'utente dell'08/12/2026, Burraco 2 contro 2 che scorreva): sul telefono
 * in verticale il tavolo e la mano stanno in uno schermo, senza scorrere. Lo chiede il gioco con ui.compatto(st) (per
 * esempio solo mentre si gioca, non sul riepilogo della mano); i giochi calati sono colonne misurate da colonne.js.
 * In orizzontale, a fine partita e sulla TV non cambia niente.
 */
export const compatto = (st, ui) => st.table.phase !== 'fine' && !!ui.compatto?.(st);

/** Con il ritmo «calmo», dopo una presa il computer aspetta un tocco (studio «Dove e contro chi», P2). */
/** Tempo per mossa (fase 10): la clessidra con i secondi che restano a chi deve giocare. Il numero lo aggiorna
 *  main.js ogni mezzo secondo (data-fine: l'ora di questo schermo a cui scade). voce: false sulla TV, dove sta dentro
 *  la riga del momento (che si legge da sola a ogni cambio). → html o '' */
/** Da quanti secondi prima della fine si vede la clessidra dell'attesa lunga (TABLE_LIMITS.attesaVistaMs). */
export const ATTESA_VISTA_S = 60;
export function tempoMossa(st, { voce = true } = {}){
  const sc = st.table?.scade;
  if (!sc || st.table.phase !== 'partita') return '';
  const fine = (st.ricevuto ?? Date.now()) + sc.restano, s = Math.max(0, Math.ceil((fine - Date.now()) / 1000));
  // l'attesa lunga (3 minuti, table.js): la clessidra compare solo nell'ultimo minuto (main.js la accende)
  const vista = ATTESA_VISTA_S;
  const lunga = sc.lunga ? ` lunga" data-vista="${vista}"${s > vista ? ' hidden' : ''}` : '"';
  return `<span class="tempo-mossa${s <= 10 ? ' poco' : ''}${lunga} data-fine="${fine}" ${voce ? `role="timer" aria-label="${sc.lunga ? 'Secondi prima che giochi il computer' : 'Secondi per la mossa'}"` : 'aria-hidden="true"'}>${ICON.clessidra}<b>${s}</b></span>`;
}
const PULSANTE_CONTINUA = `<p class="tel-continua"><button class="bt chiaro" type="button" data-act="continua">${ICON.gioca}<span>Continua</span></button></p>`;
export function phoneGameHTML(r, st, ui, sel, { bars = '', striscia = strisciaTV(r, st), esito = '', festa = '' } = {}){
  const g = gameInfo(st.table.game);
  const over = st.table.phase === 'fine';
  const air = onAir(r.code);
  const seduto = st.me?.seat != null;
  const ess = essenziale(st);
  // S28: in modo TV, con la TV collegata, la classifica completa è sulla TV; qui il tuo risultato e le azioni
  const corta = over && seduto && modoTavolo(r.code) === 'tv' && st.table.tv > 0;
  const riga = corta ? rigaRisultato(ui.result(st)) : null;
  // le prese in chiaro (backlog #7, prese.js): a fine smazzata o di partita un pulsante apre il foglio con il conto
  // a partita finita, con la prova del mazzo sigillato (G13): «Controlla» apre il foglio dei controlli (controlla.js)
  const controlla = over && seduto && st.prova ? PULSANTE_CONTROLLA : '';
  const prese = ui.prese?.(st) || controlla ? `<p class="tel-prese">${ui.prese?.(st) ? PULSANTE_PRESE : ''}${controlla}</p>` : '';
  // G14, mazzo sigillato in vista: al «Via!» (la prima volta che si vede la partita) l'etichetta «Mazzo sigillato». Senza
  // table.played nella chiave: cresce a partita finita, e l'etichetta tornava sugli ultimi fotogrammi, sopra chi vince. La
  // partita nuova la distingue già spazioScene (scena.js)
  const sigillo = !over && st.table.impronta ? scena({ livello: 2, titolo: 'Mazzo sigillato', icona: 'lucchetto', chiave: chiaveScena('sigillo', r.code) }) : '';
  const fine = corta ? `<section class="tel-fine corta" aria-label="Fine della partita">
      <div class="tel-fine-corpo fine">${striscia}${riga.figura || ''}<h2 class="fine-titolo">${riga.titolo}</h2>${riga.punti}${esito}${festa}${prese}</div>
      <div class="tel-fine-piede">${finePiede(st)}</div>
    </section>` : over ? `<section class="tel-fine" aria-label="Fine della partita">
      <div class="tel-fine-corpo fine">${striscia}${ui.result(st)}${esito}${festa}${prese}${serataHTML(st)}${st.me?.capo ? '' : decide(st, seduto)}</div>
      <div class="tel-fine-piede">${finePiede(st)}</div>
    </section>` : '';
  // l'arena dei giochi di Natale (arene.js): sul telefono solo la striscia in alto, sul computer intera (arene.css)
  const ar = arenaDi(ui, st), idA = idArena(ar);
  return `<div class="tel gioco-${st.table.game}${air ? ' con-tv' : ''}${over ? ' alla-fine' : ''}${corta ? ' fine-corta' : ''}${ess ? ' essenziale' : ''}${compatto(st, ui) ? ' compatto' : ''}${postiAperti() ? ' posti-aperti' : ''}${idA ? ` con-arena con-arena-${idA}` : ''}">${ar}${bars}
    <header class="tel-barra">
      <button class="tel-menu" type="button" data-act="menu-tavolo" aria-label="Menu del tavolo ${r.code}" aria-haspopup="dialog">${ICON.altro}</button>
      <span class="tel-gioco${g.name.length > 12 ? ' lungo' : ''}">${g.name}</span>${!over && seduto && !ess && ui.conti ? `<span class="tel-conti">${ui.conti(st)}</span>` : ''}${st.me && st.table.reazioni !== false && (st.table.members || []).filter((m) => !m.bot).length > 1 ? PULSANTE_REAZIONI : ''}${!over && st.me?.capo && st.table.passo ? pausaTondo(st.table.fermo) : ''}${tondoTv(r, st)}
    </header>
    <section class="tel-tavolo" aria-label="Il tavolo">${sigillo}${ui.table(st, seduto ? sel : null)}</section>${over || !tempoMossa(st) ? '' : `<div class="tempo-riga">${tempoMossa(st)}</div>`}
    ${over ? fine : seduto ? `<section class="tel-mano cassetto" aria-label="Le tue carte">${striscia}${st.table.fermo ? `<p class="tel-fermo" role="status">${ICON.pausa}<span>I numeri sono in pausa</span></p>` : ''}${chipUltimaPresa(st)}${st.table.aspetta ? PULSANTE_CONTINUA : ''}${ui.hand(st, sel)}</section>`
      : `<section class="tel-mano cassetto" aria-label="La partita">${striscia}${momento(GUARDI)}<div class="barra-azioni">${prese ? PULSANTE_PRESE : ''}</div></section>`}
  </div>`;
}
