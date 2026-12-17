// Cruscotto dell'organizzazione di Desco.
// Legge docs/organizzazione/attivita/*.json (un file per dipartimento) e la bacheca degli agenti, controlla che i
// dati siano coerenti e scrive una pagina sola: docs/organizzazione/cruscotto.html (o il percorso dato con --out).
// Uso: node tools/org/cruscotto.mjs [--out percorso] [--controlla]
import { readFileSync, readdirSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CARTELLA = join(RADICE, 'docs', 'organizzazione', 'attivita');
const FASI = ['lancio', 'dopo', 'futuro'];
const PRIORITA = ['alta', 'media', 'bassa'];
const STATI = ['da-fare', 'in-corso', 'bloccata', 'attesa-approvazione', 'fatta'];
const NOME_STATO = {
  'da-fare': 'Da fare', 'in-corso': 'In corso', bloccata: 'Bloccata',
  'attesa-approvazione': 'Aspetta il sì', fatta: 'Fatta',
};
const NOME_FASE = { lancio: 'Serve per lanciare', dopo: 'Subito dopo il lancio', futuro: 'Più avanti' };

const arg = (nome) => {
  const i = process.argv.indexOf(nome);
  return i > 0 ? process.argv[i + 1] : null;
};
const oggi = arg('--oggi') || new Date().toISOString().slice(0, 10);

export function leggiDipartimenti(cartella = CARTELLA) {
  if (!existsSync(cartella)) return [];
  return readdirSync(cartella).filter((f) => f.endsWith('.json')).sort().map((f) => {
    const d = JSON.parse(readFileSync(join(cartella, f), 'utf8'));
    return { file: f, ...d, attivita: d.attivita || [], specialisti: d.specialisti || [] };
  });
}

// Errori che rendono falso il cruscotto: campi mancanti, stati inventati, dipendenze che non esistono,
// attività «fatte» senza un risultato che esiste davvero.
export function controlla(dipartimenti, radice = RADICE) {
  const errori = [];
  const tutti = new Map();
  for (const d of dipartimenti) {
    if (!d.sigla || !d.dipartimento || !d.responsabile) errori.push(`${d.file}: mancano dipartimento, sigla o responsabile`);
    for (const a of d.attivita) {
      if (tutti.has(a.id)) errori.push(`${a.id}: id ripetuto`);
      tutti.set(a.id, a);
      if (!String(a.id || '').startsWith(`${d.sigla}-`)) errori.push(`${d.file}: ${a.id} non comincia con ${d.sigla}-`);
      if (!a.titolo) errori.push(`${a.id}: manca il titolo`);
      if (!FASI.includes(a.fase)) errori.push(`${a.id}: fase «${a.fase}» sconosciuta`);
      if (!PRIORITA.includes(a.priorita)) errori.push(`${a.id}: priorità «${a.priorita}» sconosciuta`);
      if (!STATI.includes(a.stato)) errori.push(`${a.id}: stato «${a.stato}» sconosciuto`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a.scadenza || '')) errori.push(`${a.id}: scadenza non valida`);
      if (!Array.isArray(a.dipende)) errori.push(`${a.id}: «dipende» deve essere una lista`);
      if (a.risultato && !/^https?:/.test(a.risultato) && !existsSync(join(radice, a.risultato))) {
        errori.push(`${a.id}: il risultato ${a.risultato} non esiste`);
      }
      if ((a.stato === 'bloccata' || a.stato === 'attesa-approvazione') && !a.nota) {
        errori.push(`${a.id}: ${a.stato} senza la nota che dice che cosa si aspetta`);
      }
    }
  }
  for (const a of tutti.values()) {
    for (const dip of a.dipende || []) if (!tutti.has(dip)) errori.push(`${a.id}: dipende da ${dip}, che non esiste`);
  }
  return errori;
}

function bacheca(radice = RADICE) {
  const base = join(radice, 'docs', 'agenti', 'messaggi');
  const out = [];
  if (!existsSync(base)) return out;
  for (const mese of readdirSync(base)) {
    const dir = join(base, mese);
    if (!statSync(dir).isDirectory()) continue;
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.md'))) {
      const testo = readFileSync(join(dir, f), 'utf8');
      const m = testo.match(/^---\n([\s\S]*?)\n---/);
      if (!m) continue;
      const campi = {};
      for (const riga of m[1].split('\n')) {
        const p = riga.indexOf(':');
        if (p > 0) campi[riga.slice(0, p).trim()] = riga.slice(p + 1).trim().replace(/^["']|["']$/g, '');
      }
      out.push({ file: f, ...campi });
    }
  }
  return out.sort((a, b) => String(b.data || b.file).localeCompare(String(a.data || a.file)));
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const giorno = (d) => {
  const [a, m, g] = d.split('-').map(Number);
  const mesi = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  return `${g} ${mesi[m - 1]}${a !== Number(oggi.slice(0, 4)) ? ` ${a}` : ''}`;
};

export function riepilogo(dipartimenti) {
  const tutte = dipartimenti.flatMap((d) => d.attivita.map((a) => ({ ...a, sigla: d.sigla })));
  const perId = new Map(tutte.map((a) => [a.id, a]));
  const conta = (lista) => Object.fromEntries(STATI.map((s) => [s, lista.filter((a) => a.stato === s).length]));
  const lancio = tutte.filter((a) => a.fase === 'lancio');
  // Un'attività ferma perché aspetta altre attività non ancora fatte.
  const aspetta = (a) => (a.dipende || []).filter((id) => perId.get(id) && perId.get(id).stato !== 'fatta');
  return {
    tutte, perId, lancio, aspetta,
    stati: conta(tutte), statiLancio: conta(lancio),
    pronto: lancio.length ? Math.round((100 * lancio.filter((a) => a.stato === 'fatta').length) / lancio.length) : 0,
    inRitardo: tutte.filter((a) => a.stato !== 'fatta' && a.scadenza < oggi),
  };
}

export function pagina(dipartimenti, messaggi = [], errori = []) {
  const r = riepilogo(dipartimenti);
  const pill = (stato) => `<span class="pill s-${stato}">${NOME_STATO[stato] || esc(stato)}</span>`;
  const riga = (a) => {
    const asp = r.aspetta(a);
    const tardi = a.stato !== 'fatta' && a.scadenza < oggi;
    return `<tr data-stato="${a.stato}" data-fase="${a.fase}">
<td class="id">${esc(a.id)}</td>
<td><strong>${esc(a.titolo)}</strong>${a.nota ? `<div class="nota">${esc(a.nota)}</div>` : ''}${
      asp.length ? `<div class="dip">Aspetta: ${asp.map((id) => `${esc(id)} (${NOME_STATO[r.perId.get(id).stato]})`).join(', ')}</div>` : ''
    }${a.risultato ? `<div class="ris">${esc(a.risultato)}</div>` : ''}</td>
<td>${pill(a.stato)}</td>
<td class="pr p-${a.priorita}">${esc(a.priorita)}</td>
<td class="sc${tardi ? ' tardi' : ''}">${giorno(a.scadenza)}${tardi ? ' · in ritardo' : ''}</td>
<td class="chi">${esc(a.chi || '')}</td></tr>`;
  };
  const barra = (lista) => {
    const n = lista.length || 1;
    return `<div class="barra" role="img" aria-label="${STATI.map((s) => `${NOME_STATO[s]}: ${lista.filter((a) => a.stato === s).length}`).join(', ')}">${
      STATI.slice().reverse().map((s) => {
        const q = lista.filter((a) => a.stato === s).length;
        return q ? `<i class="s-${s}" style="width:${(100 * q) / n}%"></i>` : '';
      }).join('')}</div>`;
  };
  const ordina = (lista) => lista.slice().sort((a, b) =>
    FASI.indexOf(a.fase) - FASI.indexOf(b.fase) || PRIORITA.indexOf(a.priorita) - PRIORITA.indexOf(b.priorita) ||
    a.scadenza.localeCompare(b.scadenza));
  const daSergio = r.tutte.filter((a) => a.stato === 'attesa-approvazione' || (a.stato === 'bloccata' && /sergio/i.test(a.nota || '')));
  const bloccate = r.tutte.filter((a) => a.stato === 'bloccata');
  const aperti = messaggi.filter((m) => ['richiesta', 'problema'].includes(m.tipo) && ['aperto', 'in-corso', 'bloccato'].includes(m.stato)).slice(0, 12);
  const prese = messaggi.filter((m) => m.tipo === 'presa' && m.stato === 'in-corso');

  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Desco, cruscotto del lancio</title>
<style>
:root{--bg:#f6f3ec;--carta:#fffdf8;--ink:#1f2a24;--muto:#5d6b63;--riga:#ddd6c6;--verde:#1f6b4a;--oro:#a8741a;--rosso:#a33a2a;--blu:#2c5d8a;--grigio:#8a938d}
@media (prefers-color-scheme:dark){:root{--bg:#141a17;--carta:#1c2420;--ink:#ecebe4;--muto:#a3ada6;--riga:#2f3a34;--verde:#5cc194;--oro:#e0b25a;--rosso:#ef8a78;--blu:#8fc0ea;--grigio:#7c8680}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1180px;margin:0 auto;padding:28px 20px 64px}
h1{font-size:30px;margin:0 0 4px;letter-spacing:-.01em}h2{font-size:20px;margin:40px 0 12px}h3{font-size:17px;margin:0}
.sotto{color:var(--muto);margin:0 0 24px}
.griglia{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}
.box{background:var(--carta);border:1px solid var(--riga);border-radius:12px;padding:16px}
.num{font-size:34px;font-weight:700;line-height:1.1;font-variant-numeric:tabular-nums}.et{color:var(--muto);font-size:14px}
.barra{display:flex;height:10px;border-radius:6px;overflow:hidden;background:var(--riga);margin:10px 0 6px}
.barra i{display:block}.barra i+i{border-left:2px solid var(--carta)}
.s-fatta{background:var(--verde)}.s-in-corso{background:var(--blu)}.s-attesa-approvazione{background:var(--oro)}.s-bloccata{background:var(--rosso)}.s-da-fare{background:var(--grigio)}
.pill{display:inline-block;padding:2px 10px;border-radius:999px;color:#fff;font-size:13px;font-weight:600;white-space:nowrap}
@media (prefers-color-scheme:dark){.pill{color:#10150f}}
.dips{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}
.dips ul{margin:10px 0 0;padding-left:18px;color:var(--muto);font-size:14px}.dips li strong{color:var(--ink);font-weight:600}
.legenda{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px;color:var(--muto);margin-top:6px}
.legenda b{font-weight:600;color:var(--ink)}
.scorri{overflow-x:auto;background:var(--carta);border:1px solid var(--riga);border-radius:12px}
table{border-collapse:collapse;width:100%;min-width:760px;font-size:15px}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--riga);vertical-align:top}
tr:last-child td{border-bottom:0}th{font-size:13px;color:var(--muto);font-weight:600}
.id{font-family:ui-monospace,Menlo,monospace;font-size:13px;white-space:nowrap;color:var(--muto)}
.nota,.dip,.ris{font-size:13.5px;color:var(--muto);margin-top:2px}.dip{color:var(--oro)}.ris{font-family:ui-monospace,Menlo,monospace;font-size:12px;word-break:break-all}
.sc{white-space:nowrap;font-variant-numeric:tabular-nums}.tardi{color:var(--rosso);font-weight:600}
.pr{font-size:13px}.p-alta{font-weight:700}.chi{font-size:13.5px;color:var(--muto)}
.filtri{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
.filtri button{font:inherit;font-size:14px;padding:6px 14px;border-radius:999px;border:1px solid var(--riga);background:var(--carta);color:var(--ink);cursor:pointer}
.filtri button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.filtri button:focus-visible{outline:2px solid var(--blu);outline-offset:2px}
.avviso{border-left:4px solid var(--rosso);padding:10px 14px;background:var(--carta);border-radius:6px;margin:12px 0}
ul.piatto{list-style:none;margin:0;padding:0}ul.piatto li{padding:10px 0;border-bottom:1px solid var(--riga)}ul.piatto li:last-child{border:0}
</style></head><body><main>
<h1>Desco, cruscotto del lancio</h1>
<p class="sotto">Stato del ${giorno(oggi)}. Nasce dai file delle attività dei dipartimenti e dalla bacheca degli agenti: se un dato cambia lì, cambia qui.</p>
${errori.length ? `<div class="avviso"><strong>Dati da correggere (${errori.length})</strong><br>${errori.map(esc).join('<br>')}</div>` : ''}

<div class="griglia">
<div class="box"><div class="num">${r.pronto}%</div><div class="et">delle attività che servono per lanciare è fatto (${r.statiLancio.fatta} di ${r.lancio.length})</div>${barra(r.lancio)}</div>
<div class="box"><div class="num">${r.statiLancio['in-corso']}</div><div class="et">in corso, tra quelle del lancio</div></div>
<div class="box"><div class="num">${r.statiLancio.bloccata}</div><div class="et">bloccate, tra quelle del lancio</div></div>
<div class="box"><div class="num">${r.statiLancio['attesa-approvazione']}</div><div class="et">aspettano un sì</div></div>
<div class="box"><div class="num">${r.inRitardo.length}</div><div class="et">oltre la scadenza</div></div>
</div>
<div class="legenda">${STATI.map((s) => `<span>${pill(s)}</span>`).join('')}</div>

<h2>Che cosa aspetta Sergio</h2>
<p class="sotto">Prima le scelte che fermano gli altri (COORD), poi i lavori consegnati che aspettano il suo sì.</p>
${daSergio.length ? `<div class="scorri"><table><thead><tr><th>Id</th><th>Attività</th><th>Stato</th><th>Priorità</th><th>Scadenza</th><th>Chi</th></tr></thead><tbody>${ordina(daSergio).sort((a, b) => (b.sigla === 'COORD') - (a.sigla === 'COORD')).map(riga).join('')}</tbody></table></div>` : '<p class="sotto">Niente in attesa.</p>'}

<h2>Dipartimenti</h2>
<div class="dips">${dipartimenti.map((d) => {
    const l = d.attivita;
    const f = l.filter((a) => a.stato === 'fatta').length;
    return `<div class="box"><h3>${esc(d.dipartimento)} <span class="id">${esc(d.sigla)}</span></h3>
<div class="et">${esc(d.responsabile)} · ${f} di ${l.length} fatte</div>${barra(l)}
<div class="legenda">${STATI.filter((s) => l.some((a) => a.stato === s)).map((s) => `<span><b>${l.filter((a) => a.stato === s).length}</b> ${NOME_STATO[s].toLowerCase()}</span>`).join('')}</div>
<ul>${d.specialisti.map((s) => `<li><strong>${esc(s.ruolo)}</strong>: ${esc(s.competenze)}</li>`).join('')}</ul></div>`;
  }).join('')}</div>

<h2>Blocchi</h2>
${bloccate.length ? `<div class="scorri"><table><thead><tr><th>Id</th><th>Attività</th><th>Stato</th><th>Priorità</th><th>Scadenza</th><th>Chi</th></tr></thead><tbody>${ordina(bloccate).map(riga).join('')}</tbody></table></div>` : '<p class="sotto">Nessuna attività bloccata.</p>'}

<h2>Tutte le attività</h2>
<div class="filtri" role="group" aria-label="Filtra le attività">
<button data-f="tutte" aria-pressed="true">Tutte (${r.tutte.length})</button>
${FASI.map((f) => `<button data-f="fase:${f}" aria-pressed="false">${NOME_FASE[f]} (${r.tutte.filter((a) => a.fase === f).length})</button>`).join('')}
${STATI.map((s) => `<button data-f="stato:${s}" aria-pressed="false">${NOME_STATO[s]} (${r.stati[s]})</button>`).join('')}
</div>
${dipartimenti.map((d) => `<h3 style="margin:20px 0 8px">${esc(d.dipartimento)}</h3><div class="scorri"><table class="tutte"><thead><tr><th>Id</th><th>Attività</th><th>Stato</th><th>Priorità</th><th>Scadenza</th><th>Chi</th></tr></thead><tbody>${ordina(d.attivita).map(riga).join('')}</tbody></table></div>`).join('')}

<h2>Dalla bacheca degli agenti</h2>
<div class="griglia" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">
<div class="box"><h3>Chi sta lavorando su che cosa</h3><ul class="piatto">${prese.length ? prese.map((m) => `<li><strong>${esc(m.titolo)}</strong><div class="nota">${esc(m.agente)} · ${esc(m.data)}</div></li>`).join('') : '<li class="nota">Nessuna presa aperta.</li>'}</ul></div>
<div class="box"><h3>Richieste e problemi aperti</h3><ul class="piatto">${aperti.length ? aperti.map((m) => `<li><strong>${esc(m.titolo)}</strong><div class="nota">${esc(m.tipo)} · ${esc(m.agente)} · ${esc(m.data)}${m.per ? ` · per ${esc(m.per)}` : ''}</div></li>`).join('') : '<li class="nota">Niente di aperto.</li>'}</ul></div>
</div>
<script>
document.querySelectorAll('.filtri button').forEach(function(b){b.addEventListener('click',function(){
  document.querySelectorAll('.filtri button').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
  var f=b.dataset.f.split(':');
  document.querySelectorAll('table.tutte tbody tr').forEach(function(tr){
    tr.hidden=!(f[0]==='tutte'||tr.dataset[f[0]]===f[1]);});
});});
</script>
</main></body></html>`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dip = leggiDipartimenti();
  const errori = controlla(dip);
  if (process.argv.includes('--controlla')) {
    if (errori.length) { console.error(errori.join('\n')); process.exit(1); }
    const r = riepilogo(dip);
    console.log(`OK: ${dip.length} dipartimenti, ${r.tutte.length} attività, lancio pronto al ${r.pronto}%`);
  } else {
    const out = arg('--out') || join(RADICE, 'docs', 'organizzazione', 'cruscotto.html');
    writeFileSync(out, pagina(dip, bacheca(), errori));
    const r = riepilogo(dip);
    console.log(`${out}\n${dip.length} dipartimenti, ${r.tutte.length} attività, lancio pronto al ${r.pronto}%, errori nei dati: ${errori.length}`);
    for (const e of errori) console.log(`  - ${e}`);
  }
}
