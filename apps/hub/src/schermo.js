// La partita sul telefono sta tutta nello schermo (1/1/2027: foto di Sergio con la pagina che scorreva e le carte in mano
// tagliate in basso). Vale per ogni gioco, con le regole di schermo.css:
//   - html.in-partita: durante la partita la pagina non scorre e non rimbalza; a fine partita torna normale;
//   - --alto-schermo: l'altezza che si vede davvero, quando il browser non la sa dire (senza «dvh», Chrome prima del 108,
//     100vh comprende anche la barra degli indirizzi e la mano finisce sotto il bordo);
//   - la scritta del sistema ingrandita fa crescere i caratteri fino a dove le carte ci stanno (schermo.css).
// Le misure si leggono e si scrivono solo qui; il gioco non fa niente.
const radice = () => document.documentElement;

export function adattaSchermo(app){
  const tel = app?.querySelector(':scope > .tel:not(.alla-fine)') || null, html = radice();
  html.classList.toggle('in-partita', !!tel);
  if (!tel){ html.style.removeProperty('--alto-schermo'); return; }
  const alto = globalThis.innerHeight;
  html.style.removeProperty('--alto-schermo');
  if (alto > 0 && tel.getBoundingClientRect().height > alto + 1) html.style.setProperty('--alto-schermo', `${alto}px`);
  // una pagina rimasta scorsa (il telefono girato, la tastiera chiusa) torna in cima: la partita comincia dal bordo
  if (globalThis.scrollY > 0) globalThis.scrollTo(0, 0);
}
