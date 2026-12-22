// Tombola · le dodici scene dei numeri famosi (docs/gaming-hub/rinnovo/decisioni.md, TOM-C): esce il 90 e la stanza si
// spegne, esce il 77 e due diavoletti si portano via il disco. La scena è della figura (smorfie.js, SCENA_DI), dura
// --dur-scena e si vede una volta. Tre pezzi, ognuno al suo posto:
//   carta(scena)   il disegno della carta sotto il numero, con i pezzi che si muovono (anche sul telefono);
//   sfondo(scena)  ciò che succede sul panno della TV: sta DIETRO il numero, il tabellone e i premi, e non li copre mai;
//   stanza(nomi)   ciò che resta nella stanza fino alla fine: la gatta accanto al panariello, la candela, la neve.
// Il tabellone che trema e le caselle che fanno l'onda sono in style.css (il fratello dopo lo sfondo). Con meno movimento
// restano il disegno fermo e gli oggetti nella stanza. Disegni fatti da zero, come figure-smorfia.js.
const T = 'stroke="#1D2320" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const INK = '#1D2320';

/** Il diavoletto, intero e piccolo (due volte accanto al disco, una sulla carta). */
const DIAVOLO = `<path d="M30 38l-8-20 18 12M70 38l8-20-18 12" fill="#C4442F" ${T}/><circle cx="50" cy="50" r="25" fill="#C4442F" ${T}/><path d="M34 42l10 5M66 42l-10 5" ${T}/><circle cx="41" cy="51" r="3.5" fill="${INK}"/><circle cx="59" cy="51" r="3.5" fill="${INK}"/><path d="M37 60q13 12 26 0" fill="#FFFDF8" ${T}/>`;

const CARTE = {
  // la faccia spaventata: i capelli si drizzano, gli occhi si spalancano
  paura: `<g class="tbs-capelli"><path d="M32 26l-8-18M44 20l-4-17M57 20l4-17M69 26l9-18" ${T}/></g><ellipse cx="50" cy="57" rx="31" ry="33" fill="#F5BD55" ${T}/><g class="tbs-occhi"><circle cx="38" cy="48" r="10" fill="#FFFDF8" ${T}/><circle cx="62" cy="48" r="10" fill="#FFFDF8" ${T}/><circle cx="38" cy="48" r="3.5" fill="${INK}"/><circle cx="62" cy="48" r="3.5" fill="${INK}"/></g><ellipse class="tbs-bocca" cx="50" cy="75" rx="8" ry="10" fill="${INK}"/>`,
  // l'albero: la stella e le palline si accendono una dopo l'altra
  neve: `<path d="M50 12l28 36H64l20 28H16l20-28H22z" fill="#3E8E5E" ${T}/><rect x="42" y="76" width="16" height="14" fill="#8A5A00" ${T}/><path class="tbs-luce tbs-1" d="M50 1l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#F2B33D" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><g><circle class="tbs-luce tbs-2" cx="42" cy="42" r="5" fill="#C4442F"/><circle class="tbs-luce tbs-3" cx="59" cy="58" r="5" fill="#F2B33D"/><circle class="tbs-luce tbs-4" cx="36" cy="66" r="5" fill="#8CC4FF"/><circle class="tbs-luce tbs-5" cx="66" cy="70" r="4.5" fill="#C4442F"/></g>`,
  candela: `<circle class="tbs-alone" cx="50" cy="26" r="25" fill="#FFE39A"/><rect x="37" y="44" width="26" height="44" rx="3" fill="#FFFDF8" ${T}/><path d="M37 54q6 12 10 0t8 2" fill="none" stroke="#C9BFA8" stroke-width="3"/><path d="M50 44v-8" ${T}/><path class="tbs-fiamma" d="M50 8c12 14 10 26 0 26s-12-12 0-26z" fill="#F2B33D" ${T}/><path d="M24 92h52" ${T}/>`,
  // il fantasmino si affaccia dal basso e «dice» il numero uscito prima (il fumetto lo aggiunge cartaScena)
  fantasma: `<g class="tbs-sbuca"><path d="M14 104V54a26 26 0 0 1 52 0v50z" fill="#FFFDF8" ${T}/><circle cx="33" cy="54" r="4" fill="${INK}"/><circle cx="49" cy="54" r="4" fill="${INK}"/><ellipse class="tbs-bocca" cx="41" cy="70" rx="6" ry="7" fill="${INK}"/><path d="M14 74q-10 0-9-12M66 74q10 0 9-12" fill="none" ${T}/></g>`,
  diavoletti: `<g class="tbs-salta">${DIAVOLO}<path d="M74 62c14 4 16 16 6 22l1-9-8 2" fill="none" ${T}/><path d="M30 74v12M70 74v12" ${T}/></g>`,
  gatta: `<path class="tbs-coda" d="M70 82c22 2 22-20 10-28" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M24 90c0-28 10-40 26-40s26 12 26 40z" fill="#545C57" ${T}/><g class="tbs-testa"><path d="M33 28l-3-20 15 11M67 28l3-20-15 11" fill="#545C57" ${T}/><circle cx="50" cy="38" r="21" fill="#545C57" ${T}/><g class="tbs-occhi"><circle cx="42" cy="36" r="4.5" fill="#F2B33D"/><circle cx="58" cy="36" r="4.5" fill="#F2B33D"/></g><path d="M50 43v4M44 49q6 4 6-2 0 6 6 2M24 40l10 2M76 40l-10 2" fill="none" stroke="#FFFDF8" stroke-width="2.5" stroke-linecap="round"/></g>`,
  // Pulcinella dietro il sipario: si apre la tenda e lui fa capolino
  pulcinella: `<g class="tbs-capolino"><path d="M34 34l16-31 16 31z" fill="#FFFDF8" ${T}/><circle cx="50" cy="52" r="22" fill="#F5BD55" ${T}/><path d="M28 48c6-9 38-9 44 0v9c-6-4-14-3-18 1l-4 10-4-10c-4-4-12-5-18-1z" fill="${INK}"/><circle cx="40" cy="50" r="3" fill="#FFFDF8"/><circle cx="60" cy="50" r="3" fill="#FFFDF8"/><path d="M41 69q9 7 18 0" fill="none" ${T}/><path d="M22 98c0-16 12-22 28-22s28 6 28 22" fill="#FFFDF8" ${T}/></g><g class="tbs-tenda-sx"><path d="M-4 -4h28q6 52-8 108H-4z" fill="#A8242C" ${T}/><path d="M6 0q4 50-2 100M16 0q4 50-4 100" fill="none" stroke="#7A141B" stroke-width="3"/></g><g class="tbs-tenda-dx"><path d="M104 -4H76q-6 52 8 108h20z" fill="#A8242C" ${T}/><path d="M94 0q-4 50 2 100M84 0q-4 50 4 100" fill="none" stroke="#7A141B" stroke-width="3"/></g>`,
  risata: `<g class="tbs-ride"><circle cx="50" cy="50" r="37" fill="#F2B33D" ${T}/><path d="M30 42q7-10 14 0M56 42q7-10 14 0" fill="none" ${T}/><path d="M27 54h46c0 18-10 27-23 27s-23-9-23-27z" fill="#8A3A2A" ${T}/><path d="M38 76q12-10 24 0-12 9-24 0z" fill="#F4876B"/></g><path class="tbs-lacrima" d="M20 50q-8 12 0 14 8-2 0-14zM80 50q-8 12 0 14 8-2 0-14z" fill="#8CC4FF" stroke="${INK}" stroke-width="2.5"/>`,
  festa: `<g class="tbs-cono"><path d="M16 92l24-62 34 34z" fill="#F2B33D" ${T}/><path d="M27 66l20 14M35 46l24 22" ${T}/></g><g class="tbs-scoppio"><circle cx="70" cy="20" r="6" fill="#C4442F"/><circle cx="88" cy="38" r="5" fill="#3E8E5E"/><circle cx="54" cy="10" r="4.5" fill="#2a6fb0"/><rect x="78" y="54" width="10" height="10" rx="2" fill="#F4876B" transform="rotate(20 83 59)"/><path d="M70 42l14-8M58 28l6-14" ${T}/><path d="M84 10l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z" fill="#F2B33D" stroke="${INK}" stroke-width="2.5"/></g>`,
  capitone: `<g class="tbs-guizza"><path d="M12 74c10-22 22-22 32-8s22 12 26-6c3-14-10-20-10-32 0-10 10-16 20-14" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M12 74c10-22 22-22 32-8s22 12 26-6c3-14-10-20-10-32 0-10 10-16 20-14" fill="none" stroke="#4F6B5C" stroke-width="13" stroke-linecap="round"/><path d="M18 72c8-12 14-10 22 0s24 16 34 0" fill="none" stroke="#A9C2A6" stroke-width="3" stroke-linecap="round"/><circle cx="78" cy="12" r="2.8" fill="#FFFDF8"/><path d="M88 18l8 3" ${T}/></g>`,
  caffe: `<g class="tbs-fumo" fill="none"><path class="tbs-1" d="M34 34c-6-8 6-12 0-22" ${T}/><path class="tbs-2" d="M48 34c-6-8 6-12 0-22" ${T}/><path class="tbs-3" d="M62 34c-6-8 6-12 0-22" ${T}/></g><path d="M22 44h50v20c0 14-10 22-25 22S22 78 22 64z" fill="#FFFDF8" ${T}/><path d="M72 50c16 0 16 20 0 20" fill="none" ${T}/><path d="M12 92h70" ${T}/><ellipse cx="47" cy="46" rx="23" ry="3.5" fill="#6B4529"/>`,
  temporale: `<g class="tbs-gocce" ${T}><path class="tbs-1" d="M30 62l-5 14"/><path class="tbs-2" d="M74 62l-5 14"/><path class="tbs-3" d="M40 72l-5 14"/><path class="tbs-4" d="M66 76l-5 14"/></g><path class="tbs-lampo" d="M56 50L42 74h12l-6 22 20-30H54l8-16z" fill="#F2B33D" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M20 56a16 16 0 0 1 8-30 22 22 0 0 1 42-3 16 16 0 0 1 12 33z" fill="#9AA39E" ${T}/>`,
};
/** Le scene che esistono. */
export const SCENE = Object.freeze(Object.keys(CARTE));

/** Il disegno della carta quando il numero ha una scena. prima: il numero uscito prima, che il fantasmino «dice». */
export function cartaScena(scena, { prima = null } = {}){
  const c = CARTE[scena];
  if (!c) return '';
  const fumetto = scena === 'fantasma' ? `<g class="tbs-fumetto"><path d="M58 4h34q6 0 6 6v18q0 6-6 6H76l-9 9v-9h-9q-6 0-6-6V10q0-6 6-6z" fill="#F2B33D" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><text x="75" y="27" text-anchor="middle" class="tbs-detto">${prima ?? 'Uh!'}</text></g>` : '';
  return `<svg class="tb-fig-disegno tbs-${scena}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${c}${fumetto}</svg>`;
}

/** Tanti pezzetti che cadono sul panno (neve, coriandoli, pioggia): posto, ritardo e misura fissi, uguali a ogni disegno,
 *  così un ridisegno non li sposta. --x: da sinistra, in centesimi (solo dove il panno si
 *  vede: ai due lati del tabellone); --r: ritardo, in parti di --dur-scena. */
const lato = (x) => (x < 20 ? x : x + 60);
const pioggiaDi = (classe, n) => `<span class="${classe}">${Array.from({ length: n }, (_, i) => `<i style="--x:${lato((i * 17 + 3) % 40)};--r:${((i * 13) % 10) / 20};--g:${(i * 7) % 5}"></i>`).join('')}</span>`;

const SFONDI = {
  paura: '<span class="tbs-notte"></span>',
  neve: pioggiaDi('tbs-neve', 28),
  candela: '<span class="tbs-notte tbs-lieve"></span><span class="tbs-lume"></span>',
  fantasma: '<span class="tbs-notte tbs-lieve"></span>',
  diavoletti: '<span class="tbs-lume tbs-rosso"></span>',
  gatta: '',
  pulcinella: '',
  risata: '',
  festa: pioggiaDi('tbs-coriandoli', 32),
  capitone: `<svg class="tbs-capitone-lungo" viewBox="0 0 220 60" aria-hidden="true"><path d="M12 36q22-26 46 0t46 0 46 0 40-14" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round"/><path d="M12 36q22-26 46 0t46 0 46 0 40-14" fill="none" stroke="#4F6B5C" stroke-width="19" stroke-linecap="round"/><path d="M16 38q20-20 42 0t46 0 46 0 34-10" fill="none" stroke="#A9C2A6" stroke-width="4" stroke-linecap="round"/><circle cx="192" cy="18" r="3.6" fill="#FFFDF8"/></svg>`,
  caffe: '',
  temporale: `${pioggiaDi('tbs-acqua', 30)}<span class="tbs-lampi"></span>`,
};
/** Ciò che succede sul panno della TV, dietro a tutto. Anche vuoto serve: dice al foglio di stile quale scena è. */
export const sfondoScena = (scena) => SFONDI[scena] ?? '';

/** I due diavoletti che portano via il disco (dietro il disco, ai lati). */
export const DIAVOLI = `<span class="tbs-diavoli" aria-hidden="true"><svg viewBox="16 12 68 66">${DIAVOLO}</svg><svg viewBox="16 12 68 66">${DIAVOLO}</svg></span>`;

/** Ciò che resta nella stanza: un pezzo per ogni scena che lascia qualcosa. */
const RESTA = {
  gatta: `<svg viewBox="0 0 120 100"><path class="tbs-coda" d="M92 88c24 0 22-28 8-34" fill="none" stroke="#1D1512" stroke-width="9" stroke-linecap="round"/><path d="M40 96c0-32 10-46 28-46s28 14 28 46z" fill="#6A736E" stroke="#1D1512" stroke-width="4"/><path d="M46 28l-3-20 15 11M80 28l3-20-15 11" fill="#6A736E" stroke="#1D1512" stroke-width="4" stroke-linejoin="round"/><circle cx="63" cy="38" r="21" fill="#6A736E" stroke="#1D1512" stroke-width="4"/><circle cx="55" cy="36" r="4.5" fill="#F2C463"/><circle cx="71" cy="36" r="4.5" fill="#F2C463"/><path d="M63 43v4M57 49q6 4 6-2 0 6 6 2" fill="none" stroke="#FFFDF8" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  candela: `<svg viewBox="0 0 60 100"><circle cx="30" cy="26" r="25" fill="#FFE39A" opacity=".35"/><path d="M30 6c11 13 9 24 0 24S19 19 30 6z" fill="#F2B33D" stroke="#1D1512" stroke-width="3"/><path d="M30 38v-7" stroke="#1D1512" stroke-width="3"/><rect x="20" y="38" width="20" height="46" rx="3" fill="#FFF4DC" stroke="#1D1512" stroke-width="3.5"/><path d="M6 84h48l-6 12H12z" fill="#B98222" stroke="#1D1512" stroke-width="3.5" stroke-linejoin="round"/></svg>`,
  neve: '',
};
export const RESTANO = Object.freeze(Object.keys(RESTA));
export const resta = (scena) => RESTA[scena] ?? '';
