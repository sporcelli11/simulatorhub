// Desco · figurine animate degli eventi (brief dell'11/12/2026 «feedback visivi e animazioni»; 13-movimento-e-feedback.md).
// Una figurina è un disegnino di 64×64 che si muove una volta sola, accanto al titolo di una scena («Busso!» con il
// pugno che bussa, «Venduta» con il martelletto) o dentro un posto e nel risultato (un segno che si anima una volta).
// Ogni gioco ha le sue: il Mercante il martelletto, l'Asino l'asino, il Cucù l'uccellino che esce dall'orologio.
// Regole del movimento (figurine.css): solo transform e opacity, una volta (mai in loop), al più 1,6 s, niente filtri;
// con «meno movimento» (prefers-reduced-motion) la figurina resta ferma. Disegni nostri, fatti da zero.
// Qui niente regole di gioco: il gioco decide QUANDO (dalla vista del tavolo), qui c'è solo COME si vede.

const INK = '#2B2A33', ORO = '#F2B33D', ORO_S = '#C98A16', ROSSO = '#D9483B', VERDE = '#2F8A4E', BLU = '#3F7CF0', AVORIO = '#FBF5E6', LEGNO = '#9A6233';

const F = {
  // Mercante: il martelletto dell'asta che batte («Venduta»)
  martelletto: `<ellipse class="fg-ombra" cx="32" cy="56" rx="20" ry="3.2" fill="#000" opacity=".22"/>
    <rect x="12" y="48" width="40" height="7" rx="2" fill="${LEGNO}" stroke="${INK}" stroke-width="2"/>
    <g class="fg-colpo"><path d="M14 46L10 40M32 44V37M50 46L54 40" stroke="${ORO}" stroke-width="3" stroke-linecap="round"/></g>
    <g class="fg-martello"><path d="M27 37L50 9" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M27 37L50 9" stroke="${LEGNO}" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M21.7 24.7L40 40.1L32.3 49.3L14 33.9Z" fill="#B97A3F" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></g>`,
  // Asino: la testa dell'asino che muove le orecchie (chi resta con l'asino)
  asino: `<g class="fg-orecchio-s"><path d="M20 22C14 10 14 4 18 2C24 6 26 14 26 22Z" fill="#9C9AA3" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M20 18C17 11 17 7 19 5C22 8 23 13 23 18Z" fill="#E7B9C2"/></g>
    <g class="fg-orecchio-d"><path d="M44 22C50 10 50 4 46 2C40 6 38 14 38 22Z" fill="#9C9AA3" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M44 18C47 11 47 7 45 5C42 8 41 13 41 18Z" fill="#E7B9C2"/></g>
    <g class="fg-testa"><path d="M18 26C18 18 46 18 46 26L48 44C49 54 42 60 32 60C22 60 15 54 16 44Z" fill="#AEACB5" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M21 46C21 41 43 41 43 46C43 54 38 58 32 58C26 58 21 54 21 46Z" fill="#E6E1D6" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="27" cy="48" rx="1.8" ry="2.4" fill="${INK}"/><ellipse cx="37" cy="48" rx="1.8" ry="2.4" fill="${INK}"/>
    <circle cx="24" cy="33" r="3" fill="${INK}"/><circle cx="40" cy="33" r="3" fill="${INK}"/><circle cx="25" cy="32" r="1" fill="#fff"/><circle cx="41" cy="32" r="1" fill="#fff"/>
    <path d="M27 54Q32 57 37 54" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    <path d="M26 20C28 15 31 17 32 13C33 17 36 15 38 20Z" fill="#6E6A75"/></g>`,
  // Cucù: l'orologio a casetta che apre lo sportello e ne esce l'uccellino
  cucu: `<path d="M8 26L32 6L56 26Z" fill="${ROSSO}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <rect x="13" y="25" width="38" height="31" rx="2" fill="${LEGNO}" stroke="${INK}" stroke-width="2"/>
    <circle cx="32" cy="44" r="8" fill="${AVORIO}" stroke="${INK}" stroke-width="2"/><path d="M32 39V44L35 46" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <rect x="26" y="25" width="12" height="9" fill="#3A2416"/>
    <g class="fg-uccello"><ellipse cx="32" cy="27" rx="7" ry="5.5" fill="${ORO}" stroke="${INK}" stroke-width="2"/><path d="M38 26L45 25L38 29Z" fill="#F28C38" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="34" cy="25.5" r="1.4" fill="${INK}"/></g>
    <rect class="fg-sportello" x="26" y="25" width="12" height="9" fill="#C58A4E" stroke="${INK}" stroke-width="1.5"/>`,
  // vita persa (Cucù, Trentuno): il cuore che si incrina e cade
  cuore: `<g class="fg-cuore-s"><path d="M32 54L12 34C4 26 10 12 21 12C27 12 30 16 32 20L29 30L34 36L30 46Z" fill="${ROSSO}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></g>
    <g class="fg-cuore-d"><path d="M32 54L52 34C60 26 54 12 43 12C37 12 34 16 32 20L29 30L34 36L30 46Z" fill="#E8655A" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></g>`,
  // Trentuno: il pugno che bussa due volte sul tavolo («Busso!»)
  bussa: `<rect x="6" y="50" width="52" height="7" rx="2" fill="${LEGNO}" stroke="${INK}" stroke-width="2"/>
    <g class="fg-onda"><path d="M14 46Q10 42 12 38M50 46Q54 42 52 38" stroke="${ORO}" stroke-width="3" fill="none" stroke-linecap="round"/></g>
    <g class="fg-pugno"><path d="M22 30C22 24 26 22 30 22H40C45 22 47 26 47 30V40C47 46 43 49 38 49H29C25 49 22 46 22 42Z" fill="#F2C9A5" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M29 22V30M35 22V30M41 23V30" stroke="${INK}" stroke-width="1.6"/><path d="M22 34C18 34 17 40 21 41" fill="#F2C9A5" stroke="${INK}" stroke-width="2"/>
    <rect x="28" y="6" width="14" height="17" rx="3" fill="${BLU}" stroke="${INK}" stroke-width="2"/></g>`,
  // Sette e mezzo: la carta che sballa con uno sbuffo
  sballato: `<g class="fg-sbuffo"><circle cx="14" cy="18" r="7" fill="#D7D2C8"/><circle cx="50" cy="16" r="6" fill="#D7D2C8"/><circle cx="54" cy="38" r="5" fill="#D7D2C8"/><circle cx="10" cy="40" r="5" fill="#D7D2C8"/></g>
    <g class="fg-carta"><rect x="20" y="10" width="24" height="38" rx="3" fill="${AVORIO}" stroke="${INK}" stroke-width="2"/>
    <path d="M26 20L38 38M38 20L26 38" stroke="${ROSSO}" stroke-width="4" stroke-linecap="round"/></g>
    <g class="fg-stelline"><path d="M8 52L11 55M56 52L53 55M32 58V62" stroke="${ORO}" stroke-width="3" stroke-linecap="round"/></g>`,
  // stelline che brillano (Sette e mezzo, premi)
  stelle: `<g class="fg-stella fg-s1"><path d="M32 6L37 22L54 22L40 32L45 48L32 38L19 48L24 32L10 22L27 22Z" fill="${ORO}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></g>
    <g class="fg-stella fg-s2"><path d="M10 44L12 50L18 52L12 54L10 60L8 54L2 52L8 50Z" fill="${ORO}"/></g>
    <g class="fg-stella fg-s3"><path d="M54 40L56 45L61 47L56 49L54 54L52 49L47 47L52 45Z" fill="${ORO}"/></g>`,
  // Tombola: le palline che saltano fuori dal sacchetto (ambo, terno…)
  palline: `<path d="M14 34C14 28 50 28 50 34L54 54C55 60 9 60 10 54Z" fill="#B23A2E" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M18 31Q32 38 46 31" fill="none" stroke="${ORO}" stroke-width="2.5"/>
    <g class="fg-pallina fg-p1"><circle cx="22" cy="24" r="7" fill="${AVORIO}" stroke="${INK}" stroke-width="2"/><circle cx="22" cy="24" r="3.2" fill="${ROSSO}"/></g>
    <g class="fg-pallina fg-p2"><circle cx="32" cy="18" r="7" fill="${AVORIO}" stroke="${INK}" stroke-width="2"/><circle cx="32" cy="18" r="3.2" fill="${VERDE}"/></g>
    <g class="fg-pallina fg-p3"><circle cx="42" cy="24" r="7" fill="${AVORIO}" stroke="${INK}" stroke-width="2"/><circle cx="42" cy="24" r="3.2" fill="${BLU}"/></g>`,
  // Gioco dell'oca: l'oca che salta in avanti
  oca: `<ellipse class="fg-ombra" cx="32" cy="58" rx="16" ry="3" fill="#000" opacity=".2"/>
    <g class="fg-salto"><path d="M14 38C14 30 22 26 32 28C38 22 38 12 44 10C50 8 54 13 52 18L48 18C46 22 44 30 46 36C48 46 38 52 28 50C20 49 14 45 14 38Z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M52 16L60 18L52 21Z" fill="#F28C38" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="47" cy="14" r="1.6" fill="${INK}"/>
    <path d="M18 38C24 42 32 42 38 38" fill="none" stroke="#C9C3B6" stroke-width="2"/>
    <path d="M28 50L26 56H32M36 50L36 56H42" stroke="#F28C38" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  // Gioco dell'oca: i due dadi che rotolano
  dadi: `<g class="fg-dado fg-d1"><rect x="6" y="22" width="24" height="24" rx="5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="12" cy="28" r="2.4" fill="${INK}"/><circle cx="18" cy="34" r="2.4" fill="${INK}"/><circle cx="24" cy="40" r="2.4" fill="${INK}"/></g>
    <g class="fg-dado fg-d2"><rect x="34" y="18" width="24" height="24" rx="5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="40" cy="24" r="2.4" fill="${ROSSO}"/><circle cx="52" cy="24" r="2.4" fill="${ROSSO}"/><circle cx="40" cy="36" r="2.4" fill="${ROSSO}"/><circle cx="52" cy="36" r="2.4" fill="${ROSSO}"/></g>`,
  // Gioco dell'oca: fermo un giro (pozzo, prigione, locanda): le sbarre che scendono
  gabbia: `<rect x="10" y="12" width="44" height="44" rx="4" fill="#3A4A44" stroke="${INK}" stroke-width="2"/>
    <circle cx="32" cy="38" r="9" fill="${ORO}" stroke="${INK}" stroke-width="2"/><path d="M28 37H30M34 37H36M29 42Q32 40 35 42" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <g class="fg-sbarre"><path d="M18 8V58M28 8V58M36 8V58M46 8V58" stroke="#C9CDD2" stroke-width="3.5" stroke-linecap="round"/><path d="M12 10H52" stroke="#C9CDD2" stroke-width="4" stroke-linecap="round"/></g>`,
  // arrivo (Oca 63, fine di una corsa): la bandiera a scacchi che sventola
  traguardo: `<rect x="14" y="6" width="3.5" height="54" rx="1.7" fill="${LEGNO}" stroke="${INK}" stroke-width="1.5"/>
    <g class="fg-bandiera"><path d="M18 8C28 4 36 14 52 9V33C36 38 28 28 18 32Z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M18 8V20C23 18 26 19 29 20V9C26 8 22 7 18 8ZM29 20V31C33 32 37 34 41 33V22C37 23 33 21 29 20ZM41 10V22C45 22 48 21 52 21V9C48 10 45 11 41 10Z" fill="${INK}"/></g>`,
  // Quiz: risposta giusta, la spunta che si disegna
  giusto: `<circle cx="32" cy="32" r="24" fill="${VERDE}" stroke="${INK}" stroke-width="2"/>
    <path class="fg-spunta" d="M20 33L28 41L45 23" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
    <g class="fg-stella fg-s3"><path d="M54 6L56 11L61 13L56 15L54 20L52 15L47 13L52 11Z" fill="${ORO}"/></g>`,
  // Quiz: risposta sbagliata, la croce che scuote la testa
  sbagliato: `<g class="fg-no"><circle cx="32" cy="32" r="24" fill="${ROSSO}" stroke="${INK}" stroke-width="2"/>
    <path d="M23 23L41 41M41 23L23 41" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>`,
  // Nomi, cose, città: la mano aperta dello «Stop!»
  stop: `<g class="fg-mano"><path d="M20 30V14C20 11 25 11 25 14V27V9C25 6 30 6 30 9V27V8C30 5 35 5 35 8V27V11C35 8 40 8 40 11V32L44 26C46 23 50 25 49 28L42 44C39 51 34 56 27 56C22 56 20 52 20 46Z" fill="#F2C9A5" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></g>
    <g class="fg-onda"><path d="M10 20Q6 28 10 36M54 14Q58 20 56 26" stroke="${ROSSO}" stroke-width="3" fill="none" stroke-linecap="round"/></g>`,
  // Mimi: le mani che applaudono (parola indovinata)
  applauso: `<g class="fg-mano-s"><path d="M30 52C20 50 14 42 16 32L20 16C21 13 25 14 25 17L24 28L29 12C30 9 34 10 33 13L29 28L34 14C35 11 39 12 38 15L33 30" fill="#F2C9A5" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></g>
    <g class="fg-mano-d"><path d="M34 52C44 50 50 42 48 32L44 16C43 13 39 14 39 17L40 28L35 12C34 9 30 10 31 13L35 28L30 14C29 11 25 12 26 15L31 30" fill="#E9B98F" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></g>
    <g class="fg-onda"><path d="M32 6V2M20 8L17 4M44 8L47 4" stroke="${ORO}" stroke-width="3" stroke-linecap="round"/></g>`,
  // Mimi: la clessidra che si gira (tempo finito)
  clessidra: `<g class="fg-giro"><rect x="14" y="6" width="36" height="5" rx="2" fill="${LEGNO}" stroke="${INK}" stroke-width="2"/><rect x="14" y="53" width="36" height="5" rx="2" fill="${LEGNO}" stroke="${INK}" stroke-width="2"/>
    <path d="M18 11C18 24 30 26 30 32C30 38 18 40 18 53H46C46 40 34 38 34 32C34 26 46 24 46 11Z" fill="#E8F1F5" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M22 50C24 44 30 42 32 40C34 42 40 44 42 50Z" fill="${ORO}"/><path d="M24 15H40C38 20 34 22 32 24C30 22 26 20 24 15Z" fill="${ORO}" opacity=".5"/></g>`,
  // vittoria: la coppa con il riflesso che passa
  coppa: `<path d="M18 10H46V24C46 34 40 40 32 40C24 40 18 34 18 24Z" fill="${ORO}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M18 14H10C10 24 14 28 19 29M46 14H54C54 24 50 28 45 29" fill="none" stroke="${INK}" stroke-width="2.5"/>
    <path d="M28 40H36L37 48H27Z" fill="${ORO_S}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><rect x="20" y="48" width="24" height="8" rx="2" fill="${LEGNO}" stroke="${INK}" stroke-width="2"/>
    <path class="fg-riflesso" d="M24 12L28 12L24 34L21 30Z" fill="#fff" opacity=".7"/>
    <g class="fg-stella fg-s2"><path d="M8 40L10 45L15 47L10 49L8 54L6 49L1 47L6 45Z" fill="${ORO}"/></g><g class="fg-stella fg-s3"><path d="M56 34L58 39L63 41L58 43L56 48L54 43L49 41L54 39Z" fill="${ORO}"/></g>`,
  // Asino: due carte uguali che si incontrano («Coppia!»)
  coppia: `<g class="fg-carta-s"><rect x="10" y="14" width="22" height="34" rx="3" fill="${AVORIO}" stroke="${INK}" stroke-width="2"/><path d="M21 24L25 31L21 38L17 31Z" fill="${ROSSO}"/></g>
    <g class="fg-carta-d"><rect x="32" y="14" width="22" height="34" rx="3" fill="${AVORIO}" stroke="${INK}" stroke-width="2"/><path d="M43 24L47 31L43 38L39 31Z" fill="${ROSSO}"/></g>
    <g class="fg-stella fg-s2"><path d="M32 4L34 9L39 11L34 13L32 18L30 13L25 11L30 9Z" fill="${ORO}"/></g>`,  // Scopa e Scopone: la scopa di saggina che spazza la tavola («Scopa!»)
  scopa: `<path d="M8 59H56" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".35"/>
    <g class="fg-sbuffo"><circle cx="12" cy="52" r="4" fill="#D7D2C8"/><circle cx="20" cy="47" r="3" fill="#D7D2C8"/><circle cx="7" cy="45" r="2.5" fill="#D7D2C8"/></g>
    <g class="fg-spazza"><path d="M32 5V38" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M32 5V38" stroke="${LEGNO}" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M22 42L42 42L47 58L17 58Z" fill="${ORO}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M27 46L25 56M32 46V56M37 46L39 56" stroke="${ORO_S}" stroke-width="2" stroke-linecap="round"/>
    <rect x="23" y="36" width="18" height="7" rx="2" fill="${ROSSO}" stroke="${INK}" stroke-width="2"/></g>`,
  // Rubamazzo: il mazzetto che scappa via («Mazzo rubato»)
  ruba: `<g class="fg-colpo"><path d="M6 24H18M4 34H14M8 44H18" stroke="${ORO}" stroke-width="3" stroke-linecap="round"/></g>
    <g class="fg-mazzetto"><rect x="22" y="20" width="26" height="36" rx="3" fill="${AVORIO}" stroke="${INK}" stroke-width="2"/>
    <rect x="25" y="15" width="26" height="36" rx="3" fill="${AVORIO}" stroke="${INK}" stroke-width="2"/>
    <rect x="28" y="10" width="26" height="36" rx="3" fill="${BLU}" stroke="${INK}" stroke-width="2"/>
    <rect x="32" y="14" width="18" height="28" rx="2" fill="none" stroke="${AVORIO}" stroke-width="2"/><path d="M41 22L46 28L41 34L36 28Z" fill="${ORO}"/></g>`,
};

/** I nomi delle figurine che esistono. */
export const FIGURINE = Object.freeze(Object.keys(F));

/** Il disegno di una figurina (decorativo: il senso lo dice il testo accanto). Nome sconosciuto → ''. */
export function figurina(nome, { classe = '' } = {}){
  if (!F[nome]) return '';
  return `<svg class="figurina fg-${nome}${classe ? ` ${classe}` : ''}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${F[nome]}</svg>`;
}

/**
 * Una figurina che si anima UNA volta dentro la pagina del gioco (in un posto, nel risultato): la chiave dice qual è
 * l'evento. main.js, dopo ogni disegno (scena.js, dopoDisegno), segna come già viste le chiavi vecchie: un ridisegno
 * la lascia ferma, solo la prima volta si muove. Su una schermata nuova (si ricarica la pagina) è già ferma.
 */
export function figurinaUnaVolta(nome, chiave, { classe = '' } = {}){
  const svg = figurina(nome);
  return svg ? unaVolta(svg, chiave ?? nome, { classe }) : '';
}

/**
 * Un pezzo di pagina che si anima una volta (il numero nuovo della Tombola che salta fuori, il segno su un posto): la
 * classe dice l'animazione (figurine.css), la chiave l'evento. data-k fa sì che il disegno successivo (morph) tenga lo
 * stesso elemento finché la chiave non cambia, e ne faccia uno nuovo, che si anima, quando cambia.
 */
export function unaVolta(html, chiave, { classe = '', tag = 'span' } = {}){
  const k = String(chiave).replace(/[^\w-]+/g, '_');
  return `<${tag} class="anima-una${classe ? ` ${classe}` : ''}" data-anima="${k}" data-k="anima-${k}">${html}</${tag}>`;
}

/**
 * La figura della fine, sopra il titolo (la coppa di chi vince, l'asino di chi perde all'Asino): si anima una volta,
 * quando la fine compare. Sta fuori dal titolo, che resta testo (partita.js, rigaRisultato, la porta nella riga corta).
 */
export const figuraFine = (nome = 'coppa') => `<p class="fine-figura">${figurinaUnaVolta(nome, `fine-${nome}`)}</p>`;
export const coppaFine = () => figuraFine('coppa');
