// Parte del ripristino (tools/db/ripristina.sh), non si lancia da solo: prepara l'SQL che, nella STESSA transazione
// del ripristino, cancella di nuovo gli account cancellati dopo il backup.
//
//   pg_restore --data-only --table=users -f - db.dump | node tools/db/registro-cancellazioni.mjs registro.tsv > riapplica.sql
//
// registro.tsv: le righe di deletion_log lette dal database in uso (impronta, contrassegno della chiave, data), una per
// riga, separate da tabulazioni; vuoto se il database in uso non c'è più (06-ambienti-e-rilascio.md §7).
// Chiave: CANCELLAZIONI_CHIAVE (la stessa del Worker) ed eventualmente CANCELLAZIONI_CHIAVE_PRECEDENTE (se è stata
// cambiata da meno di 35 giorni). Se il registro è stato scritto con una chiave che non abbiamo, si RIFIUTA il
// ripristino (uscita 1): senza la chiave giusta non si troverebbe nessuno, e gli account cancellati tornerebbero.
// Esce: l'SQL su stdout; il riassunto (righe del registro, account da cancellare) su stderr. Nessun dato personale
// stampato: solo numeri.
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { improntaUtente, contrassegnoChiave } from '../../services/api/src/registro-cancellazioni.js';

const fuori = (msg) => { console.error(`ripristino: ${msg}`); process.exit(1); };
const letterale = (s) => `'${String(s).replaceAll("'", "''")}'`;

/** Un campo del formato testo di COPY: \N è NULL, le sequenze con la barra rovesciata si decodificano. */
function campoCopy(s){
  if (s === '\\N') return null;
  return s.replace(/\\(x[0-9a-fA-F]{1,2}|[0-7]{1,3}|.)/g, (_, e) => {
    if (e[0] === 'x' && e.length > 1) return String.fromCharCode(parseInt(e.slice(1), 16));
    if (/^[0-7]+$/.test(e)) return String.fromCharCode(parseInt(e, 8));
    return { b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v' }[e] ?? e;
  });
}

function leggiRegistro(percorso){
  const righe = [];
  for (const [i, riga] of readFileSync(percorso, 'utf8').split('\n').entries()){
    if (!riga.trim()) continue;
    const [hmac, chiave, quando] = riga.split('\t');
    // la data resta com'è (microsecondi compresi: una Date di JavaScript li perderebbe)
    if (!/^[0-9a-f]{64}$/.test(hmac || '') || !/^[0-9a-f]{16}$/.test(chiave || '')
      || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(quando || '') || Number.isNaN(Date.parse(quando)))
      fuori(`riga ${i + 1} del registro non valida: niente ripristino`);
    righe.push({ hmac, chiave, quando });
  }
  return righe;
}

async function idDegliUtenti(input){
  const ids = [];
  let colonna = -1, dentro = false, trovata = false;
  for await (const riga of createInterface({ input, crlfDelay: Infinity })){
    if (!dentro){
      const m = riga.match(/^COPY public\.users \((.+)\) FROM stdin;$/);
      if (m){
        colonna = m[1].split(', ').map((c) => c.replace(/^"|"$/g, '')).indexOf('id');
        if (colonna < 0) fuori('nel backup la tabella users non ha la colonna id');
        dentro = trovata = true;
      }
    } else if (riga === '\\.') dentro = false;
    else ids.push(campoCopy(riga.split('\t')[colonna]));
  }
  if (!trovata) fuori('nel backup mancano i dati della tabella users');
  return ids;
}

async function main(){
  const [percorso] = process.argv.slice(2);
  if (!percorso) fuori('uso: … | node tools/db/registro-cancellazioni.mjs registro.tsv');
  const registro = leggiRegistro(percorso);
  const chiavi = [process.env.CANCELLAZIONI_CHIAVE, process.env.CANCELLAZIONI_CHIAVE_PRECEDENTE].map((s) => (s || '').trim()).filter(Boolean);
  const perContrassegno = new Map();
  for (const k of chiavi) perContrassegno.set(await contrassegnoChiave(k), k);

  const usate = [...new Set(registro.map((r) => r.chiave))];
  if (usate.length && !chiavi.length) fuori(`il registro ha ${registro.length} righe ma manca CANCELLAZIONI_CHIAVE: senza la chiave non si sa chi cancellare di nuovo. Niente ripristino.`);
  const ignote = usate.filter((c) => !perContrassegno.has(c));
  if (ignote.length) fuori(`chiave sbagliata: il registro è stato scritto con un'altra chiave (contrassegno ${ignote.join(', ')}; la chiave data ha ${[...perContrassegno.keys()].join(', ')}). Niente ripristino.`);

  const ids = await idDegliUtenti(process.stdin);
  const impronte = new Set(registro.map((r) => r.hmac));
  const daCancellare = [];
  for (const id of ids){
    for (const c of usate){
      if (impronte.has(await improntaUtente(id, perContrassegno.get(c)))){ daCancellare.push(id); break; }
    }
  }

  const sql = [`-- registro delle cancellazioni del database in uso: ${registro.length} righe; account del backup da cancellare di nuovo: ${daCancellare.length}`];
  if (registro.length){
    sql.push('INSERT INTO public.deletion_log (user_hmac, key_id, deleted_at) VALUES');
    sql.push(registro.map((r) => `  (${letterale(r.hmac)}, ${letterale(r.chiave)}, ${letterale(r.quando)}::timestamptz)`).join(',\n'));
    sql.push('ON CONFLICT (user_hmac) DO NOTHING;');
  }
  if (daCancellare.length) sql.push(`DELETE FROM public.users WHERE id IN (${daCancellare.map(letterale).join(', ')});`);
  process.stdout.write(`${sql.join('\n')}\n`);
  const righe = registro.length === 1 ? '1 riga' : `${registro.length} righe`;
  console.error(`ripristino: registro delle cancellazioni del database in uso: ${righe}; utenti nel backup: ${ids.length}; da cancellare di nuovo: ${daCancellare.length}`);
}

main().catch((e) => fuori(`errore: ${e.message}`));
