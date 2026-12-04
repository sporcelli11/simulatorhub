// TV in attesa · la pagina del tavolo prima della partita: QR e codice per entrare, chi è seduto, il gioco scelto, e
// sul computer che fa da tavolo le istruzioni per duplicarlo sulla TV. Solo HTML. La chiama tvScreen (tv.js).
import { gameInfo } from '../../../games/catalog.js';
import { ICON } from './icons.js';
import { isReceiver, joinUrl } from './cast.js';
import { seated } from './store.js';
import { qrSvg, memberList } from './salotto.js';

/** «Le mie carte»: dal computer che fa da tavolo torna al proprio telefono (mai sul ricevitore della TV). */
export const mineLink = (code) => (!isReceiver && seated(code) ? `<a class="tv-mie" href="#/t/${code}">${ICON.indietro}Le mie carte</a>` : '');

/** r: rotta { code }, st: vista della TV. → html */
export function tvSalottoHTML(r, st, { bars = '' } = {}){
  const g = gameInfo(st.table.game);
  return `<div class="tv tv-salotto">${bars}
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
        ${document.documentElement.requestFullscreen ? '<button class="btn chiaro" type="button" data-act="pieno">Schermo intero</button>' : ''}${mineLink(r.code)}</div>`}
    </div>`;
}
