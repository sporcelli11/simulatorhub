// I cambi del catalogo fatti dalla console (backoffice, fase 3; docs/backoffice/04-giochi.md): giochi nascosti o in
// pausa, nome, frase, ordine, etichetta. Si applicano sopra games/catalog.js. L'ultima risposta resta sul dispositivo
// (desco.catalogo: dati pubblici uguali per tutti, niente di personale), così la prima schermata è già giusta; poi si
// chiede /api/catalogo e, se è cambiato qualcosa, si ridisegna. Senza rete o con gli account spenti vale il codice.
import { applicaImpostazioni } from '../../../games/catalog.js';
import { ricordo } from './store.js';
import { impostaAnnuncio } from './annuncio.js';

const CHIAVE = 'desco.catalogo';

export function avviaCatalogo(ridisegna){
  const salvato = ricordo.json(CHIAVE, null);
  if (salvato && typeof salvato === 'object') applicaImpostazioni(salvato);
  if (typeof fetch !== 'function') return;
  fetch('/api/catalogo', { credentials: 'omit' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      let cambiato = false;
      if (d?.sito && typeof d.sito === 'object'){ striscia(d.sito); cambiato = impostaAnnuncio(d.sito.annuncio ?? null); }
      if (d && typeof d.giochi === 'object' && !Array.isArray(d.giochi)){
        const testo = JSON.stringify(d.giochi);
        if (testo !== ricordo.get(CHIAVE)){ ricordo.set(CHIAVE, testo); applicaImpostazioni(d.giochi); cambiato = true; }
      }
      if (cambiato) ridisegna?.();
    })
    .catch(() => { /* resta il catalogo di prima */ });
}

/** Manutenzione e avviso della console (fase 6): una striscia in alto, con il testo in textContent. */
export function striscia({ manutenzione = false, avviso = '' } = {}){
  if (typeof document === 'undefined') return;
  const testo = [manutenzione ? 'Desco è in manutenzione: potrai aprire un nuovo tavolo tra poco. Chi sta giocando può continuare.' : '', typeof avviso === 'string' ? avviso.trim() : '']
    .filter(Boolean).join(' ');
  let s = document.querySelector('.striscia-sito');
  if (!testo){ s?.remove(); return; }
  if (!s){ s = document.createElement('div'); s.className = 'striscia-sito'; s.setAttribute('role', 'status'); document.body.prepend(s); }
  s.textContent = testo;
}
