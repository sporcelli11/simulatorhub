// Giochi disponibili al motore (regole e, se c'è, computer). L'elenco per il catalogo, con testi e stato, è in
// games/catalog.js: qui stanno solo i giochi che si possono davvero giocare.
import briscola from './briscola/rules.js';
import { chooseMove as briscolaBot } from './briscola/bot.js';
import tombola from './tombola/rules.js';
import scopa from './scopa/rules.js';
import setteEMezzo from './sette-e-mezzo/rules.js';
import { chooseMove as setteEMezzoBot } from './sette-e-mezzo/bot.js';
import mercanteInRete from './mercante-in-rete/rules.js';
import { chooseMove as scopaBot } from './scopa/bot.js';

export const GAMES = Object.freeze({
  briscola: { rules: briscola, bot: briscolaBot },
  tombola: { rules: tombola, bot: null },
  scopa: { rules: scopa, bot: scopaBot },
  'sette-e-mezzo': { rules: setteEMezzo, bot: setteEMezzoBot },
  'mercante-in-rete': { rules: mercanteInRete, bot: null },
});
