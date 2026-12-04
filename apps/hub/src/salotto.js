// Salotto · la stanza d'attesa prima della partita, sul telefono: gioco scelto, varianti, chi è seduto, invito con
// QR, computer, «Dai il via», mazzo. Più i pezzi in comune con la TV (elenco dei seduti, QR). Solo HTML.
import qrcode from 'qrcode-generator';
import { CATALOG } from '../../../games/catalog.js';
import { GAMES } from '../../../games/index.js';
import { seatsAllowed } from '../../../packages/engine/src/match.js';
import { esc, deckPickerHTML } from './cards.js';
import { ICON } from './icons.js';
import { joinUrl, tvButton } from './cast.js';

export function qrSvg(text){
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
export const memberList = (st) => st.table.members.map((m) => `<li class="${m.on ? '' : 'via'}" data-k="m${m.id}"><span class="pallino" aria-hidden="true">${esc(m.name[0] || '?').toUpperCase()}</span><span>${esc(m.name)}${m.id === st.me?.id ? ' (tu)' : ''}</span>
  <small>${m.capo ? 'capotavola' : m.bot ? 'computer' : m.on ? '' : 'non collegato'}</small>${m.bot && st.me?.capo ? `<button class="link" type="button" data-act="via-bot" data-id="${m.id}">Togli</button>` : ''}</li>`).join('');
const optName = (v) => (v === true ? 'Sì' : v === false ? 'No' : ({ D: 'Due di denari', C: 'Due di coppe', S: 'Due di spade', B: 'Due di bastoni' }[v] || String(v)));

/** Il salotto sul telefono. bars: avvisi di rete/errore già pronti; invite: il pulsante TV chiama l'attenzione. */
export function lobbyHTML(r, st, g, { bars = '', invite = false } = {}){
  const capo = st.me.capo;
  const rules = g ? GAMES[g.id].rules : null;
  const n = st.table.members.length;
  const ok = rules && seatsAllowed(rules, n);
  const playable = CATALOG.filter((x) => x.stato === 'gioca');
  const pick = capo ? `<div class="scelta-gioco" role="group" aria-label="Scegli il gioco">${playable.map((x) => `<button type="button" class="pillola ${x.id === g?.id ? 'attiva' : ''}" data-act="gioco" data-id="${x.id}" aria-pressed="${x.id === g?.id}">${x.name}</button>`).join('')}</div>` : '';
  const opts = rules && capo ? Object.entries(rules.options || {}).map(([k, o]) => `<label class="variante"><span>${o.label}</span><select data-opt="${k}">${o.values.map((v) => `<option value='${JSON.stringify(v)}' ${JSON.stringify(v) === JSON.stringify(st.table.options[k]) ? 'selected' : ''}>${esc(o.names?.[v] ?? optName(v))}</option>`).join('')}</select></label>`).join('') : '';
  const need = rules ? (rules.players.allowed ? rules.players.allowed.join(', ').replace(/, (\d+)$/, ' o $1') : `da ${rules.players.min} a ${rules.players.max}`) : '';
  return `<div class="salotto">${bars}
    <header class="salotto-testa"><a class="indietro" href="#/giochi" aria-label="Lascia il tavolo e torna ai giochi">${ICON.indietro}</a><p class="salotto-codice">Tavolo <b>${r.code}</b></p></header>
    <h1>${g ? g.name : capo ? 'Scegli il gioco' : 'Tra poco si gioca'}</h1>
    ${tvButton(r.code, capo, invite)}
    ${capo ? `<details class="varianti cambia"><summary>Cambia gioco</summary>${pick}</details>` : `<p>${g ? `Il capotavola ha scelto ${g.name}.` : 'Il capotavola sta scegliendo il gioco.'}</p>`}
    ${opts ? `<details class="varianti"><summary>Varianti delle regole</summary>${opts}</details>` : ''}
    <h2>Al tavolo (${n})</h2><ul class="membri">${memberList(st)}</ul>
    <details class="varianti invita"><summary>Fai entrare gli altri</summary><div class="invita-corpo"><div class="invita-qr">${qrSvg(joinUrl(r.code))}</div>
      <p>Inquadrano il QR, oppure aprono <b>${location.host}</b> e scrivono <b>${r.code}</b>.</p></div></details>
    ${capo && g && GAMES[g.id].bot ? '<button class="btn chiaro" type="button" data-act="bot">Aggiungi il computer</button>' : ''}
    ${capo ? `<button class="btn grande" type="button" data-act="via" ${ok ? '' : 'disabled'}>Dai il via</button>${g && !ok ? `<p class="nota">A ${g.name} si gioca in ${need}: ora siete ${n}.</p>` : ''}` : ''}
    <details class="varianti mazzi-box"><summary>Il tuo mazzo di carte</summary>${deckPickerHTML()}</details>
  </div>`;
}
