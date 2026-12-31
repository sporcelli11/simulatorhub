// La Sala · i conti in tempo reale di Desco per la console (docs/backoffice/12-tempo-reale.md). Logica pura: la usano il
// Durable Object «Sala» (durable.js) e il server di sviluppo.
//
// Ogni tavolo manda un riassunto di soli numeri quando cambia qualcosa che conta (avviso.js). La Sala confronta il
// riassunto con quello di prima e capisce da sola che cosa è successo: tavolo aperto, partita cominciata, finita,
// lasciata, tavolo mai partito. Tiene un conto al giorno (ora italiana), senza sapere chi gioca: niente nomi, niente
// codici delle persone, niente indirizzi. Il codice del tavolo resta solo finché il tavolo c'è.
//
// Parole:
// - «telefoni»: le persone collegate adesso al tavolo (non i posti occupati: chi se n'è andato tiene il posto a lungo);
// - «soli»: una persona sola, contro il computer o in un solitario; «insieme»: almeno due persone;
// - «lasciata»: la partita si è interrotta, oppure nessuno è collegato da SALA_LIMITI.fuoriMs. Se qualcuno torna, il
//   conto si corregge. L'esito va sempre al giorno in cui la partita è cominciata;
// - «ospiti»: le persone che si sono sedute oltre a chi ha aperto il tavolo, contate dal momento in cui erano di più:
//   chi esce e rientra non conta due volte. «inviti»: i tavoli aperti per giocare con gli amici e i loro ospiti;
// - «pubblici»: i tavoli che qualcuno ha aperto a tutti (docs/gaming-hub/stanze-pubbliche.md). Non sono inviti: si contano
//   a parte, e finché sono aperti stanno nell'elenco che vede chi è sul sito (aperti);
// - «prova»: tavolo aperto da un browser automatico o da chi ha detto di non contarlo. Si tiene a parte.
export const SALA_LIMITI = Object.freeze({ fuoriMs: 5 * 60_000, subitoMs: 2 * 60_000, prestoMs: 5 * 60_000, dimenticaMs: 7 * 3600_000, tavoli: 1000, giorni: 400 });
export const MODI = Object.freeze(['soli', 'insieme']);

const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
/** Il giorno («AAAA-MM-GG») e l'ora (0-23) in Italia. */
export function momento(ms){
  const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { giorno: `${p.year}-${p.month}-${p.day}`, ora: Number(p.hour) };
}
/** Gli ultimi n giorni fino a oggi, dal più vecchio. */
export function ultimiGiorni(n, now = Date.now()){
  const [a, m, g] = momento(now).giorno.split('-').map(Number), base = Date.UTC(a, m - 1, g);
  return Array.from({ length: n }, (_, i) => new Date(base - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

/** Il conto di un gioco in un modo. ignote: lasciate senza sapere quando (i contatori di prima della Sala). */
export const contoVuoto = () => ({ cominciate: 0, finite: 0, subito: 0, presto: 0, tardi: 0, ignote: 0, secFinite: 0, secLasciate: 0, mosseLasciate: 0, persone: 0 });
/** tavoli aperti per giocare insieme; conOspiti: con almeno un ospite; senza: chiusi senza che arrivasse nessuno; ospiti e
 *  account: quanti e quanti con un account; nonSeduti: hanno aperto il link o il QR e non si sono seduti. */
export const invitiVuoti = () => ({ tavoli: 0, conOspiti: 0, senza: 0, ospiti: 0, account: 0, nonSeduti: 0 });
/** tavoli aperti a tutti; conOspiti: dove è entrato qualcuno; entrati: quante persone; subentri: a partita cominciata;
 *  tolti: dal capotavola o per le segnalazioni; segnalati: le segnalazioni. */
export const pubbliciVuoti = () => ({ tavoli: 0, conOspiti: 0, entrati: 0, subentri: 0, tolti: 0, segnalati: 0 });
export const giornoVuoto = (giorno) => ({ giorno, inviti: invitiVuoti(), pubblici: pubbliciVuoti(), aperti: 0, mai: { vuoto: 0, sola: 0, compagnia: 0 }, visite: 0, invitate: 0, visiteTavolo: 0, visitePartita: 0,
  giochi: {}, prove: { aperti: 0, cominciate: 0, finite: 0 }, ore: Array(24).fill(0) });

/** nata: da quando la Sala conta; tavoli: codice → voce; giorni: giorno → conto; toccati: le chiavi da scrivere. */
export const creaSala = (now = Date.now()) => ({ nata: now, ospitiDal: now, tavoli: {}, giorni: {}, toccati: { tavoli: new Set(), giorni: new Set() } });

function giorno(sala, g){
  sala.toccati.giorni.add(g);
  return (sala.giorni[g] ||= giornoVuoto(g));
}
function conto(sala, p){
  const giochi = giorno(sala, p.giorno).giochi;
  const x = (giochi[p.gioco] ||= {});
  return (x[p.modo] ||= contoVuoto());
}

const intero = (v, max) => Math.min(Math.max(Math.trunc(Number(v)) || 0, 0), max);
/** Il riassunto com'è arrivato, con soli i campi che servono. null se non è un riassunto. */
export function pulisci(r){
  if (!r || typeof r !== 'object' || !/^[A-Z]{5}$/.test(r.codice || '')) return null;
  return {
    codice: r.codice, nato: intero(r.nato, 1e14), gioco: /^[a-z0-9-]{2,40}$/.test(r.gioco || '') ? r.gioco : '', fase: /^[a-z]{1,20}$/.test(r.fase || '') ? r.fase : 'salotto',
    persone: intero(r.persone, 100), telefoni: intero(r.telefoni, 100), computer: intero(r.computer, 100), tv: intero(r.tv, 10),
    giocate: intero(r.giocate, 1e6), inizio: intero(r.inizio, 1e14), mosse: intero(r.mosse, 1e6), prova: r.prova === true, visita: r.visita === true,
    ospitiAccount: intero(r.ospitiAccount, 100), nonSeduti: intero(r.nonSeduti, 1000), amici: typeof r.amici === 'boolean' ? r.amici : null,
    aperto: r.aperto && typeof r.aperto === 'object' ? { ora: r.aperto.ora === true, liberi: intero(r.aperto.liberi, 30), entrati: intero(r.aperto.entrati, 1000), subentri: intero(r.aperto.subentri, 1000),
      tolti: intero(r.aperto.tolti, 1000), segnalati: intero(r.aperto.segnalati, 1000), lingua: r.aperto.lingua === 'en' ? 'en' : 'it' } : null,
    ultimo: intero(r.ultimo, 1e14), fine: r.fine === 'scaduto' || r.fine === 'chiuso' ? r.fine : null,
  };
}

const quanto = (ms) => (ms < SALA_LIMITI.subitoMs ? 'subito' : ms < SALA_LIMITI.prestoMs ? 'presto' : 'tardi');
function lascia(sala, v, quando){
  const p = v.partita;
  if (!p || p.lasciata || !p.contata) return;
  const ms = Math.max(0, quando - p.inizio), c = conto(sala, p);
  p.lasciata = { come: quanto(ms), sec: Math.round(ms / 1000), mosse: v.mosse };
  c[p.lasciata.come]++; c.secLasciate += p.lasciata.sec; c.mosseLasciate += p.lasciata.mosse;
}
function riprende(sala, v){
  const p = v.partita;
  if (!p?.lasciata) return;
  const c = conto(sala, p);
  c[p.lasciata.come]--; c.secLasciate -= p.lasciata.sec; c.mosseLasciate -= p.lasciata.mosse;
  p.lasciata = null;
}
/** Un tavolo rimasto senza nessuno e mai partito: nessuno si è seduto, una persona sola, o in compagnia. */
function maiPartito(sala, v){
  if (v.mai || v.partite || !v.contato || v.prova) return;
  v.mai = v.massimo === 0 ? 'vuoto' : v.massimo === 1 ? 'sola' : 'compagnia';
  giorno(sala, v.giorno).mai[v.mai]++;
}
function ripartito(sala, v){ if (v.mai){ giorno(sala, v.giorno).mai[v.mai]--; v.mai = null; } }

/** Gli ospiti di un tavolo, e nel conto del giorno in cui è nato solo quello che è cambiato. Un tavolo aperto contro il
 *  computer diventa un tavolo per giocare insieme quando arriva un ospite. amici null: è nato prima di questo conto. */
function ospiti(sala, v, r){
  const o = v.ospiti ||= { n: 0, account: 0, nonSeduti: 0 }, prima = { ...o };
  o.n = Math.max(o.n, r.persone - 1, 0); o.account = Math.min(o.n, Math.max(o.account, r.ospitiAccount)); o.nonSeduti = r.nonSeduti;
  if (v.prova || !v.contato || v.amici == null || v.pubblico) return;
  const nuovo = !v.invito && (v.amici || o.n > 0);
  if (!nuovo && (!v.invito || (o.n === prima.n && o.account === prima.account && o.nonSeduti === prima.nonSeduti))) return;
  const i = (giorno(sala, v.giorno).inviti ||= invitiVuoti()), da = nuovo ? { n: 0, account: 0, nonSeduti: 0 } : prima;
  if (nuovo){ v.invito = true; i.tavoli++; }
  if (o.n && !da.n) i.conOspiti++;
  i.ospiti += o.n - da.n; i.account += o.account - da.account; i.nonSeduti += o.nonSeduti - da.nonSeduti;
}

/** Un tavolo aperto a tutti: nel conto del giorno in cui è nato solo quello che è cambiato. Se era contato tra quelli che
 *  aspettano un invito e non è ancora arrivato nessuno, esce da lì. */
function pubblici(sala, v, r){
  const a = r.aperto;
  if (!a) return;
  const prima = v.aperto || { entrati: 0, subentri: 0, tolti: 0, segnalati: 0 };
  v.aperto = a;
  if (a.ora) v.apertoDal ??= r.visto; else delete v.apertoDal;
  if (v.prova || !v.contato) return;
  const g = giorno(sala, v.giorno), p = (g.pubblici ||= pubbliciVuoti());
  if (!v.pubblico){
    v.pubblico = true; p.tavoli++;
    if (v.invito && !v.ospiti?.n){ v.invito = false; g.inviti.tavoli--; }
  }
  if (a.entrati && !prima.entrati) p.conOspiti++;
  for (const k of ['entrati', 'subentri', 'tolti', 'segnalati']) p[k] += Math.max(0, a[k] - prima[k]);
}
/** I tavoli dove si può entrare adesso: aperti a tutti, con qualcuno collegato e almeno un posto. Nessun nome. prova: chi
 *  guarda è una prova nostra, e vede solo le prove; tutti gli altri non le vedono mai. */
export const APERTI_MAX = 24;
export const aperti = (sala, { prova = false } = {}) => Object.values(sala.tavoli)
  .filter((v) => v.aperto?.ora && v.aperto.liberi > 0 && v.telefoni > 0 && !!v.prova === prova)
  .sort((a, b) => (a.fase === 'partita') - (b.fase === 'partita') || (b.apertoDal || 0) - (a.apertoDal || 0)).slice(0, APERTI_MAX)
  .map((v) => ({ codice: v.codice, gioco: v.gioco, persone: v.telefoni, computer: v.computer, liberi: v.aperto.liberi, gioca: v.fase === 'partita', lingua: v.aperto.lingua }));

/** Le persone collegate ai tavoli adesso (le prove non contano). */
export const collegate = (sala) => Object.values(sala.tavoli).reduce((s, v) => s + (v.prova ? 0 : v.telefoni), 0);

/** Il massimo di persone insieme sul sito, ora per ora: si scrive solo quando cresce. */
export function picco(sala, pagine, now){
  const { giorno: g, ora } = momento(now), tot = collegate(sala) + pagine;
  if (tot > (sala.giorni[g]?.ore?.[ora] || 0)) giorno(sala, g).ore[ora] = tot;
}

/** Arriva il riassunto di un tavolo. */
export function ricevi(sala, dati, now = Date.now()){
  const r = pulisci(dati);
  if (!r) return false;
  let v = sala.tavoli[r.codice];
  if (v && v.nato !== r.nato){ finisce(sala, v, now, 'scaduto'); v = null; }       // lo stesso codice, un altro tavolo
  if (!v){
    if (r.fine || Object.keys(sala.tavoli).length >= SALA_LIMITI.tavoli) return false;
    // un tavolo nato prima della Sala (il giorno della pubblicazione) si vede ma non entra tra quelli aperti
    v = sala.tavoli[r.codice] = { codice: r.codice, nato: r.nato, giorno: momento(r.nato).giorno, prova: r.prova, contato: r.nato >= sala.nata, visita: r.visita, amici: r.amici, massimo: 0, partite: 0, partita: null, mai: null, vuotoDa: null, giocate: r.giocate };
    if (v.contato){
      const g = giorno(sala, v.giorno);
      if (v.prova) g.prove.aperti++;
      else { g.aperti++; if (v.visita) g.visiteTavolo++; }
    }
  }
  sala.toccati.tavoli.add(r.codice);
  const p = v.partita;
  // prima l'esito della partita di prima, poi quella nuova
  if (p && r.giocate > v.giocate){
    riprende(sala, v);
    if (p.contata){
      if (v.prova) giorno(sala, p.giorno).prove.finite++;
      else { const c = conto(sala, p); c.finite++; c.secFinite += Math.round(Math.max(0, now - p.inizio) / 1000); }
    }
    v.partita = null;
  } else if (p && (r.fase !== 'partita' || (r.inizio && r.inizio !== p.inizio))){
    v.mosse = Math.max(v.mosse || 0, r.fase === 'partita' ? 0 : r.mosse);
    if (r.fine === 'chiuso') annulla(sala, v); else if (!v.prova) lascia(sala, v, now);
    v.partita = null;
  }
  if (r.fase === 'partita' && !v.partita && !r.fine){
    ripartito(sala, v);
    const inizio = r.inizio || now;
    v.partita = { inizio, giorno: momento(inizio).giorno, gioco: r.gioco || 'altro', modo: r.persone >= 2 ? 'insieme' : 'soli', contata: inizio >= sala.nata, lasciata: null, persone: r.persone };
    if (v.partita.contata){
      if (v.prova) giorno(sala, v.partita.giorno).prove.cominciate++;
      else {
        const c = conto(sala, v.partita); c.cominciate++; c.persone += r.persone;
        if (!v.partite && v.visita && v.contato) giorno(sala, v.giorno).visitePartita++;
      }
    }
    v.partite++;
  }
  Object.assign(v, { gioco: r.gioco, fase: r.fase, persone: r.persone, telefoni: r.telefoni, computer: r.computer, tv: r.tv, giocate: r.giocate, mosse: r.mosse, visto: now });
  v.massimo = Math.max(v.massimo, r.persone);
  pubblici(sala, v, { ...r, visto: now });
  ospiti(sala, v, r);
  if (r.telefoni > 0){ v.vuotoDa = null; if (v.partita) riprende(sala, v); ripartito(sala, v); }
  else v.vuotoDa ??= now;
  // chiuso perché nessuno giocava più (table.js): la partita è finita lì, non dopo i minuti dell'avviso
  if (r.fine) finisce(sala, v, r.ultimo && r.ultimo < now ? r.ultimo : now, r.fine);
  return true;
}
/** Partita chiusa dalla console: non è un abbandono, esce dai conti. */
function annulla(sala, v){
  const p = v.partita;
  if (!p?.contata || v.prova) return;
  riprende(sala, v);
  const c = conto(sala, p); c.cominciate--; c.persone -= p.persone || 0;
}
/** Il tavolo non c'è più: gli ultimi conti, poi si dimentica anche il codice. */
function finisce(sala, v, now, fine){
  if (v.partita && !v.prova){ if (fine === 'chiuso') annulla(sala, v); else lascia(sala, v, v.vuotoDa || now); }
  v.partita = null;
  if (fine !== 'chiuso') maiPartito(sala, v);
  if (v.invito && !v.ospiti.n) giorno(sala, v.giorno).inviti.senza++;
  sala.toccati.tavoli.add(v.codice);
  delete sala.tavoli[v.codice];
}

/** Il tempo che passa: le partite rimaste senza nessuno diventano lasciate, i tavoli senza notizie si dimenticano. Si
 *  chiama a ogni riassunto e quando la console legge: niente sveglie. */
export function giro(sala, now = Date.now()){
  for (const v of Object.values(sala.tavoli)){
    if (now - v.visto > SALA_LIMITI.dimenticaMs){ finisce(sala, v, now, 'scaduto'); continue; }
    if (!v.vuotoDa || now - v.vuotoDa < SALA_LIMITI.fuoriMs) continue;
    if (v.partita && !v.partita.lasciata && v.partita.contata && !v.prova){ lascia(sala, v, v.vuotoDa); sala.toccati.tavoli.add(v.codice); }
    if (!v.partite && !v.mai && v.contato && !v.prova){ maiPartito(sala, v); sala.toccati.tavoli.add(v.codice); }
  }
}

/** Una pagina aperta da chi ha accettato le statistiche. arrivo: 'invito' se è arrivata dal link di un tavolo. */
export function visita(sala, arrivo, now = Date.now()){
  const g = giorno(sala, momento(now).giorno);
  if (arrivo === 'invito') g.invitate++; else g.visite++;
}

/** Che cosa sta succedendo a un tavolo: 'gioca', 'attesa', 'finita' o 'vuoto' (nessuno collegato). */
export const statoTavolo = (v) => (v.telefoni === 0 ? 'vuoto' : v.fase === 'partita' ? 'gioca' : v.fase === 'fine' ? 'finita' : 'attesa');

/** Quello che legge la console. pagine: collegamenti di chi guarda il sito senza essere a un tavolo. */
export function adesso(sala, pagine = 0, now = Date.now()){
  const tutti = Object.values(sala.tavoli), veri = tutti.filter((v) => !v.prova);
  const vista = (v) => ({ codice: v.codice, gioco: v.gioco || null, stato: statoTavolo(v), modo: v.partita?.modo || (v.persone >= 2 ? 'insieme' : 'soli'),
    persone: v.telefoni, posti: v.persone, computer: v.computer, tv: v.tv, partite: v.giocate, amici: v.amici ?? null, ospiti: v.ospiti?.n ?? Math.max(0, v.massimo - 1), ospitiAccount: v.ospiti?.account ?? 0, nonSeduti: v.ospiti?.nonSeduti ?? 0, ...(v.aperto ? { aperto: { ora: v.aperto.ora, entrati: v.aperto.entrati, tolti: v.aperto.tolti, segnalati: v.aperto.segnalati } } : {}), nato: v.nato, inizio: v.partita?.inizio || null, vuotoDa: v.vuotoDa });
  const g = momento(now).giorno, tavoli = collegate(sala);
  return {
    ora: now, nata: sala.nata, giorno: g,
    persone: { tutte: tavoli + pagine, tavoli, pagine },
    tavoli: veri.map(vista).sort((a, b) => (a.stato === 'vuoto') - (b.stato === 'vuoto') || b.persone - a.persone || (b.inizio || b.nato) - (a.inizio || a.nato)),
    prove: tutti.filter((v) => v.prova && v.telefoni > 0).length,
    oggi: sala.giorni[g] || giornoVuoto(g),
  };
}
