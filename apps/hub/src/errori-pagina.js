// Errori delle pagine per la console (backoffice, fase 7; docs/backoffice/08-errori.md). Quando qualcosa si rompe in
// una pagina di Desco, il server riceve il messaggio, il file e la riga, e la schermata (#/giochi): niente nomi,
// niente codici, niente cookie. Il server ripulisce di nuovo il testo (services/api/src/errori.js). Al massimo 5
// errori diversi per pagina aperta; gli errori degli script di altri siti («Script error.») non si mandano.
const mandati = new Set();
const MAX = 5;

const schermata = () => String(location.hash || '#/').split('/').slice(0, 2).join('/').slice(0, 60);

function manda(tipo, messaggio, dove){
  const m = String(messaggio || '').slice(0, 600);
  if (!m || m === 'Script error.' || mandati.size >= MAX) return;
  const k = `${m}|${dove}`;
  if (mandati.has(k)) return;
  mandati.add(k);
  try {
    fetch('/api/errori', { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tipo, messaggio: m, dove: String(dove || '').slice(0, 300), pagina: schermata() }) }).catch(() => {});
  } catch { /* niente rete: pazienza */ }
}

// stessa origine della pagina (confronto fra due URL, senza costruire indirizzi da dare ad altri)
const nostro = (f) => { try { return !f || new URL(f, document.baseURI).origin === new URL(document.baseURI).origin; } catch { return false; } };
const breve = (f) => { try { return new URL(f, document.baseURI).pathname; } catch { return ''; } };

export function ascoltaErrori(){
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  window.addEventListener('error', (e) => {
    if (!e || !nostro(e.filename)) return;
    manda('errore', e.error?.message ? `${e.error.name || 'Error'}: ${e.error.message}` : e.message, e.filename ? `${breve(e.filename)}:${e.lineno || 0}` : '');
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e?.reason;
    manda('promessa', r instanceof Error ? `${r.name}: ${r.message}` : String(r ?? ''), '');
  });
}
