// Console di amministrazione di Desco (docs/backoffice/). Una pagina sola, sezioni con l'indirizzo dopo «#».
// Tutto quello che si vede viene dall'API /api/admin/*: niente numeri scritti qui.
import '../../hub/src/carattere.css';
import { el, avviso } from './dom.js';
import { api, entra, attiva, suUscita, testoErrore } from './api.js';
import { SEZIONI, sezione } from './sezioni.js';

const radice = document.getElementById('console');
let io = null;

async function avvia(){
  let stato;
  try { stato = await api('/api/admin/stato'); }
  catch (e){ return mostra(pannelloFuori(el('p', {}, e.status === 503 ? 'La console ha bisogno del database, che in questo momento non risponde.' : testoErrore(e)))); }
  if (stato.entrato){ io = await api('/api/admin/io'); return guscio(); }
  mostra(stato.attiva ? accesso() : attivazione(stato));
}

function mostra(n){ radice.replaceChildren(n); }

function pannelloFuori(...figli){
  return el('main.fuori', {}, el('section.pannello-accesso', {},
    el('div.marchio', {}, el('span.marchio-segno', { 'aria-hidden': 'true' }), el('span', {}, 'Desco'), el('span.marchio-sotto', {}, 'console')),
    ...figli));
}

function accesso(){
  const msg = el('p.errore-riga', { role: 'alert' });
  const b = el('button.btn.grande', { type: 'button', on: { click: async () => {
    b.disabled = true; msg.textContent = '';
    try { await entra(); io = await api('/api/admin/io'); guscio(); }
    catch (e){ msg.textContent = testoErrore(e); b.disabled = false; }
  } } }, 'Entra con la passkey');
  setTimeout(() => b.focus(), 0);
  return pannelloFuori(el('h1', {}, 'Entra'), el('p.sotto', {}, 'Usa la passkey di questo dispositivo: impronta, volto o PIN.'), b, msg);
}

function attivazione(stato){
  const msg = el('p.errore-riga', { role: 'alert' });
  if (!stato.chiave){
    return pannelloFuori(el('h1', {}, 'Console da attivare'),
      el('p', {}, 'Manca la chiave di attivazione. Creala in Cloudflare: Workers › simulatorhub › Impostazioni › Variabili e segreti, segreto BACKOFFICE_CHIAVE (almeno 32 caratteri a caso). Poi ricarica questa pagina.'));
  }
  const chiave = el('input.campo', { type: 'password', autocomplete: 'off', required: true, id: 'chiave' });
  const nome = el('input.campo', { type: 'text', maxlength: 40, value: 'Sergio', required: true, id: 'nome' });
  const dispositivo = el('input.campo', { type: 'text', maxlength: 40, value: 'Questo dispositivo', required: true, id: 'dispositivo' });
  const f = el('form.modulo', { on: { submit: async (e) => {
    e.preventDefault(); msg.textContent = '';
    const bottone = f.querySelector('button'); bottone.disabled = true;
    try { await attiva({ chiave: chiave.value, nome: nome.value.trim(), nomePasskey: dispositivo.value.trim() }); io = await api('/api/admin/io'); guscio(); avviso('Passkey salvata. Sei dentro.'); }
    catch (err){ msg.textContent = testoErrore(err); bottone.disabled = false; }
  } } },
    el('label.etichetta', { for: 'chiave' }, 'Chiave di attivazione'), chiave,
    el('label.etichetta', { for: 'nome' }, 'Il tuo nome'), nome,
    el('label.etichetta', { for: 'dispositivo' }, 'Nome della passkey'), dispositivo,
    el('button.btn.grande', { type: 'submit' }, 'Crea la passkey'), msg);
  return pannelloFuori(el('h1', {}, 'Attiva la console'),
    el('p.sotto', {}, 'Scrivi la chiave di attivazione, poi crea la passkey con impronta, volto o PIN. Da lì in poi entri solo con la passkey.'), f);
}

// --- il guscio: barra laterale, ricerca, contenuto ---------------------------------------------------------------

let contenuto, barra, orologio;

function guscio(){
  contenuto = el('main.contenuto', { id: 'contenuto', tabindex: '-1' });
  const voci = SEZIONI.map((s) => s.attiva
    ? el('a.voce', { href: `#/${s.id}`, dataset: { id: s.id } }, el('span.voce-segno', { 'aria-hidden': 'true' }, s.segno), s.titolo)
    : el('span.voce.spenta', { title: `Arriva con la fase ${s.fase}` }, el('span.voce-segno', { 'aria-hidden': 'true' }, s.segno), s.titolo, el('span.fase', {}, `fase ${s.fase}`)));
  // sul telefono le voci stanno dietro «Menu», così la prima cosa che si vede sono i numeri
  const menu = el('button.btn.piccolo.apri-menu', { type: 'button', 'aria-expanded': 'false', on: { click: () => apriMenu(!barra.classList.contains('aperta')) } }, 'Menu');
  orologio = el('span.scade');
  barra = el('nav.barra', { 'aria-label': 'Sezioni' },
    el('div.marchio', {}, el('span.marchio-segno', { 'aria-hidden': 'true' }), el('span', {}, 'Desco'), el('span.marchio-sotto', {}, 'console')),
    menu,
    el('button.cerca', { type: 'button', on: { click: apriRicerca } }, 'Cerca', el('kbd', {}, 'Ctrl K')),
    el('div.voci', {}, voci),
    el('div.piede', {}, el('span.chi', {}, io?.nome || 'Amministratore'), orologio,
      el('button.btn.secondario.piccolo', { type: 'button', on: { click: esci } }, 'Esci')));
  radice.replaceChildren(el('div.guscio', {}, barra, contenuto));
  window.addEventListener('hashchange', vai);
  vai();
  aggiornaOrologio();
}

function apriMenu(si){
  barra.classList.toggle('aperta', si);
  barra.querySelector('.apri-menu').setAttribute('aria-expanded', String(si));
}

async function vai(){
  apriMenu(false);
  const id = (location.hash.match(/^#\/([a-z-]+)/) || [])[1] || 'adesso';
  const s = sezione(id) || sezione('adesso');
  for (const v of barra.querySelectorAll('a.voce')) v.toggleAttribute('aria-current', v.dataset.id === s.id);
  document.title = `${s.titolo} · Desco console`;
  contenuto.replaceChildren(el('p.carica', {}, 'Un momento…'));
  try { contenuto.replaceChildren(await s.disegna({ io })); }
  catch (e){ if (e.status !== 401) contenuto.replaceChildren(el('div.blocco', {}, el('h1', {}, s.titolo), el('p.errore-riga', {}, testoErrore(e)))); }
  contenuto.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

async function esci(){
  try { await api('/api/admin/esci', { metodo: 'POST', corpo: {} }); } catch { /* si esce lo stesso */ }
  fuori();
}

function fuori(){
  io = null;
  window.removeEventListener('hashchange', vai);
  mostra(accesso());
}
suUscita(() => { if (io){ avviso('La sessione è finita: entra di nuovo.', 'errore'); fuori(); } });

// la sessione scade dopo 30 minuti senza richieste: la pagina lo dice e chiede /api/admin/io ogni 5 minuti per saperlo
let ultimoControllo = Date.now();
function aggiornaOrologio(){
  if (!io || !orologio?.isConnected) return;
  const min = Math.max(0, Math.round((io.scade - Date.now()) / 60_000));
  orologio.textContent = `scade tra ${min} min`;
  if (Date.now() - ultimoControllo > 5 * 60_000){
    ultimoControllo = Date.now();
    api('/api/admin/io').then((x) => { io = x; }).catch(() => {});
  }
  setTimeout(aggiornaOrologio, 30_000);
}
// ogni risposta allunga la sessione: dopo una sezione aperta si rilegge la scadenza
window.addEventListener('hashchange', () => { if (io) api('/api/admin/io').then((x) => { io = x; aggiornaOrologio(); }).catch(() => {}); });

// --- ricerca globale (Ctrl K): sezioni e operazioni ---------------------------------------------------------------

function apriRicerca(){
  const voci = SEZIONI.flatMap((s) => [
    { testo: s.titolo, dove: s.attiva ? `#/${s.id}` : null, nota: s.attiva ? 'sezione' : `fase ${s.fase}` },
    ...(s.operazioni || []).map((o) => ({ testo: o.testo, dove: `#/${s.id}${o.ancora ? `/${o.ancora}` : ''}`, nota: s.titolo })),
  ]);
  const campo = el('input.campo', { type: 'search', placeholder: 'Sezione o operazione', 'aria-label': 'Cerca' });
  const elenco = el('ul.risultati', { role: 'listbox' });
  const d = el('dialog.dialogo.ricerca', {}, campo, elenco);
  const disegna = () => {
    const q = campo.value.trim().toLowerCase();
    // prima ciò che comincia con le lettere scritte, poi le sezioni, poi il resto
    const peso = (v) => (v.testo.toLowerCase().startsWith(q) ? 0 : v.nota === 'sezione' ? 1 : 2);
    const trovate = voci.filter((v) => !q || v.testo.toLowerCase().includes(q) || v.nota.toLowerCase().includes(q))
      .map((v, i) => [v, i]).sort((a, b) => (q ? peso(a[0]) - peso(b[0]) : 0) || a[1] - b[1]).map(([v]) => v).slice(0, 12);
    elenco.replaceChildren(...trovate.map((v, i) => el('li', {}, v.dove
      ? el('a', { href: v.dove, dataset: { primo: i === 0 ? '1' : null }, on: { click: () => d.close() } }, v.testo, el('span.nota', {}, v.nota))
      : el('span.spenta', {}, v.testo, el('span.nota', {}, v.nota)))));
  };
  campo.addEventListener('input', disegna);
  campo.addEventListener('keydown', (e) => { if (e.key === 'Enter'){ const a = elenco.querySelector('a'); if (a){ location.hash = a.getAttribute('href'); d.close(); } } });
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  disegna();
  d.showModal();
  campo.focus();
}
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && io){ e.preventDefault(); if (!document.querySelector('dialog[open]')) apriRicerca(); }
});

avvia();
