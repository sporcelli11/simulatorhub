// Desco · il tavolo del «giro di prova». Un tavolo vero (services/table/src/table.js, la stessa logica del server) che
// gira dentro questa pagina: niente rete, niente codice da dare, niente partite scritte. Le carte vengono da un numero
// fisso (seme), così ogni giro comincia uguale e «Ricomincia» torna proprio lì. La persona siede al posto 0, gli altri
// posti sono computer che giocano quando lo dice la guida (avanza), con un caso fisso anche loro.
// Non tocca le partite vere: ha un codice che non è un codice di tavolo e non ricorda niente sul telefono.
// Prove: test/hub/prova.test.mjs.
import { createTable, handle, tick, stateFor } from '../../../services/table/src/table.js';
import { createRng } from '../../../packages/engine/src/rng.js';

/** Non è un codice di tavolo (ha la «O», che i codici non usano): nessun tavolo vero può chiamarsi così. */
export const CODICE_PROVA = 'PROVA';
const IO = { role: 'p' };
const CHIAVE = 'giro-di-prova-0000000000000000';
/** Un seme valido (32 cifre esadecimali) da una parola qualsiasi: sempre lo stesso per la stessa parola. */
export function semeDa(parola){
  let h = [0x811c9dc5, 0x01000193, 0x9e3779b9, 0x85ebca6b];
  for (const ch of String(parola)) h = h.map((x, i) => Math.imul(x ^ (ch.codePointAt(0) + i * 31), 0x01000193 + 2 * i) >>> 0);
  h = h.map((x, i) => Math.imul(x ^ (x >>> 15), 0x2c1b3c6d + 2 * i) >>> 0);
  return h.map((x) => x.toString(16).padStart(8, '0')).join('');
}

/**
 * games: GAMES di games/index.js. → { stato(), manda(msg), avanza(), toccaAMe(), finita(), salva(), ripristina(s) }
 * altri(vista, mosse, posto): nei giochi senza computer (Mercante in fiera) gli altri posti sono comparse: la mossa che
 *   fanno (di base la prima valida che non sia di servizio; null: non fanno niente).
 * prepara: ciò che nelle partite vere aggiunge il server alle mosse (games[id].prepara: il controllo delle parole).
 * nome: come si chiama chi prova; posti: quanti giocatori; opzioni: le varianti; seme: il numero delle carte.
 */
export async function creaTavoloProva({ games, gioco, posti = 2, opzioni = {}, seme = '1', nome = 'Tu', animale = null, altri = null, prepara = null } = {}){
  if (prepara) games = { ...games, [gioco]: { ...games[gioco], prepara } };
  let now = 1_700_000_000_000;
  let table = createTable(CODICE_PROVA, now);
  let att = { ...IO };
  const SEME_PC = semeDa(`${seme}:computer`);
  let rnd = createRng(SEME_PC).next;
  let tiri = 0;   // quante volte il caso dei computer è stato usato: serve a salva/ripristina
  const comparse = [];
  const online = () => new Set([att.id, ...comparse.map((a) => a.id)].filter(Boolean));
  const ctx = () => ({ games, now, online: online() });
  const ok = async (msg) => { const r = await handle(table, att, msg, ctx()); if (!r.ok) throw new Error(r.error?.msg || r.error || `giro di prova: ${msg.t}`); };
  await ok({ t: 'ciao', name: nome, key: CHIAVE, ...(animale ? { animale } : {}) });
  await ok({ t: 'gioco', game: gioco, options: opzioni });
  // dove non c'è il computer gli altri posti sono comparse: persone finte che siedono con una chiave loro
  const COMPARSE = ['Nonna Ada', 'Zio Pino', 'Lella', 'Tonino', 'Marisa'];
  for (let i = 1; i < posti; i++){
    if (games[gioco].bot) await ok({ t: 'bot', level: 'normale' });
    else {
      const a = { ...IO };
      const r = await handle(table, a, { t: 'ciao', name: COMPARSE[(i - 1) % COMPARSE.length], key: `${CHIAVE}-${i}` }, { games, now, online: new Set() });
      if (!r.ok) throw new Error('giro di prova: comparsa');
      comparse.push(a);
    }
  }
  // il via senza l'attesa dei numeri dei telefoni: il mazzo viene dal seme fisso
  table.mescola = { seme: semeDa(seme), impronta: '', fino: now, attesi: [], numeri: {} };
  tick(table, { games, now });
  const caso = () => { tiri++; return rnd(); };
  const api = {
    /** Quello che vede il telefono di chi prova (la stessa forma che manda il server). */
    // senza l'orologio del tavolo e senza il tempo per mossa: nel giro di prova il tempo non corre e arriverebbe già scaduto
    stato: () => { const st = stateFor(table, att, { games, online: online() }); if (st?.table){ delete st.table.orologio; delete st.table.scade; } return st; },
    /** Un messaggio del telefono (una mossa). → { ok, msg? } */
    async manda(msg){
      const r = await handle(table, att, msg, ctx());
      return r.ok ? { ok: true } : { ok: false, msg: r.error?.msg || 'Non puoi farlo in questo momento.' };
    },
    /** Una mossa di un computer o del tavolo (l'estrazione da sola: Tombola, Cavadduzzu, Mercante in fiera), se ce n'è
     *  una da fare. Nel giro di prova il computer non gioca mai al posto di chi prova (niente attesa lunga). → true se
     *  qualcosa è cambiato */
    avanza(){
      table.scade = null;
      const auto = table.phase === 'partita' ? table.auto?.at ?? null : null;
      if (comparse.length && api.comparsa()) return true;
      const quando = [table.botAt, auto].filter((x) => x != null);
      if (!quando.length) return false;
      now = Math.max(now, Math.min(...quando)) + 1;
      return tick(table, { games, now, rnd: caso });
    },
    /** Una mossa di una comparsa (giochi senza computer). → true se ne ha fatta una */
    comparsa(){
      const SERVIZIO = new Set(['avanti', 'chiudi', 'giratutte']);
      for (const a of comparse){
        const st = stateFor(table, a, { games, online: online() });
        const mosse = (st.legal || []).filter((m) => !SERVIZIO.has(m.type));
        if (!mosse.length) continue;
        const scelta = altri ? altri(st.view, mosse, st.view?.seat) : mosse[0];
        if (!scelta) continue;
        const m = table.match;
        // handle() è asincrona solo per le leghe (qui non ci sono): il tavolo cambia subito
        handle(table, a, { t: 'mossa', action: scelta }, ctx());
        if (table.match !== m) return true;
      }
      return false;
    },
    toccaAMe(){ return (api.stato().legal || []).length > 0; },
    finita(){ return table.phase !== 'partita'; },
    /** Una copia del tavolo da cui ripartire (Indietro, Ricomincia). */
    salva(){ return JSON.stringify({ table, att, comparse, now, tiri }); },
    ripristina(s){
      const x = JSON.parse(s);
      table = x.table; att = x.att; now = x.now;
      (x.comparse || []).forEach((a, k) => { comparse[k] = a; });
      rnd = createRng(SEME_PC).next; tiri = 0;
      while (tiri < x.tiri) caso();
    },
  };
  return api;
}
