// Mercante in fiera · sfumature comuni a tutte le figure (id con il prefisso «mf-»). Danno volume e luce alle figure
// senza filtri (pesanti sulle TV, Chromium 94-108): solo gradienti lineari e radiali. Luce sempre da in alto a sinistra.
// Le sfumature proprie di una figura stanno nel suo gruppo (export const sfumature), con id «mf-<figura>-…».
export const SFUMATURE_COMUNI = [
  // sfondi
  '<linearGradient id="mf-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFD7E6"/><stop offset=".7" stop-color="#EAE6D8"/><stop offset="1" stop-color="#F3ECDC"/></linearGradient>',
  '<linearGradient id="mf-tramonto" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9B98A"/><stop offset=".6" stop-color="#F5DDBB"/><stop offset="1" stop-color="#F8EEDC"/></linearGradient>',
  '<linearGradient id="mf-interno" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9C9A8"/><stop offset="1" stop-color="#B9A27C"/></linearGradient>',
  '<linearGradient id="mf-prato" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9DB675"/><stop offset="1" stop-color="#5F7D45"/></linearGradient>',
  '<linearGradient id="mf-terra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CDB08A"/><stop offset="1" stop-color="#9A7A55"/></linearGradient>',
  '<linearGradient id="mf-sabbia" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBD9B4"/><stop offset="1" stop-color="#C9AE84"/></linearGradient>',
  '<linearGradient id="mf-mare" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FAFC4"/><stop offset="1" stop-color="#3C6F8C"/></linearGradient>',
  '<linearGradient id="mf-ghiaccio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F8FA"/><stop offset="1" stop-color="#BCD0DB"/></linearGradient>',
  // materiali
  '<linearGradient id="mf-oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F8E59A"/><stop offset=".45" stop-color="#D5A33A"/><stop offset="1" stop-color="#8C6418"/></linearGradient>',
  '<linearGradient id="mf-argento" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F5F7F9"/><stop offset=".5" stop-color="#AEB5BD"/><stop offset="1" stop-color="#6A717A"/></linearGradient>',
  '<linearGradient id="mf-legno" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7A4E2B"/><stop offset=".45" stop-color="#A8743F"/><stop offset="1" stop-color="#6A421F"/></linearGradient>',
  '<linearGradient id="mf-pietra" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E4DDCD"/><stop offset="1" stop-color="#A69C88"/></linearGradient>',
  '<linearGradient id="mf-pelle" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DCC4"/><stop offset="1" stop-color="#D9A27E"/></linearGradient>',
  '<linearGradient id="mf-pelle-scura" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C38E63"/><stop offset="1" stop-color="#7E5232"/></linearGradient>',
  // luce e volume, da mettere SOPRA una forma già colorata (stessa forma, fill="url(#…)")
  '<linearGradient id="mf-volume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF" stop-opacity=".38"/><stop offset=".45" stop-color="#FFF" stop-opacity="0"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>',
  '<linearGradient id="mf-volume-lato" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF" stop-opacity=".34"/><stop offset=".45" stop-color="#FFF" stop-opacity="0"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>',
  '<radialGradient id="mf-tondo" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#FFF" stop-opacity=".45"/><stop offset=".5" stop-color="#FFF" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>',
  '<radialGradient id="mf-luce" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF" stop-opacity=".75"/><stop offset="1" stop-color="#FFF" stop-opacity="0"/></radialGradient>',
  '<radialGradient id="mf-ombra" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#2A1E12" stop-opacity=".45"/><stop offset="1" stop-color="#2A1E12" stop-opacity="0"/></radialGradient>',
  // la vignetta della carta, sopra a tutto: bordi appena più scuri, come una stampa vecchia
  '<radialGradient id="mf-vignetta" cx=".5" cy=".45" r=".72"><stop offset=".6" stop-color="#5A3A1C" stop-opacity="0"/><stop offset="1" stop-color="#5A3A1C" stop-opacity=".28"/></radialGradient>',
].join('');
