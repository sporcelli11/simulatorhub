// Mazzo sigillato sul telefono (G13, «proposta A»; il procedimento è in packages/engine/src/sigillo.js).
//   - rispondi(): al «Via!» il tavolo manda l'impronta del numero di partenza (st.table.mescola); il telefono la tiene in
//     sessionStorage con un suo numero nuovo (crypto.getRandomValues) e manda il numero al tavolo. Lo rimanda uguale a
//     ogni stato finché il tavolo aspetta (il tavolo tiene il primo).
//   - annota(): durante la partita tiene le carte che passano nella propria mano (games/carte-date.js, manoVista) e
//     l'impronta di ogni vista nuova del proprio posto (improntaVista in sigillo.js), fino alla vista della fine. Un
//     telefono che non era collegato al «Via!» tiene l'impronta che vede in partita, senza numero.
//   - esito() e controllaHTML(): a partita finita il tavolo manda la prova (st.prova); il telefono la controlla con lo
//     stesso motore e il foglio «Controlla la partita» mostra le tre spunte, chi ha aggiunto un numero, le carte date e
//     il numero di partenza.
// Parole (skill scrittura-desco): «seme» al tavolo vuol dire denari, coppe, spade, bastoni; qui non si usa. Il seme
// del motore si chiama «numero di partenza», il contributo del telefono «il tuo numero», l'hash «impronta».
// DA VERIFICARE SU IPHONE: sessionStorage nelle schede private di Safari (senza, il telefono tiene l'impronta in
// memoria finché la pagina resta aperta). crypto.subtle non serve: SHA-256 è in sigillo.js.
import { GAMES } from '../../../games/index.js';
import { controlla, nuovoNumero, improntaVista } from '../../../packages/engine/src/sigillo.js';
import { raccogli, manoVista, mostraCarte } from '../../../games/carte-date.js';
import { gameInfo } from '../../../games/catalog.js';
import { cardHTML, esc } from './cards.js';
import { ICON } from './icons.js';
import { soloVoce } from './dati.js';
import { memo } from './store.js';

const CHIAVE = 'desco.sigillo';
const TIENI = 8;              // impronte tenute (una per partita): le più vecchie se ne vanno
const VISTE_MAX = 3000;       // viste tenute per partita (16 cifre l'una): oltre, il controllo vale su quelle tenute
let memoria = {};             // se sessionStorage non c'è (DA VERIFICARE SU IPHONE)
function leggi(){
  try { const x = JSON.parse(memo.get(CHIAVE) || 'null'); if (x && typeof x === 'object') return x; } catch { /* */ }
  return memoria;
}
function scrivi(x){
  const tenute = Object.entries(x).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, TIENI);
  memoria = Object.fromEntries(tenute);
  memo.set(CHIAVE, JSON.stringify(memoria));   // senza sessionStorage resta in memoria
}

/** Al «Via!»: il proprio numero per l'impronta del tavolo. send: manda un messaggio al tavolo. */
export function rispondi(st, send){
  const imp = st?.table?.mescola?.impronta;
  if (!imp || !st.me) return;
  const x = leggi();
  if (!x[imp]){ x[imp] = { numero: nuovoNumero(), mie: [], viste: [], at: Date.now() }; scrivi(x); }
  send({ t: 'numero', impronta: imp, numero: x[imp].numero });
}

/** Durante la partita (e la sua fine): le carte della propria mano e le viste del proprio posto, per controllarle. */
export function annota(st){
  const imp = st?.table?.impronta;
  const fase = st?.table?.phase;
  if (!imp || (fase !== 'partita' && fase !== 'fine') || st.me?.seat == null || !st.view) return;
  const x = leggi();
  let mio = x[imp], nuove = false;
  // non c'era al «Via!»: l'impronta vista in partita vale lo stesso (il numero di partenza esce solo alla fine)
  if (!mio && fase === 'partita'){ mio = x[imp] = { numero: null, mie: [], viste: [], at: Date.now() }; nuove = true; }
  if (!mio) return;
  for (const c of manoVista(st.table.game, st.view)) if (!mio.mie.includes(c)){ mio.mie.push(c); nuove = true; }
  const viste = (mio.viste ||= []), h = improntaVista(st.view);
  if (viste[viste.length - 1] !== h && viste.length < VISTE_MAX){ viste.push(h); nuove = true; }
  if (nuove) scrivi(x);
}

/** I controlli sul telefono. → { e (controlla() di sigillo.js), racc (carte date) } */
export function esito(st){
  const g = GAMES[st.prova.game];
  const racc = raccogli(st.prova.game, st.prova.seats);
  const e = controlla(g.rules, st.prova, { impronte: leggi(), risultato: st.status?.result, posto: st.me?.seat ?? null }, racc);
  return { e, racc };
}

// ---------- il foglio ----------
const riga = (ok, titolo, testo) => `<li class="controllo${ok ? '' : ' no'}">${ok ? ICON.spunta : ICON.chiudi}<span><b>${titolo}</b> ${testo}</span>${soloVoce(ok ? 'fatto' : 'non torna')}</li>`;
// smazzata o mano, come dice la tradizione di ogni gioco (glossario della skill dei testi)
const MANO = new Set(['burraco', 'scala-40', 'ramino', 'sette-e-mezzo', 'cucu', 'trentuno']);
const NON_MOSTRA = { tombola: 'le cartelle', 'mercante-in-rete': 'le figure', quiz: 'le domande', mimi: 'le parole' };
const faccia = (c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' }).replace(' data-card=', ' data-faccia=');
const fila = (nome, carte) => `<li class="prese-seme"><span class="controllo-chi">${nome}</span><span class="prese-carte">${carte.map(faccia).join('')}</span></li>`;

/** HTML del foglio. st: lo stato a fine partita (con st.prova); x: esito(st). */
export function controllaHTML(st, { e, racc }){
  const nomi = [];
  for (const m of st.table.members) if (m.seat != null) nomi[m.seat] = m.bot ? `${esc(m.name)} (computer)` : esc(m.name);
  const nome = (p) => nomi[p] || `Posto ${p + 1}`;
  const imp = !e.impronta.vista ? 'Su questo telefono manca l’impronta registrata all’inizio della partita.'
    : e.numero.mandato ? `${e.impronta.corta}, la stessa dell’inizio della partita.` : `${e.impronta.corta}, la stessa vista in partita.`;
  // il numero non contato (arrivato tardi, tolto, o il telefono non ha visto il via): il telefono non sa perché. La
  // spunta resta rossa: lasciare fuori dei numeri è l'unico modo del tavolo per scegliere il mazzo.
  const tardi = (st.prova.saltati || []).includes(st.me?.seat);
  const tuo = e.numero.mandato ? (e.numero.ok ? 'Il tuo numero c’è.' : tardi ? 'Il tuo numero è arrivato tardi.' : 'Il tuo numero non c’è.') : 'Il tuo numero non è arrivato in tempo.';
  const carteOk = e.carte.ok && e.numero.ok && (!e.mie || e.mie.ok) && (!e.viste || e.viste.ok);
  const carte = !e.carte.ok ? 'Una mossa non corrisponde al mazzo.' : e.mie && !e.mie.ok ? 'Le carte che hai ricevuto non corrispondono.'
    : e.viste && !e.viste.ok ? 'Le mosse non sono quelle che hai visto.' : `${tuo} Le mosse corrispondono al mazzo.`;
  const righe = [
    riga(e.impronta.ok, 'Impronta', imp),
    riga(carteOk, 'Carte date', carte),
    riga(e.risultato.ok, 'Risultato', e.risultato.ok ? 'Lo stesso del tavolo.' : 'Diverso da quello del tavolo.'),
  ].join('');
  const con = st.prova.numeri.map((x) => nome(x.posto));
  const fuori = st.prova.saltati.map(nome);
  const chi = `<p class="nota">${con.length ? `Hanno aggiunto un numero: ${con.join(', ')}.` : 'Nessun telefono ha aggiunto un numero.'}${fuori.length ? ` Non hanno risposto in tempo: ${fuori.join(', ')}.` : ''} I computer non aggiungono numeri.</p>`;
  const parola = MANO.has(st.prova.game) ? 'Mano' : 'Smazzata';
  const date = mostraCarte(st.prova.game) && racc.date.length ? `<section class="controllo-carte" aria-labelledby="controllo-carte-titolo"><h3 id="controllo-carte-titolo">Le carte date</h3>
    ${racc.date.map((d, i) => `<details class="dettagli"${i ? '' : ' open'}><summary>${parola} ${i + 1}</summary><ul class="prese-semi">
      ${d.posti.map((h, p) => (h.length ? fila(nome(p), h) : '')).join('')}${d.tavola?.length ? fila('In tavola', d.tavola) : ''}${d.briscola?.length ? fila('Briscola', d.briscola) : ''}</ul></details>`).join('')}</section>`
    : `<p class="nota">Qui non si vedono ${NON_MOSTRA[st.prova.game] || 'le carte'} di ${esc(gameInfo(st.prova.game)?.name || '')}, ma il controllo delle mosse funziona lo stesso.</p>`;
  const numero = st.prova.seme.match(/.{8}/g).join(' ');
  return `<ul class="controlli">${righe}</ul>${chi}${date}
    <p class="controllo-numero"><span>Numero di partenza</span><span class="dato-codice">${numero}</span></p>`;
}
