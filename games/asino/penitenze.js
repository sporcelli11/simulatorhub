// Asino · le penitenze (opzione «La penitenza», spenta di base). Che chi perde paghi una penitenza è della tradizione; le
// penitenze e il modo di sceglierle sono nostri (docs/gaming-hub/rinnovo/giochi/asino.md, ASI-4).
// Regole per aggiungerne una: la può fare un bambino di sei anni e anche il nonno, restando seduto o in piedi al suo
// posto; niente da bere o da mangiare, niente alcol, nessuno tocca nessuno, nessuno esce dalla stanza, niente che
// prenda in giro una persona. Deve funzionare anche in una chiamata a distanza. Al massimo nove o dieci parole.
// Ogni voce: [chi legge vota: «Che cosa fa Bruno?» → la terza persona, chi la deve fare: il «tu» se è diverso].
const VOCI = {
  verso: ['fa il verso dell’asino tre volte', 'fai il verso dell’asino tre volte'],
  renna: ['fa la renna che ha perso la slitta', 'fai la renna che ha perso la slitta'],
  canzone: ['canta una canzone di Natale'],
  boccachiusa: ['canta una canzone di Natale a bocca chiusa'],
  barzelletta: ['racconta una barzelletta'],
  panettone: ['imita un panettone che cresce nel forno'],
  pupazzo: ['imita un pupazzo di neve che si scioglie'],
  statuina: ['fa la statuina del presepe per 20 secondi', 'fai la statuina del presepe per 20 secondi'],
  befana: ['conta da dieci a zero con la voce della Befana'],
  scioglilingua: ['dice uno scioglilingua tre volte di fila', 'di’ uno scioglilingua tre volte di fila'],
  risata: ['ride tre volte come Babbo Natale', 'ridi tre volte come Babbo Natale'],
  cenone: ['racconta il cenone come una partita di calcio'],
  inaria: ['disegna un regalo nell’aria e gli altri indovinano'],
  bruttoregalo: ['ringrazia per il regalo più brutto del mondo'],
  gentile: ['dice una cosa bella a ogni giocatore', 'di’ una cosa bella a ogni giocatore'],
  presentatore: ['fa gli auguri come un presentatore della TV', 'fai gli auguri come un presentatore della TV'],
  presepe: ['imita tre animali del presepe'],
  poesia: ['recita una poesia di Natale, anche solo un pezzo'],
  albero: ['dice dieci cose che si appendono all’albero', 'di’ dieci cose che si appendono all’albero'],
  stazione: ['annuncia la partenza della slitta come in stazione'],
  robot: ['parla come un robot per un minuto'],
  rallentatore: ['scarta un regalo finto al rallentatore'],
  muto: ['fa ridere qualcuno senza parlare', 'fai ridere qualcuno senza parlare'],
  meteo: ['dice che tempo fa al Polo Nord', 'di’ che tempo fa al Polo Nord'],
};
/** Gli id, nell'ordine dell'elenco: le regole ne propongono tre. */
export const PENITENZE = Object.freeze(Object.keys(VOCI));
/** «fa il verso dell'asino»: la frase per chi vota. '' se la partita salvata ha un id che non c'è più. */
export const penitenzaLui = (id) => VOCI[id]?.[0] || '';
/** «fai il verso dell'asino»: la frase per l'asino. */
export const penitenzaTu = (id) => VOCI[id]?.[1] || VOCI[id]?.[0] || '';
