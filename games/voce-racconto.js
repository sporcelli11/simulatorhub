// Che cosa dice la voce narrante (22/12/2026): dai cambi dello stato del tavolo agli annunci per la coda
// (packages/narratore/src/narratore.js). Due strade, un copione solo:
//   - le scene (apps/hub/src/scena.js): ciò che la TV mostra con una targa («Scopa!», «Pozzetto») si sente nello stesso
//     momento in cui si vede. Quali targhe parlano lo dice SCENE qui sotto, dal gioco e dal titolo;
//   - racconta(prima, st): ciò che non ha una scena (il numero della Tombola, la lettera, la casella dell'oca).
// Le classi: serve (senza, chi guarda il telefono si perde qualcosa) · segue (aiuta a seguire) · gioca (una battuta).
// Funzioni pure: niente DOM, niente audio. Prove: test/hub/voce.test.mjs. Il perché di ogni scelta, gioco per gioco:
// docs/gaming-hub/narratore.md.
import { raccontaTombola } from './tombola/voce.js';
import { FIGURE } from './mercante-in-rete/figure.js';
import { ANIMALI } from '../packages/giocatore/src/avatar.js';
import { LETTERE } from './voce-copione.js';

const serve = (chiave, dice, altro = {}) => ({ chiave, dice, classe: 'serve', ...altro });
const segue = (chiave, dice, altro = {}) => ({ chiave, dice, classe: 'segue', ...altro });
const gioca = (chiave, dice, altro = {}) => ({ chiave, dice, classe: 'gioca', ...altro });

const SCOPA = { 'Scopa!': 'scopa', Settebello: 'settebello', 'Re bello': 're-bello', Napola: 'napola', 'Ultima mano': 'ultima-mano' };
const SCALA = { Apertura: 'apertura', Chiusura: 'chiusura', 'Ultimo giro': 'ultimo-giro' };
/** Le targhe che parlano: gioco → { titolo della scena: battuta }. Chi cambia il titolo di una scena lo cambia anche qui
 *  (test/hub/voce.test.mjs cerca ogni titolo nell'interfaccia del suo gioco). */
export const SCENE = Object.freeze({
  scopa: SCOPA, 'scopa-15': SCOPA, scopone: { ...SCOPA, 'Ultimo giro': 'ultimo-giro' }, cirulla: { ...SCOPA, Busso: 'busso' },
  briscola: { 'Mazzo finito': 'mazzo-finito' },
  tressette: { Busso: 'busso', Striscio: 'striscio', Volo: 'volo', Napoletana: 'napoletana', 'Monte finito': 'mazzo-finito' },
  rubamazzo: { 'Mazzo rubato': 'mazzo-rubato' },
  burraco: { 'Burraco pulito': 'burraco-pulito', 'Burraco sporco': 'burraco-sporco', 'Burraco semipulito': 'burraco-semipulito', 'Super burraco': 'burraco-super', 'Burraco reale': 'burraco-reale',
    Pozzetto: 'pozzetto', Chiusura: 'chiusura', 'Ultimo giro': 'ultimo-giro', 'Mazzo finito': 'mazzo-finito' },
  'scala-40': SCALA, ramino: SCALA,
  cucu: { 'Cucù!': 'cucu', 'Cavallo!': 'cavallo', 'Tutti in gioco!': 'tutti-in-gioco' },
  'sette-e-mezzo': { 'Sette e mezzo!': 'sette-e-mezzo', 'Sette e mezzo reale!': 'sette-e-mezzo-reale', 'Il banco sballa': 'banco-sballa' },
  trentuno: { 'Trentuno!': 'trentuno', 'Mazzo finito': 'mazzo-finito' },
  asino: { 'Ultimi due!': 'ultimi-due' },
  'mercante-in-rete': { 'Si estrae': 'mr-estrae' },
  'nomi-cose-citta': { 'Stop!': 'stop' },
  scacchi: { 'Scacco!': 'scacco' }, dama: { 'Dama!': 'dama-fatta' }, domino: { 'Domino!': 'domino' },
});
/** Le battute delle scene che non aiutano solo a seguire: quelle che servono per giocare e quelle per scherzare. */
const CLASSE_SCENA = Object.freeze({ busso: 'serve', striscio: 'serve', volo: 'serve', 'ultimo-giro': 'serve', stop: 'serve', scacco: 'serve',
  're-bello': 'gioca', cavallo: 'gioca', 'ultimi-due': 'gioca', 'dama-fatta': 'gioca' });
/** Gli annunci delle scene appena apparse. scene: [{ titolo, chiave }], la chiave è già unica per partita. */
export function raccontaScene(gioco, scene){
  if (!haVoce(gioco)) return [];
  return (scene || []).flatMap(({ titolo, chiave }) => {
    const dice = SCENE[gioco]?.[titolo];
    return dice ? [{ chiave, dice, classe: CLASSE_SCENA[dice] || 'segue', scade: 3000 }] : [];
  });
}

const OCA = { ponte: 'oca-ponte', locanda: 'oca-locanda', pozzo: 'oca-pozzo', prigione: 'oca-prigione', labirinto: 'oca-labirinto', scheletro: 'oca-scheletro' };

/** Gli annunci propri di ogni gioco: (prima, st) → [annunci]. prima e st sono viste della TV dello stesso gioco. */
const DEL_GIOCO = {
  tombola: raccontaTombola,
  oca({ view: p }, { view: v }){
    const l = v.last;
    // solo quando la pedina è arrivata (i fotogrammi del tiro hanno `cammina`)
    if (!l || v.cammina != null || (p.last?.n === l.n && p.cammina == null)) return [];
    if (OCA[l.effetto]) return [segue(`oca-${l.n}`, OCA[l.effetto])];
    return (l.tratti || []).length > 1 ? [gioca(`oca-${l.n}`, 'oca-oca')] : [];
  },
  cavadduzzu({ view: p }, { view: v }){
    const out = [], k = `cv-${v.corsa}`;
    if (v.phase === 'corsa' && p.phase !== 'corsa') out.push(segue(`${k}-via`, 'cv-partenza'));
    if (v.phase === 'corsa' && Object.values(v.pos).some((x) => x === v.stazioni - 1)) out.push(segue(`${k}-quasi`, 'cv-quasi'));
    if (v.vince && !p.vince) out.push(segue(`${k}-vince`, `cv-vince-${v.vince}`));
    return out;
  },
  'mercante-in-rete'({ view: p }, { view: v }){
    const l = v.last, out = [];
    if (v.lot && v.lot.conto > (p.lot?.conto || 0) && v.lot.conto < 3) out.push(serve(`mr-a${v.auctionLeft}-${v.lot.bid}-${v.lot.conto}`, v.lot.conto === 1 ? 'mr-uno' : 'mr-due', { gruppo: 'asta' }));
    if (l?.type === 'venduta' && p.lot && !v.lot) out.push(serve(`mr-v${v.auctionLeft}-${l.cards.join('-')}`, 'mr-tre', { gruppo: 'asta' }));
    if (v.drawn.length > p.drawn.length) out.push(serve(`mr-e${v.drawn.length}`, `mr-${v.drawn.at(-1)}`, { gruppo: 'carta' }));
    return out;
  },
  quiz({ view: p }, { view: v }){
    const out = [];
    if (v.phase === 'domanda' && v.q !== p.q) out.push(...(v.spareggio ? [segue('qz-spareggio', 'spareggio')] : v.q === v.tot && v.tot > 1 ? [segue('qz-ultima', 'ultima-domanda')] : []));
    if (v.giusta != null && p.giusta == null) out.push(serve(`qz-${v.q}`, `risposta-${'abcd'[v.giusta]}`));
    return out;
  },
  'nomi-cose-citta'({ view: p }, { view: v }){
    return v.lettera && (p.lettera !== v.lettera || p.manche !== v.manche) ? [serve(`nc-${v.manche}`, `lettera-${v.lettera}`)] : [];
  },
  mimi({ view: p }, { view: v }){
    if (v.phase === 'mima' && p.phase !== 'mima') return [segue(`mm-via-${v.turno}`, 'via')];
    if (p.phase === 'mima' && v.phase !== 'mima' && v.ultimo?.come === 'tempo') return [serve(`mm-tempo-${p.turno}`, 'tempo-scaduto')];
    return [];
  },
};

/** I giochi in cui la voce non parla: si pensa in silenzio, oppure si gioca da soli (docs/gaming-hub/narratore.md). */
export const SENZA_VOCE = Object.freeze(['solitario', 'backgammon', 'diecimila']);
/** I giochi in cui nessuno va chiamato se ci mette tanto: pensare è il gioco, o il tempo lo tiene già l'orologio. */
const SENZA_CHIAMATA = new Set(['scacchi', 'dama', 'tombola', 'cavadduzzu', 'quiz', 'mimi', 'nomi-cose-citta', 'mercante-in-rete']);
/** Dopo quanto si chiama chi deve giocare (ms): dove si cala e si riordina la mano ci vuole più tempo. */
export const chiamataMs = (gioco) => (['burraco', 'scala-40', 'ramino', 'tressette', 'briscola-chiamata'].includes(gioco) ? 45000 : 25000);
export const haVoce = (gioco) => !!gioco && !SENZA_VOCE.includes(gioco);

/** L'animale di un posto, se dice chi è: non un computer, e nessun altro al tavolo con lo stesso animale. */
export function animaleDi(st, seat){
  const ms = st?.table?.members || [], m = ms.find((x) => x.seat === seat);
  return m && !m.bot && m.animale && ms.filter((x) => x.animale === m.animale && x.seat != null).length === 1 ? m.animale : null;
}

/**
 * Gli annunci fra due stati mostrati sulla TV. prima: lo stato di prima (null: la pagina si è appena aperta, e allora non si
 * racconta niente). vincono: i posti di chi ha vinto (festa.js, postiVincitori). → [annunci]
 */
export function racconta(prima, st, { vincono = [] } = {}){
  const t = st?.table;
  if (!prima?.table || !t || !haVoce(t.game) || prima.table.code !== t.code) return [];
  // l'impronta del mazzo cambia a ogni «Via!»: è il nome di questa partita
  const id = `${t.code}-${t.impronta || t.played}`, da = prima.table.phase;
  const con = (annunci) => annunci.map((a) => ({ ...a, chiave: `${id}-${a.chiave}` }));
  if (t.phase === 'partita' && da !== 'partita') return con([segue('inizio', t.game === 'tombola' ? 'tb-inizio' : 'inizio', { scade: 4000 })]);
  if (da !== 'partita' || !prima.view || !st.view || prima.table.game !== t.game) return [];
  return con([...(DEL_GIOCO[t.game]?.(prima, st) || []), ...(t.phase === 'fine' ? finale(st, vincono) : [])]);
}
/** Chi ha vinto: l'animale se è uno solo, altrimenti che la partita è finita. */
function finale(st, vincono){
  const m = vincono.length === 1 ? st.table.members.find((x) => x.seat === vincono[0]) : null, a = m && animaleDi(st, m.seat);
  const dice = a ? `vince-${a}` : m?.bot ? 'vince-computer' : st.status?.result?.draw && !vincono.length ? 'pari' : 'fine';
  return [segue('finale', dice, { scade: 6000 })];
}

/** Di chi è il turno che dura da un po': «Volpe, tocca a te!». → l'annuncio, o null se non c'è nessuno da chiamare. */
export function chiamata(st){
  const t = st?.table, turno = st?.view?.turn;
  if (t?.phase !== 'partita' || !haVoce(t.game) || SENZA_CHIAMATA.has(t.game) || !Number.isInteger(turno)) return null;
  const persone = t.members.filter((m) => !m.bot && m.seat != null);
  const a = persone.length > 1 ? animaleDi(st, turno) : null;
  return a ? { chi: turno, annuncio: segue('', `tocca-${a}`) } : null;
}

/** Le battute che un gioco può dire, le più vicine per prime: lo schermo le scarica in quest'ordine. */
export function battuteDi(gioco, options = {}){
  if (!haVoce(gioco)) return [];
  const animali = ANIMALI.flatMap(({ id }) => (SENZA_CHIAMATA.has(gioco) ? [`vince-${id}`] : [`tocca-${id}`, `vince-${id}`]));
  const fine = ['fine', 'pari', 'vince-computer'], numeri = Array.from({ length: 90 }, (_, i) => i + 1);
  const DI = { oca: [...Object.values(OCA), 'oca-oca'], cavadduzzu: ['cv-partenza', 'cv-quasi', ...['D', 'C', 'S', 'B'].map((x) => `cv-vince-${x}`)],
    'mercante-in-rete': ['mr-uno', 'mr-due', 'mr-tre', ...FIGURE.map((f) => `mr-${f.id}`)], quiz: ['a', 'b', 'c', 'd'].map((x) => `risposta-${x}`).concat('ultima-domanda', 'spareggio'),
    'nomi-cose-citta': [...LETTERE].map((l) => `lettera-${l}`), mimi: ['via', 'tempo-scaduto'] };
  if (gioco === 'tombola') return ['n-68', 'tb-inizio', ...numeri.map((n) => `n-${n}`).filter((x) => x !== 'n-68'), 'tb-ambo', 'tb-terno', 'tb-quaterna', 'tb-cinquina', 'tb-tombola', 'tb-tombolino', 'tb-manca-uno',
    ...(options?.smorfia === 'numeri' ? [] : numeri.map((n) => `s-${String(options?.smorfia || 'napoletana').slice(0, 3)}-${n}`)), 'tb-caffe', 'tb-meta', ...fine, ...animali];
  return ['prova', 'inizio', ...new Set(Object.values(SCENE[gioco] || {})), ...(DI[gioco] || []), ...fine, ...animali];
}
