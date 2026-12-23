// La voce narrante nel browser (22/12/2026): prende gli annunci (games/voce-racconto.js), li mette in fila nel narratore
// (packages/narratore) e li suona. Parla la TV; un telefono parla solo se lo si accende dal menu «⋯» e il tavolo non è su
// una TV, così in una stanza non ci sono mai due voci. Le impostazioni stanno sul tavolo (table.audio).
//   - le battute sono file registrati (/voce/<stile>/<id>.mp3): quelle del gioco si scaricano poche alla volta appena il
//     gioco è scelto, e si aprono quando servono; se una manca o la rete è lenta la dice la voce del dispositivo;
//   - una TV può non lasciar partire l'audio finché nessuno preme un tasto: allora lo schermo lo dice («Premi OK per
//     sentire la voce») e al primo tasto la voce parte. Se l'audio non c'è proprio, il gioco va avanti uguale, in silenzio;
//   - niente qui blocca il disegno o le mosse: chi chiama non aspetta mai.
import { creaNarratore } from '../../../packages/narratore/src/narratore.js';
import { audioDelTavolo } from '../../../packages/narratore/src/impostazioni.js';
import { DURATE, STILE_REGISTRATO } from '../../../games/voce-durate.js';
import { BATTUTE } from '../../../games/voce-copione.js';
import { racconta, raccontaScene, chiamata, chiamataMs, haVoce, battuteDi } from '../../../games/voce-racconto.js';
import { audio, leggi, zittisci, effetto } from './suoni.js';
import { voce as vocePermessa, voceQui, ricordo, memo } from './store.js';
import { postiVincitori } from './festa.js';

const INSIEME = 3;            // quanti file si scaricano insieme: una TV lenta non deve accorgersene
const ATTESA_FILE = 1200;     // una battuta non ancora scaricata: oltre questo la dice la voce del dispositivo (ms)
const file = (id) => `/voce/${STILE_REGISTRATO}/${id}.mp3`;

// ---------- i file ----------
const pronti = new Map();     // id → Promise<ArrayBuffer | null>
function scarica(id){
  if (!pronti.has(id)) pronti.set(id, fetch(file(id)).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)
    .then((b) => { if (!b) pronti.delete(id); return b; }));
  return pronti.get(id);
}
let inFila = [], attivi = 0;
function avanti(){
  while (attivi < INSIEME && inFila.length){ attivi++; scarica(inFila.shift()).finally(() => { attivi--; avanti(); }); }
}
let preparato = '';
/** Scarica le battute di un gioco, quelle che servono prima per prime. */
function prepara(gioco, options){
  const k = `${gioco}:${options?.smorfia ?? ''}`;
  if (!STILE_REGISTRATO || k === preparato) return;
  preparato = k;
  inFila = battuteDi(gioco, options).filter((id) => DURATE[id] && !pronti.has(id));
  avanti();
}

// ---------- una battuta ----------
let uscita = null;
/** La voce passa da un compressore: su una TV le parole piano si sentono come quelle forti. */
function catena(a){
  if (uscita?.a === a) return uscita.nodo;
  const c = a.createDynamicsCompressor();
  c.threshold.value = -18; c.ratio.value = 3; c.attack.value = 0.005; c.release.value = 0.15;
  c.connect(a.destination);
  uscita = { a, nodo: c };
  return c;
}
/** Il volume scelto (0-100) come guadagno: la metà del cursore si sente circa la metà. */
export const guadagno = (v) => Math.pow(Math.max(0, Math.min(100, v)) / 100, 1.6);

/** L'audio è partito? Un contesto appena creato comincia da fermo e parte da solo dopo un attimo, se il browser lo lascia. */
const inMoto = (a) => (a.state === 'running' ? Promise.resolve(true)
  : Promise.race([Promise.resolve(a.resume?.()).catch(() => null), new Promise((ok) => setTimeout(ok, 500))]).then(() => a.state === 'running'));

function suonaBattuta(id, { volume, fine }){
  let ferma = null, chiusa = false;
  const conDispositivo = () => {
    if (chiusa) return;
    if (leggi(BATTUTE[id]?.testo, { volume: volume / 100, fine })) ferma = zittisci; else fine();
  };
  const a = STILE_REGISTRATO && DURATE[id] ? audio() : null;
  if (!a) conDispositivo();
  else inMoto(a).then(async (va) => {
    if (chiusa) return;
    if (!va){ segnaMuto(true); return fine(); }
    const b = await Promise.race([scarica(id), new Promise((ok) => setTimeout(ok, ATTESA_FILE, null))]);
    const suono = b && await new Promise((ok, no) => { a.decodeAudioData(b.slice(0), ok, no); });
    if (chiusa) return;
    if (!suono) return conDispositivo();
    const s = a.createBufferSource(), g = a.createGain();
    s.buffer = suono; g.gain.value = guadagno(volume);
    s.connect(g); g.connect(catena(a));
    s.onended = fine; s.start();
    traccia(id);
    // si sfuma in un attimo: un taglio secco fa «toc»
    ferma = () => { s.onended = null; try { g.gain.setTargetAtTime(0, a.currentTime, 0.02); s.stop(a.currentTime + 0.1); } catch { /* già finita */ } };
  }).catch(conDispositivo);
  return { ferma(){ chiusa = true; ferma?.(); } };
}
/** Le prove nel browser leggono qui che cosa è partito e quando (window.__voce = [] prima di aprire la pagina). */
const traccia = (id) => { globalThis.__voce?.push?.({ id, t: Date.now(), ms: DURATE[id] || 0 }); };

// ---------- lo stato ----------
/** Quanto ci mette la voce del dispositivo, a occhio (ms). */
const stima = (testo = '') => 500 + testo.length * 85;
let ultimo = null, impostazioni = audioDelTavolo(null, null);
const narratore = creaNarratore({ suona: suonaBattuta, durata: (id) => DURATE[id] || stima(BATTUTE[id]?.testo), impostazioni: () => impostazioni });

/** Questo schermo parla? La TV sempre (se nessuno l'ha spenta lì); un telefono solo se acceso e senza una TV al tavolo. */
export const parlaQui = (st, tv) => (tv ? vocePermessa() : voceQui() && !(st?.table?.tv > 0));

/** Un'estrazione, un premio, la fine: i suoni della TV, con il loro volume (separato da quello della voce). */
function effetti(prima, st){
  const v = st.view, p = prima?.view, vol = impostazioni.effetti;
  if (!vol || !p || !v || prima.table.game !== st.table.game) return;
  if (st.table.phase === 'fine' && prima.table.phase === 'partita') return effetto('festa', guadagno(vol));
  if (st.table.game !== 'tombola') return;
  const giro = (x) => x.drawn.length + (x.indovina != null ? 1 : 0);
  if (giro(v) > giro(p)) effetto('sacchetto', guadagno(vol));
  if (v.prizes.length > p.prizes.length) effetto('premio', guadagno(vol));
}

let sveglia = null, chi = '', chiamato = '';
/** Chi ci mette tanto si chiama per animale, una volta per turno; ogni mossa fa ripartire l'attesa. */
function aspettaTurno(st){
  const c = chiamata(st);
  const turno = c ? `${st.table.code}-${st.table.impronta || st.table.played}-${c.chi}` : '';
  const ora = c ? `${turno}-${JSON.stringify(st.view)}` : '';
  if (ora === chi) return;
  if (!chi.startsWith(`${turno}-`)) chiamato = '';
  chi = ora; clearTimeout(sveglia);
  if (!c || chiamato === turno) return;
  sveglia = setTimeout(() => { chiamato = turno; narratore.di([{ ...c.annuncio, chiave: `chiama-${turno}-${Date.now()}` }]); }, chiamataMs(st.table.game));
}

/** Dopo ogni stato disegnato (main.js). tv: questo schermo è il tavolo comune. */
export function vocePerStato(st, { tv }){
  const prima = ultimo;
  ultimo = st;
  impostazioni = audioDelTavolo({ ...st.table.audio, giochi: { [st.table.game]: st.table.audio } }, st.table.game);
  const parla = parlaQui(st, tv);
  if (!parla) impostazioni = { ...impostazioni, voce: false };
  if (!parla || !impostazioni.voce) narratore.zitto();
  else if (st.table.game && haVoce(st.table.game)) prepara(st.table.game, st.table.options);
  attendoTasto(parla && impostazioni.voce && impostazioni.volume > 0 && haVoce(st.table.game), tv, st.table.phase === 'salotto');
  // un tavolo appena aperto (o ritrovato): niente racconti di ciò che è già successo
  if (!prima || prima.table.code !== st.table.code) return;
  if (st.table.phase === 'salotto' && prima.table.phase !== 'salotto') narratore.zitto();
  if (st.table.provaVoce && st.table.provaVoce !== prima.table.provaVoce && tv){ narratore.zitto(); provaVoce(st, st.table.provaVoce); }
  if (tv) effetti(prima, st);
  if (!parla) return void aspettaTurno(null);
  narratore.di(racconta(prima, st, { vincono: st.table.phase === 'fine' ? postiVincitori(st) : [] }));
  aspettaTurno(st.table.aspetta || st.table.fermo ? null : st);
}
/** Le scene appena apparse (scena.js, dopoDisegno): la targa si vede e si sente insieme. */
export function vocePerScene(st, scene){ if (st && impostazioni.voce) narratore.di(raccontaScene(st.table.game, scene)); }
/** Si cambia pagina o tavolo: silenzio, e si ricomincia. */
export function azzeraVoce(){ narratore.zitto(); clearTimeout(sveglia); sveglia = null; chi = ''; chiamato = ''; ultimo = null; attendoTasto(false); }

/** «Ascolta»: la voce di questo gioco con il volume di adesso. Alla Tombola chiama un numero. */
export function provaVoce(st, n = Date.now()){
  narratore.di([{ chiave: `prova-${st.table.code}-${n}`, dice: st.table.game === 'tombola' ? 'n-68' : 'prova', classe: 'serve' }]);
}
/** «Ascolta» dal telefono quando non c'è una TV: parla il telefono, dopo il tocco. */
export async function provaVoceQui(st){
  const a = audio();
  if (a) await inMoto(a);
  const prima = impostazioni;
  impostazioni = { ...impostazioni, voce: true, volume: st.table.audio?.volume ?? prima.volume };
  narratore.zitto(); provaVoce(st);
  impostazioni = prima;
}

// ---------- lo schermo che aspetta un tasto ----------
let cartello = null, serve = false, muto = false, suTV = true, inSala = false, controllo = null;
function segnaMuto(x){ muto = x; cartelloMuto(); }
/** La voce serve su questo schermo: se l'audio è fermo si dice come farlo partire. */
function attendoTasto(si, tv = true, sala = false){
  serve = si; suTV = tv; inSala = tv && sala;
  if (si && STILE_REGISTRATO && !controllo) controllo = setTimeout(async () => { const a = audio(); if (a) segnaMuto(!(await inMoto(a))); }, 600);
  cartelloMuto();
}
function cartelloMuto(){
  const vedi = serve && muto;
  if (vedi && !cartello){
    cartello = document.createElement('p');
    cartello.className = 'voce-muta'; cartello.setAttribute('role', 'status');
    cartello.textContent = suTV ? 'Premi OK per sentire la voce' : 'Tocca lo schermo per sentire la voce';
    document.body.append(cartello);
  } else if (!vedi && cartello){ cartello.remove(); cartello = null; }
  // sulla TV in attesa il cartello è più piccolo e, con tanta gente, il QR gli lascia il posto (voce.css, tv.css):
  // copriva il bordo del QR, che allora non si leggeva più
  if (cartello) cartello.classList.toggle('in-sala', inSala);
  document.documentElement.classList.toggle('voce-attende', !!cartello && inSala);
}
if (typeof document !== 'undefined') for (const e of ['pointerdown', 'keydown']) document.addEventListener(e, () => { const a = muto && audio(); if (a) inMoto(a).then((va) => segnaMuto(!va)); }, true);

// ---------- ciò che il telefono del capotavola ricorda ----------
const CHIAVE = 'desco.audio', CHIAVE_PASSO = 'desco.passo.';
/** Il capotavola cambia una cosa: al tavolo subito, e il suo telefono la ricorda per la prossima volta. */
export function cambiaAudio(msg, st, manda){
  const m = ricordo.json(CHIAVE, {}) || {}, gioco = st.table.game, { voce, livello, ...tutti } = msg;
  const g = { ...(voce !== undefined ? { voce } : {}), ...(livello !== undefined ? { livello } : {}) };
  ricordo.set(CHIAVE, JSON.stringify({ ...m, ...tutti, giochi: { ...(m.giochi || {}), ...(Object.keys(g).length ? { [gioco]: { ...(m.giochi?.[gioco] || {}), ...g } } : {}) } }));
  manda({ t: 'audio', audio: msg });
}
export function cambiaPasso(passo, st, manda){ ricordo.set(CHIAVE_PASSO + st.table.game, String(passo)); manda({ t: 'passo', passo }); }
/** Un tavolo nuovo: il telefono del capotavola gli dà le impostazioni dell'ultima volta (una volta per tavolo e gioco). */
export function ridaiAudio(st, manda){
  if (!st.me?.capo || st.table.phase !== 'salotto') return;
  const k = `desco.audio-dato.${st.table.code}`, gia = memo.get(k);
  if (gia == null){
    const a = ricordo.json(CHIAVE, null);
    if (a && typeof a === 'object') manda({ t: 'audio', audio: a });
    memo.set(k, '.');
  }
  if (!st.table.game || !st.table.passo || (memo.get(k) || '').includes(`.${st.table.game}.`)) return;
  memo.set(k, `${memo.get(k)}${st.table.game}.`);
  const p = Number(ricordo.get(CHIAVE_PASSO + st.table.game));
  if (p && p !== st.table.passo) manda({ t: 'passo', passo: p });
}
