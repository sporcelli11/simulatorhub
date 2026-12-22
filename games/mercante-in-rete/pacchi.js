// Mercante in fiera · i pacchetti dei premi (MER-5): una scatola regalo con il nastro e il fiocco, disegnata da zero.
// Più il premio è ricco, più il pacchetto è grande (style.css, .mr-g1 .mr-g2 .mr-g3). Il coperchio e la scatola sono due
// gruppi: quando il premio si scopre il coperchio vola via, la scatola svanisce e al suo posto c'è la figura. Senza numeri sopra.
const INK = '#2A1710';
/** Carta e nastro di ogni pacchetto, dal primo premio in giù: colori lontani dal verde del panno. */
const COLORI = [['#C8372D', '#A32820', '#F2C463'], ['#3F6FC4', '#2F559C', '#FFF4DC'], ['#8A56A8', '#6E4189', '#F2C463'], ['#D9822B', '#B3661B', '#FFF4DC'], ['#4C8C94', '#386C73', '#F2C463']];

/** Il pacchetto del premio numero `posto` (1 = il più ricco). aperto: solo la scatola, vuota (telefono). */
export function pacco(posto, { aperto = false } = {}){
  const [carta, ombra, nastro] = COLORI[(posto - 1) % COLORI.length];
  const scatola = `<g class="mr-scatola"><path d="M15 50H85V93Q85 96 82 96H18Q15 96 15 93Z" fill="${carta}"/><path d="M68 50H85V93Q85 96 82 96H68Z" fill="${ombra}"/>
    <path d="M43 50H57V96H43Z" fill="${nastro}"/><path d="M15 50H85V93Q85 96 82 96H18Q15 96 15 93Z" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    ${aperto ? `<path d="M15 50H85V56H15Z" fill="${INK}" opacity=".55"/>` : `<path d="M15 50H85V55H15Z" fill="${INK}" opacity=".22"/>`}</g>`;
  const coperchio = `<g class="mr-coperchio"><path d="M9 34Q9 32 11 32H89Q91 32 91 34V50H9Z" fill="${carta}"/><path d="M70 32H89Q91 32 91 34V50H70Z" fill="${ombra}"/><path d="M43 32H57V50H43Z" fill="${nastro}"/>
    <path d="M9 34Q9 32 11 32H89Q91 32 91 34V50H9Z" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M50 30Q34 4 21 14Q14 24 50 30ZM50 30Q66 4 79 14Q86 24 50 30Z" fill="${nastro}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M44 25Q36 18 30 19M56 25Q64 18 70 19" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" opacity=".6"/><rect x="43.5" y="23" width="13" height="10" rx="4" fill="${nastro}" stroke="${INK}" stroke-width="2.4"/></g>`;
  return `<svg class="mr-pacco${aperto ? ' mr-pacco-aperto' : ''}" viewBox="${aperto ? '0 48 100 50' : '0 4 100 94'}" aria-hidden="true" focusable="false">${scatola}${aperto ? '' : coperchio}</svg>`;
}
