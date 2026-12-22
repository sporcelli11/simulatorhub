// Il copione della voce narrante (22/12/2026): tutte le battute che si possono dire, con il testo da registrare. Le registra
// tools/voce (una voce sola per tutto Desco), il file di ogni battuta è /voce/<stile>/<id>.mp3 e la sua durata è in
// voce-durate.js. Perché registrate e non lette sul momento: la voce del browser suona da robot e su molte TV non c'è; così la
// voce è la stessa ovunque, parte subito e non costa niente a ogni partita. I nomi delle persone quindi non si dicono mai:
// si chiama l'animale che ognuno ha scelto, che sulla TV è la sua pedina.
// regia: come si dice (etichette per il modello, tra parentesi quadre). Personalità: festa (il banditore della tombolata),
// tavolo (l'amico che tiene il conto: poche parole), gara (il conduttore).
// Prove: test/hub/voce.test.mjs. Analisi gioco per gioco: docs/gaming-hub/narratore.md.
import { inLettere, nomeNumero } from './tombola/smorfie.js';
import { FIGURE, esce } from './mercante-in-rete/figure.js';
import { ANIMALI } from '../packages/giocatore/src/avatar.js';

const REGIA = Object.freeze({ festa: '[excited]', tavolo: '[warmly]', gara: '[energetic]' });
const CIFRE = ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove'];
const maiuscola = (t) => t.replace(/^[a-zà-ü]/, (a) => a.toUpperCase());

/** Le cifre di un numero, sempre due: 68 → «Sei, otto!», 7 → «Zero, sette!» (richiesta di Sergio del 22/12/2026). */
export const cifre = (n) => maiuscola([...String(n).padStart(2, '0')].map((c) => CIFRE[c]).join(', '));
/** La chiamata di un numero: il numero intero, poi le cifre. «Sessantotto! Sei, otto!» */
export const chiamataNumero = (n) => `${inLettere(n)}! ${cifre(n)}!`;

/** L'articolo dell'animale: «la volpe», «il gatto», «l'orso». */
const FEMMINE = new Set(['volpe', 'rana', 'pecora', 'mucca', 'tigre', 'scimmia', 'tartaruga', 'ape']);
export const animaleInFrase = (id, nome) => (/^[aeiou]/i.test(nome) ? `l’${nome.toLowerCase()}` : `${FEMMINE.has(id) ? 'la' : 'il'} ${nome.toLowerCase()}`);

const battute = {};
const metti = (id, testo, tono = 'tavolo') => { battute[id] = Object.freeze({ testo, regia: REGIA[tono] }); };

// ---- la Tombola ----
for (let n = 1; n <= 90; n++) metti(`n-${n}`, chiamataNumero(n), 'festa');
for (const smorfia of ['napoletana', 'siciliana']) for (let n = 1; n <= 90; n++){
  const x = nomeNumero(smorfia, {}, n);
  if (x) metti(`s-${smorfia.slice(0, 3)}-${n}`, `${maiuscola(x.it)}!`, 'festa');
}
for (const [id, testo] of Object.entries({
  'tb-inizio': 'Cartelle pronte? Si comincia!', 'tb-ambo': 'Ambo!', 'tb-terno': 'Terno!', 'tb-quaterna': 'Quaterna!', 'tb-cinquina': 'Cinquina!',
  'tb-tombola': 'Tombola!', 'tb-tombolino': 'Tombolino!', 'tb-manca-uno': 'Attenzione: a qualcuno manca un numero solo!',
  'tb-meta': 'Siamo a metà del sacchetto!', 'tb-caffe': 'Pausa caffè!' })) metti(id, testo, 'festa');

// ---- per tutti i giochi ----
for (const { id, nome } of ANIMALI){
  metti(`tocca-${id}`, `${nome}, tocca a te!`);
  metti(`vince-${id}`, `Vince ${animaleInFrase(id, nome)}!`, 'gara');
}
for (const [id, testo] of Object.entries({
  prova: 'Ciao! Questa partita ve la racconto io.', inizio: 'Si comincia!', fine: 'Partita finita!', pari: 'Pari!', 'vince-computer': 'Ha vinto il computer!',
  'ultimo-giro': 'Ultimo giro!', 'mazzo-finito': 'Il mazzo è finito!', 'ultima-mano': 'Ultima mano!', chiusura: 'Chiusura!' })) metti(id, testo);

// ---- le carte ----
for (const [id, testo] of Object.entries({
  scopa: 'Scopa!', settebello: 'Settebello!', 're-bello': 'Re bello!', napola: 'Napola!', 'mazzo-rubato': 'Mazzo rubato!',
  busso: 'Busso!', striscio: 'Striscio!', volo: 'Volo!', napoletana: 'Napoletana!',
  'burraco-pulito': 'Burraco pulito!', 'burraco-sporco': 'Burraco sporco!', 'burraco-semipulito': 'Burraco semipulito!', 'burraco-super': 'Super burraco!', 'burraco-reale': 'Burraco reale!', pozzetto: 'Pozzetto!',
  apertura: 'Apertura!', scacco: 'Scacco!', domino: 'Domino!', 'dama-fatta': 'Dama!' })) metti(id, testo);

// ---- i giochi delle feste ----
for (const [id, testo] of Object.entries({
  cucu: 'Cucù!', cavallo: 'Cavallo!', 'tutti-in-gioco': 'Tutti in gioco!',
  'sette-e-mezzo': 'Sette e mezzo!', 'sette-e-mezzo-reale': 'Sette e mezzo reale!', 'banco-sballa': 'Il banco sballa!',
  trentuno: 'Trentuno!', 'ultimi-due': 'Restano in due!',
  'oca-ponte': 'Il ponte! Si va alla dodici!', 'oca-locanda': 'La locanda! Fermo un turno!', 'oca-pozzo': 'Nel pozzo! Aspetta che ti liberino!', 'oca-prigione': 'In prigione! Aspetta che ti liberino!',
  'oca-labirinto': 'Il labirinto! Si torna alla trentanove!', 'oca-scheletro': 'Lo scheletro! Si ricomincia da capo!', 'oca-oca': 'Oca! Si vola avanti!',
  'cv-partenza': 'Partiti!', 'cv-quasi': 'Manca una stazione al traguardo!', 'cv-vince-D': 'Vince il cavallo di denari!', 'cv-vince-C': 'Vince il cavallo di coppe!', 'cv-vince-S': 'Vince il cavallo di spade!', 'cv-vince-B': 'Vince il cavallo di bastoni!',
  'mr-uno': 'E uno!', 'mr-due': 'E due!', 'mr-tre': 'E tre! Venduto!', 'mr-estrae': 'Si scoprono le carte!' })) metti(id, testo, 'festa');
for (const f of FIGURE) metti(`mr-${f.id}`, `${esce(f.id)}!`, 'festa');

// ---- a tempo e a squadre ----
for (const [id, testo] of Object.entries({
  'risposta-a': 'La risposta giusta è la A!', 'risposta-b': 'La risposta giusta è la B!', 'risposta-c': 'La risposta giusta è la C!', 'risposta-d': 'La risposta giusta è la D!',
  'ultima-domanda': 'Ultima domanda!', spareggio: 'Si va allo spareggio!', stop: 'Stop!', via: 'Via!', 'tempo-scaduto': 'Tempo scaduto!', 'ultimi-secondi': 'Dieci secondi!' })) metti(id, testo, 'gara');
const NOMI_LETTERE = { A: 'A', B: 'Bi', C: 'Ci', D: 'Di', E: 'E', F: 'Effe', G: 'Gi', I: 'I', L: 'Elle', M: 'Emme', N: 'Enne', O: 'O', P: 'Pi', R: 'Erre', S: 'Esse', T: 'Ti', U: 'U', V: 'Vu' };
/** Le lettere di Nomi, cose, città. */
export const LETTERE = Object.freeze(Object.keys(NOMI_LETTERE));
const COME = { A: 'Ancona', B: 'Bari', C: 'Como', D: 'Domodossola', E: 'Empoli', F: 'Firenze', G: 'Genova', I: 'Imola', L: 'Livorno', M: 'Milano', N: 'Napoli', O: 'Otranto', P: 'Palermo', R: 'Roma', S: 'Savona', T: 'Torino', U: 'Udine', V: 'Venezia' };
for (const [l, nome] of Object.entries(NOMI_LETTERE)) metti(`lettera-${l}`, `${nome}, come ${COME[l]}!`, 'gara');

/** id → { testo, regia } */
export const BATTUTE = Object.freeze(battute);
