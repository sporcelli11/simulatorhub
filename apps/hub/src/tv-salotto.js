// TV in attesa · la pagina del tavolo prima della partita (A13): il gioco scelto nella sua fascia, il codice e il QR per
// entrare, i tre passi per chi arriva, chi è seduto e quanti posti mancano («Servono ancora 2 giocatori»), e sul
// computer che fa da tavolo le istruzioni per duplicarlo sulla TV. Solo HTML. La chiama tvScreen (tv.js).
import { gameInfo, durataTesto } from '../../../games/catalog.js';
import { GAMES } from '../../../games/index.js';
import { seatsAllowed } from '../../../packages/engine/src/match.js';
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { isReceiver, joinUrl } from './cast.js';
import { seated } from './store.js';
import { qrSvg, memberList, siGioca } from './salotto.js';
import { emblemaHTML } from './menu.js';

/** «Le mie carte»: dal computer che fa da tavolo torna al proprio telefono (mai sul ricevitore della TV). */
export const mineLink = (code) => (!isReceiver && seated(code) ? `<a class="tv-mie" href="#/t/${code}">${ICON.indietro}Le mie carte</a>` : '');

/** Quanti posti mancano, in parole; vuoto se il numero va bene o se il gioco non è ancora scelto. */
function mancano(id, rules, n, capo){
  if (!rules) return '';
  if (seatsAllowed(rules, n)) return `<p class="tv-mancano tv-pronti">Pronti: ${capo ? esc(capo) : 'il capotavola'} dà il via dal telefono.</p>`;
  const ok = rules.players.allowed || Array.from({ length: rules.players.max - rules.players.min + 1 }, (_, i) => rules.players.min + i);
  const prossimo = ok.find((k) => k > n);
  if (prossimo == null) return `<p class="tv-mancano">Siete troppi: a questo gioco si gioca ${siGioca(rules)}.</p>`;
  const k = prossimo - n;
  return `<p class="tv-mancano">${k === 1 ? 'Serve ancora 1 giocatore' : `Servono ancora ${k} giocatori`}${GAMES[id]?.bot ? ', oppure il computer' : ''}.</p>`;
}

/** r: rotta { code }, st: vista della TV. → html */
export function tvSalottoHTML(r, st, { bars = '' } = {}){
  const g = gameInfo(st.table.game);
  const rules = g ? GAMES[g.id]?.rules : null;
  const n = st.table.members.length;
  const capo = st.table.members.find((m) => m.capo)?.name || '';
  const fascia = g ? `<div class="tv-gioco-fascia" data-famiglia="${g.categoria === 'natale' ? 'natale' : g.famiglia}"><span aria-hidden="true">${emblemaHTML(g)}</span>
      <div><h2>${g.name}</h2><p>${rules ? siGioca(rules).replace(/^in /, 'In ').replace(/^da /, 'Da ') : g.giocatori} · ${durataTesto(g, true)}</p></div></div>` : '';
  return `<div class="tv tv-salotto">${bars}
      <div class="tv-invito">
        <p class="marchio">Tavolata</p>
        <h1>Siediti al tavolo</h1>
        <p class="tv-codice" aria-label="Codice del tavolo ${r.code.split('').join(' ')}">${r.code}</p>
        <ol class="tv-passi tv-passi-lista">
          <li><span>Inquadra il QR, oppure apri <b>${location.host}</b> e scrivi il codice</span></li>
          <li><span>Scrivi il tuo nome</span></li>
          <li><span>${capo ? esc(capo) : 'Il capotavola'} dà il via dal telefono</span></li></ol>
      </div>
      <div class="tv-qr" role="img" aria-label="Codice QR per entrare al tavolo">${qrSvg(joinUrl(r.code))}</div>
      <div class="tv-seduti">${fascia}
        <h2>${n ? `Al tavolo (${n})` : 'Ancora nessuno'}</h2><ul class="membri">${memberList({ ...st, me: null })}</ul>
        ${g ? mancano(g.id, rules, n, capo) : '<p class="tv-gioco">Il primo che entra è il capotavola e sceglie il gioco.</p>'}</div>
      ${isReceiver ? '' : `<div class="tv-trasmetti"><p>${ICON.specchio}<span><b>Questo schermo è il tavolo.</b> Duplicalo sulla TV: qui non si vedono le carte di nessuno.</span></p>
        <button class="btn chiaro" type="button" data-act="come-tv">Come si fa</button>
        ${document.documentElement.requestFullscreen ? '<button class="btn chiaro" type="button" data-act="pieno">Schermo intero</button>' : ''}${mineLink(r.code)}</div>`}
    </div>`;
}
