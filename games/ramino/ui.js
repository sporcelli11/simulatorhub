// Ramino · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone solo mosse valide.
// Il tavolo è quello della Scala 40 (games/scala-40/ui.js, creaUI): stesse carte, stessi giochi, stessi gesti. Le
// differenze le porta la vista: view.soglia (0 con l'apertura libera: niente «Aperto» e niente «Prepara l’apertura»;
// 50 con l'apertura a 50, e allora «di 50 punti»), view.libere (le carte che si muovono ancora mentre si prepara
// l'apertura), i passi preparati con i loro punti (giochi, attacchi, riprese del jolly) e i giochi in tavola con le
// carte preparate segnate (prova), solo sul telefono di chi prepara. Qui solo ciò che cambia nelle parole:
// - la chiusura in un turno solo si chiama «ramino» («fare ramino»: calare tutte le carte in un turno senza aver calato
//   prima): la scena è «Ramino!» e il tavolo dice «ha fatto ramino», con «punti doppi» se la variante lo vuole;
// - con «Finisce la partita» (`fine` «stop») chi arriva al limite non esce: la frase è «si gioca fino a».
// Regia del tavolo (13 §5): come nella Scala 40, con le chiavi delle scene che cominciano per «ramino-avvio» e «ra».
import { creaUI } from '../scala-40/ui.js';

export default creaUI({
  avvio: 'ramino-avvio',
  segno: 'ra',
  inMano: 'Ramino!',
  chiuso: (s) => (s.inMano ? `ha fatto ramino${s.doppio ? ': punti doppi' : ''}` : 'ha chiuso'),
  limite: (v) => (v.fine === 'stop' ? 'si gioca fino a' : 'si esce a'),
});
