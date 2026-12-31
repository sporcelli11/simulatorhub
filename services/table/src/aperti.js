// I tavoli aperti a tutti (Sergio, 31/12/2026; docs/gaming-hub/stanze-pubbliche.md). Chi apre un tavolo può lasciare
// entrare chi è su Desco in quel momento; se non lo sceglie, il tavolo resta com'è sempre stato: si entra con l'invito.
//
// Al tavolo aperto ci sono persone che non si conoscono, anche minorenni. Per questo non c'è niente da scrivere e niente
// che dica chi è qualcuno: ognuno si chiama come il suo animale («Volpe», «Volpe 2»), il computer si chiama «Computer»,
// si parla solo con le reazioni pronte. Qui le scelte e i conti; i messaggi sono in table.js.
import { ANIMALI, animaleValido } from '../../../packages/giocatore/src/avatar.js';

/** I giochi che si possono aprire a tutti: si giocano a distanza, hanno il computer (che tiene il posto di chi manca),
 *  non si scrive niente, non hanno gettoni e finiscono in fretta. Gli altri, e il perché: stanze-pubbliche.md §3. */
export const GIOCHI_APERTI = Object.freeze(['briscola', 'scopa', 'rubamazzo', 'dama', 'scacchi', 'domino']);
export const siApre = (game) => GIOCHI_APERTI.includes(game);
/** Al tavolo aperto c'è sempre un tempo per la mossa, da quando le persone sono due: nessuno resta ad aspettare. */
export const TEMPO_APERTO = 60;
/** Perché si segnala qualcuno: solo motivi pronti, niente da scrivere. */
export const MOTIVI = Object.freeze(['fermo', 'disturba', 'altro']);
/** Con le segnalazioni di tante persone diverse chi è segnalato lascia il tavolo, anche se il capotavola non fa niente. */
export const SEGNALAZIONI_VIA = 2;
export const NOME_COMPUTER = 'Computer';
/** Chi è stato tolto non rientra: si tengono al più tante impronte, fino a che c'è il tavolo. */
export const TOLTI_MAX = 50;

/** Un animale per chi non ne ha scelto uno: il primo che nessuno ha al tavolo. */
export function animalePer(table, voluto){
  if (animaleValido(voluto)) return voluto;
  const presi = new Set(table.members.map((m) => m.animale));
  return (ANIMALI.find((a) => !presi.has(a.id)) || ANIMALI[0]).id;
}
export const nomeAnimale = (id) => ANIMALI.find((a) => a.id === id)?.nome || 'Ospite';

/** Quante persone possono stare a un gioco. */
export const massimoPosti = (rules) => rules?.players?.max ?? Math.max(...(rules?.players?.allowed || [0]));

/** I computer di cui può prendere il posto chi arriva: in partita quelli seduti. */
export const computerLiberi = (t) => t.members.filter((m) => m.bot && (t.phase !== 'partita' || t.seats.includes(m.id)));
/** Quante persone possono ancora entrare adesso. */
export function postiLiberi(t, games){
  if (!t.aperto || !games?.[t.game]) return 0;
  const computer = computerLiberi(t).length;
  return t.phase === 'partita' || t.mescola ? computer : computer + Math.max(0, massimoPosti(games[t.game].rules) - t.members.length);
}
/** Perché questo tavolo non si può aprire a tutti; null se si può. */
export function nonSiApre(t){
  if (t.sfida) return 'La sfida del giorno si gioca da soli.';
  if (t.solo) return 'A questo tavolo si gioca da soli contro il computer.';
  if (t.lega) return 'Un tavolo che gioca per una lega non si può aprire a tutti.';
  if (!siApre(t.game)) return 'Questo gioco non si può aprire a tutti.';
  return null;
}
/** I soli numeri per la Sala (services/sala): niente nomi. null se il tavolo non è mai stato aperto a tutti. */
export function riassuntoAperto(t, games){
  if (!t.aperto && !t.apertoPrima) return null;
  const c = t.aperto || t.apertoPrima;
  return { ora: !!t.aperto, liberi: postiLiberi(t, games), entrati: c.entrati || 0, subentri: c.subentri || 0, tolti: c.tolti || 0, segnalati: c.segnalati || 0,
    lingua: t.members.find((m) => m.id === t.capo && !m.bot)?.lingua || t.members.find((m) => !m.bot)?.lingua || 'it' };
}
