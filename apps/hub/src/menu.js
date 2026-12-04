// Menu · le schermate fuori dal tavolo (come in un gioco: inizia, scegli il mondo, scegli il gioco, scegli come
// giocare), più «Entra con un codice», «Il tuo mazzo», «Come funziona». Solo HTML: gli eventi sono in main.js.
import { CATALOG, gameInfo } from '../../../games/catalog.js';
import { cardHTML, deckPickerHTML } from './cards.js';
import { ICON } from './icons.js';
import { memo } from './store.js';

/** Stagione delle feste: da dicembre all'Epifania. */
export const festive = (() => { const d = new Date(), m = d.getMonth() + 1, g = d.getDate(); return (m === 12) || (m === 1 && g <= 6); })();

export const WORLDS = [
  { id: 'natale', name: 'Giochi di Natale', icon: 'stella', note: 'Le serate delle feste: tombola, sette e mezzo, cucù, mercante in rete.', has: (g) => g.cats[0] === 'feste' },
  { id: 'classici', name: 'Classici', icon: 'carte', note: 'I giochi di carte di sempre, da giocare tutto l’anno.', has: (g) => g.cats[0] !== 'feste' },
];
const worldOf = (g) => (WORLDS.find((w) => w.has(g)) || WORLDS[1]).id;
const lastWorld = () => memo.get('tavolata.mondo') || (festive ? 'natale' : 'classici');
const head = (title, back = '#/') => `<header class="schermo-testa"><a class="indietro" href="${back}" aria-label="Indietro" data-nav>${ICON.indietro}</a><h1>${title}</h1></header>`;

function tile(g){
  return `<a class="gioco" href="#/gioco/${g.id}" data-game="${g.id}" data-nav>
    <svg class="gioco-seme" viewBox="0 0 48 48" aria-hidden="true"><use href="#seme-${g.seme}"/></svg>
    <span class="gioco-nome">${g.name}</span>
    <span class="gioco-dati">${g.players} · ${g.minutes} min</span>
  </a>`;
}
function menuInizio(){
  return `<div class="schermo inizio">
    <div class="inizio-carte" aria-hidden="true">${['D1', 'C10', 'S3', 'B9'].map((c) => cardHTML(c)).join('')}</div>
    <p class="logo">Tavolata</p>
    <p class="inizio-motto">Il telefono è la tua mano.<br>La TV è il tavolo.</p>
    <nav class="menu" aria-label="Menu principale">
      <a class="menu-voce primaria" href="#/giochi" data-nav>Inizia a giocare</a>
      <a class="menu-voce" href="#/entra" data-nav>Entra con un codice</a>
      <div class="menu-riga"><a class="menu-voce piccola" href="#/mazzo" data-nav>Il tuo mazzo</a><a class="menu-voce piccola" href="#/come" data-nav>Come funziona</a></div>
    </nav>
    <p class="inizio-piede">Nessun denaro, nessun premio: si gioca per il gusto di giocare.</p>
  </div>`;
}
function menuGiochi(world){
  const w = WORLDS.find((x) => x.id === (world || lastWorld())) || WORLDS[0];
  memo.set('tavolata.mondo', w.id);
  const list = CATALOG.filter(w.has);
  const ready = list.filter((g) => g.stato === 'gioca'), soon = list.filter((g) => g.stato !== 'gioca');
  return `<div class="schermo giochi">${head('Scegli il gioco')}
    <nav class="mondi" aria-label="Raccolte di giochi">${WORLDS.map((x) => `<a class="mondo ${x.id === w.id ? 'attivo' : ''}" href="#/giochi/${x.id}" ${x.id === w.id ? 'aria-current="page"' : ''} data-nav>${ICON[x.icon]}<span>${x.name}</span></a>`).join('')}</nav>
    <p class="mondo-nota">${w.note}</p>
    <div class="griglia-giochi">${ready.map(tile).join('')}</div>
    ${soon.length ? `<h2 class="presto-titolo">In arrivo</h2><ul class="presto">${soon.map((g) => `<li>${g.name}</li>`).join('')}</ul>` : ''}
  </div>`;
}
function menuGioco(id){
  const g = gameInfo(id), ready = g.stato === 'gioca';
  return `<div class="schermo scheda-gioco">${head(g.name, `#/giochi/${worldOf(g)}`)}
    <div class="scheda-intro"><svg class="gioco-seme" viewBox="0 0 48 48" aria-hidden="true"><use href="#seme-${g.seme}"/></svg>
      <div><p class="scheda-blurb">${g.blurb}</p><p class="scheda-dati"><span>${g.players} giocatori</span><span>circa ${g.minutes} minuti</span></p></div></div>
    ${ready ? `<h2 class="modi-titolo">Come giocate?</h2><div class="modi">
      <button class="modo primario" type="button" data-act="gioca-tv" data-id="${g.id}">${ICON.tv}<b>Con la TV</b><span>Trasmetti il tavolo sulla TV. Le carte restano sui telefoni.</span></button>
      <button class="modo" type="button" data-act="gioca-insieme" data-id="${g.id}">${ICON.specchio}<b>Solo telefoni</b><span>Senza TV: ognuno vede il tavolo e le sue carte.</span></button>
      ${g.computer ? `<button class="modo" type="button" data-act="gioca-solo" data-id="${g.id}">${ICON.carte}<b>Contro il computer</b><span>Da soli, si comincia subito.</span></button>` : ''}
    </div>` : '<p class="nota">In arrivo: le regole sono già studiate, stiamo costruendo il tavolo.</p>'}
    <p class="errore" role="alert" hidden></p>
  </div>`;
}
function menuEntra(){
  return `<div class="schermo entra">${head('Entra al tavolo')}
    <form class="entra-modulo" data-form="codice">
      <p>Scrivi il codice di cinque lettere che vedi sulla TV, oppure inquadra il QR con la fotocamera.</p>
      <input name="code" inputmode="text" autocomplete="off" autocapitalize="characters" maxlength="5" placeholder="ABCDE" aria-label="Codice del tavolo" required>
      <button class="btn grande" type="submit">Entra</button>
      <p class="errore" role="alert" hidden></p>
    </form>
  </div>`;
}
function menuMazzo(){
  return `<div class="schermo mazzo">${head('Il tuo mazzo')}
    <p class="mondo-nota">Ognuno vede le carte come preferisce, sul proprio schermo. Si cambia quando si vuole, anche durante la partita.</p>
    ${deckPickerHTML()}
  </div>`;
}
function menuCome(){
  return `<div class="schermo come">${head('Come funziona')}
    <ol class="passi">
      <li><b>Scegli il gioco</b><span>Da «Inizia a giocare»: Giochi di Natale o Classici.</span></li>
      <li><b>Trasmetti sulla TV</b><span>Con Chromecast o Google TV la TV diventa il tavolo e le tue carte restano sul telefono. Su iPhone: duplica lo schermo di un altro dispositivo.</span></li>
      <li><b>Gli altri entrano</b><span>Inquadrano il QR sulla TV o scrivono il codice. Niente da installare, nessun account.</span></li>
      <li><b>Si gioca</b><span>Ognuno tocca le sue carte sul telefono. Le carte degli altri non si vedono mai.</span></li>
    </ol>
    <a class="btn grande" href="#/giochi" data-nav>Inizia a giocare</a>
  </div>`;
}

/** Rotta del menu ({ view, world, id }) → { key, html } da disegnare. */
export function menuScreen(r){
  const html = r.view === 'giochi' ? menuGiochi(r.world) : r.view === 'gioco' ? menuGioco(r.id) : r.view === 'entra' ? menuEntra()
    : r.view === 'mazzo' ? menuMazzo() : r.view === 'come' ? menuCome() : menuInizio();
  return { key: r.view === 'entra' ? 'fermo:entra' : `menu:${r.view}:${r.world || r.id || ''}`, html };
}
