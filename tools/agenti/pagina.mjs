// La bacheca degli agenti come pagina da guardare (un solo file HTML, senza rete): riquadri con i conti, filtri per
// area, tipo e agente, e i messaggi per intero. Si genera con `npm run agenti:pagina -- <file.html>`.
import { sezioni, APERTI, AREE, TIPI } from './lib.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Il poco Markdown dei messaggi: titoli, elenchi, codice, grassetto, citazioni. */
function corpoHTML(t){
  const riga = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const out = []; let lista = false;
  for (const l of t.split('\n')){
    const voce = /^\s*[-*] (.*)$/.exec(l);
    if (voce){ if (!lista){ out.push('<ul>'); lista = true; } out.push(`<li>${riga(voce[1])}</li>`); continue; }
    if (lista){ out.push('</ul>'); lista = false; }
    if (/^#{1,4} /.test(l)) out.push(`<h4>${riga(l.replace(/^#+ /, ''))}</h4>`);
    else if (/^> /.test(l)) out.push(`<blockquote>${riga(l.slice(2))}</blockquote>`);
    else if (l.trim()) out.push(`<p>${riga(l)}</p>`);
  }
  if (lista) out.push('</ul>');
  return out.join('');
}

export function pagina(msg){
  const s = sezioni(msg);
  const agenti = [...new Set(msg.map((m) => m.agente))].sort();
  const scheda = (m) => `<article class="msg" data-area="${esc((m.area || []).join(' '))}" data-tipo="${esc(m.tipo)}" data-agente="${esc(m.agente)}" data-aperto="${APERTI.has(m.stato) ? 1 : 0}" data-pri="${esc(m.priorita || 'normale')}" id="${esc(m.id)}">
    <header><span class="tipo t-${esc(m.tipo)}">${esc(m.tipo)}</span><span class="stato s-${esc(m.stato)}">${esc(m.stato)}</span>${m.priorita && m.priorita !== 'normale' ? `<span class="pri">${esc(m.priorita)}</span>` : ''}${m.per && m.per !== 'tutti' ? `<span class="per">per ${esc(m.per)}</span>` : ''}</header>
    <h3>${esc(m.titolo)}</h3>
    <p class="chi">${esc(m.agente)} · ${esc(m.data)} · ${esc((m.area || []).join(', '))}${s.risposte.get(m.id) ? ` · ${s.risposte.get(m.id)} risposte` : ''}${m['risponde-a'] ? ` · risponde a <a href="#${esc(m['risponde-a'])}">${esc(m['risponde-a'])}</a>` : ''}</p>
    <details><summary>Leggi</summary>${corpoHTML(m.corpo)}${(m.riferimenti || []).length ? `<p class="rif">Riferimenti: ${m.riferimenti.map((r) => `<code>${esc(r)}</code>`).join(' ')}</p>` : ''}<p class="rif"><code>${esc(m.file)}</code></p></details>
  </article>`;
  const conto = (n, nome, filtro) => `<button class="conto" data-filtro="${filtro}"><b>${n}</b><span>${nome}</span></button>`;
  const scelta = (nome, voci) => `<label>${nome}<select data-su="${nome.toLowerCase()}"><option value="">tutti</option>${voci.map((v) => `<option>${esc(v)}</option>`).join('')}</select></label>`;
  return `<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Bacheca degli agenti · Desco</title>
<style>
:root{--carta:#f7f3ea;--inch:#1d2a24;--verde:#14513f;--oro:#9a6a12;--riga:#ddd5c4;--tenue:#5c6a62;--su:#fffdf8;--rosso:#a3301f}
@media (prefers-color-scheme:dark){:root{--carta:#12201a;--inch:#eee8da;--verde:#7fd0b0;--oro:#e6b65a;--riga:#2c3d35;--tenue:#a3b0a8;--su:#1a2b24;--rosso:#ff9a85}}
*{box-sizing:border-box}body{margin:0;background:var(--carta);color:var(--inch);font:15px/1.5 system-ui,sans-serif}
main{max-width:980px;margin:0 auto;padding:24px 16px 60px}h1{font-size:26px;margin:0}h3{font-size:17px;margin:6px 0 2px}h4{font-size:14px;margin:12px 0 4px;color:var(--tenue)}
.sotto{color:var(--tenue);margin:4px 0 16px}.conti{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.conto{font:inherit;color:inherit;background:var(--su);border:1px solid var(--riga);border-radius:10px;padding:8px 14px;cursor:pointer;text-align:left;min-width:120px}
.conto b{display:block;font-size:24px;font-variant-numeric:tabular-nums}.conto span{color:var(--tenue);font-size:13px}.conto[aria-pressed=true]{border-color:var(--verde);box-shadow:inset 0 0 0 1px var(--verde)}
.filtri{display:flex;flex-wrap:wrap;gap:12px;margin:8px 0 18px}.filtri label{font-size:13px;color:var(--tenue);display:flex;flex-direction:column;gap:2px}
select{font:inherit;color:inherit;background:var(--su);border:1px solid var(--riga);border-radius:8px;padding:5px 8px}
.msg{background:var(--su);border:1px solid var(--riga);border-radius:10px;padding:12px 14px;margin:10px 0}.msg[data-pri=bloccante]{border-left:4px solid var(--rosso)}.msg[data-pri=importante]{border-left:4px solid var(--oro)}
.msg header{display:flex;flex-wrap:wrap;gap:6px;font-size:12px}.msg header span{border:1px solid var(--riga);border-radius:999px;padding:1px 8px}
.tipo{color:var(--verde)}.pri{color:var(--rosso);font-weight:600}.s-completato{color:var(--tenue)}.s-bloccato,.s-aperto{color:var(--rosso)}.s-in-corso,.s-da-verificare{color:var(--oro)}
.chi,.rif{color:var(--tenue);font-size:13px;margin:2px 0}details{margin-top:6px}summary{cursor:pointer;color:var(--verde)}
code{font-size:13px;background:rgba(127,127,127,.15);padding:1px 4px;border-radius:4px;overflow-wrap:anywhere}blockquote{margin:8px 0;padding-left:10px;border-left:3px solid var(--riga);color:var(--tenue)}
a{color:var(--verde)}ul{padding-left:20px;margin:6px 0}p{margin:6px 0}[hidden]{display:none}
</style></head><body><main>
<h1>Bacheca degli agenti</h1>
<p class="sotto">${msg.length} messaggi · l'ultimo del ${esc(msg[0]?.data || '—')} · generata da <code>docs/agenti/</code></p>
<div class="conti">${conto(s.subito.length, 'da leggere subito', 'subito')}${conto(s.richieste.length, 'richieste aperte', 'richieste')}${conto(s.prese.length, 'lavori in corso', 'prese')}${conto(s.problemi.length, 'problemi aperti', 'problemi')}${conto(s.verificare.length, 'da verificare', 'verificare')}${conto(msg.filter((m) => m.tipo === 'decisione').length, 'decisioni', 'decisioni')}${conto(msg.length, 'tutti', '')}</div>
<div class="filtri">${scelta('Area', AREE)}${scelta('Tipo', TIPI)}${scelta('Agente', agenti)}</div>
<div id="lista">${msg.map(scheda).join('\n')}</div>
<p class="sotto" id="vuoto" hidden>Nessun messaggio con questi filtri.</p>
<script>
const GRUPPI = ${JSON.stringify(Object.fromEntries(['subito', 'richieste', 'prese', 'problemi', 'verificare'].map((k) => [k, s[k].map((m) => m.id)])))};
let gruppo = '';
function filtra(){
  const f = Object.fromEntries([...document.querySelectorAll('select')].map((x) => [x.dataset.su, x.value]));
  let n = 0;
  for (const a of document.querySelectorAll('.msg')){
    const ok = (!f.area || a.dataset.area.split(' ').includes(f.area)) && (!f.tipo || a.dataset.tipo === f.tipo) && (!f.agente || a.dataset.agente === f.agente)
      && (!gruppo || (gruppo === 'decisioni' ? a.dataset.tipo === 'decisione' : GRUPPI[gruppo].includes(a.id)));
    a.hidden = !ok; if (ok) n++;
  }
  document.getElementById('vuoto').hidden = n > 0;
  for (const b of document.querySelectorAll('.conto')) b.setAttribute('aria-pressed', String(b.dataset.filtro === gruppo));
}
document.addEventListener('change', filtra);
document.addEventListener('click', (e) => { const b = e.target.closest('.conto'); if (b){ gruppo = b.dataset.filtro; filtra(); } });
filtra();
</script>
</main></body></html>`;
}
