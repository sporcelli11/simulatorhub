// Scopa: Marta tocca una carta sul telefono, la carta arriva sulla TV e fa scopa.
import { apri } from '../registra.mjs';
const g = await apri({ out: process.argv[2], gioco: 'scopa', nomi: ['Marta', 'Nonno', 'Luca', 'Giulia'], animali: ['gatto', 'orso', 'volpe', 'coniglio'], seme: Number(process.env.SEME) || 2 });
const me = () => g.posto('Marta');
// al primo turno di Marta c'è una carta che prende tutto il tavolo (tre o quattro carte)
const scopa = (m = g.partita()) => m.legal(me()).find((a) => a.take?.length >= 3 && a.take.length === m.state().table.length);
await g.cerca((s, m) => s.turn === me() && !!scopa(m));
await g.reale(3000); await g.rallenta(); await g.filma((process.env.FILMA || 'tv,tel0').split(','));
const a = scopa(); g.segna('mano', { azione: a, tavola: g.stato().table, mano: g.stato().hands[me()] }); await g.att(1500);
const p = g.tel[0], c = p.locator(`.mano [data-play="${a.card}"], .tel-mano [data-play="${a.card}"]`).first(); const b = await c.boundingBox();
g.segna('tocco', { tel: 0, x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), w: Math.round(b.width), h: Math.round(b.height) });
await g.att(300); await c.click({ position: { x: 12, y: 40 } }); await g.reale(500);
if (g.stato().table.length && g.stato().hands[me()].includes(a.card)){ // più prese con la stessa carta: si tocca il gruppo
  const d = p.locator('.tel [data-drop].acceso, .sc-gruppo').first(); if (await d.count()) await d.click(); await g.reale(400); if (g.stato().hands[me()].includes(a.card)) await g.mossa(me(), a); }
g.segna('presa'); await g.att(6500); await g.chiudi();
