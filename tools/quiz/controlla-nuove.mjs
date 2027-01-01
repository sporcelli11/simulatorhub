import fs from 'node:fs';
const dir = new URL('.', import.meta.url).pathname, R = `${dir}../../`;
const righe = ['1','2','3'].flatMap((n) => fs.readFileSync(`${dir}nuove-${n}.txt`, 'utf8').split('\n').filter((r) => r && r[0] !== '#'));
const { DOMANDE } = await import(`${R}games/quiz/domande.js`);
const { dizionario } = await import(`${R}tools/testi/inglese.mjs`);
const { d } = dizionario(R), nuovo = new Map(), visti = new Set(DOMANDE.map((x) => x[0]));
for (const r of righe){
  const [, , , q, ...x] = r.split('|'), it = [q, ...x.slice(0, 4)], en = x.slice(4).map((t, i) => (t === '=' ? it[i] : t));
  const e = (m) => console.log(`${m}: ${q}`);
  if (visti.has(q)) e('DOPPIA'); visti.add(q);
  if (q.length > 90) e(`lunga ${q.length}`); if (!/\?$/.test(q) || !/\?$/.test(en[0])) e('senza ?');
  for (const t of it.slice(1)) if (t.length > 32) e(`risposta ${t.length} ${t}`);
  if (en[0].length > 100) e(`EN lunga ${en[0].length}`); for (const t of en.slice(1)) if (t.length > 34) e(`EN risposta ${t}`);
  if (/soldi|scommess|vincit|\beuro\b|['"]/i.test(it.join(' ')) || /['"]/.test(en.join(' '))) e('parola/apostrofo');
  const fin = it.map((t, i) => { const v = d.get(t) ?? nuovo.get(t); if (v != null && v !== en[i]) e(`inglese «${t}»: c’è «${v}», ora «${en[i]}»`); nuovo.set(t, v ?? en[i]); return v ?? en[i]; });
  if (new Set(fin.slice(1)).size < 4 || new Set(it.slice(1)).size < 4) e('risposte uguali');
  if (it.slice(1).some((t) => t !== it[1] && t.length >= it[1].length) === false && it[1].length > 8 + Math.max(...it.slice(2).map((t) => t.length))) e('giusta troppo lunga');
}
console.log(righe.length, 'domande');
