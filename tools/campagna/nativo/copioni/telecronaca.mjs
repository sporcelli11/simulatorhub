// La telecronaca: Marta contro Nonno a Scopa, i primi sei turni della mano, tutti giocati dai telefoni.
// La mano (telecronaca.mano.json) è una mescolata vera, scelta fra tante perché succede qualcosa da raccontare: il nonno
// lascia il settebello, Marta lo prende, il nonno fa scopa, Marta risponde con l'ultima carta. Le mosse sono quelle che
// sceglierebbe il computer «Bravo».
import { readFileSync } from 'node:fs';
import { apri } from '../registra.mjs';
const { snap, r } = JSON.parse(readFileSync(new URL('./telecronaca.mano.json', import.meta.url)));
const g = await apri({ out: process.argv[2], gioco: 'scopa', nomi: ['Nonno', 'Marta'], animali: ['orso', 'gatto'], seme: Number(process.env.SEME) || 5 });
await g.cerca(() => true); // dà il via
g.T().match = snap; await g.manda(0, { t: 'tovaglia', tovaglia: 'natale' }); await g.reale(150); await g.manda(0, { t: 'tovaglia', tovaglia: 'verde' }); await g.reale(500);
g.segna('mano', { tavola: g.stato().table, mani: g.stato().hands, posti: [0, 1].map(g.nome) });
await g.reale(2500); await g.rallenta(); await g.filma((process.env.FILMA || 'tv,tel0,tel1').split(',')); await g.att(1200);
for (const [nome, carta, take, scopa] of r){
  const seat = g.stato().turn; if (g.nome(seat) !== nome) throw new Error('turno di ' + g.nome(seat) + ', non di ' + nome);
  const i = g.telDi(seat), p = g.tel[i], c = p.locator(`[data-play="${carta}"]`).first(), b = await c.boundingBox();
  g.segna('tocco', { tel: i, nome, carta, prende: take, scopa, x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), w: Math.round(b.width), h: Math.round(b.height) });
  await g.att(300); await c.click({ position: { x: 12, y: 40 } }); await g.att(250);
  if (g.stato().hands[seat].includes(carta)){ console.log('più prese: la mossa si manda'); await g.mossa(seat, { type: 'gioca', card: carta, take }); }
  await g.att(scopa ? 4200 : take.length ? 2600 : 1700); g.segna('fatta', { tavola: g.stato().table });
}
await g.att(1500); await g.chiudi();
