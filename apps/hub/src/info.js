// Il punto «i» (redesign/17-interfaccia-da-gioco.md §4): una spiegazione che non serve sempre non sta scritta sullo
// schermo; sta dietro una «i» tonda accanto alla cosa che spiega e si apre in un fumetto quando la tocchi. Il testo
// resta nel documento (data-info) e il lettore di schermo lo legge dal fumetto (role="status"). Il fumetto sta dentro
// il foglio aperto, se c'è (un foglio modale copre tutto ciò che è fuori), e si chiude al tocco successivo, con Esc,
// quando la pagina scorre o cambia.
import { esc } from './cards.js';

/** La «i» che apre il fumetto con quel testo. di: di che cosa parla, per il nome del pulsante («Spiega: Ritmo»). */
export function puntoInfo(testo, { di = '', classe = '' } = {}){
  if (!testo) return '';
  return `<button class="punto-i${classe ? ` ${classe}` : ''}" type="button" data-info="${esc(testo)}" aria-label="${esc(di ? `Spiega: ${di}` : 'Spiega')}" aria-expanded="false"><span aria-hidden="true">i</span></button>`;
}

/** Una scelta sì/no come interruttore (redesign/17 §4): icona, nome, la «i» se serve una spiegazione, il pomo.
 *  val: il valore che il tocco manda (data-val), cioè quello opposto a com'è adesso. */
export function interruttore({ act, acceso, val, icona = '', nome, info = '', classe = '' }){
  return `<div class="riga-scelta${classe ? ` ${classe}` : ''}">${icona}<span class="riga-nome">${esc(nome)}</span>${puntoInfo(info, { di: nome })}<button type="button" class="interruttore" role="switch" aria-checked="${!!acceso}" aria-label="${esc(nome)}" data-act="${act}" data-val="${val}"><span class="interruttore-pomo" aria-hidden="true"></span></button></div>`;
}

let aperto = null;   // { el, da }
export function chiudiInfo(){
  if (!aperto) return;
  aperto.da.setAttribute('aria-expanded', 'false'); aperto.el.remove(); aperto = null;
}
function apriInfo(da){
  const casa = da.closest('dialog') || document.body;
  const el = document.createElement('div');
  el.className = 'fumetto-info'; el.setAttribute('role', 'status');
  el.textContent = da.dataset.info;
  casa.append(el);
  // sotto la «i» se c'è posto, altrimenti sopra; sempre dentro lo schermo, con la punta verso la «i»
  const b = da.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, m = 12;
  const w = Math.min(el.offsetWidth, W - 2 * m), h = el.offsetHeight;
  const x = Math.max(m, Math.min(W - m - w, b.left + b.width / 2 - w / 2));
  const sopra = b.bottom + 10 + h > H - m && b.top - 10 - h > m;
  el.style.left = `${x}px`; el.style.top = `${sopra ? b.top - 10 - h : b.bottom + 10}px`;
  el.style.setProperty('--punta', `${Math.max(16, Math.min(w - 16, b.left + b.width / 2 - x))}px`);
  if (sopra) el.classList.add('sopra');
  da.setAttribute('aria-expanded', 'true');
  aperto = { el, da };
}

/** Da chiamare una volta: la «i» si apre e si chiude da sé, su ogni schermo. */
export function installaInfo(){
  document.addEventListener('click', (e) => {
    const da = e.target.closest?.('[data-info]');
    const stesso = aperto && da === aperto.da;
    chiudiInfo();
    if (da && !stesso){ e.preventDefault(); e.stopPropagation(); apriInfo(da); }
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && aperto){ e.preventDefault(); e.stopPropagation(); const da = aperto.da; chiudiInfo(); da.focus(); } }, true);
  window.addEventListener('scroll', chiudiInfo, true);
  window.addEventListener('hashchange', chiudiInfo);
  window.addEventListener('resize', chiudiInfo);
}
