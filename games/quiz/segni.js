// Quiz · i disegni degli argomenti (1/1/2027), disegnati da zero: un tratto solo, come le icone dell'app (icons.js), con
// un colore per argomento. Stanno qui e non in icons.js perché non sono comandi: accompagnano sempre il nome scritto.
// Li usano la scelta al tavolo (salotto.js, argomentiHTML) e la domanda (ui.js).
const D = {
  tutte: '<path d="M3.5 7h3.2c4.6 0 5.6 10 10.3 10h3.5"/><path d="M3.5 17h3.2c1.7 0 2.9-1.3 3.9-3M13 10c1-1.7 2.2-3 4-3h3.5"/><path d="M18 4.5 20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5"/>',
  storia: '<path d="M3.5 9 12 4l8.5 5zM5.5 9v8.5M10 9v8.5M14 9v8.5M18.5 9v8.5M3.5 20.5h17M4.5 17.5h15"/>',
  geografia: '<path d="M12 21.5s-6.5-6.3-6.5-11.3a6.5 6.5 0 0 1 13 0c0 5-6.5 11.3-6.5 11.3z"/><circle cx="12" cy="10" r="2.4"/>',
  scienza: '<path d="M9.5 3h5M10.3 3v6.2L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3l-5.5-8.8V3"/><path d="M7.5 15h9"/>',
  cinema: '<rect x="3" y="9.5" width="18" height="11" rx="2"/><path d="M3.3 9.3 2.8 6.2l17-3 .5 3zM8 5.3l1.8 2.9M13.2 4.4l1.8 2.9"/>',
  musica: '<circle cx="7" cy="17.5" r="2.8"/><circle cx="17" cy="15.5" r="2.8"/><path d="M9.8 17.5V6l10-2v11.5M9.8 9.8l10-2"/>',
  sport: '<circle cx="12" cy="12" r="9"/><path d="m12 7.8 4 2.9-1.5 4.7h-5L8 10.7zM12 7.8V3M16 10.7l4.5-1.5M14.5 15.4l2.8 3.8M9.5 15.4l-2.8 3.8M8 10.7 3.5 9.2"/>',
  libri: '<path d="M12 6.5C10 4.8 7 4.3 3 4.5v13.5c4-.2 7 .3 9 2 2-1.7 5-2.2 9-2V4.5c-4-.2-7 .3-9 2zM12 6.5V20"/>',
  cucina: '<path d="M4 10.5h16v5a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 4 15.5zM2 12.5h2M20 12.5h2"/><path d="M9 7.5c-1-1.3 1-2.2 0-4M14 7.5c-1-1.3 1-2.2 0-4"/>',
  giochi: '<rect x="3" y="8.5" width="12.5" height="12.5" rx="2.8"/><path d="M8 5.8 9.3 4.5a2.5 2.5 0 0 1 2.8-.5l6.8 2.7a2.5 2.5 0 0 1 1.5 3l-1.7 5.7"/><circle cx="6.8" cy="12.3" r="1.2" fill="currentColor"/><circle cx="11.7" cy="17.2" r="1.2" fill="currentColor"/>',
  feste: '<rect x="3.5" y="9" width="17" height="4" rx="1"/><path d="M5 13v7.5h14V13M12 9v11.5M12 9C8 9 6.5 7.5 7 5.5s4-1.5 5 3.5c1-5 4.5-5.5 5-3.5S16 9 12 9z"/>',
};
/** Il disegno di un argomento ('' se non c'è). Il colore viene da data-arg (style.css). */
export const segnoArgomento = (k) => (D[k] ? `<span class="segno-arg" data-arg="${k}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">${D[k]}</svg></span>` : '');
export const SEGNI = Object.freeze(Object.keys(D));
