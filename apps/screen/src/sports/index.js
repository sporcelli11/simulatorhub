// Registro statico dei giochi (MS-P2-09, docs/MULTISPORT_ARCHITECTURE.md §7). Ogni gioco avrà il suo manifest.js in
// apps/screen/src/sports/<id>/; finché nessun gioco esiste, i manifest stanno qui con stage 'in-arrivo' e servono all'hub:
// nome, colore del campo, spazio, latenza richiesta. L'ordine è quello dei campi sul pavimento, da sinistra a destra.

import { GAME_LOOK as L } from '../../../shared/games.js';

export const STAGES = Object.freeze(['in-arrivo', 'prototipo', 'beta', 'pronto']);
const LATENCY = ['veloce', 'ritmo-proprio'];

export const GAMES = Object.freeze([
  { id: 'golf', name: L['golf'].name, color: L['golf'].color, stage: 'in-arrivo', tagline: 'Uno swing, il green, la buca.', needs: { latency: 'ritmo-proprio' },
    safety: { strap: 'raccomandato', spaceM: 1.5 }, gdd: 'docs/GOLF_GAME_DESIGN.md' },
  { id: 'pickleball', name: L['pickleball'].name, color: L['pickleball'].color, stage: 'in-arrivo', tagline: 'Colpi morbidi e colpi decisi, a rete.', needs: { latency: 'veloce' },
    safety: { strap: 'raccomandato', spaceM: 1.5 }, gdd: 'docs/PICKLEBALL_GAME_DESIGN.md' },
  { id: 'table-tennis', name: L['table-tennis'].name, color: L['table-tennis'].color, stage: 'beta', tagline: 'Scambi veloci, tutto di polso.', needs: { latency: 'veloce' },
    load: () => import('./table-tennis/index.js'),
    safety: { strap: 'raccomandato', spaceM: 1 }, gdd: 'docs/TABLE_TENNIS_GAME_DESIGN.md' },
  { id: 'bowling', name: L['bowling'].name, color: L['bowling'].color, stage: 'beta', needs: { latency: 'ritmo-proprio' },
    tagline: 'Dieci birilli, un braccio, un pendolo.', load: () => import('./bowling/index.js'),
    safety: { strap: 'raccomandato', spaceM: 2 }, gdd: 'docs/BOWLING_GAME_DESIGN.md' },
  // gioco di prova del framework: non compare nell'hub, si apre solo con ?gioco=prova
  { id: 'prova', name: 'Prova', color: '#C9D6E4', stage: 'prototipo', needs: { latency: 'ritmo-proprio' }, needsController: false,
    tagline: 'Gioco di prova del framework.', load: () => import('./prova/index.js'), safety: { strap: 'raccomandato', spaceM: 1 } },
]);

/** Errori di un manifest (vuoto = valido). */
export function checkManifest(m){
  const e = [];
  if (!m || typeof m !== 'object') return ['non è un oggetto'];
  if (!/^[a-z][a-z-]{1,23}$/.test(m.id || '')) e.push('id');
  if (typeof m.name !== 'string' || !m.name || m.name.length > 24) e.push('name');
  if (!/^#[0-9A-Fa-f]{6}$/.test(m.color || '')) e.push('color');
  if (!STAGES.includes(m.stage)) e.push('stage');
  if (!LATENCY.includes(m.needs?.latency)) e.push('needs.latency');
  if (m.safety?.strap !== 'raccomandato') e.push('safety.strap');          // decisione D3: sempre raccomandato, mai obbligatorio
  if (!(m.safety?.spaceM > 0 && m.safety.spaceM <= 4)) e.push('safety.spaceM');
  return e;
}

/** Giochi visibili nell'hub: 'pronto' sempre, 'beta' con l'etichetta, gli altri solo con ?gioco=<id> o se in arrivo. */
export function visibleGames(search = ''){
  const want = new URLSearchParams(search).get('gioco');
  return GAMES.filter(g => g.stage === 'pronto' || g.stage === 'beta' || g.stage === 'in-arrivo' || g.id === want);
}

/** Un gioco si può aprire se ha un modulo da caricare ed è almeno un prototipo. */
export const playable = g => typeof g.load === 'function' && g.stage !== 'in-arrivo';

export const STAGE_TEXT = Object.freeze({ 'in-arrivo': 'In arrivo', prototipo: 'Prototipo', beta: 'Si gioca · in prova', pronto: 'Pronto' });
