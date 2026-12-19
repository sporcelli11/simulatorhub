// Lo schermo intero sul telefono e sul tablet (apps/hub/src/schermo-intero.js; richiesta di Sergio del 18/12/2026):
// la voce c'è solo dove la Fullscreen API c'è (anche con il prefisso webkit di Safari su iPad), su uno schermo da
// toccare, mai sulla TV né dentro l'app Android; il testo segue lo stato vero, anche quando si esce con il gesto del
// sistema. Su iPhone (niente Fullscreen API per la pagina) la voce non c'è: DA VERIFICARE SU IPHONE.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.location ??= { host: 'desco.example', origin: 'https://desco.example', pathname: '/', hash: '', search: '' };
globalThis.document ??= { documentElement: { dataset: {} } };
const S = await import('../../apps/hub/src/schermo-intero.js');
const { menuTavoloHTML } = await import('../../apps/hub/src/menu-tavolo.js');
const { menuScreen } = await import('../../apps/hub/src/menu.js');

/** Un document finto: fullscreenEnabled o il prefisso webkit, l'elemento a schermo intero, le chiamate fatte. */
function documento({ api = 'standard', su = false, rifiuta = false } = {}){
  const chiamate = [];
  const d = { chiamate, documentElement: { dataset: {} } };
  if (api === 'standard'){
    d.fullscreenEnabled = true;
    d.fullscreenElement = su ? d.documentElement : null;
    d.documentElement.requestFullscreen = (o) => { chiamate.push(['entra', o]); if (rifiuta) return Promise.reject(new TypeError('no')); d.fullscreenElement = d.documentElement; return Promise.resolve(); };
    d.exitFullscreen = () => { chiamate.push(['esci']); d.fullscreenElement = null; return Promise.resolve(); };
  } else if (api === 'webkit'){
    d.webkitFullscreenEnabled = true;
    d.webkitFullscreenElement = su ? d.documentElement : null;
    d.documentElement.webkitRequestFullscreen = () => { chiamate.push(['entra-webkit']); d.webkitFullscreenElement = d.documentElement; };
    d.webkitExitFullscreen = () => { chiamate.push(['esci-webkit']); d.webkitFullscreenElement = null; };
  } else if (api === 'iphone'){
    d.fullscreenEnabled = false;   // Safari su iPhone: lo schermo intero solo per i video
  }
  return d;
}
const loc = (hash = '#/') => ({ host: 'desco.games', origin: 'https://desco.games', pathname: '/', hash });
const opz = (d, x = {}) => ({ d, loc: loc(), tocco: true, app: null, ...x });

test('la voce c’è solo dove la Fullscreen API c’è, su uno schermo da toccare, mai sulla TV né dentro l’app', () => {
  assert.equal(S.mostraSchermoIntero(opz(documento())), true, 'Chrome su Android');
  assert.equal(S.mostraSchermoIntero(opz(documento({ api: 'webkit' }))), true, 'Safari su iPad, con il prefisso');
  assert.equal(S.mostraSchermoIntero(opz(documento({ api: 'iphone' }))), false, 'Safari su iPhone: niente voce');
  assert.equal(S.mostraSchermoIntero(opz(documento({ api: 'nessuna' }))), false);
  assert.equal(S.mostraSchermoIntero(opz(null)), false);
  assert.equal(S.mostraSchermoIntero(opz(documento(), { tocco: false })), false, 'sul computer c’è il tasto del browser');
  assert.equal(S.mostraSchermoIntero(opz(documento(), { app: { collegaTv(){} } })), false, 'dentro l’app Desco per Android');
  const ricevitore = documento(); ricevitore.documentElement.dataset.ricevitore = '1';
  assert.equal(S.mostraSchermoIntero(opz(ricevitore)), false, 'il ricevitore Cast sulla TV');
  for (const h of ['#/tv/ABCDE', '#/tv']) assert.equal(S.mostraSchermoIntero(opz(documento(), { loc: loc(h) })), false, h);
  for (const h of ['#/', '#/t/ABCDE', '#/come', '#/tvx', '']) assert.equal(S.mostraSchermoIntero(opz(documento(), { loc: loc(h) })), true, h);
});

test('il testo e l’icona seguono lo stato: «Schermo intero» fuori, «Esci dallo schermo intero» dentro', () => {
  assert.equal(S.voceSchermoInteroHTML('voce', opz(documento({ api: 'iphone' }))), '');
  const fuori = S.voceSchermoInteroHTML('voce', opz(documento()));
  assert.match(fuori, /^<button type="button" class="voce" data-act="schermo-intero"><svg[^>]*data-ico="schermo-intero"[^]*<\/svg><span>Schermo intero<\/span><\/button>$/);
  const dentro = S.voceSchermoInteroHTML('voce-link', opz(documento({ su: true })));
  assert.match(dentro, /class="voce-link" data-act="schermo-intero"><svg[^>]*data-ico="schermo-normale"[^]*<span>Esci dallo schermo intero<\/span>/);
  assert.match(S.voceSchermoInteroHTML('voce', opz(documento({ api: 'webkit', su: true }))), /Esci dallo schermo intero/);
  assert.ok(!/aria-pressed/.test(fuori + dentro), 'il nome cambia già con lo stato');
});

test('cambiaSchermoIntero: entra con requestFullscreen (o webkit su iPad), esce con exitFullscreen; un rifiuto non rompe niente', async () => {
  const d = documento();
  assert.equal(await S.cambiaSchermoIntero(d), true);
  assert.deepEqual(d.chiamate, [['entra', { navigationUI: 'hide' }]]);
  assert.equal(S.aSchermoIntero(d), true);
  assert.equal(await S.cambiaSchermoIntero(d), true);
  assert.deepEqual(d.chiamate.at(-1), ['esci']);
  assert.equal(S.aSchermoIntero(d), false);
  const w = documento({ api: 'webkit' });
  assert.equal(await S.cambiaSchermoIntero(w), true);
  assert.equal(S.aSchermoIntero(w), true);
  assert.equal(await S.cambiaSchermoIntero(w), true);
  assert.deepEqual(w.chiamate, [['entra-webkit'], ['esci-webkit']]);
  assert.equal(await S.cambiaSchermoIntero(documento({ rifiuta: true })), false);
  assert.equal(await S.cambiaSchermoIntero(documento({ api: 'iphone' })), false);
  assert.equal(await S.cambiaSchermoIntero(null), false);
});

test('uscendo con il gesto del sistema, le voci sullo schermo cambiano parole e icona', () => {
  const d = documento({ su: true });
  const voci = [{ innerHTML: '' }, { innerHTML: '' }];
  d.querySelectorAll = (sel) => { assert.equal(sel, '[data-act="schermo-intero"]'); return voci; };
  S.aggiornaVociSchermoIntero(d);
  assert.ok(voci.every((v) => /data-ico="schermo-normale"[^]*<span>Esci dallo schermo intero<\/span>/.test(v.innerHTML)));
  d.fullscreenElement = null;   // il tasto «indietro» di Android
  S.aggiornaVociSchermoIntero(d);
  assert.ok(voci.every((v) => /data-ico="schermo-intero"[^]*<span>Schermo intero<\/span>/.test(v.innerHTML)));
});

test('la voce sta nel menu «⋯» del tavolo (Questo telefono) e in «Come funziona › Altro», solo dove funziona', () => {
  const st = { me: { id: 'a', seat: 0 }, table: { phase: 'partita', game: 'scopa', members: [{ id: 'a', name: 'Anna', seat: 0 }, { id: 'b', name: 'Bruno', seat: 1 }] } };
  const menu = () => menuTavoloHTML({ code: 'ABCDE', st, modo: 'telefoni', vibra: false });
  const come = () => menuScreen({ view: 'come' }).html;
  const prima = { document: globalThis.document, matchMedia: globalThis.matchMedia };
  try {
    // senza la Fullscreen API (iPhone, le prove in Node): niente voce
    globalThis.document = documento({ api: 'iphone' });
    globalThis.matchMedia = () => ({ matches: true });
    assert.ok(!/data-act="schermo-intero"/.test(menu() + come()));
    // con la Fullscreen API e il dito: la voce, una volta in ognuno
    globalThis.document = documento();
    const m = menu(), c = come();
    assert.equal((m.match(/data-act="schermo-intero"/g) || []).length, 1);
    assert.equal((c.match(/data-act="schermo-intero"/g) || []).length, 1);
    const telefono = m.slice(m.indexOf('mt-telefono'));
    assert.match(telefono, /<button type="button" class="voce" data-act="schermo-intero">/, 'nella sezione «Questo telefono»');
    assert.match(c.slice(c.indexOf('come-altro')), /<button type="button" class="voce-link" data-act="schermo-intero">[^]*<span>Schermo intero<\/span>/);
    // sul computer (niente dito) la voce non c'è
    globalThis.matchMedia = () => ({ matches: false });
    assert.ok(!/data-act="schermo-intero"/.test(menu() + come()));
  } finally {
    globalThis.document = prima.document;
    if (prima.matchMedia) globalThis.matchMedia = prima.matchMedia; else delete globalThis.matchMedia;
  }
});
