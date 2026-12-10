// Bacheca degli agenti (docs/agenti/): un file per messaggio, con un'intestazione fissa. Qui si leggono, si
// controllano e si riassumono. Niente dipendenze: solo file di testo dentro Git, così restano nella storia.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export const RADICE = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
export const CARTELLA = join(RADICE, 'docs/agenti');
export const MESSAGGI = join(CARTELLA, 'messaggi');

export const TIPI = ['aggiornamento', 'completamento', 'problema', 'decisione', 'richiesta', 'suggerimento', 'presa', 'risposta'];
export const STATI = ['aperto', 'in-corso', 'bloccato', 'da-verificare', 'completato'];
export const AREE = ['frontend', 'backend', 'gioco', 'ux-ui', 'testi', 'infrastruttura', 'database', 'tv-app', 'prove', 'documenti', 'prodotto'];
export const PRIORITA = ['normale', 'importante', 'bloccante'];
/** Uno stato che chiede ancora qualcosa a qualcuno. */
export const APERTI = new Set(['aperto', 'in-corso', 'bloccato', 'da-verificare']);
const CAMPI = ['id', 'titolo', 'agente', 'sessione', 'data', 'area', 'tipo', 'stato', 'priorita', 'per', 'risponde-a', 'riferimenti', 'chiuso'];
const ELENCHI = new Set(['area', 'riferimenti']);

export const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');

/** L'ora italiana di un istante: { data: 'AAAA-MM-GG HH:MM', id: 'AAAAMMGG-HHMM', mese: 'AAAA-MM' }. */
export function oraItaliana(d = new Date()){
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  return { data: `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`, id: `${p.year}${p.month}${p.day}-${p.hour}${p.minute}`, mese: `${p.year}-${p.month}` };
}

/** Il testo di un messaggio → { campi, corpo }. L'intestazione sta fra due righe `---`, una riga `campo: valore`. */
export function leggiTesto(testo){
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(testo.replace(/\r\n/g, '\n'));
  if (!m) return null;
  const campi = {};
  for (const riga of m[1].split('\n')){
    const i = riga.indexOf(':'); if (i < 0) continue;
    const k = riga.slice(0, i).trim(), v = riga.slice(i + 1).trim();
    campi[k] = ELENCHI.has(k) ? v.split(',').map((x) => x.trim()).filter(Boolean) : v;
  }
  return { campi, corpo: m[2].trim() };
}

/** Un messaggio → il testo del suo file. */
export function scriviTesto(campi, corpo){
  const righe = CAMPI.filter((k) => campi[k] != null && String(campi[k]) !== '' && !(Array.isArray(campi[k]) && !campi[k].length))
    .map((k) => `${k}: ${Array.isArray(campi[k]) ? campi[k].join(', ') : campi[k]}`);
  return `---\n${righe.join('\n')}\n---\n\n${corpo.trim()}\n`;
}

/** Tutti i messaggi, dal più nuovo. → [{ ...campi, corpo, file (dalla radice) }] */
export function tutti(cartella = MESSAGGI){
  const out = [];
  if (!existsSync(cartella)) return out;
  const giro = (dir) => { for (const n of readdirSync(dir)){ const p = join(dir, n); if (statSync(p).isDirectory()) giro(p); else if (n.endsWith('.md')) { const x = leggiTesto(readFileSync(p, 'utf8')); out.push({ ...(x?.campi || {}), corpo: x?.corpo || '', file: relative(RADICE, p), rotto: !x }); } } };
  giro(cartella);
  return out.sort((a, b) => String(b.data).localeCompare(String(a.data)) || String(b.id).localeCompare(String(a.id)));
}

/** Che cosa non va in un messaggio. → elenco di frasi (vuoto: va bene) */
export function difetti(m, ids = null){
  const e = [];
  if (m.rotto) return ['manca l’intestazione fra le due righe ---'];
  for (const k of ['id', 'titolo', 'agente', 'data', 'area', 'tipo', 'stato']) if (!m[k] || (Array.isArray(m[k]) && !m[k].length)) e.push(`manca «${k}»`);
  if (m.id && !/^\d{8}-\d{4}-[a-z0-9-]+$/.test(m.id)) e.push('«id» non è AAAAMMGG-HHMM-agente-titolo');
  if (m.id && m.file && !m.file.endsWith(`/${m.id}.md`)) e.push('il nome del file non è l’id');
  if (m.data && !/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(m.data)) e.push('«data» non è AAAA-MM-GG HH:MM (ora italiana)');
  if (m.tipo && !TIPI.includes(m.tipo)) e.push(`«tipo» è uno fra: ${TIPI.join(', ')}`);
  if (m.stato && !STATI.includes(m.stato)) e.push(`«stato» è uno fra: ${STATI.join(', ')}`);
  for (const a of m.area || []) if (!AREE.includes(a)) e.push(`area «${a}» sconosciuta: ${AREE.join(', ')}`);
  if (m.priorita && !PRIORITA.includes(m.priorita)) e.push(`«priorita» è una fra: ${PRIORITA.join(', ')}`);
  if (m.tipo === 'risposta' && !m['risponde-a']) e.push('una risposta dice a che cosa risponde («risponde-a»)');
  if (ids && m['risponde-a'] && !ids.has(m['risponde-a'])) e.push(`«risponde-a» punta a un messaggio che non c’è: ${m['risponde-a']}`);
  if (!m.corpo || m.corpo.length < 20) e.push('manca la descrizione');
  if (/(password|secret|token|api[_-]?key)\s*[:=]\s*\S{8,}/i.test(m.corpo || '')) e.push('sembra esserci un segreto: i segreti non si scrivono qui');
  return e;
}

const aperto = (m) => APERTI.has(m.stato);
const riga = (m) => `- ${m.priorita === 'bloccante' ? '**BLOCCANTE** · ' : m.priorita === 'importante' ? '**Importante** · ' : ''}[${m.titolo}](${m.file.replace(/^docs\/agenti\//, '')}) · ${m.agente} · ${m.data} · ${(m.area || []).join(', ')} · ${m.stato}${m.per && m.per !== 'tutti' ? ` · per **${m.per}**` : ''}`;

/** Le sezioni della bacheca, dai messaggi. */
export function sezioni(msg){
  const risposte = new Map();
  for (const m of msg) if (m['risponde-a']) risposte.set(m['risponde-a'], (risposte.get(m['risponde-a']) || 0) + 1);
  return {
    subito: msg.filter((m) => aperto(m) && (m.priorita === 'bloccante' || m.priorita === 'importante' || m.stato === 'bloccato')),
    richieste: msg.filter((m) => m.tipo === 'richiesta' && aperto(m)),
    prese: msg.filter((m) => m.tipo === 'presa' && m.stato === 'in-corso'),
    problemi: msg.filter((m) => m.tipo === 'problema' && aperto(m)),
    verificare: msg.filter((m) => m.stato === 'da-verificare' && m.tipo !== 'problema' && m.tipo !== 'richiesta'),
    decisioni: msg.filter((m) => m.tipo === 'decisione').slice(0, 20),
    ultimi: msg.slice(0, 30),
    risposte,
  };
}

/** docs/agenti/BACHECA.md: il riassunto che si legge per primo. Si rigenera, non si scrive a mano. */
export function bacheca(msg){
  const s = sezioni(msg);
  const blocco = (titolo, lista, vuoto) => `## ${titolo}\n\n${lista.length ? lista.map(riga).join('\n') : `_${vuoto}_`}\n`;
  const mesi = [...new Set(msg.map((m) => String(m.data).slice(0, 7)))];
  return `# Bacheca degli agenti · Desco

> File generato da \`npm run agenti:bacheca\`: non si scrive a mano. Le regole sono in [LEGGIMI.md](LEGGIMI.md).
> ${msg.length} messaggi. L'ultimo è del ${msg[0]?.data || '—'}.

${blocco('Da leggere subito', s.subito, 'Niente di bloccante o importante aperto.')}
${blocco('Richieste aperte', s.richieste, 'Nessuna richiesta aperta.')}
${blocco('Chi sta lavorando su che cosa', s.prese, 'Nessuno ha preso un’area in questo momento.')}
${blocco('Problemi aperti', s.problemi, 'Nessun problema aperto.')}
${blocco('Da verificare', s.verificare, 'Niente in attesa di verifica.')}
${blocco('Decisioni', s.decisioni, 'Nessuna decisione scritta qui. Le decisioni dell’utente sono in docs/DECISIONI.md.')}
${blocco('Ultimi messaggi', s.ultimi, 'Ancora nessun messaggio.')}
## Cronologia

${mesi.map((x) => `- [${x}](messaggi/${x}/) · ${msg.filter((m) => String(m.data).startsWith(x)).length} messaggi`).join('\n') || '_Vuota._'}
`;
}

/** Chi ha preso file o aree che toccano quelli chiesti (prese in corso di un altro agente). */
export function sovrapposizioni(msg, { agente, area = [], riferimenti = [] }){
  const tocca = (a, b) => a === b || a.startsWith(b.replace(/\/?$/, '/')) || b.startsWith(a.replace(/\/?$/, '/'));
  return msg.filter((m) => m.tipo === 'presa' && m.stato === 'in-corso' && m.agente !== agente)
    .map((m) => ({ m, file: (m.riferimenti || []).filter((r) => riferimenti.some((x) => tocca(x, r))), aree: (m.area || []).filter((a) => area.includes(a)) }))
    .filter((x) => x.file.length || (x.aree.length && !riferimenti.length));
}
