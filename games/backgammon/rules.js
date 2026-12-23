// Backgammon · gioco di percorso con due dadi, in due: 24 punte, 15 pedine a testa, sensi opposti.
// Ricerca: docs/gaming-hub/ricerca/internazionali-e-tavolo.md §C5 (stato «VERIFICATO» per le regole di base).
//
// FONTI: l'11/12/2026 ho provato a rileggere https://en.wikipedia.org/wiki/Backgammon e
// https://www.bkgm.com/rules.html: da questo ambiente NESSUNA delle due pagine si apre (indirizzi non raggiungibili), e
// usbgf.org non è stato tentato dopo i due rifiuti. Quindi: REGOLE NON RILETTE SU UNA FONTE in questa sessione. Sono
// scritte a memoria, secondo le regole che quelle pagine riportano, e combaciano con il riassunto della ricerca §C5.
// Chi integra, se può aprire le pagine, rilegga i punti segnati (*) qui sotto.
// CONTROLLO DELL'11/12/2026 CON LA RICERCA SUL WEB (riassunti di bkgm.com/rules.html e della FAQ di bkgm.com, non le
// pagine): confermati i tre punti (*): si usano tutti e due i numeri se si può (tutti e quattro con un doppio); si
// toglie una pedina da una punta più bassa del dado solo se non ce ne sono su punte più alte; gammon se chi perde non
// ha tolto nessuna pedina (vale doppio), backgammon se in più ha una pedina sulla barra o nella casa di chi vince
// (vale triplo). «Con un solo numero giocabile si gioca il più alto»: non comparso nei riassunti, resta a memoria.
// RILETTURA DEL 18/12/2026 (audit, docs/qa/audit-giochi/tavoliere.md): https://www.bkgm.com/rules.html si apre e l'ho
// letta per intero. Confermati tutti i punti (*) e anche l'ultimo: «When only one number can be played, the player must
// play that number. Or if either number can be played but not both, the player must play the larger one»; con un
// doppio «as many numbers as he can»; rientro dalla barra prima di tutto e, se rientra solo una parte, il resto del
// turno si perde; uscita dalla punta più alta solo se sulle più alte non c'è niente. Il motore fa così (prove nel
// rapporto dell'audit: 510 incontri, mosse confrontate a ogni turno con un conto scritto da zero).
//
// REGOLE (a memoria, non rilette)
// - Tavoliere di 24 punte in quattro quadranti da sei; 15 pedine a testa. Disposizione iniziale, vista da ognuno:
//   2 pedine sulla propria punta 24, 5 sulla 13, 3 sulla 8, 5 sulla 6. I due muovono in sensi opposti, ognuno verso
//   la propria casa (le proprie punte 1-6), e poi tolgono le pedine dal tavoliere. Vince chi le toglie tutte per primo.
// - Lancio d'apertura: un dado a testa; chi fa il numero più alto comincia e gioca quei due numeri. Con due numeri
//   uguali si rilancia. Dopo, a turno, ognuno lancia due dadi.
// - Ogni dado è una mossa: una pedina avanza di tanti passi quanti il dado e si ferma solo su una punta aperta (vuota,
//   propria, o con UNA sola pedina avversaria). Una punta con due o più pedine avversarie è chiusa. La stessa pedina
//   può giocare tutti e due i dadi, ma la punta di mezzo deve essere aperta (qui viene da sé: un dado alla volta).
// - Doppio (due numeri uguali): il numero si gioca quattro volte.
// - Pedina sola colpita: va sulla barra. Chi ha pedine sulla barra deve farle rientrare prima di ogni altra mossa;
//   si rientra nella casa avversaria, sulla punta del numero del dado (dado 1 = la propria punta 24), se è aperta.
// - Obbligo dei dadi (*): si devono usare tutti e due i numeri (tutti e quattro con un doppio) se c'è un modo di
//   farlo. Se se ne può giocare uno solo, e ognuno dei due sarebbe giocabile da solo, si gioca il più alto; se è
//   giocabile solo uno dei due, quello. Con un doppio si giocano quanti più numeri si può. Se non si può muovere, il
//   turno si perde.
// - Uscita (*): si tolgono pedine solo quando tutte le 15 sono in casa (una pedina colpita deve prima rientrare e
//   tornare in casa). Un dado toglie una pedina dalla punta di quel numero. Se su quella punta non c'è una pedina si
//   deve muovere una pedina da una punta più alta; se non ce ne sono su punte più alte, si toglie una pedina dalla
//   punta più alta occupata. Non c'è obbligo di togliere se c'è un'altra mossa valida.
// - Fine (*): partita semplice (1 punto) se chi perde ha già tolto almeno una pedina; gammon (2) se non ne ha tolta
//   nessuna; backgammon (3) se non ne ha tolta nessuna e ha ancora una pedina sulla barra o nella casa di chi vince.
//
// DOVE LE FONTI DIVERGONO O TACCIONO (la scelta fatta)
// - Incontro a punti: opzione `punti` (1, 3, 5: nessuna fonte fissa le lunghezze, un incontro si gioca «a un numero
//   stabilito di punti»). Gammon e backgammon valgono 2 e 3 punti, moltiplicati per il dado del raddoppio (USBGF 4.6.2);
//   con `punti` 1 l'incontro è una partita sola e il tipo di vittoria resta solo come notizia. Ogni partita
//   dell'incontro comincia con un nuovo lancio d'apertura.
// - DADO DEL RADDOPPIO (fonti lette il 14/12/2026: regolamento WBGF 2.1, agosto 2023, e la traduzione italiana del CNB;
//   USBGF Tournament Rules 2025 e Ruling Guide 2025-01; https://www.bkgm.com/rules.html e la FAQ del gioco a punti;
//   decisioni in docs/gaming-hub/ricerca/regole-da-fonti-accertate.md §4). Opzione `raddoppio`: «Sì» (predefinito:
//   negli incontri il dado c'è sempre, WBGF «The Crawford rule applies to all matches», bkgm «a standard part of match
//   play») o «No» (variante dichiarata: la voce inglese di Wikipedia chiama il dado «optional»). Con `punti` 1 il dado
//   non serve mai (sarebbe sempre «morto»): non si offre.
//   · Il dado parte al centro, a 1; il primo raddoppio lo può fare chiunque. Si raddoppia solo all'inizio del proprio
//     turno, prima di lanciare (USBGF 4.4.4: lanciati i dadi, niente raddoppio in quel turno); quindi chi comincia non
//     raddoppia prima della sua prima mossa (il lancio d'apertura è già fatto).
//   · Chi riceve il raddoppio accetta (la partita vale il doppio e il dado passa a lui: solo lui potrà raddoppiare la
//     volta dopo) o rifiuta: la partita finisce e chi ha raddoppiato vince il valore di prima, sempre come partita
//     semplice (USBGF: chi rifiuta «salva» sempre il gammon). Nessuno raddoppia due volte di fila. Nessun limite (il dado
//     arriva a 64, i valori oltre si contano lo stesso).
//   · REGOLA DI CRAWFORD (WBGF 4.4(iv), USBGF, bkgm, Wikipedia in italiano): la prima partita dopo che uno dei due è
//     arrivato a un punto dalla fine si gioca senza dado; solo quella. Dopo il dado torna.
//   · DADO MORTO (WBGF (vii), USBGF 4.4.9): non raddoppia chi vincerebbe l'incontro vincendo la partita al valore che ha
//     ora (anche con il dado al centro: dopo la partita di Crawford chi è avanti non raddoppia).
//   · Le regole del gioco «libero» (beaver, raccoon, Jacoby, raddoppi automatici) NON valgono negli incontri (WBGF
//     4.4(viii): «strictly money game concepts only… not permitted in tournament backgammon»): qui non ci sono.
// - Forma del lancio d'apertura: lancia prima il posto 0, poi il posto 1 (un dado a testa; l'ordine non cambia
//   niente). Con il pari si ricomincia dal posto 0. Nessun «raddoppio automatico» con il pari (non c'è il dado).
// - Chi non può muovere lo dice con «passa» (unica mossa valida): così i dadi lanciati si vedono prima che il turno
//   cambi. Chi ha usato tutti i dadi non deve fare niente: il turno passa da solo.
// - Il raddoppio è una mossa di chi è di turno nella fase 'lancio' (`raddoppia`); poi la fase è 'raddoppio' e il turno
//   è di chi deve rispondere (`accetta`, `rifiuta`); dopo «accetta» il turno torna a chi ha raddoppiato, che lancia.
// - Tra una partita e l'altra dell'incontro il tavolo mostra il conto (fase 'riepilogo'); «avanti» (di chiunque dei
//   due) rimette le pedine al via.
// - Per la regia del tavolo (nessuna regola): s.ultimoTurno è la copia del turno appena finito ({ posto, dadi, mosse,
//   passa }), presa in passaIlTurno prima di azzerare dadi e mosse, così telefoni e TV mostrano ancora i dadi spenti e
//   le mosse fino al lancio dopo; s.last.n conta le azioni dall'inizio dell'incontro (una chiave per ogni evento).
//   Nella vista, `bloccato`: chi è di turno ha dadi da giocare ma nessuna mossa valida (deve dire «passa»). Si calcola
//   dal tavoliere e dai dadi, che tutti vedono già: serve a TV e telefoni per dirlo appena i dadi si fermano, non dopo
//   «Passo».
//
// NON REALIZZATO (dichiarato): le partite libere fuori da un incontro, e con loro Jacoby, beaver, raccoon e i raddoppi
// automatici; l'orologio; le varianti (acey-deucey, nackgammon, hypergammon).
//
// NUMERI DELLE PUNTE (unici per tutti e due, nello stato e nella vista): da 1 a 24 DAL PUNTO DI VISTA DEL POSTO 0.
// - Il posto 0 muove in senso DECRESCENTE (24 → 1): la sua casa sono le punte 1-6, rientra dalla barra sulle 19-24
//   (dado d → punta 25 − d), esce «sotto» la 1.
// - Il posto 1 muove in senso CRESCENTE (1 → 24): la sua casa sono le punte 19-24, rientra dalla barra sulle 1-6
//   (dado d → punta d), esce «sopra» la 24.
// - Al via: posto 0 → 24: 2, 13: 5, 8: 3, 6: 5 · posto 1 → 1: 2, 12: 5, 17: 3, 19: 5.
// - s.punte[i] è la punta i + 1: { posto: 0 | 1 | null, n }. s.barra[posto], s.fuori[posto] (pedine tolte).
//
// IL CASO: i dadi di tutto l'incontro si tirano in setup con il `rng` del tavolo e stanno nello stato (s.dadi), mai
// nella vista: la partita si rifà dal numero di partenza e dalle mosse (mazzo sigillato, sigillo.js). Sono DADI_PRONTI
// dadi, scritti in fila in un testo di cifre («3152…»: copiarlo a ogni mossa costa poco; s.i è il prossimo); se
// finissero si riparte dal primo. Nella vista ci sono solo i dadi già lanciati (dadi, resto, last, apertura).
import { RuleError } from '../../packages/engine/src/match.js';

export const PUNTE = 24;
export const PEDINE = 15;
/** Le pedine al via: [punta, quante] per ogni posto, con i numeri comuni delle punte. */
export const VIA = Object.freeze([
  Object.freeze([[24, 2], [13, 5], [8, 3], [6, 5]]),
  Object.freeze([[1, 2], [12, 5], [17, 3], [19, 5]]),
]);
export const TIPI = Object.freeze({ 1: 'semplice', 2: 'gammon', 3: 'backgammon' });
/** La partita chiusa da un raddoppio rifiutato (esito.tipo): vale il dado di prima, come partita semplice. */
export const RIFIUTO = 'rifiuto';
const DADI_PRONTI = 6000;
/** Per quanto telefoni e TV mostrano ancora l'ultima mossa (rules.pausa e ui.frames: stessi numeri). */
export const LANCIO_MS = 900;
export const MOSSA_MS = 500;
/** Dopo un raddoppio o un raddoppio accettato: il tempo di leggerlo prima che il computer risponda o lanci. */
export const RADDOPPIO_MS = 1200;

const altro = (posto) => 1 - posto;
/** Da numero comune a numero «proprio» del posto (quanti passi mancano per uscire) e ritorno: è la stessa formula. */
export const propria = (posto, punta) => (posto === 0 ? punta : 25 - punta);

/**
 * Dove arriva una pedina del `posto` che parte da `da` (punta 1-24 oppure 'barra') con il `dado`: il numero comune
 * della punta d'arrivo, oppure 'fuori' se esce dal tavoliere. È solo geometria: non dice se la mossa è valida
 * (quello lo dice `legal`). Per l'interfaccia.
 */
export function destinazione(posto, da, dado){
  const q = (da === 'barra' ? 25 : propria(posto, da)) - dado;
  return q >= 1 ? propria(posto, q) : 'fuori';
}

// ── Posizione «di lavoro» per cercare le mosse: tutto nei numeri propri di chi muove ──
// a[q] = pedine mie sulla mia punta q (1-24), a[25] = mie sulla barra, a[0] = mie uscite;
// b[q] = pedine avversarie sulla MIA punta q, b[0] = avversarie sulla barra.
function lavoro(s, posto){
  const a = new Array(26).fill(0), b = new Array(26).fill(0);
  for (let i = 0; i < PUNTE; i++){
    const p = s.punte[i];
    if (!p.n) continue;
    (p.posto === posto ? a : b)[propria(posto, i + 1)] = p.n;
  }
  a[25] = s.barra[posto]; a[0] = s.fuori[posto]; b[0] = s.barra[altro(posto)];
  return { a, b };
}
function tutteInCasa(a){
  for (let q = 7; q <= 25; q++) if (a[q]) return false;
  return true;
}
/** La pedina sulla mia punta q (25 = barra) può giocare il dado d? */
function puo(w, q, d){
  const { a, b } = w;
  if (!a[q] || (a[25] && q !== 25)) return false;
  const t = q - d;
  if (t >= 1) return b[t] < 2;
  if (!tutteInCasa(a)) return false;
  if (t === 0) return true;
  for (let x = q + 1; x <= 6; x++) if (a[x]) return false;   // dado più alto: solo dalla punta più alta occupata
  return true;
}
/** Fa la mossa sul posto; restituisce true se ha colpito (serve a disfarla). */
function fai(w, q, d){
  const { a, b } = w, t = q - d;
  a[q]--;
  if (t < 1){ a[0]++; return false; }
  a[t]++;
  if (b[t] === 1){ b[t] = 0; b[0]++; return true; }
  return false;
}
function disfa(w, q, d, colpita){
  const { a, b } = w, t = q - d;
  a[q]++;
  if (t < 1){ a[0]--; return; }
  a[t]--;
  if (colpita){ b[t] = 1; b[0]--; }
}
const senza = (dadi, d) => { const r = dadi.slice(); r.splice(r.indexOf(d), 1); return r; };

/** Quanti dei `dadi` si possono giocare al massimo da questa posizione. */
function massimo(w, dadi){
  if (!dadi.length) return 0;
  let best = 0;
  const visti = [];
  for (const d of dadi){
    if (visti.includes(d)) continue;
    visti.push(d);
    const resto = senza(dadi, d);
    for (let q = 25; q >= 1; q--){
      if (!puo(w, q, d)) continue;
      const c = fai(w, q, d);
      const m = 1 + massimo(w, resto);
      disfa(w, q, d, c);
      if (m > best) best = m;
      if (best === dadi.length) return best;
    }
  }
  return best;
}

/** Le mosse di un dado solo che lasciano possibile il massimo uso dei dadi: [{ q, d }] nei numeri propri. */
function mosseDiLavoro(w, dadi){
  const tot = massimo(w, dadi);
  if (!tot) return [];
  const out = [], visti = [];
  for (const d of dadi){
    if (visti.includes(d)) continue;
    visti.push(d);
    const resto = senza(dadi, d);
    for (let q = 25; q >= 1; q--){
      if (!puo(w, q, d)) continue;
      const c = fai(w, q, d);
      const m = 1 + massimo(w, resto);
      disfa(w, q, d, c);
      if (m === tot) out.push({ q, d });
    }
  }
  // se ne può giocare uno solo dei due: il più alto, se è giocabile
  if (tot === 1 && dadi.length === 2 && dadi[0] !== dadi[1]){
    const alto = Math.max(dadi[0], dadi[1]);
    if (out.some((m) => m.d === alto)) return out.filter((m) => m.d === alto);
  }
  return out;
}

const mossaDa = (posto, { q, d }) => ({ type: 'muovi', da: q === 25 ? 'barra' : propria(posto, q), dado: d });

/** Le mosse «muovi» valide ora per il posto (un dado alla volta), dallo stato o dalla vista (stessi campi). */
export function mosseValide(s, posto){
  if (s.phase !== 'mossa' || s.turn !== posto || !s.resto.length) return [];
  return mosseDiLavoro(lavoro(s, posto), s.resto).map((m) => mossaDa(posto, m));
}

/**
 * Tutti i modi di giocare per intero i dadi rimasti (per il computer), dallo stato o dalla vista del posto di turno.
 * → [{ mosse: [{ type: 'muovi', da, dado }…], punte, barra, fuori, colpite }] : la posizione alla fine di ogni
 * sequenza, con i numeri comuni. Sequenze diverse che portano alla stessa posizione compaiono una volta sola.
 * Ogni sequenza usa il massimo dei dadi e rispetta la regola del dado più alto.
 */
export function sequenze(s, posto){
  if (s.phase !== 'mossa' || s.turn !== posto || !s.resto.length) return [];
  const w = lavoro(s, posto), out = [], viste = new Set();
  const doppio = s.resto.every((d) => d === s.resto[0]) && s.resto.length > 1;
  const giro = (dadi, fatte, colpite) => {
    const mosse = mosseDiLavoro(w, dadi);
    if (!mosse.length){
      const chiave = w.a.join(',') + '|' + w.b.join(',');
      if (viste.has(chiave)) return;
      viste.add(chiave);
      out.push({ mosse: fatte.map((m) => mossaDa(posto, m)), ...daLavoro(w, posto), colpite });
      return;
    }
    for (const m of mosse){
      // con un doppio l'ordine delle mosse non cambia la posizione finale: basta provarle dalla punta più lontana
      if (doppio && fatte.length && m.q > fatte[fatte.length - 1].q) continue;
      const c = fai(w, m.q, m.d);
      fatte.push(m);
      giro(senza(dadi, m.d), fatte, colpite + (c ? 1 : 0));
      fatte.pop();
      disfa(w, m.q, m.d, c);
    }
  };
  giro(s.resto.slice(), [], 0);
  return out.filter((x) => x.mosse.length);
}
function daLavoro(w, posto){
  const punte = Array.from({ length: PUNTE }, () => ({ posto: null, n: 0 }));
  for (let q = 1; q <= 24; q++){
    const i = propria(posto, q) - 1;
    if (w.a[q]) punte[i] = { posto, n: w.a[q] };
    else if (w.b[q]) punte[i] = { posto: altro(posto), n: w.b[q] };
  }
  const barra = [0, 0], fuori = [0, 0];
  barra[posto] = w.a[25]; barra[altro(posto)] = w.b[0]; fuori[posto] = w.a[0];
  return { punte, barra, fuori };
}

/** Il conto dei «pip» di un posto: quanti passi mancano per togliere tutte le pedine (la barra vale 25). */
export function pip(s, posto){
  let t = 25 * s.barra[posto];
  for (let i = 0; i < PUNTE; i++) if (s.punte[i].n && s.punte[i].posto === posto) t += s.punte[i].n * propria(posto, i + 1);
  return t;
}

/** Il tipo di vittoria: 1 semplice, 2 gammon, 3 backgammon. */
export function valoreVittoria(s, vincitore){
  const perde = altro(vincitore);
  if (s.fuori[perde] > 0) return 1;
  if (s.barra[perde] > 0) return 3;
  // la casa di chi vince, nei numeri propri di chi perde, sono le punte 19-24
  for (let i = 0; i < PUNTE; i++){
    const p = s.punte[i];
    if (p.n && p.posto === perde && propria(perde, i + 1) >= 19) return 3;
  }
  return 2;
}

function tavoliereAlVia(){
  const punte = Array.from({ length: PUNTE }, () => ({ posto: null, n: 0 }));
  VIA.forEach((lista, posto) => { for (const [punta, n] of lista) punte[punta - 1] = { posto, n }; });
  return punte;
}
/** C'è il dado del raddoppio in questo incontro? (opzione `raddoppio`, e solo negli incontri a più punti) */
export const conDado = (o) => o.raddoppio !== 'no' && o.punti > 1;
/** Quanto vale il dado ora (1 se non c'è, anche negli stati salvati prima del dado). */
const valoreCubo = (s) => s.cubo?.valore || 1;

/** Il posto può raddoppiare adesso? Fase 'lancio' del suo turno, dado al centro o suo, non nella partita di Crawford e
 *  non se il dado per lui è «morto» (vincerebbe l'incontro anche senza raddoppiare). */
export function puoRaddoppiare(s, posto){
  if (s.phase !== 'lancio' || s.turn !== posto || !conDado(s.options) || s.crawford) return false;
  const c = s.cubo || { valore: 1, di: null };
  if (c.di != null && c.di !== posto) return false;
  return s.punteggio[posto] + c.valore < s.options.punti;
}

function nuovaPartita(s){
  // Crawford: la prima partita dopo che uno dei due è arrivato a un punto dalla fine, una volta sola
  const unoDallaFine = s.punteggio.some((p) => p === s.options.punti - 1);
  s.crawford = conDado(s.options) && unoDallaFine && !s.crawfordFatta;
  if (s.crawford) s.crawfordFatta = true;
  s.cubo = { valore: 1, di: null };
  s.offerta = null;
  s.punte = tavoliereAlVia();
  s.barra = [0, 0]; s.fuori = [0, 0];
  s.phase = 'apertura'; s.turn = 0;
  s.lancio = null; s.resto = []; s.mosse = [];
  s.apertura = { lanci: [null, null], pari: 0 };
  s.esito = null;
  s.ultimoTurno = null;
  s.partita++;
}
const dado = (s) => Number(s.dadi[s.i++ % s.dadi.length]);
/** Il numero della prossima azione (s.last.n): conta le azioni dall'inizio dell'incontro. */
const prossimo = (s) => (s.last?.n || 0) + 1;
/** Il turno passa all'altro; prima si copia il turno appena finito (s.ultimoTurno: solo per mostrarlo, nessuna regola). */
function passaIlTurno(s, posto, passa = false){
  s.ultimoTurno = { posto, dadi: s.lancio ? s.lancio.slice() : [], mosse: s.mosse.map((m) => ({ ...m })), passa };
  s.turn = altro(posto); s.phase = 'lancio'; s.lancio = null; s.resto = []; s.mosse = [];
}

/** Fine di una partita: chi vince prende `valore` punti (tipo × dado; con il rifiuto il dado di prima). base: 1, 2 o 3. */
function chiudiPartita(s, vincitore, valore, tipo, base){
  const cubo = valoreCubo(s);
  s.esito = { vincitore, valore, tipo, base, cubo };
  s.punteggio[vincitore] += valore;
  s.storia.push({ partita: s.partita, vincitore, valore, tipo, cubo });
  s.turn = vincitore;
  s.phase = s.punteggio[vincitore] >= s.options.punti ? 'over' : 'riepilogo';
  if (s.phase === 'over') s.turn = null;
  return s;
}

/** Perché ora non si può raddoppiare, in una frase. */
function perNoRaddoppio(s, posto){
  if (!conDado(s.options)) return 'In questa partita non c’è il dado del raddoppio.';
  if (s.phase !== 'lancio') return 'Si raddoppia solo all’inizio del proprio turno, prima di lanciare.';
  if (s.crawford) return 'Questa è la partita di Crawford: si gioca senza raddoppio.';
  if (s.cubo?.di != null && s.cubo.di !== posto) return 'Il dado del raddoppio è dell’avversario: solo lui può raddoppiare.';
  return 'Vinci l’incontro anche senza raddoppiare: il raddoppio non serve.';
}

export default {
  id: 'backgammon',
  name: 'Backgammon',
  players: { allowed: [2] },
  options: {
    punti: { default: 1, values: [1, 3, 5], advanced: false,
      label: 'A quanti punti?', names: { 1: 'Una partita', 3: 'Ai 3 punti', 5: 'Ai 5 punti' },
      help: 'Una partita vale 1 punto. Ne vale 2 se chi perde non ha tolto pedine (gammon) e 3 se ha ancora una pedina sulla barra o nella casa dell’avversario (backgammon).' },
    raddoppio: { default: 'si', values: ['si', 'no'], advanced: true,
      label: 'Si gioca con il dado del raddoppio?', names: { si: 'Sì (regola più comune)', no: 'No' },
      help: 'Vale nelle partite a 3 e a 5 punti. Prima di lanciare puoi raddoppiare il valore della partita: l’avversario accetta o perde subito. Chi accetta tiene il dado, e solo lui potrà raddoppiare di nuovo. Quando a un giocatore manca un solo punto per vincere, la partita successiva si gioca senza raddoppio.' },
  },

  setup({ options, rng }){
    let dadi = '';
    for (let k = 0; k < DADI_PRONTI; k++) dadi += rng.int(6) + 1;
    const s = { n: 2, options, dadi, i: 0, partita: 0, punteggio: [0, 0], storia: [], last: null, crawfordFatta: false };
    nuovaPartita(s);
    return s;
  },

  legal(s, seat){
    if (seat !== 0 && seat !== 1) return [];
    if (s.phase === 'riepilogo') return [{ type: 'avanti' }];
    if (s.phase === 'over' || s.turn !== seat) return [];
    if (s.phase === 'raddoppio') return [{ type: 'accetta' }, { type: 'rifiuta' }];
    if (s.phase === 'lancio') return puoRaddoppiare(s, seat) ? [{ type: 'lancia' }, { type: 'raddoppia' }] : [{ type: 'lancia' }];
    if (s.phase === 'apertura') return [{ type: 'lancia' }];
    const mosse = mosseValide(s, seat);
    return mosse.length ? mosse : [{ type: 'passa' }];
  },

  apply(state, seat, action){
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    if (seat !== 0 && seat !== 1) throw new RuleError('Questo posto non c’è al tavolo.', 'posto');
    const tipo = action?.type;
    if (state.phase === 'riepilogo'){
      if (tipo !== 'avanti') throw new RuleError('La partita è finita: ora si rimettono a posto le pedine.');
      const s = structuredClone(state);
      const n = prossimo(s);
      nuovaPartita(s);
      s.last = { type: 'avanti', posto: seat, n };
      return s;
    }
    if (state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    const s = structuredClone(state);

    if (s.phase === 'apertura'){
      if (tipo !== 'lancia') throw new RuleError('Si comincia lanciando un dado a testa.');
      const d = dado(s);
      s.apertura.lanci[seat] = d;
      s.last = { type: 'lancia', posto: seat, dadi: [d], apertura: true, n: prossimo(s) };
      if (seat === 0){ s.turn = 1; return s; }
      const [d0, d1] = s.apertura.lanci;
      if (d0 === d1){
        // pari: si rilancia tutti e due
        s.apertura = { lanci: [null, null], pari: s.apertura.pari + 1 };
        s.last.pari = [d0, d1];
        s.turn = 0;
        return s;
      }
      s.turn = d0 > d1 ? 0 : 1;
      s.last.comincia = s.turn;
      s.phase = 'mossa'; s.lancio = [d0, d1]; s.resto = [d0, d1]; s.mosse = [];
      return s;
    }

    if (s.phase === 'raddoppio'){
      const chi = s.offerta;
      if (tipo === 'accetta'){
        s.cubo = { valore: valoreCubo(s) * 2, di: seat };
        s.offerta = null; s.phase = 'lancio'; s.turn = chi;
        s.last = { type: 'accetta', posto: seat, valore: s.cubo.valore, n: prossimo(s) };
        return s;
      }
      if (tipo !== 'rifiuta') throw new RuleError('Accetta il raddoppio o rifiutalo.');
      // chi rifiuta perde la partita al valore di prima, come partita semplice
      const valore = valoreCubo(s);
      s.offerta = null;
      s.last = { type: 'rifiuta', posto: seat, valore, n: prossimo(s) };
      return chiudiPartita(s, chi, valore, RIFIUTO, 1);
    }

    if (s.phase === 'lancio' && tipo === 'raddoppia'){
      if (!puoRaddoppiare(s, seat)) throw new RuleError(perNoRaddoppio(s, seat));
      s.offerta = seat; s.phase = 'raddoppio'; s.turn = altro(seat);
      s.last = { type: 'raddoppia', posto: seat, valore: valoreCubo(s) * 2, n: prossimo(s) };
      return s;
    }

    if (s.phase === 'lancio'){
      if (tipo !== 'lancia') throw new RuleError('Prima si lanciano i dadi.');
      const d1 = dado(s), d2 = dado(s);
      s.lancio = [d1, d2];
      s.resto = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
      s.mosse = [];
      s.phase = 'mossa';
      s.last = { type: 'lancia', posto: seat, dadi: [d1, d2], n: prossimo(s) };
      return s;
    }

    // fase 'mossa'
    const valide = mosseValide(s, seat);
    if (tipo === 'passa'){
      if (valide.length) throw new RuleError('Puoi ancora muovere: se possibile, i dadi vanno usati tutti.');
      s.last = { type: 'passa', posto: seat, dadi: s.resto.slice(), n: prossimo(s) };
      passaIlTurno(s, seat, true);
      return s;
    }
    if (tipo !== 'muovi') throw new RuleError('Ora si muove una pedina.');
    const { da, dado: d } = action;
    if (!Number.isInteger(d) || !s.resto.includes(d)) throw new RuleError('Questo dado non è tra quelli da giocare.');
    if (da !== 'barra' && !(Number.isInteger(da) && da >= 1 && da <= PUNTE)) throw new RuleError('Questa punta non c’è.');
    if (!valide.some((m) => m.da === da && m.dado === d)) throw new RuleError(perche(s, seat, da, d));
    const a = destinazione(seat, da, d);
    // toglie la pedina da dove parte
    if (da === 'barra') s.barra[seat]--;
    else { const p = s.punte[da - 1]; p.n--; if (!p.n) p.posto = null; }
    let colpita = false;
    if (a === 'fuori') s.fuori[seat]++;
    else {
      const p = s.punte[a - 1];
      if (p.n && p.posto !== seat){ p.n = 0; s.barra[altro(seat)]++; colpita = true; }
      p.posto = seat; p.n++;
    }
    s.resto = senza(s.resto, d);
    s.last = { type: 'muovi', posto: seat, da, a, dado: d, colpita, n: prossimo(s) };
    s.mosse.push({ da, a, dado: d, colpita });

    if (s.fuori[seat] === PEDINE){
      const tipo = valoreVittoria(s, seat);
      s.resto = [];
      return chiudiPartita(s, seat, tipo * valoreCubo(s), TIPI[tipo], tipo);
    }
    if (!s.resto.length) passaIlTurno(s, seat);
    return s;
  },

  /** Niente è privato: tavoliere, barra, pedine tolte, dadi lanciati. I dadi dei prossimi lanci non escono mai. */
  view(s, seat){
    const v = {
      phase: s.phase, seats: 2, turn: s.turn,
      punte: s.punte.map((p, i) => ({ punta: i + 1, posto: p.posto, n: p.n })),
      barra: s.barra.slice(), fuori: s.fuori.slice(),
      dadi: s.lancio ? s.lancio.slice() : null, resto: s.resto.slice(),
      apertura: { lanci: s.apertura.lanci.slice(), pari: s.apertura.pari },
      mosse: s.mosse.map((m) => ({ ...m })),
      last: s.last ? structuredClone(s.last) : null,
      pip: [pip(s, 0), pip(s, 1)],
      punti: s.options.punti, punteggio: s.punteggio.slice(), partita: s.partita,
      esito: s.esito ? { ...s.esito } : null,
      // il dado del raddoppio (null se non c'è): valore, di chi è (null al centro), chi ha appena raddoppiato; se questa
      // è la partita di Crawford; se chi è di turno può raddoppiare ora
      cubo: conDado(s.options) ? { valore: valoreCubo(s), di: s.cubo?.di ?? null } : null, offerta: s.offerta ?? null,
      crawford: !!s.crawford, puoRaddoppiare: s.turn != null && puoRaddoppiare(s, s.turn),
      storia: s.storia.map((x) => ({ ...x })),
      // il turno appena finito (dadi e mosse), per mostrarlo fino al lancio dopo: una copia, niente di nascosto
      ultimoTurno: s.ultimoTurno ? { posto: s.ultimoTurno.posto, dadi: s.ultimoTurno.dadi.slice(), mosse: s.ultimoTurno.mosse.map((m) => ({ ...m })), passa: s.ultimoTurno.passa } : null,
      // chi è di turno non può muovere con i dadi che restano (l'unica mossa valida è «passa»): pubblico, si vede dal
      // tavoliere e dai dadi
      bloccato: s.phase === 'mossa' && s.turn != null && s.resto.length > 0 && !mosseValide(s, s.turn).length,
    };
    if (seat != null) v.seat = seat;
    return v;
  },

  /** Il computer aspetta che i dadi si vedano e che la pedina arrivi (ui.frames). */
  pausa(s){
    if (s.phase === 'over' || !s.last) return 0;
    if (s.last.type === 'lancia') return LANCIO_MS;
    if (s.last.type === 'muovi' || s.last.type === 'passa') return MOSSA_MS;
    if (s.last.type === 'raddoppia' || s.last.type === 'accetta') return RADDOPPIO_MS;
    return 0;
  },

  /** points: i punti dell'incontro. tipo e valore sono quelli dell'ultima partita (quella che chiude l'incontro). */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.turn };
    const w = s.esito.vincitore;
    return { over: true, turn: null, result: { points: s.punteggio.slice(), winners: [w], draw: false, tipo: s.esito.tipo, valore: s.esito.valore, cubo: s.esito.cubo || 1, partite: s.partita, storia: s.storia.map((x) => ({ ...x })) } };
  },
};

/** Perché una mossa «muovi» non vale, in una frase per chi l'ha fatta. */
function perche(s, posto, da, d){
  const w = lavoro(s, posto), q = da === 'barra' ? 25 : propria(posto, da);
  if (!w.a[q]) return da === 'barra' ? 'Non hai pedine sulla barra.' : 'Su questa punta non c’è una tua pedina.';
  if (w.a[25] && q !== 25) return 'Prima devi far rientrare la pedina che è sulla barra.';
  const t = q - d;
  if (t >= 1 && w.b[t] >= 2) return 'Quella punta è chiusa: ci sono due o più pedine avversarie.';
  if (t < 1 && !tutteInCasa(w.a)) return 'Puoi togliere le pedine solo quando sono tutte in casa.';
  if (t < 0 && !puo(w, q, d)) return 'Con un dado più alto si toglie solo la pedina più lontana.';
  const altri = s.resto.filter((x) => x !== d);
  if (altri.length && massimo(w, s.resto) === 1) return 'Puoi giocare un solo dado: devi usare il più alto.';
  return 'Così non usi tutti i dadi. Se si può, vanno giocati tutti.';
}
