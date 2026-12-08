// Desco · chi sei al tavolo (G14, piano «Ora»): l'animale e il colore, scelti sul telefono e ricordati lì (net.js).
// La scelta sta nel foglio del nome («Cambia») e si apre dalla pagina del nome con «Cambia animale». Un tocco su un
// animale o su un colore lo salva subito; al tavolo arriva con il saluto (ciao) quando si salva il nome o ci si siede.
import { ANIMALI, COLORI } from '../../../packages/giocatore/src/avatar.js';
import { animaleSVG } from './animali.js';
import { pedinaHTML } from './dati.js';

/** La pedina di questo telefono, grande: l'animale nel suo colore (0: il primo colore, il tavolo darà quello libero). */
export const miaPedina = ({ animale, colore, nome = '' }) => pedinaHTML({ nome, animale, colore: colore || 1, grande: true, classe: 'mia-pedina' });

/** La griglia dei 24 animali e la fila degli 8 colori: radiogroup, il segnato ha aria-checked. */
export function sceltaGiocatoreHTML({ animale, colore }){
  const animali = ANIMALI.map((a) => `<button type="button" role="radio" class="scelta-animale g${colore || 1}" data-act="animale" data-id="${a.id}" aria-checked="${a.id === animale}" aria-label="${a.nome}">${animaleSVG(a.id)}</button>`).join('');
  const colori = Array.from({ length: COLORI }, (_, i) => i + 1).map((c) => `<button type="button" role="radio" class="scelta-colore g${c}" data-act="colore" data-val="${c}" aria-checked="${c === (colore || 1)}" aria-label="Colore ${c}"></button>`).join('');
  return `<div class="scelta-giocatore"><div class="griglia-animali" role="radiogroup" aria-label="Il tuo animale">${animali}</div>
    <div class="fila-colori" role="radiogroup" aria-label="Il tuo colore">${colori}</div></div>`;
}

/** Dopo un tocco: segna la scelta nella pagina e rifà le pedine di prova (senza ridisegnare tutto). */
export function segnaScelta(radice, { animale, colore }){
  if (!radice) return;
  for (const b of radice.querySelectorAll('[data-act="animale"]')){
    b.setAttribute('aria-checked', String(b.dataset.id === animale));
    b.className = `scelta-animale g${colore || 1}`;
  }
  for (const b of radice.querySelectorAll('[data-act="colore"]')) b.setAttribute('aria-checked', String(Number(b.dataset.val) === (colore || 1)));
  for (const p of document.querySelectorAll('.mia-pedina')) p.outerHTML = miaPedina({ animale, colore });
}
