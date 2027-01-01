// QA · il simulatore di partite intere. Gioca partite complete al tavolo vero (services/table/src/table.js, la stessa
// logica del server) con giocatori guidati dal computer o dal caso, e a ogni passo controlla che il tavolo resti sano.
// Niente browser, niente rete: è veloce, quindi se ne possono giocare migliaia. Ogni partita nasce da un numero
// (seme): con lo stesso seme la partita si rifà uguale, così un difetto trovato si può rifare e correggere.
//
// Che cosa fa una partita simulata:
//   - sceglie quanti giocatori (fra quelli ammessi), quante persone e quanti computer, e varianti a caso fra quelle
//     che il gioco dichiara (options);
//   - dà il via con il mazzo sigillato (i telefoni rispondono con il loro numero), poi gioca fino alla fine;
//   - ogni persona gioca con una condotta: «computer» (la stessa testa del computer), «caso» (una mossa valida a caso)
//     o «prima» (la prima mossa valida);
//   - disturba, se chiesto: manda la stessa mossa due volte, manda mosse non valide o rotte, manda mosse da un posto
//     che non è di turno, scollega e ricollega un telefono;
//   - alla fine, a volte, tocca «Ancora» e gioca una seconda partita sullo stesso tavolo.
// Che cosa controlla (ogni voce è un «difetto» nel rapporto, con il seme per rifarlo):
//   ferma        nessuno ha una mossa, il computer non ha sveglie e la partita non è finita
//   infinita     la partita non finisce entro il tetto dei passi
//   rifiutata    una mossa presa dall'elenco delle mosse valide viene rifiutata
//   errore       il tavolo lancia un errore (anche con mosse rotte: deve rispondere no, non rompersi)
//   passata      una mossa non valida o di un posto non di turno viene accettata
//   cambiata     una mossa rifiutata ha cambiato lo stato della partita
//   vista        la vista di un telefono cambia dopo essersi scollegato e ricollegato
//   carte        una carta sparisce dallo stato durante una mano (controllo sulle sigle delle carte)
//   segreto      la vista della TV contiene una carta che sta solo nella mano di qualcuno… (solo dove si può sapere)
//   fine         a partita finita manca il risultato, o il risultato non ha la forma giusta
//   ancora       «Ancora» non fa ripartire una partita pulita
import { createTable, handle, stateFor, tick, wakeAt, presence } from '../../services/table/src/table.js';
import { GAMES } from '../../games/index.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { impronta } from '../../packages/engine/src/sigillo.js';

const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const CARTA = /^(?:[A-Z][0-9]{1,2}(?:#[12])?|J[1-4])$/;
/** Tutte le sigle di carte che compaiono in un valore (stato del motore). */
// non sono carte tenute dal tavolo: la carta che un jolly dichiara (as), i giochi in preparazione, l'ultima mossa
const SENZA_CONTO_CARTE = new Set(['cucu']);
const NON_CARTE = new Set(['as', 'stage', 'last', 'summary', 'options']);
function sigle(x, out = new Set()){
  if (typeof x === 'string'){ if (CARTA.test(x)) out.add(x); }
  else if (Array.isArray(x)) for (const y of x) sigle(y, out);
  else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (!NON_CARTE.has(k)) sigle(y, out);
  return out;
}
const semeDa = (testo) => { let h = 0x811c9dc5; const out = []; for (let k = 0; k < 4; k++){ for (const ch of `${testo}/${k}`) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0; out.push(h.toString(16).padStart(8, '0')); } return out.join(''); };

/** I posti ammessi da un gioco, come elenco. */
export function postiAmmessi(rules, tetto = 8){
  const p = rules.players || {};
  if (Array.isArray(p.allowed)) return p.allowed.filter((n) => n <= tetto);
  const out = []; for (let n = p.min ?? 1; n <= Math.min(p.max ?? p.min ?? 1, tetto); n++) out.push(n);
  return out;
}
/** Varianti a caso fra quelle dichiarate; quelle che non valgono per questi posti o per queste scelte restano di base. */
export function variantiACaso(rules, posti, r){
  const spec = rules.options || {}, out = {};
  for (const [k, d] of Object.entries(spec)){
    if (!Array.isArray(d.values) || !d.values.length) continue;
    if (d.when?.seats && !d.when.seats.includes(posti)) continue;
    if (r.next() < 0.5) continue;                       // metà delle volte resta quella di base
    out[k] = d.values[r.int(d.values.length)];
  }
  for (const [k, d] of Object.entries(spec)){           // una scelta che dipende da un'altra vale solo se quella c'è
    const w = d.when?.options; if (!w || !(k in out)) continue;
    if (!Object.entries(w).every(([kk, vv]) => uguali(out[kk] ?? spec[kk]?.default, vv))) delete out[k];
  }
  return out;
}

const CONDOTTE = ['computer', 'caso', 'prima'];
const ROTTE = [null, 42, 'ciao', [], {}, { type: null }, { type: 'mossa-che-non-esiste' }, { type: 'scarta', card: 'ZZ99' }, { type: 'gioca', card: { a: 1 } }, { type: 'x'.repeat(5000) }, { type: 'avanti', extra: '__proto__' }];

/**
 * Gioca una partita (o due, con «Ancora»). → { ok, difetti: [{ tipo, dove, dettaglio }], passi, mosse, partite, esito }
 * @param {object} o
 * @param {string} o.gioco
 * @param {string|number} o.seme        qualunque testo: la stessa partita per lo stesso seme
 * @param {number} [o.posti]            se manca, a caso fra quelli ammessi
 * @param {object} [o.opzioni]          se manca, a caso
 * @param {boolean} [o.disturbi]        mosse doppie, rotte, fuori turno, riconnessioni
 * @param {number} [o.tetto]            passi massimi per partita
 * @param {number} [o.quantePersone]    se manca, a caso (il resto dei posti è del computer)
 * @param {function} [o.osserva]        riceve lo stato che vede il telefono di Anna, a ogni passo e a fine partita
 *                                      (tools/qa/telefono.mjs); se risponde true la partita si ferma lì
 */
export async function simula({ gioco, seme, posti = null, opzioni = null, disturbi = true, tetto = 20000, games = GAMES, quantePersone = null, osserva = null } = {}){
  const g = games[gioco];
  const r = createRng(semeDa(`qa:${gioco}:${seme}`));
  const difetti = [];
  const difetto = (tipo, dettaglio, dove = '') => { if (difetti.length < 12) difetti.push({ tipo, dove, dettaglio: String(dettaglio).slice(0, 400) }); };
  const ammessi = postiAmmessi(g.rules);
  const n = posti ?? ammessi[r.int(ammessi.length)];
  const opz = opzioni ?? variantiACaso(g.rules, n, r);
  // quante persone: almeno una; dove c'è il computer il resto dei posti può essere suo
  const persone = quantePersone ? Math.min(n, g.bot ? quantePersone : n) : g.bot ? 1 + r.int(n) : n;
  let now = 1_800_000_000_000;
  const table = createTable('QAQAQ', now);
  const tel = [];
  const online = () => new Set(tel.filter((t) => t.su).map((t) => t.att.id));
  const ctx = () => ({ games, now, online: online() });
  const manda = async (att, msg) => { try { return await handle(table, att, msg, ctx()); } catch (e){ difetto('errore', `${msg?.t}: ${e?.stack?.split('\n').slice(0, 3).join(' | ') || e}`, 'handle'); return { ok: false, rotto: true }; } };
  const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Fabio', 'Gina', 'Luca'], nome = (i) => NOMI[i] || `Ospite ${i + 1}`;
  for (let i = 0; i < persone; i++){
    const att = { role: 'p' };
    const rr = await manda(att, { t: 'ciao', name: nome(i), key: `qa-chiave-${seme}-${i}`.padEnd(24, 'x') });
    if (!rr.ok) return { ok: false, difetti: [{ tipo: 'errore', dove: 'ciao', dettaglio: JSON.stringify(rr.error || rr) }], passi: 0, mosse: 0, partite: 0, posti: n, opzioni: opz };
    tel.push({ att, su: true, condotta: CONDOTTE[r.int(CONDOTTE.length)], nome: nome(i), chiave: `qa-chiave-${seme}-${i}`.padEnd(24, 'x') });
  }
  const capo = tel[0];
  let rr = await manda(capo.att, { t: 'gioco', game: gioco, options: opz });
  if (!rr.ok) return { ok: false, difetti: [{ tipo: 'errore', dove: 'gioco', dettaglio: JSON.stringify(rr.error || rr) + ' ' + JSON.stringify(opz) }], passi: 0, mosse: 0, partite: 0, posti: n, opzioni: opz };
  for (let i = persone; i < n; i++) await manda(capo.att, { t: 'bot', level: ['facile', 'normale', 'bravo'][r.int(3)] });

  let passi = 0, mosse = 0, partite = 0, rifiutiServizio = 0, esito = null;
  const stato = (t) => stateFor(table, t.att, { games, online: online() });
  const partitaTesto = () => JSON.stringify(table.match);

  async function via(msg){
    rr = await manda(capo.att, { t: msg });
    if (!rr.ok){ difetto(msg === 'via' ? 'errore' : 'ancora', JSON.stringify(rr.error || rr), msg); return false; }
    // il tavolo estrae il numero di partenza a caso: qui lo si fissa (prima che i telefoni lo vedano), così lo stesso
    // seme rifà la stessa partita. Il resto del mazzo sigillato resta com'è.
    if (table.mescola){ const sm = semeDa(`mazzo:${gioco}:${seme}:${table.played}`); table.mescola.seme = sm; table.mescola.impronta = impronta(sm); }
    else difetto('errore', 'dopo il via manca l’attesa dei numeri', msg);
    // i telefoni rispondono all'impronta con il loro numero (mazzo sigillato)
    for (const [i, t] of tel.entries()){
      const imp = stato(t).table.mescola?.impronta; if (!imp) continue;
      await manda(t.att, { t: 'numero', impronta: imp, numero: (String((i + 3) % 10).repeat(31) + 'b') });
    }
    if (table.phase !== 'partita'){ const w = wakeAt(table, now); if (w != null){ now = w; try { tick(table, { games, now, rnd: r.next }); } catch (e){ difetto('errore', e?.stack || e, 'via'); } } }
    if (table.phase !== 'partita'){ difetto('errore', `dopo «${msg}» la partita non parte (fase ${table.phase})`, msg); return false; }
    return true;
  }

  async function gioca(){
    let carteInizio = null, manoNo = null, fermi = 0;
    for (let giro = 0; table.phase === 'partita'; giro++){
      if (++passi > tetto){ difetto('infinita', `oltre ${tetto} passi`, `partita ${partite + 1}`); return; }
      // carte: dentro la stessa mano nessuna sigla sparisce dallo stato del motore
      const st = table.match?.state;
      // (nel Cucù la carta che il mazziere cambia con il mazzo esce dal gioco: lì il controllo non vale)
      if (st && !SENZA_CONTO_CARTE.has(gioco)){
        const chiave = JSON.stringify([st.handNo ?? st.hand ?? st.dealNo ?? st.round ?? st.mano ?? st.giro ?? null]);
        const ora = sigle(st);
        if (chiave !== manoNo || !carteInizio){ manoNo = chiave; carteInizio = ora; }
        else {
          const perse = [...carteInizio].filter((c) => !ora.has(c));
          if (perse.length){ difetto('carte', `sparite dallo stato: ${perse.slice(0, 6).join(' ')}`, `passo ${passi}`); carteInizio = ora; }
          for (const c of ora) carteInizio.add(c);
        }
      }
      // il tempo passa anche mentre le persone giocano (un secondo a mossa): le sveglie già scadute suonano qui, come
      // al tavolo vero (l'estrazione da sola del Mercante in fiera mentre si compra e si vende, rules.automatica)
      const scaduta = wakeAt(table, now);
      if (scaduta != null && scaduta <= now){ try { tick(table, { games, now, rnd: r.next }); } catch (e){ difetto('errore', e?.stack?.split('\n').slice(0, 4).join(' | ') || e, 'tick'); return; } if (table.phase !== 'partita') break; }
      if (osserva?.(stato(capo))) return;
      let mosso = false;
      const ordine = tel.map((_, i) => i); for (let i = ordine.length - 1; i > 0; i--){ const j = r.int(i + 1); [ordine[i], ordine[j]] = [ordine[j], ordine[i]]; }
      for (const i of ordine){
        if (table.phase !== 'partita') break;
        const t = tel[i];
        if (!t.su) continue;
        let s; try { s = stato(t); } catch (e){ difetto('errore', e?.stack || e, 'stateFor'); return; }
        let legali = s.legal || [];
        // nei Mimi il capotavola ha sempre «avanti» (chiude il turno se il mimo è sparito): qui il mimo c'è
        if (gioco === 'mimi' && legali.some((x) => x.type !== 'avanti')) legali = legali.filter((x) => x.type !== 'avanti');
        if (!legali.length){
          // fuori turno: una mossa di un altro non deve passare
          if (disturbi && r.next() < 0.03){
            const altro = tel.find((x) => x !== t && x.su && (stato(x).legal || []).length);
            const a = altro ? stato(altro).legal[0] : { type: 'gioca', card: 'D1' };
            const tipoLibero = g.rules.libere && a && Object.hasOwn(g.rules.libere, a.type);
            if (!tipoLibero){
              const prima = partitaTesto();
              const x = await manda(t.att, { t: 'mossa', action: a });
              if (x.ok && !uguali(prima, partitaTesto())) difetto('passata', `fuori turno accettata: ${JSON.stringify(a).slice(0, 120)}`, `posto ${s.me?.seat}`);
              else if (!x.ok && !uguali(prima, partitaTesto())) difetto('cambiata', `rifiutata ma lo stato è cambiato: ${JSON.stringify(a).slice(0, 120)}`, `posto ${s.me?.seat}`);
            }
          }
          continue;
        }
        if (disturbi && r.next() < 0.02){
          // mossa rotta: deve dire di no senza rompersi e senza cambiare niente
          const rotta = ROTTE[r.int(ROTTE.length)];
          const prima = partitaTesto();
          const x = await manda(t.att, { t: 'mossa', action: rotta });
          if (x.ok) difetto('passata', `mossa rotta accettata: ${JSON.stringify(rotta)?.slice(0, 80)}`, `posto ${s.me?.seat}`);
          if (!uguali(prima, partitaTesto())) difetto('cambiata', `mossa rotta ha cambiato lo stato: ${JSON.stringify(rotta)?.slice(0, 80)}`, `posto ${s.me?.seat}`);
        }
        // dove c'è il computer, «caso» e «prima» giocano di testa loro una mossa su quattro e per il resto come il
        // computer: chi gioca solo a caso non chiude mai una Scala 40 o un Burraco, e la partita non dice più niente
        let a = null;
        const diTesta = t.condotta !== 'computer' && (!g.bot || r.next() < 0.25);
        if (!diTesta && g.bot){ try { a = g.bot(s.view, legali, { level: 'normale', rnd: r.next }); } catch (e){ difetto('errore', `il computer lancia: ${e?.message}`, 'bot'); } }
        if (diTesta && t.condotta === 'prima') a = legali[0];
        if (!legali.some((x) => uguali(x, a))) a = legali[r.int(legali.length)];
        const x = await manda(t.att, { t: 'mossa', action: a });
        if (x.rotto) return;
        if (!x.ok){
          if (x.error?.code === 'capotavola'){ rifiutiServizio++; continue; }
          difetto('rifiutata', `${JSON.stringify(a).slice(0, 160)} → ${x.error?.code}: ${x.error?.msg}`, `posto ${s.me?.seat}, passo ${passi}`);
          continue;
        }
        mosso = true; mosse++; now += 1000;
        if (disturbi && r.next() < 0.05 && table.phase === 'partita'){
          // la stessa mossa mandata due volte (doppio tocco, rete lenta): non deve rompere niente
          await manda(t.att, { t: 'mossa', action: a });
        }
        if (disturbi && r.next() < 0.02 && table.phase === 'partita'){
          // il telefono si scollega e torna: stesso posto, stessa vista
          const prima = JSON.stringify(stato(t).view);
          t.su = false; try { presence(table, online(), now); } catch (e){ difetto('errore', e?.stack || e, 'presence'); }
          const nuovo = { role: 'p' };
          const y = await manda(nuovo, { t: 'ciao', name: t.nome, key: t.chiave });
          t.att = nuovo; t.su = true; try { presence(table, online(), now); } catch (e){ difetto('errore', e?.stack || e, 'presence'); }
          if (!y.ok) difetto('vista', `il telefono non rientra: ${JSON.stringify(y.error)}`, t.nome);
          else if (table.phase === 'partita' && JSON.stringify(stato(t).view) !== prima) difetto('vista', 'la vista è cambiata dopo la riconnessione', t.nome);
        }
      }
      if (table.phase !== 'partita') break;
      if (!mosso){
        const w = wakeAt(table, now);
        if (table.aspetta){ await manda(capo.att, { t: 'continua' }); fermi = 0; continue; }
        if (w == null){
          if (++fermi > 2){ difetto('ferma', `nessuno ha una mossa e non c'è una sveglia (fase del gioco: ${table.match?.state?.phase})`, `passo ${passi}`); return; }
          continue;
        }
        now = Math.max(now + 1, w);
        try { if (!tick(table, { games, now, rnd: r.next })) { if (++fermi > 50){ difetto('ferma', `la sveglia non muove niente (fase del gioco: ${table.match?.state?.phase})`, `passo ${passi}`); return; } } else { fermi = 0; mosse++; } }
        catch (e){ difetto('errore', e?.stack?.split('\n').slice(0, 4).join(' | ') || e, 'tick'); return; }
      } else fermi = 0;
    }
    osserva?.(stato(capo));
    // fine: il risultato c'è e ha la forma giusta, per tutti
    for (const t of tel){
      const s = stato(t);
      if (s.table.phase !== 'fine'){ difetto('fine', `fase ${s.table.phase}`, t.nome); continue; }
      const res = s.status?.result;
      if (!s.status?.over || !res) { difetto('fine', 'manca il risultato', t.nome); continue; }
      if (res.winners != null && (!Array.isArray(res.winners) || res.winners.some((p) => !Number.isInteger(p) || p < 0 || p >= n))) difetto('fine', `vincitori non validi: ${JSON.stringify(res.winners)}`, t.nome);
      if ((s.legal || []).length) difetto('fine', `a partita finita ci sono ancora mosse: ${JSON.stringify(s.legal[0])}`, t.nome);
      if (!s.prova) difetto('fine', 'manca la prova del mazzo', t.nome);
    }
    const x = await manda(capo.att, { t: 'mossa', action: { type: 'avanti' } });
    if (x.ok) difetto('passata', 'una mossa a partita finita è passata', 'fine');
    esito = stato(capo).status?.result || null;
    partite++;
  }

  if (await via('via')){
    await gioca();
    if (!difetti.length && r.next() < 0.3){
      const giocate = table.played;
      if (await via('ancora')){
        if (table.match?.log?.length > 3 * n + 20) difetto('ancora', `la partita nuova parte con ${table.match.log.length} mosse già fatte`, 'ancora');
        await gioca();
        if (!difetti.length && table.played !== giocate + 1) difetto('ancora', `partite contate: ${table.played}, attese ${giocate + 1}`, 'ancora');
      }
    }
  }
  return { ok: !difetti.length, difetti, passi, mosse, partite, posti: n, persone, opzioni: opz, rifiutiServizio, esito };
}
