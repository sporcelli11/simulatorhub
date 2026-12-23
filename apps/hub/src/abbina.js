// Desco · abbinare la TV al tavolo con un codice (G26, docs/piattaforma/10-account-e-tavoli.md §5). Quando per aprire
// un tavolo serve un account (GET /api/stato → tavoli: 'account') la TV non apre tavoli: «Usa questo schermo come TV»
// porta a #/abbina, dove il server dà alla TV un codice di 4 lettere valido 10 minuti. La TV mostra il codice e un QR
// (#/collega/CODICE); il capotavola lo scrive in «Collega la TV» o inquadra il QR, il tavolo dice alla TV dove andare
// ({ t: 'vai', tavolo }) e la TV passa a #/tv/TAVOLO. Il codice del tavolo scritto a mano resta possibile.
// Il contratto con il server (services/table/src/schermo.js e table.js, «collega-tv»):
//   POST /api/schermi, senza corpo → 201 { codice, scadeTra (secondi) } · 429 troppi codici · 503 { error:
//     'schermi-spenti' }: l'abbinamento non c'è, la TV apre il tavolo come prima (ripiego)
//   WebSocket /api/schermi/CODICE/ws?schermo=SEGNO → { t: 'attesa', codice, scadeTra (millisecondi) } · { t: 'vai',
//     tavolo } e il collegamento si chiude · { t: 'scaduto' } dopo 10 minuti; 'ping' → 'pong'. Codice sconosciuto o
//     scaduto: 404; più di 2 collegamenti per codice: 429 (lo stesso segno della pagina prende il posto del suo).
//   dal telefono del capotavola, sul collegamento del tavolo: { t: 'collega-tv', schermo: CODICE } (collegaTv) →
//     { t: 'tv-collegata' } solo a lui, oppure { t: 'errore', code, msg } con i codici di CODICI_COLLEGA.
// Prove: test/hub/account-tavoli.test.mjs.
import { ICON, LOGO } from './icons.js';
import { qrSvg } from './salotto.js';
import { soloVoce } from './dati.js';
import { segno } from './net.js';
import { indirizzoSito } from './indirizzo.js';

/** Il codice della TV: 4 lettere maiuscole (quali lettere lo decide il server). */
export const CODICE_TV_RE = /^[A-Z]{4}$/;
const CODICE_TAVOLO_RE = /^[A-HJ-NP-Z]{5}$/;
/** Quanto vale un codice, se il server non lo dice (10 minuti). */
export const VITA_CODICE_MS = 10 * 60_000;
/** Ogni quanto la TV che aspetta dice di esserci ('ping'). */
const BATTITO_MS = 30_000;
/** L'indirizzo del QR della TV: il telefono che lo inquadra apre #/collega/CODICE. */
export const collegaUrl = (codice) => indirizzoSito(`#/collega/${codice}`);

// ---------- telefono ----------
/** Il messaggio che abbina la TV, sul collegamento del tavolo del capotavola. L'esito buono è { t: 'tv-collegata' }
 *  (net.js, onAltro); gli errori arrivano come gli altri errori del tavolo ({ t: 'errore', code, msg }). */
export const collegaTv = (send, codice) => send({ t: 'collega-tv', schermo: String(codice).toUpperCase() });
/** I codici degli errori dell'abbinamento (services/table/src/table.js, «collega-tv»), con le parole da dire se il
 *  server non manda le sue. */
export const ERRORI_COLLEGA = Object.freeze({
  'capotavola': 'Solo chi ha aperto il tavolo può collegare la TV.',
  'tv-codice': 'Il codice è sbagliato o è scaduto. Controlla quello che la TV mostra ora.',
  'tv-assente': 'La TV non è più collegata. Apri di nuovo Desco sulla TV e scrivi qui il nuovo codice.',
  'tv-non-risponde': 'La TV non risponde. Riprova tra poco.',
  'tv-tentativi': 'Troppi codici sbagliati. Sulla TV scrivi il codice del tavolo.',
  'tv-online': 'In questo caso la TV si collega con il codice del tavolo.',
});
export const CODICI_COLLEGA = new Set(Object.keys(ERRORI_COLLEGA));
/** Il testo di un errore del tavolo dopo «collega-tv»: le parole del server (sono fatte per essere mostrate), altrimenti
 *  le nostre per il codice. */
export const testoErroreCollega = (e) => e?.msg || ERRORI_COLLEGA[e?.code] || 'La TV non si è collegata. Riprova.';

// ---------- TV ----------
// stato della pagina #/abbina: codice, quando scade, il collegamento, l'errore da dire
const s = { codice: '', scade: 0, ws: null, errore: '', timer: null, battito: null, prove: 0, attivo: false, segno: '' };
let deps = null;

/** Comincia (o ricomincia) l'abbinamento sulla TV. dipendenze: { ridisegna, vai(hash), ripiego, fetch, WebSocket,
 *  adesso }. ripiego(): l'abbinamento è spento sul server (503 'schermi-spenti'), la TV fa come prima. */
export function avviaAbbina(d){
  fermaAbbina();
  deps = { fetch: (...a) => fetch(...a), WebSocket: globalThis.WebSocket, adesso: () => Date.now(), ripiego: () => {}, ...d };
  s.attivo = true;
  s.segno = segno();   // il segno di questa pagina: ricollegandosi prende il posto del suo collegamento di prima
  nuovoCodice();
}
/** La TV lascia la pagina: niente più codici né collegamenti. */
export function fermaAbbina(){
  s.attivo = false;
  clearTimeout(s.timer); clearInterval(s.battito); s.timer = s.battito = null;
  const ws = s.ws; s.ws = null;
  try { ws?.close(1000); } catch { /* */ }
  Object.assign(s, { codice: '', scade: 0, errore: '', prove: 0 });
}
const dopo = (ms, fn) => { clearTimeout(s.timer); s.timer = setTimeout(() => { if (s.attivo) fn(); }, ms); };

async function nuovoCodice(){
  if (!s.attivo) return;
  const ws = s.ws; s.ws = null;
  clearInterval(s.battito); s.battito = null;
  try { ws?.close(1000); } catch { /* */ }
  let r = null, d = null;
  try { r = await deps.fetch('/api/schermi', { method: 'POST', headers: { accept: 'application/json' } }); d = await r.json().catch(() => null); }
  catch { r = null; }
  if (!s.attivo) return;
  if (r?.status === 503 && d?.error === 'schermi-spenti'){ fermaAbbina(); return deps.ripiego(); }
  const codice = String(d?.codice || '').toUpperCase();
  if (!r || !r.ok || !CODICE_TV_RE.test(codice)){
    s.codice = '';
    s.errore = r?.status === 429 ? 'Hai chiesto troppi codici di fila. Riproveremo tra un minuto.' : 'Non siamo riusciti a ottenere il codice. Riproveremo tra poco.';
    deps.ridisegna();
    return dopo(r?.status === 429 ? 60_000 : 10_000, nuovoCodice);
  }
  s.codice = codice; s.errore = ''; s.prove = 0;
  s.scade = deps.adesso() + (Number(d?.scadeTra) > 0 ? Number(d.scadeTra) * 1000 : VITA_CODICE_MS);
  scadenza();
  apri();
  deps.ridisegna();
}
/** Scaduto il codice (il server lo dice con 'scaduto'; se non lo dice, l'orologio della pagina): un codice nuovo. */
const scadenza = () => dopo(Math.max(0, s.scade - deps.adesso()) + 2000, nuovoCodice);
/** Il collegamento che aspetta il «vai» del tavolo. Se cade e il codice vale ancora, si riapre. */
function apri(){
  if (!s.attivo || !s.codice) return;
  const codice = s.codice;
  let ws;
  try { ws = new deps.WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/schermi/${codice}/ws?schermo=${s.segno}`); }
  catch { return; }
  s.ws = ws;
  clearInterval(s.battito);
  s.battito = setInterval(() => { if (s.ws === ws && ws.readyState === 1) try { ws.send('ping'); } catch { /* */ } }, BATTITO_MS);
  ws.onmessage = (e) => {
    if (s.ws !== ws || e.data === 'pong') return;
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m?.t === 'attesa' && Number(m.scadeTra) >= 0){
      // il server dice quanto manca (millisecondi): vale il suo orologio
      ws.visto = true; s.prove = 0; s.scade = deps.adesso() + Number(m.scadeTra); scadenza();
    } else if (m?.t === 'vai' && CODICE_TAVOLO_RE.test(String(m.tavolo || ''))){
      const tavolo = m.tavolo;
      fermaAbbina();
      deps.vai(`#/tv/${tavolo}`);
    } else if (m?.t === 'scaduto') nuovoCodice();
  };
  ws.onclose = () => {
    if (s.ws !== ws || !s.attivo) return;
    s.ws = null; clearInterval(s.battito); s.battito = null;
    // chiuso senza «attesa» due volte (404: il codice non c'è più) o dopo la scadenza: un codice nuovo
    if (deps.adesso() >= s.scade || ++s.prove > (ws.visto ? 5 : 2)) return nuovoCodice();
    setTimeout(() => { if (s.attivo && s.codice === codice && !s.ws) apri(); }, 2000 * s.prove);
  };
}
/** Per le prove: lo stato di adesso. */
export const _abbina = () => ({ ...s });

/** La pagina #/abbina sulla TV → html. Il codice grande, il QR, una riga che dice che cosa fare; sotto, piccolo,
 *  «Hai il codice del tavolo?» per chi lo scrive a mano. */
export function abbinaHTML(){
  const c = s.codice;
  const codice = c ? `<p class="tv-codice tv-codice-abbina" aria-hidden="true">${c}</p>${soloVoce(`Codice della TV: ${c.split('').join(' ')}`)}`
    : `<p class="tv-codice tv-codice-abbina attesa" aria-hidden="true">····</p>${soloVoce('Tra un momento vedrai il codice.')}`;
  return `<div class="tv tv-salotto tv-abbina">
      <div class="tv-invito">
        <p class="marchio">${LOGO}Desco</p>
        <h1>Collega questa TV</h1>
        ${codice}
        ${s.errore ? `<p class="tv-abbina-errore" role="status">${s.errore}</p>` : ''}
        <p class="tv-abbina-passo">${ICON.telefono}<span>Inquadra il QR con la fotocamera del telefono.</span></p>
        <p class="tv-abbina-altro-passo">Oppure, al tavolo sul telefono, tocca «Collega la TV» e scrivi questo codice.</p>
      </div>
      <div class="tv-qr" role="img" aria-label="Codice QR per collegare la TV">${c ? qrSvg(collegaUrl(c)) : ''}</div>
      <div class="tv-seduti tv-abbina-altro">
        <form class="codice codice-tv" data-form="codice-tv" novalidate>
          <label class="codice-etichetta" for="codice-tv-campo">Hai il codice del tavolo?</label>
          <div class="codice-riga"><div class="caselle"><input id="codice-tv-campo" name="code" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="5" aria-label="Codice del tavolo, cinque lettere" required>${[0, 1, 2, 3, 4].map((i) => `<span class="casella${i ? '' : ' attiva'}" aria-hidden="true"></span>`).join('')}</div>
            <button class="bt rosso entra-codice" type="submit">${ICON.entra}<span>Entra</span></button></div>
          <p class="errore" role="alert" hidden></p>
        </form>
      </div>
    </div>`;
}
