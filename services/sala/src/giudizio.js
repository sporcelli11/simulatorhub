// Il giudizio sui numeri (docs/backoffice/12-tempo-reale.md §4): dai conti giorno per giorno a poche frasi che si leggono
// da sole. Logica pura: la usano la console (apps/admin/src/tempo-reale.js) e le prove.
//
// Tre regole:
// 1. con pochi casi non si giudica: si scrive «È presto per dirlo» e quanti casi servono;
// 2. un tasso è alto o basso solo se lo è anche il suo intervallo di Wilson al 95%, non solo la cifra che si vede; una
//    differenza con i giorni prima si dice solo se non può essere un caso (confronto tra due proporzioni al 95%);
// 3. un riferimento del settore si cita solo se la fonte lo scrive, e si dice quanto è confrontabile. Dove non c'è, la
//    soglia è una scelta nostra e si dice.

/** Riferimenti letti il 30/12/2026. */
export const RIFERIMENTI = Object.freeze({
  poki: { nome: 'Poki', url: 'https://developers.poki.com/guide/reading-results', arrivaAGiocare: 0.65, minuti: 5 },
});
/** META è nostra: una partita su due arriva in fondo. */
export const SOGLIE = Object.freeze({ META: 0.5, partite: 20, tavoli: 20, visite: 50, confronto: 10 });
const Z = 1.96;

/** Intervallo di Wilson al 95% per a su n. → [basso, alto] */
export function wilson(a, n){
  if (!n) return [0, 1];
  const p = a / n, z2 = Z * Z, d = 1 + z2 / n, c = p + z2 / (2 * n), m = Z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n));
  return [Math.max(0, (c - m) / d), Math.min(1, (c + m) / d)];
}
/** Due tassi sono diversi davvero? → 'su' | 'giu' | 'pari' | null (pochi casi) */
export function confronta(a, n, a0, n0){
  if (n < SOGLIE.confronto || n0 < SOGLIE.confronto) return null;
  const p = (a + a0) / (n + n0), s = Math.sqrt(p * (1 - p) * (1 / n + 1 / n0));
  const z = s ? (a / n - a0 / n0) / s : 0;
  return z > Z ? 'su' : z < -Z ? 'giu' : 'pari';
}

const CAMPI = ['cominciate', 'finite', 'subito', 'presto', 'tardi', 'ignote', 'secFinite', 'secLasciate', 'mosseLasciate', 'persone'];
const INVITI = ['tavoli', 'conOspiti', 'senza', 'ospiti', 'account', 'nonSeduti'];
const PUBBLICI = ['tavoli', 'conOspiti', 'entrati', 'subentri', 'tolti', 'segnalati'];   // i tavoli aperti a tutti
const vuoto = () => Object.fromEntries(CAMPI.map((k) => [k, 0]));
const lasciate = (c) => c.subito + c.presto + c.tardi + c.ignote;
const chiuse = (c) => c.finite + lasciate(c);
function unisciConti(a, b){ for (const k of CAMPI) a[k] += b?.[k] || 0; return a; }

/** La somma di più giorni: { aperti, mai, visite, partenze, soli, insieme, tutte, giochi } */
export function somma(giorni){
  const s = { giorni: giorni.length, aperti: 0, mai: { vuoto: 0, sola: 0, compagnia: 0 }, visite: 0, arrivi: { visite: 0, tavolo: 0, partita: 0 }, soli: vuoto(), insieme: vuoto(), giochi: {}, inviti: Object.fromEntries(INVITI.map((k) => [k, 0])), pubblici: Object.fromEntries(PUBBLICI.map((k) => [k, 0])) };
  for (const d of giorni){
    s.aperti += d.aperti || 0;
    for (const k of INVITI) s.inviti[k] += d.inviti?.[k] || 0;
    for (const k of PUBBLICI) s.pubblici[k] += d.pubblici?.[k] || 0;
    for (const k of Object.keys(s.mai)) s.mai[k] += d.mai?.[k] || 0;
    s.visite += (d.visite || 0) + (d.invitate || 0);
    // solo la Sala sa quali visite sono arrivate a un tavolo; chi arriva con un invito non apre un tavolo, si siede
    if (d.fonte !== 'contatori'){ s.arrivi.visite += d.visite || 0; s.arrivi.tavolo += d.visiteTavolo || 0; s.arrivi.partita += d.visitePartita || 0; }
    for (const [id, x] of Object.entries(d.giochi || {})) for (const modo of ['soli', 'insieme']){
      if (!x[modo]) continue;
      unisciConti(s[modo], x[modo]);
      const g = (s.giochi[id] ||= { soli: vuoto(), insieme: vuoto() });
      unisciConti(g[modo], x[modo]);
    }
  }
  s.tutte = unisciConti(unisciConti(vuoto(), s.soli), s.insieme);
  s.inCorso = Math.max(0, s.tutte.cominciate - chiuse(s.tutte));
  return s;
}

const cento = (a, n) => (n ? `${Math.round((100 * a) / n)}%` : '–');
/** «il 28%», «l’83%», «lo 0%» */
const il = (v) => (/^(8|11%)/.test(v) ? `l’${v}` : v === '0%' ? 'lo 0%' : `il ${v}`);
const partite = (n) => (n === 1 ? '1 partita' : `${n} partite`);
const virgola = (x) => String(Math.round(x * 10) / 10).replace('.', ',');

/** Il tasso di partite finite in un modo. */
function finite(id, titolo, c, c0, prima){
  const n = chiuse(c), n0 = chiuse(c0), da = id === 'soli' ? 'da soli' : 'insieme';
  const f = { id, titolo, valore: n ? cento(c.finite, n) : '–', quanto: n ? c.finite / n : null, base: `${c.finite} finite su ${n}` };
  if (n < SOGLIE.partite) return { ...f, esito: 'presto', testo: n ? `È presto per dirlo: ${n === 1 ? 'c’è solo 1 partita' : `ci sono solo ${n} partite`}, ne servono almeno ${SOGLIE.partite}.` : `Nessuno ha ancora giocato ${da} in questo periodo.` };
  const [basso, alto] = wilson(c.finite, n), m = SOGLIE.META;
  f.esito = basso > m ? 'bene' : alto < m ? 'male' : 'cosi';
  f.testo = { bene: `Più di metà delle partite giocate ${da} arriva in fondo.`, male: `Meno di metà delle partite giocate ${da} arriva in fondo.`, cosi: `Finisce circa una partita su due di quelle giocate ${da}.` }[f.esito];
  const v = confronta(c.finite, n, c0.finite, n0);
  f.verso = v;
  f.confronto = v === null ? 'Prima c’erano troppo poche partite per un confronto.' : { su: `È più alto ${prima.di}`, giu: `È più basso ${prima.di}`, pari: `Non è cambiato in modo chiaro rispetto ${prima.a}` }[v] + ` (${cento(c0.finite, n0)}, ${c0.finite} su ${n0}).`;
  f.nota = 'Non abbiamo trovato una fonte seria su quante partite di carte online finiscono. La soglia della metà l’abbiamo scelta noi.';
  return f;
}

/** Gli ospiti in media di una partita giocata insieme: tutte le persone meno chi ha aperto il tavolo. null: nessuna. */
export const ospitiAPartita = (c) => (c.cominciate > 0 ? Math.max(0, c.persone - c.cominciate) / c.cominciate : null);

/** Ai tavoli aperti per giocare insieme arriva qualcuno? Contano quelli con un ospite e quelli chiusi senza: chi sta
 *  ancora aspettando non è né l'uno né l'altro. */
function conOspiti(i, i0, prima){
  const n = i.conOspiti + i.senza, n0 = i0.conOspiti + i0.senza;
  const f = { id: 'ospiti', titolo: 'Tavoli dove arriva un ospite', valore: n ? cento(i.conOspiti, n) : '–', quanto: n ? i.conOspiti / n : null, base: `${i.conOspiti} su ${n} tavoli` };
  if (n < SOGLIE.tavoli) return { ...f, esito: 'presto', testo: n ? `È presto per dirlo: ${n === 1 ? 'c’è solo 1 tavolo' : `ci sono solo ${n} tavoli`}, ne servono almeno ${SOGLIE.tavoli}.` : 'Non abbiamo ancora contato nessun tavolo aperto per giocare insieme.' };
  const [basso, alto] = wilson(i.conOspiti, n), m = SOGLIE.META;
  f.esito = basso > m ? 'bene' : alto < m ? 'male' : 'cosi';
  f.testo = { bene: 'In più di metà dei tavoli aperti per giocare insieme si siede almeno un ospite.', male: 'In più di metà dei tavoli aperti per giocare insieme non arriva nessuno.', cosi: 'Arriva almeno un ospite in circa un tavolo su due.' }[f.esito];
  const v = confronta(i.conOspiti, n, i0.conOspiti, n0);
  if (v) f.confronto = { su: `È più alto ${prima.di}`, giu: `È più basso ${prima.di}`, pari: `Non è cambiato in modo chiaro rispetto ${prima.a}` }[v] + ` (${cento(i0.conOspiti, n0)}, ${i0.conOspiti} su ${n0}).`;
  f.nota = 'Non abbiamo trovato una fonte seria con cui confrontarlo. La soglia della metà l’abbiamo scelta noi.';
  return f;
}

/** Dove si fermano le persone, dal posto dove se ne perdono di più. */
export function doveSiFermano(s){
  const t = s.tutte;
  return [
    { id: 'sola', nome: 'Aprono un tavolo e aspettano da sole', valore: s.mai.vuoto + s.mai.sola, che: 'tavoli' },
    { id: 'compagnia', nome: 'Si trovano al tavolo ma non cominciano', valore: s.mai.compagnia, che: 'tavoli' },
    { id: 'subito', nome: 'Lasciano nei primi 2 minuti', valore: t.subito, che: 'partite' },
    { id: 'presto', nome: 'Lasciano tra 2 e 5 minuti', valore: t.presto, che: 'partite' },
    { id: 'tardi', nome: 'Lasciano dopo 5 minuti', valore: t.tardi, che: 'partite' },
    { id: 'ignote', nome: 'Lasciano, ma non sappiamo quando', valore: t.ignote, che: 'partite' },
  ].filter((x) => x.id !== 'ignote' || x.valore);
}

/**
 * Il giudizio su un periodo. risposta: quella di GET /api/admin/analisi; giorni: 1, 7 o 30.
 * → { ora, prima, inBreve, frasi: [{ id, titolo, valore, base, esito, testo, confronto?, nota? }], dove, giochi }
 */
export function giudica(risposta, giorni){
  const { dal } = risposta, ora = somma(risposta.giorni.filter((d) => d.giorno >= dal)), prima = somma(risposta.giorni.filter((d) => d.giorno < dal));
  const nomePrima = giorni === 1 ? { di: 'di ieri', a: 'a ieri' } : { di: `dei ${giorni} giorni prima`, a: `ai ${giorni} giorni prima` };
  const frasi = [finite('insieme', 'Partite finite, insieme', ora.insieme, prima.insieme, nomePrima), finite('soli', 'Partite finite, da soli', ora.soli, prima.soli, nomePrima)];

  frasi.push(conOspiti(ora.inviti, prima.inviti, nomePrima));

  // dalla visita alla partita
  const a = ora.arrivi, p = RIFERIMENTI.poki.arrivaAGiocare;
  const v = { id: 'arrivi', titolo: 'Chi arriva e poi gioca', valore: a.visite ? cento(a.partita, a.visite) : '–', quanto: a.visite ? a.partita / a.visite : null, base: `${a.partita} su ${a.visite} visite` };
  if (a.visite < SOGLIE.visite) Object.assign(v, { esito: 'presto', testo: a.visite ? `È presto per dirlo: ${a.visite === 1 ? 'c’è solo 1 visita' : `ci sono solo ${a.visite} visite`}, ne servono almeno ${SOGLIE.visite}.` : 'Non c’è ancora nessuna visita contata in tempo reale.' });
  else {
    const [basso, alto] = wilson(a.partita, a.visite);
    v.esito = basso >= p ? 'bene' : 'cosi';
    v.testo = basso >= p ? `Siamo sopra il 65% che Poki chiede ai suoi giochi.` : alto < p ? 'Siamo sotto il 65% che Poki chiede ai suoi giochi.' : 'Siamo vicini al 65% che Poki chiede ai suoi giochi.';
    v.nota = 'Il confronto vale solo in parte: su Poki chi arriva è già sulla pagina di un gioco, da noi prima ne sceglie uno. Contiamo solo chi ha accettato le statistiche.';
  }
  frasi.push(v);

  // quanto dura una partita, finita o lasciata (le «ignote» non hanno una durata)
  const conDurata = (c) => c.secFinite + c.secLasciate > 0 ? c.subito + c.presto + c.tardi + (c.secFinite ? c.finite : 0) : 0;
  const giorniSala = (g) => somma(g.filter((d) => d.fonte !== 'contatori')).tutte;
  const t = giorniSala(risposta.giorni.filter((d) => d.giorno >= dal)), n = conDurata(t), min = n ? (t.secFinite + t.secLasciate) / n / 60 : 0;
  const m = { id: 'minuti', titolo: 'Quanto dura una partita', valore: n ? `${virgola(min)} min` : '–', quanto: n ? min : null, base: `media su ${partite(n)}` };
  if (n < SOGLIE.partite) Object.assign(m, { esito: 'presto', testo: n ? `È presto per dirlo: ${n === 1 ? 'c’è solo 1 partita' : `ci sono solo ${n} partite`}, ne servono almeno ${SOGLIE.partite}.` : 'Non c’è ancora nessuna partita misurata in tempo reale.' });
  else Object.assign(m, { esito: min >= RIFERIMENTI.poki.minuti ? 'bene' : 'cosi',
    testo: min >= RIFERIMENTI.poki.minuti ? 'Siamo sopra i 5 minuti che Poki chiede ai suoi giochi.' : 'Siamo sotto i 5 minuti che Poki chiede ai suoi giochi.',
    nota: 'Il confronto vale solo in parte: Poki misura quanto resta una persona, noi quanto dura una partita. Chi ne gioca due resta di più.' });
  frasi.push(m);

  const dove = doveSiFermano(ora), noti = dove.filter((x) => x.id !== 'ignote'), persi = noti.reduce((s, x) => s + x.valore, 0);
  const peggio = noti.reduce((a2, b) => (b.valore > a2.valore ? b : a2), noti[0]);
  return { ora, prima, frasi, dove, puntoPeggiore: persi >= SOGLIE.confronto && peggio.valore / persi >= 0.35 ? { ...peggio, quota: peggio.valore / persi } : null, persi,
    giochi: perGioco(ora), inBreve: inBreve(frasi, ora, prima, giorni) };
}

/** Una riga per gioco, dal più giocato. */
export function perGioco(s){
  return Object.entries(s.giochi).map(([id, g]) => {
    const t = unisciConti(unisciConti(vuoto(), g.soli), g.insieme), n = chiuse(t);
    return { id, cominciate: t.cominciate, finite: t.finite, lasciate: lasciate(t), chiuse: n, subito: t.subito, soli: g.soli.cominciate, insieme: g.insieme.cominciate, ospiti: ospitiAPartita(g.insieme), pochi: n < SOGLIE.confronto };
  }).filter((g) => g.cominciate > 0).sort((a, b) => b.cominciate - a.cominciate || a.id.localeCompare(b.id));
}

/** La risposta a «i numeri sono buoni?», in una o due frasi. */
function inBreve(frasi, ora, prima, giorni){
  const quando = giorni === 1 ? 'Oggi' : `Negli ultimi ${giorni} giorni`, n = ora.tutte.cominciate;
  if (!n) return { esito: 'presto', testo: `${quando} non è ancora cominciata nessuna partita.` };
  const inizio = `${quando} ${n === 1 ? 'è cominciata 1 partita' : `sono cominciate ${n} partite`}`;
  const [insieme, soli] = frasi, sicuri = [insieme, soli].filter((f) => f.esito !== 'presto');
  // oggi non è finito: il confronto con ieri intero si fa solo quando oggi è già sopra
  const n0 = prima.tutte.cominciate, prim = giorni === 1 ? 'ieri' : 'nel periodo prima';
  const volume = n0 && (giorni > 1 || n > n0) ? `, ${prim} ${n0 === 1 ? 'era 1' : `erano ${n0}`}` : '';
  if (!sicuri.length) return { esito: 'presto', testo: `${inizio}${volume}. È presto per dire se i numeri sono buoni: servono almeno ${SOGLIE.partite} partite finite o lasciate.` };
  const parla = (f) => `${f.id === 'soli' ? 'da soli' : 'insieme'} ne finisce ${il(f.valore)}`;
  const giudizio = sicuri.map(parla).join(', ');
  const esito = sicuri.every((f) => f.esito === 'bene') ? 'bene' : sicuri.every((f) => f.esito === 'male') ? 'male' : 'cosi';
  return { esito, testo: `${inizio}${volume}. ${giudizio[0].toUpperCase()}${giudizio.slice(1)}.` };
}
