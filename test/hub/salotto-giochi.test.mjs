// Il salotto passa per la stessa strada della partita (main.js, mostra): lo stato senza vista arriva anche alle funzioni
// dell'interfaccia del gioco. Un gioco che legge st.view senza guardare fermava il tavolo su «Che gioco?» (22/12/2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { fotogrammi } from '../../apps/hub/src/coda.js';

for (const id of readdirSync(new URL('../../games/', import.meta.url)).filter((d) => existsSync(new URL(`../../games/${d}/ui.js`, import.meta.url)))){
  test(`${id}: lo stato del salotto (senza vista) non ferma l’interfaccia`, async () => {
    const ui = (await import(`../../games/${id}/ui.js`)).default;
    const st = { table: { code: 'ABCDE', game: id, phase: 'salotto', options: {}, members: [{ id: 'a', name: 'Anna', seat: null, capo: true }] }, me: { id: 'a', seat: null } };
    for (const s of [st, { ...st, view: null }]) for (const sel of [null, 'x', { dito: 0, n: 0 }]) if (ui.keep) assert.doesNotThrow(() => ui.keep(s, sel));
    assert.doesNotThrow(() => fotogrammi(ui, st, { ...st }));
  });
}
