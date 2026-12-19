// I cambi del catalogo fatti dalla console (backoffice, fase 3; docs/backoffice/04-giochi.md): giochi nascosti o in
// pausa, nome, frase, ordine, etichetta. Si applicano sopra games/catalog.js. L'ultima risposta resta sul dispositivo
// (desco.catalogo: dati pubblici uguali per tutti, niente di personale), così la prima schermata è già giusta; poi si
// chiede /api/catalogo e, se è cambiato qualcosa, si ridisegna. Senza rete o con gli account spenti vale il codice.
import { applicaImpostazioni } from '../../../games/catalog.js';
import { ricordo } from './store.js';

const CHIAVE = 'desco.catalogo';

export function avviaCatalogo(ridisegna){
  const salvato = ricordo.json(CHIAVE, null);
  if (salvato && typeof salvato === 'object') applicaImpostazioni(salvato);
  if (typeof fetch !== 'function') return;
  fetch('/api/catalogo', { credentials: 'omit' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d || typeof d.giochi !== 'object' || Array.isArray(d.giochi)) return;
      const testo = JSON.stringify(d.giochi);
      if (testo === ricordo.get(CHIAVE)) return;
      ricordo.set(CHIAVE, testo);
      applicaImpostazioni(d.giochi);
      ridisegna?.();
    })
    .catch(() => { /* resta il catalogo di prima */ });
}
