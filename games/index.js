// Giochi disponibili al motore (regole e, se c'è, computer). L'elenco per il catalogo, con testi e stato, è in
// games/catalog.js: qui stanno solo i giochi che si possono davvero giocare.
import briscola from './briscola/rules.js';
import { chooseMove as briscolaBot } from './briscola/bot.js';
import tombola from './tombola/rules.js';

export const GAMES = Object.freeze({
  briscola: { rules: briscola, bot: briscolaBot },
  tombola: { rules: tombola, bot: null },
});
