// Desco · sfida del giorno e codice dell'ospite (G14, «Poi»). Funzioni pure, uguali per il tavolo, il server e il telefono.
//
// Sfida del giorno: ogni giorno (ora italiana) un gioco, in due contro il computer «normale», con le regole classiche e
// lo stesso mazzo per tutti. Il numero di partenza del mazzo sigillato (sigillo.js) non è estratto a caso: è
// semeSfida(giorno), dal segreto del server; i telefoni non aggiungono numeri. Così tutti vedono la stessa impronta al
// «Via!» e a fine partita la prova del mazzo mostra lo stesso seme. Conta solo la prima sfida del giorno di un account.
import { sha256 } from '../../engine/src/sigillo.js';

/** I giochi della sfida, a turno un giorno ciascuno: si giocano in due, con il computer. */
export const GIOCHI_SFIDA = Object.freeze(['briscola', 'scopa', 'tressette', 'rubamazzo']);
/** Il livello del computer della sfida. */
export const LIVELLO_SFIDA = 'normale';

const GIORNO = /^\d{4}-\d{2}-\d{2}$/;
export const isGiorno = (g) => typeof g === 'string' && GIORNO.test(g) && !Number.isNaN(Date.parse(`${g}T12:00:00Z`));

/** Il giorno (AAAA-MM-GG) in Italia in quell'istante. */
export function giornoDi(ms = Date.now()){
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/** Il gioco della sfida di un giorno. */
export function giocoSfida(giorno){
  const n = Math.floor(Date.parse(`${giorno}T12:00:00Z`) / 86400_000);
  return GIOCHI_SFIDA[((n % GIOCHI_SFIDA.length) + GIOCHI_SFIDA.length) % GIOCHI_SFIDA.length];
}

/** Il numero di partenza della sfida del giorno (32 cifre esadecimali, come newSeed). Senza segreto (sviluppo) si
 *  ricava dal giorno soltanto: si può calcolare in anticipo, quindi online serve il segreto SFIDA_SEGRETO. */
export const semeSfida = (giorno, segreto = '') => sha256(`desco-sfida-v1:${segreto}:${giorno}`).slice(0, 32);

/** Il codice anonimo dell'ospite per le classifiche: impronta della chiave del telefono con un prefisso suo, diversa
 *  da quella che usano tavolo e leghe (tavolo:<chiave>), così le due non si collegano. */
export const hashOspite = (chiave) => sha256(`desco-ospite-v1:${chiave}`);
