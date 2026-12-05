// Icone dell'hub (pelle «Sul tavolo», docs/gaming-hub/redesign/09-pelle-sul-tavolo.md §5): viewBox 24, tratto 2,2 con
// estremi e angoli tondi, colore del testo (currentColor). Le forme piene dicono fill="currentColor" (e stroke="none"
// quando il tratto le ingrosserebbe). Un'icona senza parola solo nella barra in alto, con aria-label sul pulsante.
// Il logo ha i suoi colori.
const ico = (d) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export const ICON = {
  // quelle di prima, portate allo stesso tratto
  tv: ico('<rect x="2.5" y="5" width="19" height="13" rx="2.5"/><path d="M8 21h8M12 18v3"/>'),
  specchio: ico('<rect x="7" y="2.5" width="10" height="17" rx="2.2"/><path d="M4 21.5h16"/>'),
  indietro: ico('<path d="M15 5.5 8.5 12 15 18.5"/>'),
  avanti: ico('<path d="M9 5.5 15.5 12 9 18.5"/>'),
  stella: ico('<path d="M12 2.2l2.9 6.4 7 .7-5.3 4.7 1.6 6.9L12 17.3l-6.2 3.6 1.6-6.9L2.1 9.3l7-.7z" fill="currentColor" stroke="none"/>'),
  altro: ico('<circle cx="5.5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor"/>'),
  regole: ico('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>'),
  carte: ico('<rect x="3" y="5" width="11" height="16" rx="2"/><path d="M10 3.5 18.5 3a2 2 0 0 1 2 1.9l.5 13.5a2 2 0 0 1-1.9 2l-1.6.1"/>'),
  computer: ico('<rect x="4" y="4" width="16" height="11" rx="2"/><path d="M2 19.5h20"/><circle cx="9.5" cy="9.5" r=".8" fill="currentColor"/><circle cx="14.5" cy="9.5" r=".8" fill="currentColor"/>'),
  esci: ico('<path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10"/><path d="M14 8l4 4-4 4M9 12h9"/>'),
  condividi: ico('<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>'),
  ferma: ico('<rect x="5" y="5" width="14" height="14" rx="2.5"/>'),
  chiudi: ico('<path d="M6 6l12 12M18 6 6 18"/>'),
  // nuove (09 §5)
  aiuto: ico('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.8"/><path d="M12 17.3v.01"/>'),
  telefono: ico('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.3h2"/>'),
  bot: ico('<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13v1.5M15 13v1.5M2 13v3M22 13v3"/><circle cx="12" cy="3.5" r="1"/>'),
  gioca: ico('<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>'),
  entra: ico('<path d="M5 12h13M13 6.5 18.5 12 13 17.5"/>'),
  persone: ico('<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><path d="M16 5.6a3 3 0 0 1 0 5.8M18 14.7c1.6.6 2.7 2.1 3 4.8"/>'),
  orologio: ico('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  corona: ico('<path d="M3.5 8.5 7.5 12 12 5l4.5 7 4-3.5-1.8 10H5.3z" fill="currentColor"/>'),
  piu: ico('<path d="M12 5v14M5 12h14"/>'),
  // leghe tra amici: la coppa
  coppa: ico('<path d="M7 3.5h10v5a5 5 0 0 1-10 0z"/><path d="M7 5.5H4.5a3 3 0 0 0 3 4M17 5.5h2.5a3 3 0 0 1-3 4M12 13.5v4M8 20.5h8M9.5 17.5h5"/>'),
  scopa: ico('<path d="M19.5 3 12.8 11.2"/><path d="M10.2 9.4c2.3-.3 4.5 1.3 4.9 3.6L9.6 21c-2.8-.9-5.7-3.4-6.6-6.3z"/><path d="m6.5 17.8 2.7-3.3M5 15.7l2.6-2.9"/>'),
};

// Logo (05-design-system, saggio dei token): un tavolo verde visto dall'alto, quattro posti colorati, una carta crema.
// Nel periodo delle feste compare la stellina d'oro (.logo-stella, accesa dal CSS con :root[data-stagione="feste"]).
export const LOGO = '<svg class="logo" viewBox="0 0 40 40" aria-hidden="true"><rect x="9" y="1.5" width="22" height="6" rx="3" fill="#F2B33D"/><rect x="9" y="32.5" width="22" height="6" rx="3" fill="#8CC4FF"/><rect x="1.5" y="9" width="6" height="22" rx="3" fill="#F4876B"/><rect x="32.5" y="9" width="6" height="22" rx="3" fill="#8FD6A8"/><rect x="9" y="9" width="22" height="22" rx="6" fill="#0F4B3F"/><rect x="15.5" y="13" width="9" height="14" rx="1.5" fill="#FFFCF4" transform="rotate(-8 20 20)"/><path class="logo-stella" d="M35 .6l1.2 2.6 2.8.3-2.1 1.9.6 2.8L35 6.8l-2.5 1.4.6-2.8L31 3.5l2.8-.3z" fill="#F2B33D" stroke="#7A4F00" stroke-width=".5"/></svg>';
