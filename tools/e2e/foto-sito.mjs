// Le immagini vere del sito, da partite giocate davvero (richiesta di Sergio del 22/12/2026: niente immagini generiche):
//   apps/public/foto/<id>-tv.webp e -tel.webp   la TV e il telefono dello stesso tavolo (testata dell'Inizio, pagina del gioco)
//   apps/public/anteprime/<id>.jpg              l'anteprima del link quando si manda desco.games/<gioco> (1200 × 630)
// Come si rifanno quando un tavolo cambia aspetto:
//   1. FILM=4 FILM_TEL=1 MOVES=44 OUT=/tmp/film node tools/e2e/hub-giochi.mjs cucu     (la Tombola con FERMI=1)
//   2. si guardano i fotogrammi e si scrive qui sotto, in SCELTI, il numero di quello buono
//   3. node tools/e2e/foto-sito.mjs /tmp/film [id …]     (serve ImageMagick: convert)
// Senza cartella rifà solo le anteprime dei link, dalle foto che ci sono già.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { napoletaneSVG } from '../../apps/hub/src/carte-napoletane.js';
import { francesiSVG } from '../../apps/hub/src/carte-francesi.js';
import { SFUMATURE } from '../../games/mercante-in-rete/figure.js';
import { LOGO } from '../../apps/hub/src/icons.js';

// LINGUA=en: le stesse immagini per le pagine /en/, dalla copia in inglese dei sorgenti (npm run build la scrive in
// .inglese/) e da partite giocate in inglese (LINGUA=en anche per hub-giochi.mjs): apps/public/en/{foto,anteprime}
const EN = process.env.LINGUA === 'en', SORGENTI = EN ? '../../.inglese/' : '../../';
const { CATALOG, gameInfo } = await import(`${SORGENTI}games/catalog.js`);
const { percorsoGioco } = await import(`${SORGENTI}games/indirizzi.js`);
const { locandina, LOCANDINE } = await import(`${SORGENTI}apps/hub/src/locandine.js`);
const { scenaFamiglia } = await import(`${SORGENTI}apps/hub/src/racconto.js`);
const { TITOLO_EROE } = await import(`${SORGENTI}apps/hub/src/menu.js`);
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const RADICE = new URL('../../', import.meta.url).pathname;
const PUBBLICI = `${RADICE}apps/public/${EN ? 'en/' : ''}`, FOTO = `${PUBBLICI}foto/`, ANTEPRIME = `${PUBBLICI}anteprime/`;
mkdirSync(FOTO, { recursive: true }); mkdirSync(ANTEPRIME, { recursive: true });

/** Il fotogramma buono di ogni gioco: una mossa in corso, leggibile in piccolo. */
const SCELTI = { 'tombola': '06', 'sette-e-mezzo': '02', 'nomi-cose-citta': '02', 'cucu': '03', 'cavadduzzu': '11', 'quiz': '12', 'mercante-in-rete': '02', 'oca': '01', 'asino': '03', 'trentuno': '07', 'mimi': '05', 'briscola': '03', 'scopa': '09', 'scala-40': '05', 'tressette': '07', 'scopone': '05', 'rubamazzo': '09', 'ramino': '07', 'briscola-chiamata': '03', 'cirulla': '07', 'scopa-15': '07', 'traversone': '09', 'dama': '09', 'scacchi': '11', 'domino': '05', 'backgammon': '09', 'diecimila': '01' };
const SCELTI_EN = { ...SCELTI, quiz: '03', cavadduzzu: '09', 'nomi-cose-citta': '10', tombola: '02', oca: '02', traversone: '05', cirulla: '10', scopa: '05', 'scopa-15': '08', briscola: '05', backgammon: '08', diecimila: '03' };
const cartella = process.argv[2]?.includes('/') ? process.argv[2].replace(/\/?$/, '/') : null;
const voluti = process.argv.slice(cartella ? 3 : 2);

if (cartella) for (const [id, n] of Object.entries(EN ? SCELTI_EN : SCELTI)){
  const f = `${cartella}film-${id}-${n}`;
  if ((voluti.length && !voluti.includes(id)) || !existsSync(`${f}.png`)) continue;
  execFileSync('convert', [`${f}.png`, '-resize', '800x450!', '-quality', '78', '-define', 'webp:method=6', `${FOTO}${id}-tv.webp`]);
  execFileSync('convert', [`${f}-tel.png`, '-resize', '300x610^', '-gravity', 'north', '-extent', '300x610', '-quality', '78', '-define', 'webp:method=6', `${FOTO}${id}-tel.webp`]);
}

// ---- le anteprime dei link ----
const dati = (f, tipo) => `data:${tipo};base64,${readFileSync(f).toString('base64')}`;
const carattere = dati(`${RADICE}node_modules/@fontsource-variable/parkinsans/files/parkinsans-latin-wght-normal.woff2`, 'font/woff2');
const giochi = CATALOG.filter((g) => g.stato === 'gioca' && (!voluti.length || voluti.includes(g.id)));
// senza foto (il Solitario non va sulla TV, il Burraco sta cambiando aspetto): cinque carte del suo mazzo a ventaglio
const VENTAGLIO = ['C10', 'C11', 'C12', 'C13', 'C1'];
const foto = (id) => (existsSync(`${FOTO}${id}-tv.webp`) ? `<img src="${dati(`${FOTO}${id}-tv.webp`, 'image/webp')}">`
  : `<div class="ventaglio">${VENTAGLIO.map((c, i) => `<svg viewBox="0 0 100 160" style="transform:rotate(${(i - 2) * 13}deg)"><use href="#frc-${c}"/></svg>`).join('')}</div>`);
const banda = (nome, riga) => `<div class="banda"><span class="logo">${LOGO}</span><span class="nome">${nome}</span><span class="riga">${riga}</span></div>`;
const STILE = `@font-face{font-family:P;src:url(${carattere});font-weight:300 800}*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:P;color:#FFF8EA;background:#0E5A4F}
 .scena{position:absolute;inset:0 0 118px;overflow:hidden}.scena svg.locandina{width:100%;height:100%;display:block;font-family:P;font-weight:800}
 .banda{position:absolute;left:0;right:0;bottom:0;height:118px;display:flex;align-items:center;gap:22px;padding:0 40px;background:#0C4136;border-top:6px solid #F2B33D}
 .logo{width:72px;height:72px;border-radius:50%;background:#F2B33D;display:grid;place-items:center;flex:none}.logo svg{width:52px;height:52px}
 .nome{font-size:52px;font-weight:800;white-space:nowrap}.riga{margin-left:auto;font-size:30px;font-weight:600;color:#FFE3A3;white-space:nowrap}
 .scena.lo-sette-e-mezzo svg,.scena.lo-trentuno svg{height:675px;margin-top:-128px}
 .ventaglio{position:relative;width:250px;height:400px;margin-top:70px;color:#C8202F}.ventaglio svg{position:absolute;inset:0;width:250px;height:400px;background:#fff;border-radius:18px;border:3px solid #16181C;transform-origin:50% 135%}
 .tavolo{display:grid;place-items:center;background:radial-gradient(90% 90% at 50% 40%,#1E7462,#0C4136)}.tavolo img{width:800px;border-radius:18px;border:10px solid #1B0E09;margin-top:22px}
 .natale{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 1fr;gap:8px;background:#7E211B;padding:8px}.natale div{overflow:hidden;border-radius:14px}
 .desco{display:flex;align-items:flex-end;gap:10px;padding-left:44px;background:radial-gradient(80% 90% at 60% 25%,#C8362B,#7E211B)}.desco h1{align-self:center;margin:0;width:400px;flex:none;font-size:62px;line-height:1.06;font-weight:800}.desco svg{flex:1;min-width:0;display:block}`;
const pagina = (dentro) => `<!doctype html><meta charset="utf-8"><style>${STILE}</style><svg width="0" height="0" style="position:absolute">${napoletaneSVG()}${francesiSVG()}<defs>${SFUMATURE}</defs></svg>${dentro}`;
const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
const scatta = async (html, nome) => { await p.setContent(pagina(html)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(120); await p.screenshot({ path: `${ANTEPRIME}${nome}.jpg`, type: 'jpeg', quality: 80 }); };
for (const g of giochi){
  const scena = LOCANDINE.includes(g.id) ? `<div class="scena lo-${g.id}">${locandina(g.id)}</div>` : `<div class="scena tavolo">${foto(g.id)}</div>`;
  const dove = `desco.games${percorsoGioco(g.id)}`;
  await scatta(`${scena}${banda(g.name, g.name.length + dove.length > 47 ? 'desco.games/en' : dove)}`, percorsoGioco(g.id).split('/').pop());
}
if (!voluti.length) await scatta(`<div class="scena natale">${['tombola', 'cucu', 'mercante-in-rete', 'cavadduzzu', 'asino', 'sette-e-mezzo', 'oca', 'quiz'].map((id) => `<div>${locandina(gameInfo(id).id)}</div>`).join('')}</div>${EN ? banda('Christmas games', 'desco.games/en') : banda('Giochi di Natale', 'desco.games')}`, EN ? 'christmas' : 'natale');
// l'Inizio e la guida: la famiglia davanti alla TV e il titolo della testata, con le schermate vere di public/racconto/
if (!voluti.length || voluti.includes('desco')){
  const scena = scenaFamiglia().replace(/href="((?:\/en)?\/racconto\/[a-z-]+\.webp)"/g, (_, f) => `href="data:image/webp;base64,${readFileSync(`${RADICE}apps/public${f}`).toString('base64')}"`);
  await scatta(`<style>.ra-inquadra{display:none}</style><div class="scena desco"><h1>${TITOLO_EROE}</h1>${scena}</div>${banda('Desco', EN ? 'desco.games/en' : 'desco.games')}`, 'desco');
}
await b.close();
console.log(`OK: ${giochi.length} giochi`);
