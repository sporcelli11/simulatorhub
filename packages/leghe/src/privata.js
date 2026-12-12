// Leghe tra amici · logica pura di una lega privata: chi c'è, quali partite contano, la classifica, le edizioni e
// l'albo d'oro. Gira nel Durable Object «Lega» (services/lega/src/durable.js) e nel server di sviluppo.
// Progetto e regole: docs/gaming-hub/leghe/01-progetto.md §4.
//
// Identità: come al tavolo, ogni dispositivo ha una chiave segreta (desco.chiave); qui si conserva solo la sua
// impronta (hashKey, SHA-256), mai la chiave. Chi crea la lega la amministra. Nessun dato oltre al nome scelto.
// Le partite le registra solo il server del tavolo (Durable Object «Table»), mai il telefono: registra() non è
// raggiungibile da fuori (vedi services/signal/src/worker.js).

import { piazzamenti, esitoDi, puntiPartita, FORMATI } from './punti.js';
import { giornoDi, meseDi, inizioMeseDopo, giorniDopo, GIORNO } from './tempo.js';
import { FORMULE, FORMULA_LIMITI, CON_GARA, calendarioScontri, incontri, daGiocare, classificaScontri, tabellone, propaga, daGiocareTabellone,
  campione, togliRisultato, puntiArena, sfideArena, giornataCorrente, turnoCorrente, puntiIncontro, BYE } from './formule.js';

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

/**
 * Durate. Dal 06/12/2026 (docs/DECISIONI.md G13) chi crea la lega sceglie giorno e ora di inizio e di fine, come in un
 * calendario («calendario»: inizio e fine sono istanti, la pagina li mostra all'ora di chi guarda), oppure «sempre»
 * aperta, senza fine, con un'edizione al mese (albo d'oro mensile) dal giorno e dall'ora d'inizio scelti.
 * Le durate di prima restano per le leghe già create e per le pagine vecchie ancora aperte (vecchia: true; la pagina
 * nuova non le offre più): «serata» 24 ore dalla creazione; 1, 2 o 4 settimane, che finiscono a mezzanotte di Roma (la
 * sera prima dello stesso giorno della settimana: creata sabato, finisce venerdì a mezzanotte). Le settimane si contano
 * in giorni di calendario di Roma, non in ore: col cambio dell'ora la fine resta la stessa mezzanotte.
 */
export const DURATE = Object.freeze({
  calendario: { nome: 'Dal giorno e dall’ora scelti' },
  sempre: { nome: 'Sempre aperta' },
  serata: { nome: 'Una serata', ms: GIORNO, vecchia: true },
  s1: { nome: 'Una settimana', giorni: 7, vecchia: true },
  s2: { nome: 'Due settimane', giorni: 14, vecchia: true },
  s4: { nome: 'Quattro settimane', giorni: 28, vecchia: true },
});

/** I limiti delle date scelte (docs/gaming-hub/leghe/01-progetto.md §4.1). */
export const CALENDARIO = Object.freeze({
  durataMin: 30 * 60e3,          // almeno mezz'ora: meno di una partita non è una lega
  durataMax: 92 * GIORNO,        // al massimo 92 giorni: tre mesi, una stagione come quelle della Lega Desco
  ritardoMax: 60 * 60e3,         // l'inizio può essere passato da un'ora al massimo (chi compila con calma alle 21:10 la serata delle 21)
  anticipoMax: 92 * GIORNO,      // e cominciare fra 92 giorni al massimo: una lega che aspetta non tiene dati per mesi
  serataMax: 12 * 3600e3,        // giochi di sorte e arena: al massimo 12 ore, una serata sola (vedi sorteAmmessi)
});

/** Giochi che si possono mettere in una lega. I giochi di sorte e delle feste solo in una lega di una serata. */
export const GIOCHI_ABILITA = Object.freeze(['briscola', 'scopa', 'scopone', 'tressette', 'rubamazzo', 'scala-40', 'burraco']);
export const GIOCHI_SERATA = Object.freeze(['tombola', 'sette-e-mezzo', 'cucu', 'mercante-in-rete']);

/**
 * Tombola, Sette e mezzo, Cucù e Mercante in fiera vanno solo in una lega di una serata: sono giochi dove domina il caso
 * e non devono stare in una classifica che dura, né accumulare punti da una serata all'altra (00-ricerca.md §3.8 e
 * §4.6 punto 4). Con le date scelte la serata diventa una regola sulla durata: al massimo 12 ore (CALENDARIO.serataMax),
 * così la lega non contiene due serate. Le leghe di prima con la durata «Una serata» (24 ore) restano com'erano.
 */
export function sorteAmmessi({ durata, inizio, fine }){
  if (durata === 'serata') return true;
  return durata === 'calendario' && Number.isFinite(inizio) && Number.isFinite(fine) && fine - inizio <= CALENDARIO.serataMax;
}

export class LegaError extends Error { constructor(code, msg){ super(msg); this.code = code; } }

/** Perché una partita al tavolo della lega non conta (registra(): perche), detto a fine partita su telefono e TV. Le
 *  altre ragioni (la stessa partita già contata, un gioco che la lega non ha, «Interrompi») non si dicono. */
export const PERCHE = Object.freeze({
  pochi: 'servono due persone della lega, una contro l’altra',
  finita: 'la lega è finita',
  presto: 'la lega non è ancora cominciata',
  calendario: 'non è una partita del calendario',
  tabellone: 'non è una partita del tabellone',
});
const no = (code, msg) => { throw new LegaError(code, msg); };

export const pulisciNome = (s, max = LEGA_LIMITI.nomeMax) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Il formato della gara di una lega (FORMULE in formule.js); le leghe di prima dei formati sono a punti. */
export const formulaDi = (lega) => (lega && Object.hasOwn(FORMULE, lega.formula ?? '') ? lega.formula : 'punti');

/**
 * Controlla e prepara inizio e fine. calendario: inizio e fine istanti (millisecondi), con i limiti di CALENDARIO;
 * sempre: l'inizio (facoltativo: adesso) e la fine della prima edizione, il primo del mese dopo; le durate di prima:
 * da adesso. → { inizio, fine }
 */
export function controllaDate({ durata, inizio, fine, now = Date.now() }){
  if (durata === 'calendario' || (durata === 'sempre' && inizio != null)){
    if (!Number.isFinite(inizio)) no('inizio', 'Scegli giorno e ora di inizio.');
    inizio = Math.round(inizio);
    if (inizio < now - CALENDARIO.ritardoMax) no('inizio-passato', 'La data scelta è già passata. Scegli un giorno e un’ora futuri.');
    if (inizio > now + CALENDARIO.anticipoMax) no('inizio-lontano', `L’inizio è troppo lontano: al massimo fra ${CALENDARIO.anticipoMax / GIORNO} giorni.`);
  }
  if (durata === 'calendario'){
    if (!Number.isFinite(fine)) no('fine', 'Scegli giorno e ora di fine.');
    fine = Math.round(fine);
    if (fine <= inizio) no('fine-prima', 'La data di fine è precedente a quella di inizio: controlla di aver inserito le date correttamente.');
    if (fine <= now) no('fine-passata', 'La fine è già passata: scegli un giorno e un’ora che devono ancora venire.');
    if (fine - inizio < CALENDARIO.durataMin) no('corta', 'La lega dura troppo poco: almeno mezz’ora.');
    if (fine - inizio > CALENDARIO.durataMax) no('lunga', `La lega dura troppo: al massimo ${CALENDARIO.durataMax / GIORNO} giorni.`);
    return { inizio, fine };
  }
  if (durata === 'sempre'){ const da = inizio ?? now; return { inizio: da, fine: inizioMeseDopo(da) }; }
  return { inizio: now, fine: fineDi(durata, now) };
}

/** Il formato della gara va con la durata: scontri, eliminazione e arena vogliono le date (una fine); l'arena dura al
 *  massimo una serata (12 ore, come i giochi di sorte), perché è un appuntamento a tempo. */
function controllaFormula(formula, durata, inizio, fine){
  if (formula === 'punti') return;
  if (durata !== 'calendario') no('formula', `${FORMULE[formula].nome}: scegli giorno e ora di fine.`);
  if (formula === 'arena' && fine - inizio > CALENDARIO.serataMax) no('formula', `L’arena a tempo dura al massimo ${CALENDARIO.serataMax / 3600e3} ore.`);
}

/** Crea una lega. adminHash è l'impronta della chiave di chi la crea. inizio e fine: istanti scelti (durata
 *  «calendario»; con «sempre» solo l'inizio). formula: il formato della gara (FORMULE); formato: i punti della
 *  classifica a punti (FORMATI). */
export function creaLega({ code, nome, giochi, inizio, fine, durata = fine != null ? 'calendario' : 's2', formula = 'punti', formato = 'vittorie', adminHash, adminNome, now = Date.now() }){
  if (!isCodiceLega(code)) no('codice', 'Codice non valido.');
  const n = pulisciNome(nome, LEGA_LIMITI.nomeLegaMax);
  if (!n) no('nome-lega', 'Dai un nome alla lega.');
  const chi = pulisciNome(adminNome);
  if (!chi) no('nome', 'Scrivi il tuo nome.');
  if (typeof durata !== 'string' || !Object.hasOwn(DURATE, durata)) no('durata', 'Durata non valida.');   // non toString, __proto__…
  if (typeof formula !== 'string' || !Object.hasOwn(FORMULE, formula)) no('formula', 'Formato non valido.');
  if (typeof formato !== 'string' || !Object.hasOwn(FORMATI, formato)) no('formato', 'Punteggio non valido.');
  const date = controllaDate({ durata, inizio, fine, now });
  controllaFormula(formula, durata, date.inizio, date.fine);
  const sorte = sorteAmmessi({ durata, ...date });
  const ammessi = sorte ? [...GIOCHI_ABILITA, ...GIOCHI_SERATA] : GIOCHI_ABILITA;
  const scelti = [...new Set(Array.isArray(giochi) ? giochi : [])].filter((g) => ammessi.includes(g));
  if (!scelti.length) no('giochi', sorte ? 'Scegli almeno un gioco.' : 'Scegli almeno un gioco tra i classici.');
  if (typeof adminHash !== 'string' || adminHash.length < 32) no('chiave', 'Chiave non valida.');
  const lega = { v: 2, code, nome: n, giochi: scelti, durata, formula, formato: formula === 'punti' ? formato : 'vittorie', creata: now, ...date,
    lunghezza: date.fine - date.inizio, gara: null, edizione: 1,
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

/** La classifica secondo il formato: negli scontri diretti, a pari punti, contano gli incontri tra chi è pari. */
export function classificaDi(lega){
  if (formulaDi(lega) !== 'scontri' || !lega.gara) return classifica(lega);
  return classificaScontri(classifica(lega), lega.gara.giornate);
}

/** Nell'albo d'oro: chi ha vinto l'edizione. Nell'eliminazione solo chi ha vinto la finale (a tempo scaduto senza
 *  finale l'edizione non ha un vincitore); negli altri formati i primi in classifica, con almeno una partita. */
function chiudiEdizione(lega, at){
  const f = formulaDi(lega);
  let vincitori;
  if (f === 'eliminazione'){
    const c = lega.gara ? campione(lega.gara.turni) : null;
    vincitori = c ? [{ nome: nomeDi(lega, c), punti: null }] : [];
  } else vincitori = classificaDi(lega).filter((r) => r.partite > 0 && r.pos === 1).map((r) => ({ nome: r.nome, punti: r.punti }));
  if (!vincitori.length) return;
  lega.albo.push({ edizione: lega.edizione, dal: lega.inizio, al: at, mese: lega.durata === 'sempre' ? meseDi(lega.inizio) : null,
    ...(f !== 'punti' ? { formula: f } : {}), vincitori, partite: contate(lega) });
  if (lega.albo.length > LEGA_LIMITI.albo) lega.albo.splice(0, lega.albo.length - LEGA_LIMITI.albo);
}

/** Entra con il codice (o rientra: chi era uscito ritrova i suoi punti). Chi è già dentro e manda un altro nome lo
 *  cambia: stesso controllo dei nomi, e il cambio resta nello storico (cosa 'nome', dettaglio il nome di prima). */
export function entra(lega, { keyHash, nome, now = Date.now() }){
  aggiorna(lega, now);
  const chi = pulisciNome(nome);
  const io = membroDi(lega, keyHash);
  if (io?.tolto) no('tolto', 'Non fai più parte di questa lega. Chiedi a chi la organizza di farti rientrare.');
  if (io && !io.via){
    if (chi && chi !== io.nome){ nomeLibero(lega, chi, io); nota(lega, io.id, 'nome', io.nome, now); io.nome = chi; }
    return io;
  }
  if (!lega.aperta) no('chiusa', 'Le iscrizioni a questa lega sono chiuse.');
  if (lega.stato !== 'in-corso') no('finita', 'Questa lega è finita.');
  if (lega.gara && !(io && inGara(lega, io.id))) no('gara', `${parolaGara(lega, true)} è già fatto: non entra più nessuno.`);
  postoLibero(lega);
  if (!chi) no('nome', 'Scrivi il tuo nome.');
  nomeLibero(lega, chi, io);
  if (io){ io.via = false; io.nome = chi; nota(lega, io.id, 'rientra', '', now); lega.ultima = now; avanzaTabellone(lega); return io; }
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
  avanzaTabellone(lega);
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
  avanzaTabellone(lega);
}

/** Chi organizza riammette chi aveva tolto (rientra con i suoi punti). Valgono gli stessi limiti di chi entra: al
 *  massimo 50 persone e nessun nome doppio. Il nome non si cambia qui (chi è tolto non può nemmeno entrare con un
 *  altro): se è già preso, si aspetta che torni libero (l'altro esce, viene tolto o cambia nome). */
export function riammetti(lega, { keyHash, id, now = Date.now() }){
  const io = admin(lega, keyHash);
  const m = lega.membri.find((x) => x.id === id && x.tolto);
  if (!m) no('membro', 'Questa persona non è stata tolta.');
  postoLibero(lega);
  nomeLibero(lega, m.nome, m, `Nella lega c’è già un giocatore che usa il nome ${m.nome}. Potrà rientrare quando quel nome sarà di nuovo disponibile.`);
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
  if (lega.gara && aperte) no('gara', `${parolaGara(lega, true)} è già fatto: le iscrizioni restano chiuse.`);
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
  if (lega.gara && !p.rigioca) cambiaGara(lega, p, !p.annullata);   // prima della classifica: può dire di no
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

/** A lega finita, chi organizza ne fa partire un'altra edizione: stessa durata, stesso formato e stessi giochi, punti da
 *  zero. Con le date scelte: inizio e fine nuovi, se li manda (con i limiti di quando si crea); altrimenti da adesso,
 *  lunga come la prima. Calendario e tabellone si rifanno. */
export function nuovaEdizione(lega, { keyHash, inizio, fine, now = Date.now() }){
  const io = admin(lega, keyHash);
  aggiorna(lega, now);
  if (lega.stato === 'in-corso') no('in-corso', 'La lega è ancora in corso.');
  let date;
  if (lega.durata === 'calendario'){
    const lunga = lega.lunghezza ?? lega.fine - lega.inizio;
    date = controllaDate({ durata: 'calendario', ...(inizio != null || fine != null ? { inizio, fine } : { inizio: now, fine: now + lunga }), now });
    controllaFormula(formulaDi(lega), 'calendario', date.inizio, date.fine);
    if (lega.giochi.some((g) => GIOCHI_SERATA.includes(g)) && !sorteAmmessi({ durata: 'calendario', ...date })) no('lunga', `Le partite dei giochi di Natale valgono solo nelle leghe che durano al massimo ${CALENDARIO.serataMax / 3600e3} ore.`);
  } else date = controllaDate({ durata: lega.durata, now });
  lega.edizione++; lega.contate = 0; lega.stato = 'in-corso'; lega.inizio = date.inizio; lega.fine = date.fine; lega.ultima = now;
  if (lega.gara !== undefined) lega.gara = null;
  for (const m of lega.membri) azzera(m, now);
  nota(lega, io.id, 'riparte', `edizione ${lega.edizione}`, now);
}

// ---------- calendario e tabellone (formule.js) ----------
/** «Il calendario» o «Il tabellone» (maiuscola: a inizio frase). */
const parolaGara = (lega, maiuscola = false) => { const w = formulaDi(lega) === 'scontri' ? 'il calendario' : 'il tabellone'; return maiuscola ? w[0].toUpperCase() + w.slice(1) : w; };
/** La persona ha un posto nel calendario o nel tabellone? */
function inGara(lega, id){
  if (!lega.gara) return false;
  return formulaDi(lega) === 'scontri' ? lega.gara.giornate.some((g) => g.some((x) => x.a === id || x.b === id)) : lega.gara.turni[0].some((x) => x.a === id || x.b === id);
}
/** Nel tabellone chi non è più nella lega lascia passare l'avversario (formule.js, propaga). */
function avanzaTabellone(lega){
  if (formulaDi(lega) !== 'eliminazione' || !lega.gara) return;
  const vivi = new Set(attivi(lega).map((m) => m.id));
  propaga(lega.gara.turni, (id) => vivi.has(id));
}

/**
 * Chi organizza prepara il calendario degli scontri diretti o il tabellone dell'eliminazione con le persone che ci sono
 * (da 2 a FORMULA_LIMITI.scontriMax o eliminazioneMax). Da quel momento le iscrizioni si chiudono: chi non è nel
 * calendario non può più entrare. randomInt(n): il sorteggio del tabellone (crypto nel Durable Object).
 */
export function prepara(lega, { keyHash, randomInt = casuale, now = Date.now() }){
  const io = admin(lega, keyHash);
  aggiorna(lega, now);
  const f = formulaDi(lega);
  if (!CON_GARA.includes(f)) no('formula', 'Questa lega non ha né calendario né tabellone.');
  if (lega.stato !== 'in-corso') no('finita', 'Questa lega è finita.');
  if (lega.gara) no('gara', `${parolaGara(lega, true)} è già fatto.`);
  const chi = attivi(lega);
  const max = f === 'scontri' ? FORMULA_LIMITI.scontriMax : FORMULA_LIMITI.eliminazioneMax;
  if (chi.length < FORMULA_LIMITI.minimo) no('pochi', 'Servono almeno due persone nella lega.');
  if (chi.length > max) no('troppi', `${FORMULE[f].nome}: al massimo ${max} persone. Togli qualcuno o crea un’altra lega.`);
  const ids = chi.map((m) => m.id);
  lega.gara = f === 'scontri' ? { giornate: calendarioScontri(ids) } : { turni: tabellone(ids, randomInt) };
  lega.aperta = false;
  nota(lega, io.id, 'prepara', f === 'scontri' ? 'il calendario' : 'il tabellone', now);
}
function casuale(n){ const b = new Uint32Array(1); globalThis.crypto.getRandomValues(b); return b[0] % n; }

/** L'esito di una partita a due per il calendario: 'a', 'b' o 'pari', da chi è primo. */
function esitoIncontro(inc, righe){
  const ra = righe.find((r) => r.m === inc.a)?.rank, rb = righe.find((r) => r.m === inc.b)?.rank;
  return ra === rb ? 'pari' : ra < rb ? 'a' : 'b';
}
/** Annulla (togli = true) o rimette il risultato di una partita nel calendario o nel tabellone. Dice di no prima di
 *  cambiare qualcosa: nel tabellone non si annulla una partita se il vincitore ha già giocato quella dopo, e non si
 *  rimette una partita già rigiocata. */
function cambiaGara(lega, p, togli){
  const [x, y] = p.righe.map((r) => r.m);
  if (formulaDi(lega) === 'scontri'){
    if (togli){ const inc = incontri(lega.gara.giornate).find((i) => i.partita === p.id); if (inc){ inc.esito = null; inc.partita = null; } return; }
    const inc = daGiocare(lega.gara.giornate, x, y);
    if (!inc) no('rigiocata', 'Questa partita è già stata rigiocata: non si può rimettere.');
    inc.esito = esitoIncontro(inc, p.righe); inc.partita = p.id;
    return;
  }
  const turni = lega.gara.turni;
  if (togli){
    for (let t = 0; t < turni.length; t++){
      const i = turni[t].findIndex((m) => m.partita === p.id);
      if (i >= 0 && !togliRisultato(turni, t, i)) no('dopo', 'Il vincitore ha già giocato la partita dopo: annulla prima quella.');
    }
    return;
  }
  const d = daGiocareTabellone(turni, x, y);
  if (!d) no('rigiocata', 'Questa partita è già stata rigiocata: non si può rimettere.');
  const vince = p.righe.find((r) => p.righe.some((o) => o !== r && r.rank < o.rank))?.m;
  d.x.vince = vince; d.x.partita = p.id;
  avanzaTabellone(lega);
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
  if (now < (lega.inizio ?? -Infinity)) return { contata: false, perche: 'presto', righe: [] };
  if (rapporto.interrotta) return interrotta(lega, rapporto, now);
  const f = formulaDi(lega);
  const pz = piazzamenti(result, n);
  const seduti = posti.map((p, seat) => ({ seat, m: p.bot ? null : attivi(lega).find((x) => x.keyHash === p.keyHash) || null }));
  const membri = seduti.filter((s) => s.m);
  const latiMembri = new Set(membri.map((s) => pz.nLati < n ? s.seat % pz.nLati : s.seat));
  if (membri.length < 2 || latiMembri.size < 2) return { contata: false, perche: 'pochi', righe: [] };
  // scontri diretti ed eliminazione: conta solo la partita a due del calendario o del tabellone ancora da giocare
  let inc = null, tab = null;
  if (CON_GARA.includes(f)){
    const perche = f === 'scontri' ? 'calendario' : 'tabellone';
    if (!lega.gara || membri.length !== 2) return { contata: false, perche, righe: [] };
    const [x, y] = membri.map((s) => s.m.id);
    if (f === 'scontri' ? !(inc = daGiocare(lega.gara.giornate, x, y)) : !(tab = daGiocareTabellone(lega.gara.turni, x, y))) return { contata: false, perche, righe: [] };
  }
  lega.visti.push(id);
  if (lega.visti.length > LEGA_LIMITI.visti) lega.visti.splice(0, lega.visti.length - LEGA_LIMITI.visti);
  const giorno = giornoDi(now);
  const conTetto = f === 'punti' || f === 'arena';     // nel calendario e nel tabellone le partite sono già contate
  // nel calendario e nel tabellone l'incontro è tra le due persone della lega: vince chi delle due arriva più su, anche
  // se al tavolo c'era il computer o un ospite che è arrivato primo (Scala 40 in tre: secondo contro terzo)
  const traDue = (seat, rank) => { const r = pz.posti[membri.find((s) => s.seat !== seat).seat]; return rank === r ? 'pari' : rank < r ? 'vinta' : 'persa'; };
  const righe = membri.map(({ seat, m }) => {
    const rank = pz.posti[seat];
    const esito = inc || tab ? traDue(seat, rank) : esitoDi(rank, pz.lati);
    let oltre = false;
    if (conTetto){
      const c = lega.conti[m.id]?.giorno === giorno ? lega.conti[m.id] : (lega.conti[m.id] = { giorno, n: 0 });
      c.n++;
      oltre = c.n > LEGA_LIMITI.alGiorno;
    }
    const punti = oltre ? 0 : f === 'arena' ? puntiArena(rank, pz.lati) : f === 'eliminazione' ? 0
      : f === 'scontri' ? { vinta: 3, pari: 1, persa: 0 }[esito] : puntiPartita(rank, pz.lati, lega.formato);
    m.punti += punti; m.partite++; if (esito === 'vinta') m.vinte++; if (esito === 'pari') m.pari++;
    if (punti > 0) m.quando = now;
    return { m: m.id, rank, punti, esito, ...(oltre ? { oltre: true } : {}) };
  });
  let rigioca = false;
  if (inc){ inc.esito = esitoIncontro(inc, righe); inc.partita = id; }
  if (tab){
    if (righe[0].esito === 'pari'){ tab.x.pari = (tab.x.pari || 0) + 1; rigioca = true; }
    else { tab.x.vince = righe.find((r) => r.esito === 'vinta').m; tab.x.partita = id; avanzaTabellone(lega); }
  }
  lega.contate = contate(lega) + 1;
  // l'impronta del mazzo (mazzo sigillato, packages/engine/src/sigillo.js): chi ha la prova della partita la ricontrolla
  const impronta = typeof rapporto.impronta === 'string' && /^[0-9a-f]{64}$/.test(rapporto.impronta) ? rapporto.impronta : null;
  lega.partite.push({ id, gioco, at: now, edizione: lega.edizione, righe, altri: posti.length - membri.length, annullata: false, ...(rigioca ? { rigioca: true } : {}), ...(impronta ? { impronta } : {}) });
  if (lega.partite.length > LEGA_LIMITI.partite) lega.partite.splice(0, lega.partite.length - LEGA_LIMITI.partite);
  lega.ultima = now;
  // la finale decide la lega: finisce subito, con chi l'ha vinta nell'albo d'oro
  const finale = !!(tab && campione(lega.gara.turni));
  if (finale){ chiudiEdizione(lega, now); lega.stato = 'finita'; lega.fine = now; }
  const byId = new Map(lega.membri.map((m) => [m.id, m]));
  return { contata: true, ...(rigioca ? { rigioca: true } : {}), ...(tab ? { tabellone: true } : {}), ...(finale ? { campione: true } : {}),
    righe: righe.map((r) => ({ keyHash: byId.get(r.m).keyHash, nome: byId.get(r.m).nome, rank: r.rank, punti: r.punti, esito: r.esito, ...(r.oltre ? { oltre: true } : {}) })) };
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
 *  la sua fine si sposta di mese in mese: conta solo da quanto è ferma. Una lega che deve ancora cominciare (prima
 *  edizione, inizio scelto fino a 92 giorni dopo) è «ferma» solo dall'inizio: non si cancella prima di cominciare. */
export function scadenzaDati(lega){
  const attesa = lega.edizione === 1 && Number.isFinite(lega.inizio) && lega.inizio > (lega.creata ?? 0) ? lega.inizio : 0;
  const ferma = Math.max(lega.ultima, attesa) + LEGA_LIMITI.datiFermi;
  if (lega.durata === 'sempre') return ferma;
  return lega.stato === 'finita' ? Math.min(ferma, lega.fine + LEGA_LIMITI.datiDopoFine) : Math.max(ferma, lega.fine + LEGA_LIMITI.datiDopoFine);
}

/** Ciò che vede chi non è (ancora) nella lega: niente nomi, solo che lega è. */
export function anteprima(lega, now = Date.now()){
  aggiorna(lega, now);
  return { code: lega.code, nome: lega.nome, giochi: lega.giochi, durata: lega.durata, formula: formulaDi(lega), formato: lega.formato, stato: lega.stato,
    aperta: lega.aperta, inizio: lega.inizio, fine: lega.fine, membri: attivi(lega).length, edizione: lega.edizione };
}

/** Il calendario o il tabellone per la pagina della lega: i nomi al posto degli id (gli id m1, m2… danno il colore
 *  della pedina), «io» per chi guarda. Mai le impronte. */
function garaVista(lega, io, now){
  const f = formulaDi(lega);
  const chi = (id) => (id == null ? null : id === BYE ? BYE : { id, nome: nomeDi(lega, id), io: id === io.id, via: !attivi(lega).some((m) => m.id === id) });
  if (f === 'arena'){
    if (lega.stato !== 'in-corso' || (lega.inizio ?? 0) > now) return null;
    return { sfide: sfideDi(lega, chi) };
  }
  if (!lega.gara) return null;
  if (f === 'scontri') return { corrente: giornataCorrente(lega.gara.giornate, (id) => attivi(lega).some((m) => m.id === id)),
    giornate: lega.gara.giornate.map((g) => g.map((x) => ({ a: chi(x.a), b: chi(x.b), esito: x.esito ?? null, ...(x.b ? { punti: [puntiIncontro(x, x.a), puntiIncontro(x, x.b)] } : {}) }))) };
  return { corrente: turnoCorrente(lega.gara.turni), campione: chi(campione(lega.gara.turni)),
    turni: lega.gara.turni.map((t) => t.map((x) => ({ a: chi(x.a), b: chi(x.b), vince: x.vince == null ? null : x.vince === BYE ? BYE : x.vince, pari: x.pari || 0, ...(x.ritiro ? { ritiro: true } : {}) }))) };
}
/** Le prossime sfide dell'arena: chi è vicino in classifica, non con chi ha appena incontrato. */
function sfideDi(lega, chi){
  const ultimi = new Map();
  for (const p of lega.partite.filter((x) => x.edizione === lega.edizione && !x.annullata)){
    for (const r of p.righe) ultimi.set(r.m, new Set(p.righe.map((o) => o.m).filter((o) => o !== r.m)));
  }
  const s = sfideArena(classifica(lega).map((r) => r.id), ultimi);
  return { coppie: s.coppie.map(([a, b]) => [chi(a), chi(b)]), aspetta: chi(s.aspetta) };
}

/** Ciò che vede un membro: classifica, ultime partite, albo d'oro, storico degli interventi. Mai le impronte. */
export function vista(lega, keyHash, now = Date.now()){
  aggiorna(lega, now);
  const io = membroDi(lega, keyHash);
  const base = anteprima(lega, now);
  if (!io || io.via) return { ...base, io: null, ...(io?.tolto ? { tolto: true } : {}) };
  if (io.tolto) return { ...base, io: null, tolto: true };
  const amm = lega.admin === io.id;
  const gara = garaVista(lega, io, now);
  return { ...base, creata: lega.creata, ...(lega.lunghezza ? { lunghezza: lega.lunghezza } : {}),
    io: { id: io.id, nome: io.nome, admin: amm },
    admin: nomeDi(lega, lega.admin),
    classifica: classificaDi(lega).map((r) => ({ ...r, io: r.id === io.id })),
    ...(gara ? { gara } : {}),
    partite: lega.partite.slice(-30).reverse().map((p) => ({ id: p.id, gioco: p.gioco, at: p.at, annullata: p.annullata, corrente: p.edizione === lega.edizione, ...(p.rigioca ? { rigioca: true } : {}), ...(p.impronta ? { impronta: p.impronta } : {}),
      altri: p.altri, righe: p.righe.map((r) => ({ nome: nomeDi(lega, r.m), rank: r.rank, punti: r.punti, esito: r.esito, io: r.m === io.id, ...(r.oltre ? { oltre: true } : {}) })) })),
    albo: lega.albo.slice().reverse(),
    storico: lega.storico.slice(-20).reverse().map((s) => ({ at: s.at, chi: s.chi == null ? null : nomeDi(lega, s.chi), cosa: s.cosa, dettaglio: s.dettaglio, ...(s.volte > 1 ? { volte: s.volte } : {}) })),
    ...(amm ? { tolti: lega.membri.filter((m) => m.tolto).map((m) => ({ id: m.id, nome: m.nome })) } : {}),
  };
}

/** Ciò che il tavolo sa della lega (per la scritta nel salotto e alla fine). fine: quando la lega finisce (null per
 *  «Sempre aperta», che riparte ogni mese e non finisce): dopo, registra() non scrive più niente, e la conferma di
 *  «Interrompi» non lo promette (testoInterrompi in apps/hub/src/leghe.js). inizio: prima, le partite non contano
 *  (la riga del salotto dice «inizia …»). formula: negli scontri diretti e nell'eliminazione conta solo la partita del
 *  calendario o del tabellone, e a fine partita si dice chi passa il turno. */
export const perTavolo = (lega) => ({ code: lega.code, nome: lega.nome, giochi: lega.giochi.slice(), stato: lega.stato, inizio: lega.inizio ?? null,
  fine: lega.durata === 'sempre' ? null : lega.fine, formula: formulaDi(lega) });

/** Il membro attivo con questa impronta, oppure null. */
export const socio = (lega, keyHash) => attivi(lega).find((m) => m.keyHash === keyHash) || null;
