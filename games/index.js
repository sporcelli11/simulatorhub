// Giochi disponibili al motore (regole e, se c'è, computer). L'elenco per il catalogo, con testi e stato, è in
// games/catalog.js: qui stanno solo i giochi che si possono davvero giocare.
import briscola from './briscola/rules.js';
import { chooseMove as briscolaBot } from './briscola/bot.js';
import tombola from './tombola/rules.js';
import { chooseMove as tombolaBot } from './tombola/bot.js';
import scopa from './scopa/rules.js';
import setteEMezzo from './sette-e-mezzo/rules.js';
import { chooseMove as setteEMezzoBot } from './sette-e-mezzo/bot.js';
import mercanteInRete from './mercante-in-rete/rules.js';
import { chooseMove as scopaBot } from './scopa/bot.js';
import scopone from './scopone/rules.js';
import { chooseMove as scoponeBot } from './scopone/bot.js';
import rubamazzo from './rubamazzo/rules.js';
import { chooseMove as rubamazzoBot } from './rubamazzo/bot.js';
import tressette from './tressette/rules.js';
import { chooseMove as tressetteBot } from './tressette/bot.js';
import cavadduzzu from './cavadduzzu/rules.js';
import { chooseMove as cavadduzzuBot } from './cavadduzzu/bot.js';
import cucu from './cucu/rules.js';
import { chooseMove as cucuBot } from './cucu/bot.js';
import scala40 from './scala-40/rules.js';
import { chooseMove as scala40Bot } from './scala-40/bot.js';
import ramino from './ramino/rules.js';
import { chooseMove as raminoBot } from './ramino/bot.js';
import burraco from './burraco/rules.js';
import nomiCoseCitta from './nomi-cose-citta/rules.js';
import { chooseMove as burracoBot } from './burraco/bot.js';
import asino from './asino/rules.js';
import { chooseMove as asinoBot } from './asino/bot.js';
import trentuno from './trentuno/rules.js';
import { chooseMove as trentunoBot } from './trentuno/bot.js';
import oca from './oca/rules.js';
import { chooseMove as ocaBot } from './oca/bot.js';
import quiz from './quiz/rules.js';
import { chooseMove as quizBot } from './quiz/bot.js';
import mimi from './mimi/rules.js';
import solitario from './solitario/rules.js';
import dama from './dama/rules.js';
import { chooseMove as damaBot } from './dama/bot.js';
import scacchi from './scacchi/rules.js';
import { chooseMove as scacchiBot } from './scacchi/bot.js';
import backgammon from './backgammon/rules.js';
import { chooseMove as backgammonBot } from './backgammon/bot.js';
import domino from './domino/rules.js';
import diecimila from './diecimila/rules.js';
import { chooseMove as diecimilaBot } from './diecimila/bot.js';
import { chooseMove as dominoBot } from './domino/bot.js';
import briscolaChiamata from './briscola-chiamata/rules.js';
import { chooseMove as briscolaChiamataBot } from './briscola-chiamata/bot.js';
import scopa15 from './scopa-15/rules.js';
import cirulla from './cirulla/rules.js';
import { chooseMove as cirullaBot } from './cirulla/bot.js';
import traversone from './traversone/rules.js';
import { chooseMove as traversoneBot } from './traversone/bot.js';

export const GAMES = Object.freeze({
  briscola: { rules: briscola, bot: briscolaBot },
  tombola: { rules: tombola, bot: tombolaBot },
  cavadduzzu: { rules: cavadduzzu, bot: cavadduzzuBot },
  scopa: { rules: scopa, bot: scopaBot },
  'sette-e-mezzo': { rules: setteEMezzo, bot: setteEMezzoBot },
  'mercante-in-rete': { rules: mercanteInRete, bot: null },
  scopone: { rules: scopone, bot: scoponeBot },
  rubamazzo: { rules: rubamazzo, bot: rubamazzoBot },
  tressette: { rules: tressette, bot: tressetteBot },
  cucu: { rules: cucu, bot: cucuBot },
  'scala-40': { rules: scala40, bot: scala40Bot },
  ramino: { rules: ramino, bot: raminoBot },
  burraco: { rules: burraco, bot: burracoBot },
  asino: { rules: asino, bot: asinoBot },
  trentuno: { rules: trentuno, bot: trentunoBot },
  oca: { rules: oca, bot: ocaBot },
  quiz: { rules: quiz, bot: quizBot },
  'nomi-cose-citta': { rules: nomiCoseCitta, bot: null },
  mimi: { rules: mimi, bot: null },
  solitario: { rules: solitario, bot: null },
  dama: { rules: dama, bot: damaBot },
  scacchi: { rules: scacchi, bot: scacchiBot },
  backgammon: { rules: backgammon, bot: backgammonBot },
  domino: { rules: domino, bot: dominoBot },
  diecimila: { rules: diecimila, bot: diecimilaBot },
  'briscola-chiamata': { rules: briscolaChiamata, bot: briscolaChiamataBot },
  // la Scopa a 15 usa il computer della Scopa: valoriScopa legge view.rules.presa
  'scopa-15': { rules: scopa15, bot: scopaBot },
  cirulla: { rules: cirulla, bot: cirullaBot },
  traversone: { rules: traversone, bot: traversoneBot },
});
