// Titoli e descrizioni delle pagine del menu: la linguetta del browser (main.js) e le pagine statiche con il loro
// indirizzo (pagine.js alla radice: motori di ricerca, anteprime dei link). Frasi vere, costruite dai dati del catalogo:
// chi cerca «tombola online» o «giochi di Natale in famiglia» legge che cosa trova. Niente elenchi di parole chiave.
import { gameInfo, giochiDi, durataTesto } from '../../../games/catalog.js';

export const TITOLO_HOME = 'Desco · La TV diventa il tavolo da gioco, il telefono il controller';
export const DESCRIZIONE_HOME = 'Tombola, Cucù, Briscola, Scopa e altri giochi di Natale, di carte e da tavolo. Il tavolo è sulla TV e ognuno gioca dal suo telefono, senza installare niente.';
export const TITOLO_GUIDA = 'Guida: come si gioca sulla TV con il telefono · Desco';
export const DESCRIZIONE_GUIDA = 'Come collegare Desco alla TV, invitare gli altri, scegliere un gioco e usare il telefono come controller, un passo alla volta.';
export const TITOLO_NATALE = 'Giochi di Natale da fare in famiglia e con gli amici · Desco';
export const DESCRIZIONE_NATALE = () => `${giochiDi('natale').filter((g) => g.stato === 'gioca').length} giochi delle feste, dalla Tombola al Cavadduzzu siciliano. Ognuno gioca dal suo telefono, il tavolo è sulla TV e si gioca anche a distanza.`;

const massimo = (g) => Math.max(...(String(g.giocatori || '').match(/\d+/g)?.map(Number) || [1]));
/** «Tombola online, in famiglia e con gli amici · Desco» */
export function titoloGioco(g){
  if (g.solo) return `${g.name} online · Desco`;
  if (massimo(g) <= 2) return `${g.name} online, contro un amico o il computer · Desco`;
  return `${g.name} online, in famiglia e con gli amici · Desco`;
}
/** La frase del catalogo, quanti si è e quanto dura, e se si gioca anche da soli. */
export function descrizioneGioco(g){
  if (g.solo) return g.tagline;
  const quanti = /^(da|in) /.test(g.giocatori) ? g.giocatori : `in ${g.giocatori}`;
  return `${g.tagline} Si gioca ${quanti}${g.computer ? ', anche contro il computer' : ''}. Una partita dura ${durataTesto(g, true)}.`;
}
const PAGINE = { gioca: 'Tutti i giochi', 'sulla-tv': 'Gioca sulla TV', come: 'Guida', entra: 'Entra al tavolo', leghe: 'Leghe tra amici', cammino: 'I tuoi progressi', mazzo: 'Il tuo mazzo', accedi: 'Accedi', registrati: 'Registrati', profilo: 'Profilo' };
/** Il titolo della linguetta per una rotta del menu. */
export function titoloRotta(r){
  if (r.view === 'inizio') return TITOLO_HOME;
  if (r.view === 'gioca' && r.f === 'natale') return TITOLO_NATALE;
  const g = r.view === 'gioco' || r.view === 'regole' ? gameInfo(r.id) : null;
  if (g) return r.view === 'regole' ? `Regole: ${g.name} · Desco` : titoloGioco(g);
  return PAGINE[r.view] ? `${PAGINE[r.view]} · Desco` : 'Desco';
}
