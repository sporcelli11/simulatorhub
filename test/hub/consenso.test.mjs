// Cookie e statistiche (G28, 19/12/2026): il riquadro del consenso, la scelta sul telefono, la visita in attesa che
// parte solo con «Accetta», la campagna che net.js manda solo con «Accetta». Il legale chiede il banner sempre e che
// dica con quali strumenti e come si contano le visite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { consenso, scegli, bannerHTML, sceltaHTML, TESTI_CONSENSO, CHIAVE_CONSENSO, VERSIONE_CONSENSO, COOKIE_POLICY } from '../../apps/hub/src/consenso.js';
import { INFORMATIVA } from '../../apps/hub/src/conto.js';

const memoria = (iniziale = {}) => { const m = new Map(Object.entries(iniziale)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };

test('consenso: nessuna scelta, «si», «no»; una versione di prima o un valore rotto non valgono', () => {
  assert.equal(consenso(memoria()), null);
  assert.equal(consenso(undefined), null);
  assert.equal(consenso(memoria({ [CHIAVE_CONSENSO]: JSON.stringify({ v: VERSIONE_CONSENSO, scelta: 'si' }) })), 'si');
  assert.equal(consenso(memoria({ [CHIAVE_CONSENSO]: JSON.stringify({ v: VERSIONE_CONSENSO, scelta: 'no' }) })), 'no');
  assert.equal(consenso(memoria({ [CHIAVE_CONSENSO]: JSON.stringify({ v: VERSIONE_CONSENSO - 1, scelta: 'si' }) })), null);
  assert.equal(consenso(memoria({ [CHIAVE_CONSENSO]: '{rotto' })), null);
  assert.equal(consenso(memoria({ [CHIAVE_CONSENSO]: JSON.stringify({ v: VERSIONE_CONSENSO, scelta: 'forse' }) })), null);
});

test('scegli: «Accetta» manda la visita in attesa una volta; «Rifiuta» la butta; la scelta resta con versione e giorno', async () => {
  const st = memoria(), chiamate = [];
  const rete = (u, o) => { chiamate.push([u, o]); return Promise.resolve({ status: 200 }); };
  globalThis.__descoVisita = '?v=1&a=campagna&s=instagram';
  scegli('si', { st, rete, oggi: new Date('2026-12-19T20:00:00Z') });
  assert.deepEqual(chiamate.map(([u]) => u), ['/api/stato?v=1&a=campagna&s=instagram']);
  assert.equal(chiamate[0][1].credentials, 'same-origin');
  assert.deepEqual(JSON.parse(st.getItem(CHIAVE_CONSENSO)), { v: VERSIONE_CONSENSO, p: 1, scelta: 'si', giorno: '2026-12-19' });
  scegli('si', { st, rete });
  assert.equal(chiamate.length, 1, 'la visita parte una volta sola');
  globalThis.__descoVisita = '?v=1&a=diretto';
  scegli('no', { st, rete });
  assert.equal(chiamate.length, 1, 'con «Rifiuta» niente');
  assert.equal(globalThis.__descoVisita, '');
  assert.equal(consenso(st), 'no');
  scegli('boh', { st, rete });
  assert.equal(consenso(st), 'no', 'una scelta che non esiste non cambia niente');
  delete globalThis.__descoVisita;
});

test('il riquadro: dice gli strumenti e che cosa si conta, due pulsanti uguali, il link all’informativa sui cookie', () => {
  const html = bannerHTML();
  assert.match(html, /due strumenti di Cloudflare, Workers Analytics Engine e Web Analytics/);
  assert.match(html, /possono andare negli Stati Uniti/);
  assert.match(html, /la tua visita, il tipo di dispositivo e il link da cui arrivi/);
  assert.match(html, /quante persone sono sul sito in quel momento/);
  assert.match(html, /cookie dell’account/);
  const pulsanti = [...html.matchAll(/<button class="([^"]+)" type="button" data-consenso="(si|no)">([^<]+)<\/button>/g)];
  assert.deepEqual(pulsanti.map((m) => [m[2], m[3]]), [['no', 'Rifiuta'], ['si', 'Accetta']]);
  assert.equal(pulsanti[0][1], pulsanti[1][1], 'rifiutare è facile come accettare: stesso aspetto');
  assert.equal(COOKIE_POLICY, INFORMATIVA.cookie);
  assert.ok(html.includes(`href="${INFORMATIVA.cookie}"`));
  // parole che Desco non usa (CLAUDE.md, scrittura-desco)
  const testi = Object.values(TESTI_CONSENSO).join(' ');
  assert.doesNotMatch(testi, /soldi|scommess|vincit|per sempre|senza pubblicità|—|–|!/i);
  assert.match(sceltaHTML(memoria()), /Non hai ancora scelto[\s\S]*data-consenso="rivedi"[\s\S]*Cambia la scelta/);
  assert.match(sceltaHTML(memoria({ [CHIAVE_CONSENSO]: JSON.stringify({ v: VERSIONE_CONSENSO, scelta: 'si' }) })), /Hai accettato/);
});

test('net.js manda la campagna solo con «Accetta»; main.js monta il riquadro, ma non sulla TV né sul ricevitore', () => {
  const net = readFileSync(new URL('../../apps/hub/src/net.js', import.meta.url), 'utf8');
  assert.match(net, /const campagna = consenso\(\) === 'si' &&/);
  const main = readFileSync(new URL('../../apps/hub/src/main.js', import.meta.url), 'utf8');
  assert.match(main, /avviaConsenso\(\{ tv: schermoTV\(\) \|\| \/\[\?&\]ricevitore=\/\.test\(location\.search\)/);
  // CSS che regge i browser delle TV (CLAUDE.md)
  const css = readFileSync(new URL('../../apps/hub/src/componenti.css', import.meta.url), 'utf8');
  const blocco = css.slice(css.indexOf('/* «Cookie e statistiche»')).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(blocco, /:has\(|color-mix|&\s*[.:{]/);
});

test('Web Analytics: lo script parte solo con un token, una volta, con il token nel data-cf-beacon', async () => {
  const { avviaWebAnalytics, WEB_ANALYTICS_SCRIPT } = await import('../../apps/hub/src/consenso.js');
  const messi = [];
  const doc = { head: { appendChild: (n) => messi.push(n) }, getElementById: (id) => messi.find((n) => n.id === id) || null,
    createElement: () => ({ attrs: {}, setAttribute(k, v){ this.attrs[k] = v; } }) };
  assert.equal(avviaWebAnalytics(doc, ''), false, 'senza token non parte niente');
  assert.equal(avviaWebAnalytics(doc, 'abc'), true);
  assert.equal(avviaWebAnalytics(doc, 'abc'), false, 'una volta sola');
  assert.equal(messi.length, 1);
  assert.equal(messi[0].src, WEB_ANALYTICS_SCRIPT);
  assert.deepEqual(JSON.parse(messi[0].attrs['data-cf-beacon']), { token: 'abc', spa: true });
});
