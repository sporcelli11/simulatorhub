// Il nome del prodotto è cambiato da «Tavolata» a «Desco» (06/12/2026): le scelte salvate su questo dispositivo
// passano dalle chiavi tavolata.* alle chiavi desco.* con lo stesso nome, così nessuno perde nome, animale, mazzo,
// livelli e tavoli aperti. Gira una volta sola, prima di ogni altro modulo (è il primo import di main.js): copia le
// chiavi vecchie che non hanno ancora la nuova e cancella le vecchie. Senza localStorage o sessionStorage non fa niente.
export const VECCHIO = 'tavolata.', NUOVO = 'desco.';

export function migra(spazio){
  if (!spazio) return 0;
  let n = 0;
  try {
    const vecchie = [];
    for (let i = 0; i < spazio.length; i++){ const k = spazio.key(i); if (k && k.startsWith(VECCHIO)) vecchie.push(k); }
    for (const k of vecchie){
      const nuova = NUOVO + k.slice(VECCHIO.length);
      if (spazio.getItem(nuova) === null) spazio.setItem(nuova, spazio.getItem(k));
      spazio.removeItem(k);
      n++;
    }
  } catch { /* navigazione privata o spazio pieno: le chiavi vecchie restano, si riprova la prossima volta */ }
  return n;
}

const spazio = (nome) => { try { return globalThis[nome] || null; } catch { return null; } };
migra(spazio('localStorage'));
migra(spazio('sessionStorage'));
