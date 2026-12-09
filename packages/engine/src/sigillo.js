// Motore · mazzo sigillato (G13, «proposta A», mazzo mescolato insieme). Le regole del procedimento:
//
// 1. Al «Via!» il tavolo estrae il suo numero di partenza (seme, 128 bit, newSeed in rng.js) e manda a tutti soltanto
//    la sua impronta: SHA-256 del testo `tavolata-impronta-v1:<seme>` (64 cifre esadecimali; se ne leggono le prime 8).
//    Da quel momento il tavolo non può più cambiare il numero di partenza senza che l'impronta cambi.
// 2. Ogni telefono seduto e collegato manda un suo numero (128 bit da crypto.getRandomValues), insieme all'impronta che
//    ha visto. I computer non aggiungono niente. Chi non risponde entro l'attesa del tavolo resta fuori, e alla fine lo
//    si legge nel foglio.
// 3. Il seme della partita, da cui vengono tutte le mescolate di tutte le smazzate (rng.js), è fisso e documentato:
//      - senza numeri dei telefoni: il numero di partenza stesso;
//      - con i numeri: le prime 32 cifre esadecimali di SHA-256 del testo
//        `tavolata-mazzo-v1:<seme>:<posto>=<numero>,<posto>=<numero>…` (posti in ordine crescente).
//    Il tavolo ha fissato il seme prima di vedere i numeri, i telefoni mandano i numeri senza conoscere il seme: nessuno
//    dei due può scegliere il mazzo.
// 4. A partita finita (mai prima) il tavolo manda la prova: seme, numeri, chi è rimasto fuori, regole e mosse. Il
//    telefono controlla che il seme dia l'impronta vista al «Via!», che il suo numero ci sia, e rifà la partita con lo
//    stesso motore (replay in match.js) fino in fondo e allo stesso risultato. Durante la partita il telefono tiene
//    l'impronta di ogni vista del suo posto (improntaVista): le viste rifatte devono contenerle tutte, nello stesso
//    ordine. Così il tavolo non può cambiare le mosse (anche le proprie carte giocate in un altro ordine) senza che il
//    telefono se ne accorga.
//
// SHA-256 è scritto qui, sincrono e senza dipendenze (FIPS 180-4; le prove lo confrontano con node:crypto): così il
// tavolo lo usa anche nella sveglia (tick, sincrona) e il telefono non ha bisogno di crypto.subtle, che i browser danno
// solo nelle pagine sicure.
import { replay } from './match.js';
import { isSeed } from './rng.js';

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
  0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
  0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** SHA-256 di un testo (UTF-8), in esadecimale minuscolo: 64 cifre. */
export function sha256(testo){
  const msg = new TextEncoder().encode(String(testo));
  const bits = msg.length * 8;
  const len = ((msg.length + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(len);
  buf.set(msg); buf[msg.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(len - 8, Math.floor(bits / 0x100000000)); dv.setUint32(len - 4, bits >>> 0);
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const W = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < len; off += 64){
    for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++){
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++){
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  return Array.from(H, (x) => x.toString(16).padStart(8, '0')).join('');
}

/** Un numero di un telefono (o il numero di partenza): 32 cifre esadecimali minuscole, come i semi di rng.js. */
export const isNumero = isSeed;
/** Un'impronta: 64 cifre esadecimali minuscole. */
export const isImpronta = (x) => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);

// I prefissi «tavolata-…-v1» restano (nome vecchio del prodotto): fanno parte del protocollo del mazzo sigillato e
// un telefono con la pagina vecchia deve calcolare le stesse impronte del tavolo.
/** L'impronta del numero di partenza (punto 1). */
export const impronta = (seme) => sha256(`tavolata-impronta-v1:${seme}`);
/** Le 8 cifre che si leggono a occhio, a gruppi di quattro: «3f9a c21b». */
export const improntaCorta = (imp) => (isImpronta(imp) ? `${imp.slice(0, 4)} ${imp.slice(4, 8)}` : '');

/** L'impronta di una vista (16 cifre): il telefono la tiene per ogni vista del suo posto, il rigioco la rifà. */
export const improntaVista = (view) => sha256(JSON.stringify(view ?? null)).slice(0, 16);

/** Il seme della partita (punto 3). numeri: [{ posto, numero }]. */
export function semePartita(seme, numeri = []){
  if (!isSeed(seme)) throw new TypeError('numero di partenza non valido');
  const ok = numeri.filter((x) => Number.isInteger(x?.posto) && isNumero(x.numero)).sort((a, b) => a.posto - b.posto);
  if (ok.length !== numeri.length) throw new TypeError('numero di un telefono non valido');
  if (!ok.length) return seme;
  return sha256(`tavolata-mazzo-v1:${seme}:${ok.map((x) => `${x.posto}=${x.numero}`).join(',')}`).slice(0, 32);
}

/** Un numero nuovo per il telefono (punto 2): 16 byte dal generatore sicuro del browser. */
export function nuovoNumero(){
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

const uguale = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Rifà la partita della prova. osserva(state, match) si chiama dopo il via e dopo ogni mossa (per raccogliere le carte
 * date: games/carte-date.js). → { ok, errore?, match?, seed }
 */
export function rifai(game, prova, osserva = null){
  let seed = null;
  try {
    seed = semePartita(prova.seme, prova.numeri || []);
    const m = replay(game, { seats: prova.seats, options: prova.options, seed, log: [] });
    osserva?.(m.state(), m);
    for (const [seat, action] of prova.log || []){ m.act(seat, action); osserva?.(m.state(), m); }
    // la prova arriva solo a partita finita: un registro tagliato prima della fine non è la partita
    if (!m.status().over) return { ok: false, errore: 'la partita rifatta non è finita', seed };
    return { ok: true, match: m, seed };
  } catch (e){
    return { ok: false, errore: e.message, seed };
  }
}

/**
 * I controlli del foglio «Controlla la partita», fatti sul telefono.
 * prova: quella del tavolo a partita finita { game, seats, options, seme, numeri, saltati, log }.
 * visto: ciò che il telefono si è tenuto { impronte: { [impronta]: { numero, mie } } (sessionStorage), risultato
 * (status.result del tavolo), posto }; impronte[impronta].viste: le impronte delle viste del suo posto (improntaVista), in
 * ordine. racc: chi raccoglie le carte date (games/carte-date.js: { osserva(state), avute }).
 * → { impronta: { ok, corta, vista }, numero: { ok, mandato }, carte: { ok, errore }, mie: { ok, quante } | null,
 *     risultato: { ok }, viste: { ok, quante } | null }
 */
export function controlla(game, prova, visto = {}, racc = null){
  const imp = isNumero(prova?.seme) ? impronta(prova.seme) : '';
  const mio = imp ? visto.impronte?.[imp] : null;
  const out = { impronta: { ok: !!mio, corta: improntaCorta(imp), vista: !!mio } };
  // il mio numero: se questo telefono l'ha mandato, deve essere nella prova al mio posto
  const dentro = (prova?.numeri || []).find((x) => x.posto === visto.posto);
  out.numero = { mandato: !!mio?.numero, ok: !!mio?.numero && dentro?.numero === mio.numero };
  // le viste del mio posto nel rigioco, senza ripetizioni di fila (il telefono tiene solo quelle che cambiano)
  const viste = [];
  const posto = Number.isInteger(visto.posto) && visto.posto >= 0 && visto.posto < (prova?.seats ?? 0) ? visto.posto : null;
  const conViste = posto != null && Array.isArray(mio?.viste) && mio.viste.length > 0;
  const r = rifai(game, prova, (st, m) => {
    racc?.osserva(st);
    if (conViste){ const h = improntaVista(m.view(posto)); if (viste[viste.length - 1] !== h) viste.push(h); }
  });
  out.carte = { ok: r.ok, errore: r.errore || null };
  out.risultato = { ok: r.ok && uguale(r.match.status().result, visto.risultato) };
  // ogni vista che il telefono ha avuto c'è nel rigioco, nello stesso ordine (può averne perse, mai averne in più)
  out.viste = null;
  if (r.ok && conViste){
    let i = 0;
    for (const h of viste) if (i < mio.viste.length && h === mio.viste[i]) i++;
    out.viste = { ok: i === mio.viste.length, quante: mio.viste.length };
  }
  out.mie = null;
  // le carte che questo telefono ha avuto in mano durante la partita: tutte date dal seme al suo posto
  if (r.ok && racc?.avute && mio?.mie?.length && visto.posto != null){
    const avute = new Set(racc.avute[visto.posto] || []);
    out.mie = { ok: mio.mie.every((c) => avute.has(c)), quante: mio.mie.length };
  }
  return out;
}
