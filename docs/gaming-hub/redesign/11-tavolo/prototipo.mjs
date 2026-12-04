// Genera prototipo.html: disegno statico del «tavolo leggibile» (doc 11) con le carte vere di Tavolata.
// Uso: node prototipo.mjs <cartella-repo> <cartella-tavolo>
// Legge dal repository (senza toccarlo): cards.js (carte vere), tokens.css, cards.css; i caratteri da node_modules;
// le schermate di oggi da <tavolo>/oggi-jpg/. Scrive <tavolo>/prototipo.html.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const [repo, dir] = process.argv.slice(2);
const src = (p) => join(repo, 'apps/hub/src', p);
const { cardHTML, backHTML, cardSymbolsSVG } = await import(pathToFileURL(src('cards.js')).href);
const tokens = readFileSync(src('tokens.css'), 'utf8');
const cardsCss = readFileSync(src('cards.css'), 'utf8');
const NM = '/home/user/simulatorhub/node_modules';
const b64 = (p) => readFileSync(p).toString('base64');
const lilita = b64(join(NM, '@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2'));
const atkinson = b64(join(NM, '@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2'));
const img = (f) => `data:image/jpeg;base64,${b64(join(dir, 'oggi-jpg', f))}`;

// ---------- icone (tratto 2,2 come 09 §5) ----------
const P = {
  dots: '<circle cx="5.5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor"/>',
  stella: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z" fill="currentColor"/>',
  broom: '<path d="M19.5 3 12.8 11.2"/><path d="M10.2 9.4c2.3-.3 4.5 1.3 4.9 3.6L9.6 21c-2.8-.9-5.7-3.4-6.6-6.3z"/><path d="m6.5 17.8 2.7-3.3M5 15.7l2.6-2.9"/>',
  pila: '<rect x="2.5" y="10" width="19" height="10.5" rx="2"/><path d="M4.5 6.8h15M6.5 3.6h11"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  seme: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.1 4.1 0 0 1 12 7.3a4.1 4.1 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
  valore: '<path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M14 5h6M14 12h4.5M14 19h3"/>',
  pozzetto: '<rect x="5" y="3.5" width="14" height="17" rx="2.5" stroke-dasharray="3 2.6"/>',
  cards: '<rect x="3" y="5" width="11" height="16" rx="2"/><path d="M10 3.5 18.5 3a2 2 0 0 1 2 1.9l.5 13.5a2 2 0 0 1-1.9 2l-1.6.1"/>',
};
const symbols = Object.entries(P).map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</symbol>`).join('');
const ico = (k, cls = '') => `<svg class="ico ${cls}" aria-hidden="true"><use href="#i-${k}"/></svg>`;

// ---------- pezzi del tavolo ----------
const nap = (id, cw, extra = '') => cardHTML(id, { deck: 'napoletano', extra, attrs: `style="--cw:${cw}px"` });
const fr = (id, cw, extra = '') => cardHTML(id, { extra, attrs: `style="--cw:${cw}px"` });
const dorso = (cw, deck = 'napoletano', extra = '') => `<span class="w" style="--cw:${cw}px">${backHTML({ deck, extra })}</span>`;
const pedina = (ini, g, cls = '') => `<span class="pedina g${g} ${cls}" aria-hidden="true">${ini}</span>`;
const squadra = (c) => (c ? `<i class="squadra ${c}" aria-label="coppia ${c === 'a' ? 'oro' : 'azzurra'}"></i>` : '');
const dorsi = (n) => `<span class="conto" aria-label="${n} carte in mano"><span class="dorsi"><i></i><i></i><i></i></span><b>${n}</b></span>`;
const pila = (n) => `<span class="conto" aria-label="${n} carte prese"><span class="pila-carte"><i></i><i></i></span><b>${n}</b></span>`;
const scope = (n) => `<span class="conto" aria-label="${n} scope">${ico('broom')}<b>${n}</b></span>`;

/** Il posto: sempre lo stesso disegno (doc 11 §4.3). */
function posto({ dove, ini, g, nome, coppia, conti = '', turno = false }){
  return `<div class="posto p-${dove}${turno ? ' turno' : ''}" data-zona="posto">
    ${pedina(ini, g)}
    <div class="posto-testo"><span class="targhetta">${squadra(coppia)}<span class="nome">${nome}</span></span>
    ${conti ? `<span class="conti">${conti}</span>` : ''}</div></div>`;
}

/** Le caselle fisse del centro: carte nelle prime, le altre vuote. */
function caselle(carte, n, cw, fn){
  let h = '';
  for (let i = 0; i < n; i++){
    const c = carte[i];
    h += `<span class="casella${c ? '' : ' vuota'}">${c ? fn(c) : ''}</span>`;
  }
  return `<div class="caselle" style="--cw:${cw}px">${h}</div>`;
}

// ---------- SCOPA a 4: Anna (io, coppia oro) · Bruno a destra (prossimo) · Carla di fronte · Dario a sinistra ----------
const SC_TAVOLA = ['D8', 'C9', 'C7', 'C6', 'B1', 'B3', 'D2'];
const ultimaDi = (ini, g) => `<span class="chi-ha-posato">${pedina(ini, g, 'mini')}</span>`;

function scopaTel(){
  const cw = 62;
  const carte = caselle(SC_TAVOLA, 10, cw, (c) => c === 'D2'
    ? `${nap(c, cw, 'ultima')}${ultimaDi('D', 4)}` : nap(c, cw));
  return `<div class="tel" data-gioco="scopa">
  <div class="barra" data-zona="stato">
    <span class="tondo48" aria-label="Menu">${ico('dots')}</span><b class="gioco">Scopa</b>
    <span class="punteggio" aria-label="Punti della partita: coppia oro 4, coppia azzurra 6">${ico('stella')}${squadra('a')}<b>4</b>${squadra('b')}<b>6</b></span>
  </div>
  <div class="tappeto t-prese" data-zona="tappeto">
    ${posto({ dove: 'sx', ini: 'D', g: 4, nome: 'Dario', coppia: 'b', conti: dorsi(3) })}
    ${posto({ dove: 'alto', ini: 'C', g: 3, nome: 'Carla', coppia: 'a', conti: dorsi(3) })}
    ${posto({ dove: 'dx', ini: 'B', g: 2, nome: 'Bruno', coppia: 'b', conti: dorsi(3) + pila(4) })}
    <div class="centro" data-zona="centro">${carte}</div>
    <div class="dock" data-zona="dock"><span class="mazzo">${dorso(40, 'napoletano', 'mazzo-fermo')}<b class="numero">12</b></span></div>
    ${posto({ dove: 'io', ini: 'A', g: 1, nome: 'Anna', coppia: 'a', conti: pila(9) + scope(1), turno: true })}
  </div>
  <div class="cassetto" data-zona="mano">
    <span class="nastro">Tocca a te</span>
    <div class="mano" style="--cw:96px">${nap('B9', 96)}${nap('S3', 96)}</div>
  </div>
</div>`;
}

function scopaTv(){
  const cw = 144;
  const carte = caselle(SC_TAVOLA, 12, cw, (c) => c === 'D2'
    ? `${nap(c, cw, 'ultima')}${ultimaDi('D', 4)}` : nap(c, cw));
  return `<div class="tv" data-gioco="scopa">
  <div class="tv-barra" data-zona="stato"><b class="logo">${ico('cards')}Tavolata</b><b class="gioco">Scopa</b>
    <span class="destra"><span class="codice">Tavolo DMWXV</span><span class="punteggio">${ico('stella')}${squadra('a')}<b>4</b>${squadra('b')}<b>6</b></span></span></div>
  <div class="tappeto t-prese" data-zona="tappeto">
    ${posto({ dove: 'alto', ini: 'C', g: 3, nome: 'Carla', coppia: 'a', conti: dorsi(3) })}
    ${posto({ dove: 'sx', ini: 'D', g: 4, nome: 'Dario', coppia: 'b', conti: dorsi(3) })}
    ${posto({ dove: 'dx', ini: 'B', g: 2, nome: 'Bruno', coppia: 'b', conti: dorsi(3) + pila(4) })}
    <div class="centro" data-zona="centro">${carte}</div>
    <div class="dock" data-zona="dock"><span class="mazzo">${dorso(80)}<b class="numero">12</b></span></div>
    ${posto({ dove: 'io', ini: 'A', g: 1, nome: 'Anna', coppia: 'a', conti: dorsi(2) + pila(9) + scope(1), turno: true })}
  </div>
  <div class="tv-stato" data-zona="stato"><span>Tocca ad Anna</span></div>
</div>`;
}

// ---------- BURRACO a 4 (orario: il prossimo è a sinistra) · Anna e Carla coppia oro, Bruno e Dario coppia azzurra ----------
const BU_LORO = [['F7', 'F8', 'F2', 'F10', 'F11']];
const BU_SCARTI = ['F7', 'H11', 'P5'];
const BU_MANO = ['H3', 'H6', 'H9', 'Q4', 'Q8', 'Q12', 'P1', 'P1', 'P13', 'H2', 'J1'];

function meta({ coppia, pedine, combinazioni, cw, passo, nuova, pozzetto }){
  const col = (carte) => `<div class="combinazione" style="--cw:${cw}px;--passo:${passo}px;--n:${carte.length}" aria-label="combinazione">${carte.map((c, i) => `<span style="--i:${i}">${fr(c, cw)}</span>`).join('')}</div>`;
  return `<div class="meta m-${coppia}" data-zona="combinazioni">
    <div class="meta-testa">${squadra(coppia)}${pedine.map(([i, g]) => pedina(i, g, 'mini')).join('')}
      <span class="pozzetto${pozzetto ? ' preso' : ''}" aria-label="${pozzetto ? 'pozzetto preso' : 'pozzetto da prendere'}">${ico('pozzetto')}</span></div>
    <div class="combinazioni">${combinazioni.map(col).join('')}${nuova ? `<span class="nuova" style="--cw:${cw}px" aria-label="nuova combinazione">${ico('plus')}</span>` : ''}</div>
  </div>`;
}
function scarti(cw, passo){
  return `<span class="scarti" style="--cw:${cw}px;--passo:${passo}px">${BU_SCARTI.map((c, i) => `<span style="--i:${i}">${fr(c, cw, i === BU_SCARTI.length - 1 ? 'ultima' : '')}</span>`).join('')}
    ${ultimaDi('D', 4)}<b class="numero">3</b></span>`;
}

function burracoTel(){
  return `<div class="tel" data-gioco="burraco">
  <div class="barra" data-zona="stato">
    <span class="tondo48" aria-label="Menu">${ico('dots')}</span><b class="gioco">Burraco</b>
    <span class="punteggio">${ico('stella')}${squadra('a')}<b>620</b>${squadra('b')}<b>470</b></span>
  </div>
  <div class="tappeto t-combinazioni" data-zona="tappeto">
    ${posto({ dove: 'sx', ini: 'B', g: 2, nome: 'Bruno', coppia: 'b', conti: dorsi(12) })}
    ${posto({ dove: 'alto', ini: 'C', g: 3, nome: 'Carla', coppia: 'a', conti: dorsi(11) })}
    ${posto({ dove: 'dx', ini: 'D', g: 4, nome: 'Dario', coppia: 'b', conti: dorsi(8) })}
    ${meta({ coppia: 'b', pedine: [['B', 2], ['D', 4]], combinazioni: BU_LORO, cw: 44, passo: 14, pozzetto: false })}
    ${meta({ coppia: 'a', pedine: [['A', 1], ['C', 3]], combinazioni: [], cw: 44, passo: 14, nuova: true, pozzetto: false })}
    <div class="dock sorgente" data-zona="dock"><span class="mazzo">${dorso(56, 'fr52')}<b class="numero">36</b></span>${scarti(56, 10)}</div>
    ${posto({ dove: 'io', ini: 'A', g: 1, nome: 'Anna', coppia: 'a', turno: true })}
  </div>
  <div class="cassetto" data-zona="mano">
    <div class="riga-nastro"><span class="nastro">Tocca a te</span>
      <span class="ordina"><span class="tondo40 attivo" aria-label="Ordina per seme">${ico('seme')}</span><span class="tondo40" aria-label="Ordina per valore">${ico('valore')}</span></span></div>
    <div class="mano due-file" style="--cw:64px">
      <div class="fila">${BU_MANO.slice(0, 6).map((c) => fr(c, 64)).join('')}</div>
      <div class="fila">${BU_MANO.slice(6).map((c) => fr(c, 64)).join('')}</div>
    </div>
  </div>
</div>`;
}

function burracoTv(){
  return `<div class="tv" data-gioco="burraco">
  <div class="tv-barra" data-zona="stato"><b class="logo">${ico('cards')}Tavolata</b><b class="gioco">Burraco</b>
    <span class="destra"><span class="codice">Tavolo ESTAM</span><span class="punteggio">${ico('stella')}${squadra('a')}<b>620</b>${squadra('b')}<b>470</b></span></span></div>
  <div class="tappeto t-combinazioni" data-zona="tappeto">
    ${posto({ dove: 'alto', ini: 'C', g: 3, nome: 'Carla', coppia: 'a', conti: dorsi(11) })}
    ${posto({ dove: 'sx', ini: 'B', g: 2, nome: 'Bruno', coppia: 'b', conti: dorsi(12) })}
    ${posto({ dove: 'dx', ini: 'D', g: 4, nome: 'Dario', coppia: 'b', conti: dorsi(8) })}
    ${meta({ coppia: 'b', pedine: [['B', 2], ['D', 4]], combinazioni: BU_LORO, cw: 72, passo: 22, pozzetto: false })}
    ${meta({ coppia: 'a', pedine: [['A', 1], ['C', 3]], combinazioni: [], cw: 72, passo: 22, nuova: true, pozzetto: false })}
    <div class="dock sorgente" data-zona="dock"><span class="mazzo">${dorso(80, 'fr52')}<b class="numero">36</b></span>${scarti(80, 28)}</div>
    ${posto({ dove: 'io', ini: 'A', g: 1, nome: 'Anna', coppia: 'a', conti: dorsi(11), turno: true })}
  </div>
  <div class="tv-stato" data-zona="stato"><span>Tocca ad Anna</span></div>
</div>`;
}

// ---------- pagina ----------
const tvBox = (html) => `<div class="tv-scala">${html}</div>`;
const fig = (cls, titolo, body) => `<figure class="${cls}"><figcaption>${titolo}</figcaption>${body}</figure>`;
const oggiTel = (f, alt) => fig('oggi', '<b>Oggi</b> · schermata vera, 390×844', `<img class="img-tel" src="${img(f)}" alt="${alt}">`);
const oggiTv = (f, alt) => fig('oggi', '<b>Oggi</b> · schermata vera, TV 1920×1080', `<img class="img-tv" src="${img(f)}" alt="${alt}">`);
const nuovoTel = (html) => fig('nuovo', '<b>Proposta</b> · <span class="disegno-tag">disegno</span> 390×844', `<div class="cornice-tel">${html}</div>`);
const nuovoTv = (html) => fig('nuovo', '<b>Proposta</b> · <span class="disegno-tag">disegno</span> TV 1920×1080', tvBox(html));
const note = (li) => `<ol class="note">${li.map((x) => `<li>${x}</li>`).join('')}</ol>`;

const css = readFileSync(join(dir, 'script', 'prototipo.css'), 'utf8');

const html = `<!doctype html>
<html lang="it" data-carte-indici="auto">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tavolo leggibile</title>
<style>
@font-face { font-family: 'Lilita One'; font-weight: 400; font-display: block; src: url(data:font/woff2;base64,${lilita}) format('woff2'); }
@font-face { font-family: 'Atkinson Hyperlegible Next Variable'; font-weight: 200 800; font-display: block; src: url(data:font/woff2;base64,${atkinson}) format('woff2'); }
/* tokens.css e cards.css di Tavolata, copiati così come sono */
${tokens}
${cardsCss}
/* stile del disegno */
${css}
</style>
</head>
<body>
${cardSymbolsSVG()}
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${symbols}</defs></svg>
<header class="testa">
  <div class="disegno-banda" role="note"><b>DISEGNO</b> · non è il gioco vero: è una proposta da guardare, ferma, senza gesti né movimento</div>
  <h1>Tavolo leggibile</h1>
  <p class="sotto">Le stesse zone in ogni gioco: tappeto con il bordo, posti attorno con me in basso, carte in caselle, mazzo sempre in basso a sinistra. Carte vere di Tavolata; a sinistra la schermata di oggi, a destra il disegno.</p>
  <button type="button" class="interruttore" id="zone" aria-pressed="false">Mostra le zone</button>
  <ul class="legenda" aria-label="Colori delle zone">
    <li><i class="z-posto"></i>posto</li><li><i class="z-centro"></i>centro</li><li><i class="z-dock"></i>mazzo e scarti</li>
    <li><i class="z-combinazioni"></i>combinazioni</li><li><i class="z-stato"></i>barra e stato</li><li><i class="z-mano"></i>mano</li>
  </ul>
</header>

<main>
<section>
  <h2>Scopa a 4 · telefono</h2>
  <div class="fila-confronto">
    ${oggiTel('partita-v-scopa-4-tel-feste.jpg', 'Scopa a 4 oggi sul telefono')}
    ${nuovoTel(scopaTel())}
    ${note([
      '<b>Tappeto con il bordo</b>: il gioco sta su una superficie, non sul fondo.',
      '<b>Posti in alto, nell’ordine di gioco</b>: Dario a sinistra, Carla di fronte, Bruno a destra (il prossimo). Sul telefono i posti laterali salgono negli angoli e il centro prende tutta la larghezza.',
      '<b>Un solo disegno del posto</b>: pedina, coppia, nome, carte in mano, prese.',
      '<b>Prese della coppia una volta sola</b>: le nostre sul mio posto, le loro su Bruno. Oggi il «4» è ripetuto.',
      '<b>Caselle fisse</b>: le carte non si spostano; la casella vuota resta disegnata. L’ultima carta posata ha l’anello oro e la pedina di chi l’ha posata.',
      '<b>Mazzo sempre in basso a sinistra</b>, con il numero sul dorso; io in basso a destra, con le mie prese (come Dal Negro). Qui il mazzo si guarda soltanto: è piccolo (40 px).',
      '<b>In alto il punteggio della partita</b>; le prese della mano stanno sul mio posto, vicino alla mano.',
      'Carte in tavola 62 px a 390 e 56 a 360, senza coprire i posti. Oggi a 360 sono 56 px ma coprono Carla e il tavolo esce dallo schermo.',
    ])}
  </div>
</section>

<section>
  <h2>Scopa a 4 · TV</h2>
  <div class="fila-confronto tv-fila">
    ${oggiTv('partita-v-scopa-4-tv-feste.jpg', 'Scopa a 4 oggi sulla TV')}
    ${nuovoTv(scopaTv())}
  </div>
  <p class="nota-tv">Tutto dentro l’area sicura della TV (96 px ai lati, 54 sopra e sotto). Posti a metà dei lati, mazzo nello stesso angolo del telefono, una sola riga di stato in basso.</p>
</section>

<section>
  <h2>Burraco · telefono</h2>
  <div class="fila-confronto">
    ${oggiTel('partita-v-burraco-tel-feste.jpg', 'Burraco oggi sul telefono')}
    ${nuovoTel(burracoTel())}
    ${note([
      '<b>Orario</b>: nel Burraco il prossimo è a sinistra (Bruno).',
      '<b>Metà per coppia</b>: in alto le combinazioni di Bruno e Dario, in basso le nostre, con la casella «+» per calare.',
      '<b>Combinazioni a ventaglio</b>, una accanto all’altra: si leggono gli indici e si va a capo.',
      '<b>Pozzetto nella metà della coppia</b>: tratteggiato finché non si prende.',
      '<b>Mazzo e scarti in basso a sinistra</b>, come nella Scopa, ma da 56 px: qui si pesca e si scarta con il dito (B-8). L’ultimo scarto ha la pedina di Dario: niente «Dario ha scartato».',
      'Niente «Tallone», «Pozzetti», «pozzetto da prendere», «burraco da fare», «Pesca», «Prendi gli scarti»: si trascina dal mazzo o dagli scarti alla mano (doc 10).',
    ])}
  </div>
</section>

<section>
  <h2>Burraco · TV</h2>
  <div class="fila-confronto tv-fila">
    ${oggiTv('partita-v-burraco-tv-feste.jpg', 'Burraco oggi sulla TV')}
    ${nuovoTv(burracoTv())}
  </div>
  <p class="nota-tv">Le stesse posizioni della Scopa: Carla in alto, i due avversari ai lati, Anna in basso, mazzo e scarti in basso a sinistra.</p>
</section>

<footer class="piede">
  <p><b>Che cosa non è verificato.</b> È un disegno statico: niente movimento, niente gesti, niente stato di gioco vero. Non provato su telefoni o TV veri; iPhone mai provato. I numeri dei punteggi sono di fantasia.</p>
  <p>Specifica: <code>11-tavolo-leggibile.md</code>. Generato da <code>script/prototipo.mjs</code> con le carte di <code>apps/hub/src/cards.js</code>.</p>
</footer>
</main>
<script>
(function(){
  var b = document.getElementById('zone');
  b.addEventListener('click', function(){
    var on = document.body.classList.toggle('zone');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  if (location.hash === '#zone') b.click();
})();
</script>
</body>
</html>`;

writeFileSync(join(dir, 'prototipo.html'), html);
console.log('scritto', join(dir, 'prototipo.html'), Math.round(html.length / 1024), 'KB');
