// TV · la pagina del tavolo, quella che si trasmette: salotto con QR e codice per entrare, poi il tavolo comune
// (mai le carte di nessuno: la TV riceve solo la vista pubblica), poi la fine. Solo HTML.
import { gameInfo } from '../../../games/catalog.js';
import { ICON } from './icons.js';
import { isReceiver, joinUrl } from './cast.js';
import { seated } from './store.js';
import { qrSvg, memberList } from './salotto.js';

/** r: rotta { code }, st: vista della TV, ui: interfaccia del gioco. → { key, html, moving } */
export function tvScreen(r, st, ui, { bars = '' } = {}){
  const g = gameInfo(st.table.game);
  const mine = !isReceiver && seated(r.code) ? `<a class="tv-mie" href="#/t/${r.code}">${ICON.indietro}Le mie carte</a>` : '';
  if (st.table.phase === 'salotto' || !ui || !st.view){
    return { key: 'tv-salotto', html: `<div class="tv tv-salotto">${bars}
      <div class="tv-invito">
        <p class="marchio">Tavolata</p>
        <h1>Siediti al tavolo</h1>
        <p class="tv-passi">Inquadra il QR con il telefono, oppure apri <b>${location.host}</b> e scrivi</p>
        <p class="tv-codice" aria-label="Codice del tavolo ${r.code.split('').join(' ')}">${r.code}</p>
      </div>
      <div class="tv-qr" role="img" aria-label="Codice QR per entrare al tavolo">${qrSvg(joinUrl(r.code))}</div>
      <div class="tv-seduti"><h2>${st.table.members.length ? 'Al tavolo' : 'Ancora nessuno'}</h2><ul class="membri">${memberList({ ...st, me: null })}</ul>
        <p class="tv-gioco">${g ? `Si gioca a <b>${g.name}</b>. Il capotavola dà il via dal telefono.` : 'Il primo che entra è il capotavola e sceglie il gioco.'}</p></div>
      ${isReceiver ? '' : `<div class="tv-trasmetti"><p>${ICON.specchio}<span><b>Questo schermo è il tavolo.</b> Duplicalo sulla TV: qui non si vedono le carte di nessuno.</span></p>
        <button class="btn chiaro" type="button" data-act="come-tv">Come si fa</button>
        ${document.documentElement.requestFullscreen ? '<button class="btn chiaro" type="button" data-act="pieno">Schermo intero</button>' : ''}${mine}</div>`}
    </div>`, moving: false };
  }
  const over = st.table.phase === 'fine';
  return { key: 'tv-gioco', moving: true, html: `<div class="tv tv-gioco gioco-${st.table.game}">${bars}
    <header class="tv-barra"><span class="marchio">Tavolata</span><span>${g.name}</span><span class="tv-codicino">Tavolo ${r.code}</span></header>
    <main class="tv-tavolo">${ui.table(st)}</main>
    ${over ? `<div class="tv-fine"><div class="fine">${ui.result(st)}<p>Il capotavola può ridare le carte dal telefono.</p></div></div>` : ''}
    ${mine}
  </div>` };
}
