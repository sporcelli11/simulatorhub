// Leghe tra amici · logica pura di una lega privata: chi c'è, quali partite contano, la classifica, le edizioni e
// l'albo d'oro. Gira nel Durable Object «Lega» (services/lega/src/durable.js) e nel server di sviluppo.
// Progetto e regole: docs/gaming-hub/leghe/01-progetto.md §4.
//
// Identità: come al tavolo, ogni dispositivo ha una chiave segreta (tavolata.chiave); qui si conserva solo la sua
// impronta (hashKey, SHA-256), mai la chiave. Chi crea la lega la amministra. Nessun dato oltre al nome scelto.
// Le partite le registra solo il server del tavolo (Durable Object «Table»), mai il telefono: registra() non è
// raggiungibile da fuori (vedi services/signal/src/worker.js).

import { piazzamenti, esitoDi, puntiPartita, FORMATI } from './punti.js';
import { giornoDi, meseDi, inizioMeseDopo, giorniDopo, GIORNO } from './tempo.js';

export const LEGA_LIMITI = Object.freeze({
  membri: 50, nomeMax: 16, nomeLegaMax: 28, partite: 120, storico: 60, visti: 400, albo: 24,
  alGiorno: 20,                   // partite che contano per persona in un giorno (le altre si giocano, ma valgono 0)
  datiDopoFine: 30 * GIORNO,      // una lega finita e non ripresa si cancella dopo 30 giorni
  datiFermi: 90 * GIORNO,         // una lega «sempre aperta» senza partite da 90 giorni si cancella
});

export const CODICE_LEGA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // senza 0/O e 1/I, facili da confondere
export const isCodiceLega = (c) => typeof c === 'string' && c.length === 6 && [...c].every((x) => CODICE_LEGA.includes(x));
export function nuovoCodiceLega(randomInt = (n) => { const b = new Uint32Array(1); globalThis.crypto.getRandomValues(b); return b[0] % n; }){
  let out = '';
  for (let i = 0; i < 6; i++) out += CODICE_LEGA[randomInt(CODICE_LEGA.length)];
  return out;
}

/** Durate: «serata» 24 ore dalla creazione; 1, 2 o 4 settimane, che finiscono a mezzanotte di Roma (la sera prima
 *  dello stesso giorno della settimana: creata sabato, finisce venerdì a mezzanotte); «sempre» aperta con un'edizione
 *  al mese (albo d'oro mensile). Le settimane si contano in giorni di calendario di Roma, non in ore: col cambio
 *  dell'ora la fine resta la stessa mezzanotte. */
export const DURATE = Object.freeze({
  serata: { nome: 'Una serata', ms: GIORNO },
  s1: { nome: 'Una settimana', giorni: 7 },
  s2: { nome: 'Due settimane', giorni: 14 },
  s4: { nome: 'Quattro settimane', giorni: 28 },
  sempre: { nome: 'Sempre aperta' },
});

/** Giochi che si possono mettere in una lega. I giochi di sorte e delle feste solo in una «serata». */
export const GIOCHI_ABILITA = Object.freeze(['briscola', 'scopa', 'scopone', 'tressette', 'rubamazzo', 'scala-40', 'burraco']);
export const GIOCHI_SERATA = Object.freeze(['tombola', 'sette-e-mezzo', 'cucu', 'mercante-in-rete']);

export class LegaError extends Error { constructor(code, msg){ super(msg); this.code = code; } }
const no = (code, msg) => { throw new LegaError(code, msg); };

export const pulisciNome = (s, max = LEGA_LIMITI.nomeMax) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Crea una lega. adminHash è l'impronta della chiave di chi la crea. */
export function creaLega({ code, nome, giochi, durata = 's2', formato = 'vittorie', adminHash, adminNome, now = Date.now() }){
  if (!isCodiceLega(code)) no('codice', 'Codice non valido.');
  const n = pulisciNome(nome, LEGA_LIMITI.nomeLegaMax);
  if (!n) no('nome-lega', 'Dai un nome alla lega.');
  const chi = pulisciNome(adminNome);
  if (!chi) no('nome', 'Scrivi il tuo nome.');
  if (typeof durata !== 'string' || !Object.hasOwn(DURATE, durata)) no('durata', 'Durata non valida.');   // non toString, __proto__…
  if (typeof formato !== 'string' || !Object.hasOwn(FORMATI, formato)) no('formato', 'Punteggio non valido.');
  const ammessi = durata === 'serata' ? [...GIOCHI_ABILITA, ...GIOCHI_SERATA] : GIOCHI_ABILITA;
  const scelti = [...new Set(Array.isArray(giochi) ? giochi : [])].filter((g) => ammessi.includes(g));
  if (!scelti.length) no('giochi', durata === 'serata' ? 'Scegli almeno un gioco.' : 'Scegli almeno un gioco tra i classici.');
  if (typeof adminHash !== 'string' || adminHash.length < 32) no('chiave', 'Chiave non valida.');
  const lega = { v: 1, code, nome: n, giochi: scelti, durata, formato, creata: now, inizio: now, fine: fineDi(durata, now), edizione: 1,
    stato: 'in-corso', aperta: true, admin: 'm1', nextId: 2, ultima: now,
    membri: [membroNuovo('m1', adminHash, chi, now)], partite: [], contate: 0, storico: [], albo: [], visti: [], conti: {} };
  nota(lega, 'm1', 'crea', '', now);
  return lega;
}

function fineDi(durata, now){
  if (durata === 'serata') return now + DURATE.serata.ms;
  return DURATE[durata].giorni ? giorniDopo(now, DURATE[durata].giorni) : inizioMeseDopo(now);
}
const membroNuovo = (id, keyHash, nome, now) => ({ id, keyHash, nome, entrato: now, punti: 0, partite: 0, vinte: 0, pari: 0, quando: now, via: false, tolto: false });
const attivi = (lega) => lega.membri.filter((m) => !m.via && !m.tolto);
const membroDi = (lega, keyHash) => lega.membri.find((m) => m.keyHash === keyHash) || null;
function nota(lega, chi, cosa, dettaglio, now){
  lega.storico.push({ at: now, chi, cosa, dettaglio });
  if (lega.storico.length > LEGA_LIMITI.storico) lega.storico.splice(0, lega.storico.length - LEGA_LIMITI.storico);
}
const azzera = (m, now) => Object.assign(m, { punti: 0, partite: 0, vinte: 0, pari: 0, quando: now });
/** Partite contate nell'edizione in corso, senza le annullate. Si tiene un contatore perché l'elenco delle partite
 *  conserva solo le ultime 120; le leghe salvate prima del contatore ripartono dall'elenco. */
const contate = (lega) => lega.contate ?? lega.partite.filter((p) => p.edizione === lega.edizione && !p.annullata).length;
/** Due membri attivi non hanno lo stesso nome, senza badare alle maiuscole. io è chi lo chiede (il suo nome non conta). */
function nomeLibero(lega, chi, io, msg = `C’è già qualcuno che si chiama ${chi}: scegli un altro nome.`){
  const x = chi.toLocaleLowerCase('it');
  if (attivi(lega).some((m) => m !== io && m.nome.toLocaleLowerCase('it') === x)) no('nome-preso', msg);
}
/** Al massimo 50 persone attive, per chi entra e per chi viene riammesso. */
const postoLibero = (lega) => { if (attivi(lega).length >= LEGA_LIMITI.membri) no('piena', `La lega è piena: ci sono già ${LEGA_LIMITI.membri} persone.`); };

/** Ordine della classifica (fissato alla creazione, uguale per tutti): punti, vittorie, meno partite giocate, chi ci
 *  è arrivato prima, nome. */
export function classifica(lega){
  const righe = attivi(lega).slice().sort((a, b) => b.punti - a.punti || b.vinte - a.vinte || a.partite - b.partite || a.quando - b.quando || a.nome.localeCompare(b.nome, 'it'));
  let pos = 0, prima = null;
  return righe.map((m, i) => {
    if (!prima || m.punti !== prima.punti || m.vinte !== prima.vinte || m.partite !== prima.partite) pos = i + 1;
    prima = m;
    return { id: m.id, nome: m.nome, punti: m.punti, partite: m.partite, vinte: m.vinte, pari: m.pari, pos };
  });
}

/** Chiude l'edizione in corso se è finita: per le leghe «sempre aperte» ne apre subito un'altra (un mese). Da chiamare
 *  prima di ogni lettura o scrittura. Restituisce true se è cambiato qualcosa. */
export function aggiorna(lega, now = Date.now()){
  if (lega.stato !== 'in-corso' || now < lega.fine) return false;
  chiudiEdizione(lega, lega.fine);
  if (lega.durata === 'sempre'){
    lega.edizione++; lega.contate = 0; lega.inizio = lega.fine; lega.fine = inizioMeseDopo(lega.inizio);
    for (const m of lega.membri) azzera(m, lega.inizio);
    if (now >= lega.fine) return aggiorna(lega, now) || true;     // mesi senza nessuno: un'edizione vuota per mese, senza albo
  } else lega.stato = 'finita';
  return true;
}

function chiudiEdizione(lega, at){
  const cl = classifica(lega).filter((r) => r.partite > 0);
  if (!cl.length) return;
  const top = cl.filter((r) => r.pos === 1);
  lega.albo.push({ edizione: lega.edizione, dal: lega.inizio, al: at, mese: lega.durata === 'sempre' ? meseDi(lega.inizio) : null,
    vincitori: top.map((r) => ({ nome: r.nome, punti: r.punti })), partite: contate(lega) });
  if (lega.albo.length > LEGA_LIMITI.albo) lega.albo.splice(0, lega.albo.length - LEGA_LIMITI.albo);
}

/** Entra con il codice (o rientra: chi era uscito ritrova i suoi punti). Chi è già dentro e manda un altro nome lo
 *  cambia: stesso controllo dei nomi, e il cambio resta nello storico (cosa 'nome', dettaglio il nome di prima). */
export function entra(lega, { keyHash, nome, now = Date.now() }){
  aggiorna(lega, now);
  const chi = pulisciNome(nome);
  const io = membroDi(lega, keyHash);
  if (io?.tolto) no('tolto', 'Non fai più parte di questa lega: chiedi a chi la organizza di farti rientrare.');
  if (io && !io.via){
    if (chi && chi !== io.nome){ nomeLibero(lega, chi, io); nota(lega, io.id, 'nome', io.nome, now); io.nome = chi; }
    return io;
  }
  if (!lega.aperta) no('chiusa', 'Le iscrizioni a questa lega sono chiuse.');
  if (lega.stato !== 'in-corso') no('finita', 'Questa lega è finita.');
  postoLibero(lega);
  if (!chi) no('nome', 'Scrivi il tuo nome.');
  nomeLibero(lega, chi, io);
  if (io){ io.via = false; io.nome = chi; nota(lega, io.id, 'rientra', '', now); lega.ultima = now; return io; }
  const m = membroNuovo(`m${lega.nextId++}`, keyHash, chi, now);
  lega.membri.push(m);
  nota(lega, m.id, 'entra', '', now);
  lega.ultima = now;
  return m;
}

/** Esce da solo. Chi amministra non può uscire finché ci sono altri: prima passa il ruolo (passa()). */
export function esci(lega, { keyHash, now = Date.now() }){
  const io = membroDi(lega, keyHash);
  if (!io || io.via || io.tolto) no('membro', 'Non sei in questa lega.');
  if (lega.admin === io.id && attivi(lega).length > 1) no('admin', 'Prima passa l’organizzazione della lega a un altro.');
  io.via = true;
  nota(lega, io.id, 'esce', '', now);
}

function admin(lega, keyHash){
  const io = membroDi(lega, keyHash);
  if (!io || io.via || io.tolto || lega.admin !== io.id) no('admin', 'Lo può fare solo chi organizza la lega.');
  return io;
}

/** Chi organizza toglie un membro (non può più rientrare da solo). Ogni intervento resta nello storico. */
export function togli(lega, { keyHash, id, now = Date.now() }){
  const io = admin(lega, keyHash);
  const m = lega.membri.find((x) => x.id === id && !x.tolto);
  if (!m || m.id === io.id) no('membro', 'Questa persona non è nella lega.');
  m.tolto = true;
  nota(lega, io.id, 'togli', m.nome, now);
}

/** Chi organizza riammette chi aveva tolto (rientra con i suoi punti). Valgono gli stessi limiti di chi entra: al
 *  massimo 50 persone e nessun nome doppio. Il nome non si cambia qui (chi è tolto non può nemmeno entrare con un
 *  altro): se è già preso, si aspetta che torni libero (l'altro esce, viene tolto o cambia nome). */
export function riammetti(lega, { keyHash, id, now = Date.now() }){
  const io = admin(lega, keyHash);
  const m = lega.membri.find((x) => x.id === id && x.tolto);
  if (!m) no('membro', 'Questa persona non è stata tolta.');
  postoLibero(lega);
  nomeLibero(lega, m.nome, m, `Nella lega c’è già qualcuno che si chiama ${m.nome}: potrà rientrare quando quel nome sarà di nuovo libero.`);
  m.tolto = false; m.via = false;
  nota(lega, io.id, 'riammetti', m.nome, now);
}

/** Passa l'organizzazione a un altro membro. */
export function passa(lega, { keyHash, id, now = Date.now() }){
  const io = admin(lega, keyHash);
  const m = attivi(lega).find((x) => x.id === id);
  if (!m || m.id === io.id) no('membro', 'Scegli un’altra persona della lega.');
  lega.admin = m.id;
  nota(lega, io.id, 'passa', m.nome, now);
}

/** Apre o chiude le iscrizioni. */
export function iscrizioni(lega, { keyHash, aperte, now = Date.now() }){
  const io = admin(lega, keyHash);
  lega.aperta = !!aperte;
  nota(lega, io.id, aperte ? 'apri' : 'chiudi', '', now);
}

/** Annulla una partita (o la rimette): i punti si tolgono o si restituiscono. Solo partite dell'edizione in corso. */
export function annulla(lega, { keyHash, partita, now = Date.now() }){
  const io = admin(lega, keyHash);
  aggiorna(lega, now);
  const p = lega.partite.find((x) => x.id === partita);
  if (!p) no('partita', 'Partita non trovata.');
  if (p.edizione !== lega.edizione || lega.stato !== 'in-corso') no('partita', 'Si annullano solo le partite della lega in corso.');
  const prima = contate(lega);
  p.annullata = !p.annullata;
  const segno = p.annullata ? -1 : 1;
  lega.contate = prima + segno;
  for (const r of p.righe){
    const m = lega.membri.find((x) => x.id === r.m);
    if (!m) continue;
    m.punti += segno * r.punti; m.partite += segno; if (r.esito === 'vinta') m.vinte += segno; if (r.esito === 'pari') m.pari += segno;
  }
  nota(lega, io.id, p.annullata ? 'annulla' : 'ripristina', `${p.gioco} · ${p.righe.map((r) => nomeDi(lega, r.m)).join(', ')}`, now);
}

/** A lega finita, chi organizza ne fa partire un'altra edizione: stessa durata e stessi giochi, punti da zero. */
export function nuovaEdizione(lega, { keyHash, now = Date.now() }){
  const io = admin(lega, keyHash);
  aggiorna(lega, now);
  if (lega.stato === 'in-corso') no('in-corso', 'La lega è ancora in corso.');
  lega.edizione++; lega.contate = 0; lega.stato = 'in-corso'; lega.inizio = now; lega.fine = fineDi(lega.durata, now); lega.ultima = now;
  for (const m of lega.membri) azzera(m, now);
  nota(lega, io.id, 'riparte', `edizione ${lega.edizione}`, now);
}

const nomeDi = (lega, id) => lega.membri.find((m) => m.id === id)?.nome || '?';

/** Il gioco conta per questa lega? */
export const giocoAmmesso = (lega, gioco) => lega.giochi.includes(gioco);

/**
 * Una partita finita a un tavolo collegato alla lega. Solo dal server del tavolo.
 * rapporto = { id, gioco, n, posti: [{ keyHash, nome, bot }], result, at }
 * Conta se: la lega è in corso, il gioco è tra i suoi, ci sono almeno due membri seduti su lati diversi.
 * Il computer e chi non è nella lega prendono il loro posto in classifica di partita, ma non prendono punti.
 * Una partita interrotta dal capotavola (rapporto.interrotta = { keyHash } di chi l'ha interrotta, senza result) non conta mai: resta
 * nello storico (interrotta()).
 * Restituisce { contata, perche?, righe: [{ keyHash, nome, rank, punti, esito, oltre? }] }.
 */
export function registra(lega, rapporto, now = Date.now()){
  aggiorna(lega, now);
  const { id, gioco, n, posti, result } = rapporto || {};
  if (typeof id !== 'string' || !Array.isArray(posti) || posti.length !== n) no('rapporto', 'Rapporto non valido.');
  if (lega.visti.includes(id)) return { contata: false, perche: 'doppia', righe: [] };
  if (lega.stato !== 'in-corso') return { contata: false, perche: 'finita', righe: [] };
  if (!giocoAmmesso(lega, gioco)) return { contata: false, perche: 'gioco', righe: [] };
  if (rapporto.interrotta) return interrotta(lega, rapporto, now);
  const pz = piazzamenti(result, n);
  const seduti = posti.map((p, seat) => ({ seat, m: p.bot ? null : attivi(lega).find((x) => x.keyHash === p.keyHash) || null }));
  const membri = seduti.filter((s) => s.m);
  const latiMembri = new Set(membri.map((s) => pz.nLati < n ? s.seat % pz.nLati : s.seat));
  if (membri.length < 2 || latiMembri.size < 2) return { contata: false, perche: 'pochi', righe: [] };
  lega.visti.push(id);
  if (lega.visti.length > LEGA_LIMITI.visti) lega.visti.splice(0, lega.visti.length - LEGA_LIMITI.visti);
  const giorno = giornoDi(now);
  const righe = membri.map(({ seat, m }) => {
    const rank = pz.posti[seat];
    const esito = esitoDi(rank, pz.lati);
    const c = lega.conti[m.id]?.giorno === giorno ? lega.conti[m.id] : (lega.conti[m.id] = { giorno, n: 0 });
    c.n++;
    const oltre = c.n > LEGA_LIMITI.alGiorno;
    const punti = oltre ? 0 : puntiPartita(rank, pz.lati, lega.formato);
    m.punti += punti; m.partite++; if (esito === 'vinta') m.vinte++; if (esito === 'pari') m.pari++;
    if (punti > 0) m.quando = now;
    return { m: m.id, rank, punti, esito, ...(oltre ? { oltre: true } : {}) };
  });
  lega.contate = contate(lega) + 1;
  lega.partite.push({ id, gioco, at: now, edizione: lega.edizione, righe, altri: posti.length - membri.length, annullata: false });
  if (lega.partite.length > LEGA_LIMITI.partite) lega.partite.splice(0, lega.partite.length - LEGA_LIMITI.partite);
  lega.ultima = now;
  const byId = new Map(lega.membri.map((m) => [m.id, m]));
  return { contata: true, righe: righe.map((r) => ({ keyHash: byId.get(r.m).keyHash, nome: byId.get(r.m).nome, rank: r.rank, punti: r.punti, esito: r.esito, ...(r.oltre ? { oltre: true } : {}) })) };
}

/**
 * «Interrompi» a metà di una partita di lega (backlog 31; 01-voce-degli-utenti.md P22, P11): niente punti, ma lo
 * storico scrive chi l'ha interrotta (cosa 'interrompe') e, nel dettaglio, «<id del gioco> · i nomi della lega seduti
 * al tavolo», come per una partita annullata. Chi non è nella lega (un ospite diventato capotavola) non lascia il suo
 * nome: chi = null. Il codice del rapporto va tra i visti, così un rapporto consegnato due volte si scrive una volta.
 * La stessa persona che interrompe di nuovo la stessa partita (stesso gioco, stesse persone della lega) nello stesso
 * giorno di Roma non aggiunge righe: la sua riga sale in cima con l'ora nuova e volte + 1. Così una fila di «Via!» e
 * «Interrompi» non spinge fuori dallo storico (ne tiene LEGA_LIMITI.storico) le righe di prima, come «ha annullato».
 */
function interrotta(lega, { id, gioco, posti, interrotta: da }, now){
  lega.visti.push(id);
  if (lega.visti.length > LEGA_LIMITI.visti) lega.visti.splice(0, lega.visti.length - LEGA_LIMITI.visti);
  const seduti = posti.map((p) => (p?.bot ? null : attivi(lega).find((x) => x.keyHash === p?.keyHash) || null)).filter(Boolean);
  const chi = (typeof da?.keyHash === 'string' ? socio(lega, da.keyHash) : null)?.id ?? null;
  const dettaglio = [gioco, ...(seduti.length ? [seduti.map((m) => m.nome).join(', ')] : [])].join(' · ');
  const giorno = giornoDi(now);
  const i = lega.storico.findIndex((s) => s.cosa === 'interrompe' && s.chi === chi && s.dettaglio === dettaglio && giornoDi(s.at) === giorno);
  if (i >= 0){
    const [s] = lega.storico.splice(i, 1);
    lega.storico.push({ ...s, at: now, volte: (s.volte || 1) + 1 });
  } else nota(lega, chi, 'interrompe', dettaglio, now);
  return { contata: false, perche: 'interrotta', righe: [] };
}

/** Quando cancellare i dati: lega finita da 30 giorni, oppure ferma da 90. Una lega «sempre aperta» non finisce mai e
 *  la sua fine si sposta di mese in mese: conta solo da quanto è ferma. */
export function scadenzaDati(lega){
  const ferma = lega.ultima + LEGA_LIMITI.datiFermi;
  if (lega.durata === 'sempre') return ferma;
  return lega.stato === 'finita' ? Math.min(ferma, lega.fine + LEGA_LIMITI.datiDopoFine) : Math.max(ferma, lega.fine + LEGA_LIMITI.datiDopoFine);
}

/** Ciò che vede chi non è (ancora) nella lega: niente nomi, solo che lega è. */
export function anteprima(lega, now = Date.now()){
  aggiorna(lega, now);
  return { code: lega.code, nome: lega.nome, giochi: lega.giochi, durata: lega.durata, formato: lega.formato, stato: lega.stato,
    aperta: lega.aperta, fine: lega.fine, membri: attivi(lega).length, edizione: lega.edizione };
}

/** Ciò che vede un membro: classifica, ultime partite, albo d'oro, storico degli interventi. Mai le impronte. */
export function vista(lega, keyHash, now = Date.now()){
  aggiorna(lega, now);
  const io = membroDi(lega, keyHash);
  const base = anteprima(lega, now);
  if (!io || io.via) return { ...base, io: null, ...(io?.tolto ? { tolto: true } : {}) };
  if (io.tolto) return { ...base, io: null, tolto: true };
  const amm = lega.admin === io.id;
  return { ...base, inizio: lega.inizio, creata: lega.creata,
    io: { id: io.id, nome: io.nome, admin: amm },
    admin: nomeDi(lega, lega.admin),
    classifica: classifica(lega).map((r) => ({ ...r, io: r.id === io.id })),
    partite: lega.partite.slice(-30).reverse().map((p) => ({ id: p.id, gioco: p.gioco, at: p.at, annullata: p.annullata, corrente: p.edizione === lega.edizione,
      altri: p.altri, righe: p.righe.map((r) => ({ nome: nomeDi(lega, r.m), rank: r.rank, punti: r.punti, esito: r.esito, io: r.m === io.id, ...(r.oltre ? { oltre: true } : {}) })) })),
    albo: lega.albo.slice().reverse(),
    storico: lega.storico.slice(-20).reverse().map((s) => ({ at: s.at, chi: s.chi == null ? null : nomeDi(lega, s.chi), cosa: s.cosa, dettaglio: s.dettaglio, ...(s.volte > 1 ? { volte: s.volte } : {}) })),
    ...(amm ? { tolti: lega.membri.filter((m) => m.tolto).map((m) => ({ id: m.id, nome: m.nome })) } : {}),
  };
}

/** Riassunto per il tavolo: che lega è e quali giochi contano (per la scritta nel salotto e alla fine). */
/** Ciò che il tavolo sa della lega. fine: quando la lega finisce (null per «Sempre aperta», che riparte ogni mese e non
 *  finisce): dopo, registra() non scrive più niente, e la conferma di «Interrompi» non lo promette (testoInterrompi in
 *  apps/hub/src/leghe.js). */
export const perTavolo = (lega) => ({ code: lega.code, nome: lega.nome, giochi: lega.giochi.slice(), stato: lega.stato, fine: lega.durata === 'sempre' ? null : lega.fine });

/** Il membro attivo con questa impronta, oppure null. */
export const socio = (lega, keyHash) => attivi(lega).find((m) => m.keyHash === keyHash) || null;
