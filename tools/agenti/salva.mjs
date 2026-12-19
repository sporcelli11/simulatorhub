#!/usr/bin/env node
// Desco · il salvataggio a fine lavoro («checkpoint», come nei videogiochi: richiesta di Sergio del 19/12/2026).
//
// Gira da solo alla fine di ogni risposta dell'agente (hook «Stop» in .claude/settings.json) e si può lanciare a mano
// con `npm run salva`. Se nel repository c'è lavoro non salvato, fa un commit «Salvataggio: …» e lo manda sul ramo di
// sviluppo su cui si sta lavorando; se ci sono commit non ancora mandati, li manda. Così niente va perso se il
// container si riavvia o la sessione finisce.
//
// Regole (CLAUDE.md, «Salvataggio a fine lavoro»):
// - salva solo sui rami di sviluppo `claude/*`; MAI sul ramo che pubblica il sito (claude/vibrant-cerf-nvguw5) né su
//   `main`: lì si va solo a mano, con le prove verdi;
// - non fa niente durante un merge, un rebase o un cherry-pick, e su un HEAD staccato;
// - non aggiunge file che sembrano segreti (.env, chiavi, password), file sopra 5 MB né video e audio: li elenca e li
//   lascia fuori;
// - non lancia le prove (ci vogliono minuti): un salvataggio è un punto da cui ripartire, non un lavoro finito.
//   Il lavoro finito resta quello con le prove verdi, il diario e il messaggio in bacheca;
// - se il push è rifiutato perché il ramo remoto è andato avanti, prende il ramo remoto e unisce (mai --force); se
//   l'unione va in conflitto la annulla e lascia il salvataggio in locale, e lo dice.
//
// Esce sempre con 0: un salvataggio che non riesce non deve fermare l'agente. Dice com'è andata con un systemMessage.
import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAMI_PROTETTI = Object.freeze(['main', 'master', 'claude/vibrant-cerf-nvguw5']);
const MAX_BYTE = 5 * 1024 * 1024;
const SEGRETI = /(^|\/)\.env($|\.)|(^|\/)\.dev\.vars($|\.(?!example$))|\.(pem|key|p12|pfx|keystore|jks|der)$|(^|\/)id_(rsa|ed25519|ecdsa)|(^|\/)[^/]*(secret|segret|credential|credenzial|password)[^/]*\.(txt|json|ya?ml|ini|cfg|conf|env|csv)$/i;
const MEDIA = /\.(mp4|mov|m4v|webm|avi|mkv|wav|mp3|m4a|aac|flac|ogg|psd|zip|tar|gz|7z)$/i;

/** Il file si può aggiungere da solo al salvataggio? → '' se sì, altrimenti il motivo. */
export function motivoEsclusione(percorso, byte = 0){
  if (SEGRETI.test(percorso)) return 'sembra un segreto';
  if (MEDIA.test(percorso)) return 'video, audio o archivio';
  if (byte > MAX_BYTE) return 'più di 5 MB';
  return '';
}
/** Si può salvare su questo ramo? → '' se sì, altrimenti il motivo. */
export function motivoRamo(ramo){
  if (!ramo || ramo === 'HEAD') return 'HEAD staccato';
  if (RAMI_PROTETTI.includes(ramo)) return `il ramo ${ramo} si aggiorna solo a mano, con le prove verdi`;
  if (!ramo.startsWith('claude/')) return `il ramo ${ramo} non è un ramo di sviluppo claude/*`;
  return '';
}

const radice = process.env.CLAUDE_PROJECT_DIR || fileURLToPath(new URL('../../', import.meta.url));
const gitGrezzo = (...a) => execFileSync('git', a, { cwd: radice, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000 });
const git = (...a) => gitGrezzo(...a).trim();
const prova = (...a) => { try { return { ok: true, out: git(...a) }; } catch (e) { return { ok: false, out: String(e.stderr || e.stdout || e.message || '') }; } };
const dici = (testo) => { process.stdout.write(JSON.stringify({ systemMessage: testo }) + '\n'); };
const oraRoma = () => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', dateStyle: 'short', timeStyle: 'short' }).format(new Date());

function sessione(){
  const id = process.env.CLAUDE_CODE_REMOTE_SESSION_ID || '';
  return /^cse_[A-Za-z0-9]+$/.test(id) ? `https://claude.ai/code/session_${id.slice(4)}` : '';
}

export function salva({ pushare = true } = {}){
  const ramo = prova('rev-parse', '--abbrev-ref', 'HEAD').out;
  const noRamo = motivoRamo(ramo);
  const gitDir = prova('rev-parse', '--absolute-git-dir').out;
  if (['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply'].some((f) => gitDir && existsSync(join(gitDir, f))))
    return { fatto: false, messaggio: 'Salvataggio rimandato: c’è un merge o un rebase in corso.' };
  // senza trim: il primo carattere del codice di stato può essere uno spazio (« M file»)
  let grezzo;
  try { grezzo = gitGrezzo('status', '--porcelain', '-z', '--untracked-files=all'); } catch { return { fatto: false, messaggio: 'Salvataggio non fatto: git status non risponde.' }; }
  const voci = grezzo.split('\0').filter(Boolean);
  const cambiati = [], esclusi = [];
  for (let i = 0; i < voci.length; i++){
    const v = voci[i], codice = v.slice(0, 2), percorso = v.slice(3);
    if (codice[0] === 'R' || codice[0] === 'C') i++; // il percorso vecchio di un file rinominato
    let byte = 0; try { byte = statSync(join(radice, percorso)).size; } catch { /* cancellato */ }
    const motivo = motivoEsclusione(percorso, byte);
    if (motivo) esclusi.push(`${percorso} (${motivo})`); else cambiati.push(percorso);
  }
  const avanti = prova('rev-list', '--count', `origin/${ramo}..HEAD`);
  const daMandare = avanti.ok ? Number(avanti.out) : (cambiati.length ? 1 : 0);
  if (!cambiati.length && !daMandare && !esclusi.length) return { fatto: false, messaggio: '' };
  if (noRamo) return { fatto: false, messaggio: cambiati.length || daMandare ? `Salvataggio non fatto: ${noRamo}. Il lavoro resta in questa cartella.` : '' };

  let commit = '';
  if (cambiati.length){
    // git add con i percorsi uno per uno (anche i cancellati): i file esclusi restano fuori
    for (let i = 0; i < cambiati.length; i += 100) prova('add', '-A', '--', ...cambiati.slice(i, i + 100));
    const elenco = cambiati.slice(0, 6).join(', ') + (cambiati.length > 6 ? ` e altri ${cambiati.length - 6}` : '');
    const url = sessione();
    const messaggio = [`Salvataggio: ${cambiati.length} file, ${oraRoma()}`, '',
      `Salvataggio automatico a fine lavoro (tools/agenti/salva.mjs). Le prove non sono state lanciate.`, `File: ${elenco}.`,
      ...(esclusi.length ? [`Lasciati fuori: ${esclusi.join('; ')}.`] : []), '',
      'Co-Authored-By: Claude <noreply@anthropic.com>', ...(url ? [`Claude-Session: ${url}`] : [])].join('\n');
    const c = prova('commit', '-q', '--no-verify', '-m', messaggio);
    if (!c.ok) return { fatto: false, messaggio: `Salvataggio non fatto: il commit non è riuscito (${c.out.split('\n')[0]}).` };
    commit = prova('rev-parse', '--short', 'HEAD').out;
  }
  if (!pushare) return { fatto: true, messaggio: `Salvataggio ${commit} in locale su ${ramo}.` };

  let p = prova('push', '-q', '-u', 'origin', `HEAD:${ramo}`);
  if (!p.ok && /rejected|non-fast-forward|fetch first/i.test(p.out)){
    const f = prova('fetch', '-q', 'origin', ramo);
    const m = f.ok ? prova('merge', '--no-edit', '-q', 'FETCH_HEAD') : f;
    if (!m.ok){ prova('merge', '--abort'); return { fatto: true, messaggio: `Salvataggio ${commit || ''} in locale su ${ramo}: il ramo remoto è andato avanti e l’unione va in conflitto. Serve un merge a mano.` }; }
    p = prova('push', '-q', '-u', 'origin', `HEAD:${ramo}`);
  }
  if (!p.ok) return { fatto: true, messaggio: `Salvataggio ${commit || ''} in locale su ${ramo}: il push non è riuscito (${p.out.split('\n').find(Boolean) || 'rete'}).` };
  const quanti = cambiati.length ? `${cambiati.length} file` : `${daMandare} commit`;
  return { fatto: true, messaggio: `Salvataggio fatto: ${quanti} su ${ramo}${commit ? ` (${commit})` : ''}.${esclusi.length ? ` Lasciati fuori: ${esclusi.join('; ')}.` : ''}` };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]){
  try {
    const r = salva({ pushare: !process.argv.includes('--locale') });
    if (r.messaggio) dici(r.messaggio);
  } catch (e) { dici(`Salvataggio non fatto: ${e.message}`); }
  process.exit(0);
}
