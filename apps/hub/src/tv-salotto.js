// TV in attesa · la pagina del tavolo prima della partita (A13): il gioco scelto nella sua fascia, il codice e il QR per
// entrare, i tre passi per chi arriva, chi è seduto e quanti posti mancano («Servono ancora 2 giocatori»), e sul
// computer che fa da tavolo le istruzioni per duplicarlo sulla TV. Solo HTML. La chiama tvScreen (tv.js).
import { gameInfo, durataTesto } from '../../../games/catalog.js';
import { GAMES } from '../../../games/index.js';
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { isReceiver, joinUrl } from './cast.js';
import { seated } from './store.js';
import { qrSvg, memberList, siGioca, mancano as mancanoTesto } from './salotto.js';
import { emblemaHTML, giocatoriCifre, minutiCifre } from './menu.js';
import { soloVoce } from './dati.js';

/** «Le mie carte»: dal computer che fa da tavolo torna al proprio telefono (mai sul ricevitore della TV). */
export const mineLink = (code) => (!isReceiver && seated(code) ? `<a class="tv-mie" href="#/t/${code}">${ICON.indietro}Le mie carte</a>` : '');

/** Quanti posti mancano, in parole (lo stesso testo del telefono, 08 S12). Se il numero va bene, chi dà il via lo dice
 *  già il passo 3: qui solo quanti siete su quanti posti, con l'icona delle persone (richiesta del coordinatore, P3). */
function mancano(id, rules, n){
  if (!rules) return '';
  const t = mancanoTesto(rules, n);
  const max = rules.players.allowed ? Math.max(...rules.players.allowed) : rules.players.max;
  if (!t) return `<p class="tv-mancano tv-pronti" role="img" aria-label="${n} al tavolo su ${max} posti: si può cominciare">${ICON.persone}<span>${n} di ${max}</span></p>`;
  return `<p class="tv-mancano">${t}${GAMES[id]?.bot && !/^Siete troppi/.test(t) ? ', oppure il computer' : ''}.</p>`;
}

/** r: rotta { code }, st: vista della TV. → html */
export function tvSalottoHTML(r, st, { bars = '' } = {}){
  const g = gameInfo(st.table.game);
  const rules = g ? GAMES[g.id]?.rules : null;
  const n = st.table.members.length;
  const capo = st.table.members.find((m) => m.capo)?.name || '';
  const fascia = g ? `<div class="tv-gioco-fascia" data-famiglia="${g.categoria === 'natale' ? 'natale' : g.famiglia}"><span aria-hidden="true">${emblemaHTML(g)}</span>
      <div><h2>${g.name}</h2><p class="tv-gioco-dati" role="img" aria-label="${rules ? siGioca(rules).replace(/^in /, 'In ').replace(/^da /, 'Da ') : g.giocatori} · ${durataTesto(g, true)}">${ICON.persone}<span>${giocatoriCifre(g)}</span>${ICON.orologio}<span>${minutiCifre(g)}</span></p></div></div>` : '';
  return `<div class="tv tv-salotto">${bars}
      <div class="tv-invito">
        <p class="marchio">Tavolata</p>
        <h1>Siediti al tavolo</h1>
        <p class="tv-codice" aria-hidden="true">${r.code}</p>${soloVoce(`Codice del tavolo: ${r.code.split('').join(' ')}`)}
        <ol class="tv-passi tv-passi-lista">
          <li><span>Inquadra il QR, oppure apri <b>${location.host}</b> e scrivi il codice</span></li>
          <li><span>Scrivi il tuo nome</span></li>
          <li><span>${capo ? esc(capo) : 'Il capotavola'} dà il via dal telefono</span></li></ol>
      </div>
      <div class="tv-qr" role="img" aria-label="Codice QR per entrare al tavolo">${qrSvg(joinUrl(r.code))}</div>
      <div class="tv-seduti">${fascia}
        <h2>${n ? `Al tavolo (${n})` : 'Ancora nessuno'}</h2><ul class="membri">${memberList({ ...st, me: null })}</ul>
        ${g ? mancano(g.id, rules, n) : '<p class="tv-gioco">Il primo che entra è il capotavola e sceglie il gioco.</p>'}</div>
      ${isReceiver ? '' : `<div class="tv-trasmetti"><p>${ICON.specchio}<span><b>Questo schermo è il tavolo.</b> Duplicalo sulla TV: qui non si vedono le carte di nessuno.</span></p>
        <button class="btn chiaro" type="button" data-act="come-tv">Come si fa</button>
        ${document.documentElement.requestFullscreen ? '<button class="btn chiaro" type="button" data-act="pieno">Schermo intero</button>' : ''}${mineLink(r.code)}</div>`}
    </div>`;
}
