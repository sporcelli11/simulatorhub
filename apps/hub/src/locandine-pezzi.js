// Desco · i pezzi in comune delle scene dei giochi (locandine.js e locandine-classiche.js): colori, disegni messi in un
// punto, carte vere napoletane e francesi, scritte e stelle. Solo stringhe SVG.
export const INK = '#2A1710', AVORIO = '#FFF8EA', ORO = '#F2B33D', ROSSO = '#C8362B';

/** Un disegno già fatto (<svg …>) messo nella scena: x, y, larghezza, altezza e giro in gradi. */
export function metti(svg, x, y, w, h, { giro = 0, classe = '' } = {}){
  const s = svg.match(/<svg[^>]*viewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>/);
  if (!s) return '';
  const dentro = `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${s[1]}">${s[2]}</svg>`;
  return `<g${classe ? ` class="${classe}"` : ''}><g${giro ? ` transform="rotate(${giro} ${x + w / 2} ${y + h / 2})"` : ''}>${dentro}</g></g>`;
}
/** Una carta napoletana vera di Desco (i simboli nap-… di carte-napoletane.js). */
export const carta = (c, x, y, w, giro = 0, classe = '') => `<g${classe ? ` class="${classe}"` : ''}><g transform="translate(${x} ${y}) rotate(${giro} ${w / 2} ${w * .85})">
  <rect x="1.5" y="3" width="${w}" height="${w * 1.7}" rx="${w * .09}" fill="#000" opacity=".28"/><rect width="${w}" height="${w * 1.7}" rx="${w * .09}" fill="#FFFDF6" stroke="${INK}" stroke-width="1.4"/>
  <svg x="${w * .05}" y="${w * .07}" width="${w * .9}" height="${w * 1.56}" viewBox="0 0 100 170"><use href="#nap-${c}"/></svg></g></g>`;
/** Una carta francese vera di Desco (i simboli frc-… di carte-francesi.js). */
export const cartaFr = (c, x, y, w, giro = 0, classe = '') => `<g${classe ? ` class="${classe}"` : ''}><g transform="translate(${x} ${y}) rotate(${giro} ${w / 2} ${w * .8})">
  <rect x="1.5" y="3" width="${w}" height="${w * 1.6}" rx="${w * .09}" fill="#000" opacity=".28"/><rect width="${w}" height="${w * 1.6}" rx="${w * .09}" fill="#FFFDF6" stroke="${INK}" stroke-width="1.4"/>
  <svg x="${w * .03}" y="${w * .05}" width="${w * .94}" height="${w * 1.5}" viewBox="0 0 100 160"><use href="#frc-${c}"/></svg></g></g>`;
export const scritto = (t, x, y, corpo, colore = AVORIO, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${corpo}" fill="${colore}" ${extra}>${t}</text>`;
export const stelle = (punti) => punti.map(([x, y, r = 1.6]) => `<circle class="lo-stella" cx="${x}" cy="${y}" r="${r}" fill="#FFF0B8"/>`).join('');
