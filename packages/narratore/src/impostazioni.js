// Desco · la voce narrante: le impostazioni del tavolo (22/12/2026). Stanno sul tavolo e non sul telefono, perché a parlare è
// la TV: le cambia il capotavola dal suo telefono, prima o durante la partita, e il tavolo le manda a tutti gli schermi.
// Volumi e stile valgono per la serata; se il narratore parla e quanto parla si scelgono gioco per gioco.
// Il telefono del capotavola le ricorda (apps/hub/src/voce-tavolo.js) e le rimanda al prossimo tavolo che apre.

/** Quanto parla: poco (solo ciò che serve per giocare), normale (anche ciò che aiuta a seguire), tanto (anche le battute). */
export const LIVELLI = Object.freeze(['poco', 'normale', 'tanto']);
/** Le tre classi di annuncio e da quale livello si sentono. */
export const CLASSI = Object.freeze({ serve: 0, segue: 1, gioca: 2 });
/** Le voci che si possono scegliere: [id, nome]. Il selettore si vede solo quando sono almeno due. */
export const STILI = Object.freeze([Object.freeze(['casa', 'La voce di casa'])]);
export const VOLUME = Object.freeze({ min: 0, max: 100, voce: 90, effetti: 40 });

const volume = (x) => Number.isInteger(x) && x >= VOLUME.min && x <= VOLUME.max;
const ID = /^[a-z0-9-]{2,24}$/, MAX_GIOCHI = 60;
const delGioco = (x) => {
  if (!x || typeof x !== 'object') return null;
  const out = {};
  if ('voce' in x){ if (typeof x.voce !== 'boolean') return null; out.voce = x.voce; }
  if ('livello' in x){ if (!LIVELLI.includes(x.livello)) return null; out.livello = x.livello; }
  return out;
};

/** Le impostazioni che valgono adesso per un gioco. voce: accesa di base, se il capotavola non ha mai scelto (spenta con
 *  la pagina in inglese, perché il narratore parla italiano: docs/gaming-hub/inglese.md §5).
 *  → { voce, livello, volume, effetti, stile } */
export function audioDelTavolo(a, gioco, { voce = true } = {}){
  const g = (gioco && a?.giochi && Object.hasOwn(a.giochi, gioco) && a.giochi[gioco]) || {};
  return { voce: g.voce ?? voce, livello: LIVELLI.includes(g.livello) ? g.livello : 'normale', volume: volume(a?.volume) ? a.volume : VOLUME.voce,
    effetti: volume(a?.effetti) ? a.effetti : VOLUME.effetti, stile: STILI.some(([id]) => id === a?.stile) ? a.stile : STILI[0][0] };
}

/**
 * Le impostazioni dopo un messaggio. voce e livello valgono per il gioco di adesso; giochi: { id: { voce, livello } }
 * rimette quelle ricordate dal telefono. → l'oggetto nuovo, o null se nel messaggio c'è qualcosa che non va.
 */
export function unisciAudio(prima, msg, gioco){
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return null;
  const out = { ...(prima || {}), giochi: { ...(prima?.giochi || {}) } };
  for (const k of ['volume', 'effetti']) if (k in msg){ if (!volume(msg[k])) return null; out[k] = msg[k]; }
  if ('stile' in msg){ if (!STILI.some(([id]) => id === msg.stile)) return null; out.stile = msg.stile; }
  if ('giochi' in msg){
    if (!msg.giochi || typeof msg.giochi !== 'object' || Object.keys(msg.giochi).length > MAX_GIOCHI) return null;
    for (const [id, x] of Object.entries(msg.giochi)){ const g = ID.test(id) && delGioco(x); if (!g) return null; out.giochi[id] = { ...(out.giochi[id] || {}), ...g }; }
  }
  if ('voce' in msg || 'livello' in msg){
    const g = gioco && delGioco(msg);
    if (!g) return null;
    out.giochi[gioco] = { ...(out.giochi[gioco] || {}), ...g };
  }
  return out;
}

/** Un annuncio di questa classe si sente con questo livello? */
export const siSente = (classe, livello) => (CLASSI[classe] ?? 1) <= Math.max(0, LIVELLI.indexOf(livello));
