// Tombola · la voce (22/12/2026). Ogni numero si dice intero e poi cifra per cifra («Sessantotto! Sei, otto!»); poi, se
// c'è tempo prima del numero dopo, la figura della Smorfia («La grotta…»); i premi quando la TV li mostra. Qui sta anche
// quanto dura ogni chiamata: le regole (rules.js, automatica) non fanno uscire il numero dopo prima che la voce abbia finito.
// I nomi della Smorfia di casa li scrivono le persone: non sono registrati e non si dicono, si leggono sulla TV.
import { DURATE, STILE_REGISTRATO } from '../voce-durate.js';
import { nomeNumero, SCENA_DI } from './smorfie.js';

/** La battuta della figura di un numero a questo tavolo, o null. */
export function battutaFigura(options, casa, n){
  const quale = options?.smorfia ?? 'napoletana', x = nomeNumero(quale, casa, n), id = `s-${quale.slice(0, 3)}-${n}`;
  return x && !x.casa && (DURATE[id] || !STILE_REGISTRATO) ? id : null;
}
/** Quanto dura la chiamata di un numero (ms); la stima se la battuta non è registrata (la legge la TV). */
export const durataNumero = (n) => DURATE[`n-${n}`] || 3800;
export const durataPremio = (p) => DURATE[`tb-${p}`] || 1200;
/** Il respiro fra la fine di una chiamata e il numero dopo (ms): dentro ci stanno il sacchetto che si scuote e la rete. */
export const RESPIRO_MS = 900;

/** Prima il sacchetto si scuote (l'effetto della TV), poi la voce chiama (ms). */
export const SACCHETTO_MS = 250;

export function raccontaTombola(prima, st){
  const v = st.view, p = prima.view, tra = SACCHETTO_MS, out = [], opz = st.table.options, giro = v.drawn.length;
  // quanto manca al numero dopo, lo dice il tavolo: ciò che non farebbe in tempo a finire non si comincia
  const resta = (st.table.prossimo ?? (st.table.passo || 8) * 1000) - 300;
  // «Prima la figura, poi il numero»: la voce dice la figura mentre la TV mostra il punto di domanda
  if (v.indovina != null) return p.indovina === v.indovina ? [] : [{ chiave: `f-${giro + 1}`, dice: battutaFigura(opz, v.casa, v.indovina), classe: 'serve', gruppo: 'numero', tra }];
  const premi = v.sospeso || v.prizes.some((x) => x.draw === giro);
  if (giro > p.drawn.length && v.last != null){
    out.push({ chiave: `n-${giro}`, dice: `n-${v.last}`, classe: 'serve', gruppo: 'numero', tra });
    // la figura e le battute, solo senza un premio in arrivo e solo se finiscono prima del numero dopo
    if (!premi){
      if (!opz?.primaFigura) out.push({ chiave: `f-${giro}`, dice: battutaFigura(opz, v.casa, v.last), classe: 'segue', gruppo: 'numero', tra, scade: 6000, entro: resta });
      if (SCENA_DI[nomeNumero(opz?.smorfia, v.casa, v.last)?.fig] === 'caffe') out.push({ chiave: 'caffe', dice: 'tb-caffe', classe: 'gioca', gruppo: 'numero', tra, scade: 9000, entro: resta });
      if (giro === 45) out.push({ chiave: 'meta', dice: 'tb-meta', classe: 'gioca', gruppo: 'numero', tra, scade: 9000, entro: resta });
      // una volta per partita: la chiave è sempre la stessa
      if (v.phase === 'play' && v.nextPrize === 'tombola' && v.vicini?.length) out.push({ chiave: 'manca-uno', dice: 'tb-manca-uno', classe: 'segue', gruppo: 'numero', tra, scade: 9000, entro: resta });
    }
  }
  for (const x of v.prizes) if (x.draw === giro && !p.prizes.some((y) => y.prize === x.prize)) out.push({ chiave: x.prize, dice: `tb-${x.prize}`, classe: 'serve', scade: 6000 });
  return out;
}
