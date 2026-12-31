// Le frasi che arrivano già scritte dal tavolo online (docs/gaming-hub/inglese.md §4). Il tavolo e le leghe parlano
// italiano: errori, «perché una carta è ferma», domande del Quiz, parole dei Mimi. La pagina italiana le mostra come sono;
// quella inglese le traduce qui, con l'elenco che la sua copia si porta dietro (dal-server.js, lo scrive
// tools/testi/inglese.mjs) e che si scarica solo quando ci si collega a un tavolo o a una lega. Così allo stesso tavolo
// ogni telefono legge la sua lingua e il server non deve sapere quale.
import { ANIMALI } from '../../../packages/giocatore/src/avatar.js';

const SEMI = { denari: 'coins', coppe: 'cups', spade: 'swords', bastoni: 'batons', cuori: 'hearts', quadri: 'diamonds', fiori: 'clubs', picche: 'spades' };
const VALORI = { asso: 'ace', due: 'two', tre: 'three', quattro: 'four', cinque: 'five', sei: 'six', sette: 'seven', otto: 'eight', nove: 'nine', dieci: 'ten', fante: 'jack', cavallo: 'knight', donna: 'queen', re: 'king', jolly: 'joker' };
// le parole che una frase del tavolo riceve da un'altra riga: «Per entrare servono 500 punti in un turno» (Diecimila)
const PEZZI = { entrare: 'get on the board', segnare: 'score' };
/** «sette di denari» → «seven of coins»; un seme o un valore da soli; altrimenti null. */
function carta(t){
  const m = /^(\p{L}+) di (\p{L}+)$/u.exec(t);
  if (m && VALORI[m[1]] && SEMI[m[2]]) return `${VALORI[m[1]]} of ${SEMI[m[2]]}`;
  return SEMI[t] || VALORI[t] || PEZZI[t] || null;
}
const pulisci = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Un traduttore dalle coppie [italiano, inglese]; «{1}» è un pezzo che cambia (un nome, un numero, una carta). Una frase
 *  che non conosce resta com'è: può essere il nome di una persona o di una lega. */
export function traduttore(coppie){
  const esatte = new Map(), modelli = [];
  for (const [it, en] of coppie){
    if (!/\{\d+\}/.test(it)){ esatte.set(it, en); continue; }
    const fissi = it.replace(/\{\d+\}/g, '');
    if (fissi.replace(/[^\p{L}]/gu, '').length < 4) continue;   // «{1} e {2}»: si confonderebbe con tutto
    const ordine = [...it.matchAll(/\{(\d+)\}/g)].map((m) => m[1]);
    modelli.push({ re: null, it, en, ordine, peso: fissi.length });
  }
  modelli.sort((a, b) => b.peso - a.peso);
  const fatte = new Map();
  function t(s, giro = 0){
    if (typeof s !== 'string' || !s) return s;
    const qui = esatte.get(s) ?? carta(s);
    if (qui != null) return qui;
    if (giro > 3) return s;
    const spazi = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);   // un pezzo della frase può portarsi dietro lo spazio («… punti senza jolly»)
    if (spazi[1] || spazi[3]) return spazi[2] ? spazi[1] + t(spazi[2], giro) + spazi[3] : s;
    for (const x of modelli){
      x.re ||= new RegExp(`^${x.it.split(/\{\d+\}/).map(pulisci).join('([\\s\\S]*?)')}$`, 'u');
      const m = x.re.exec(s);
      if (m) return x.en.replace(/\{(\d+)\}/g, (_, n) => t(m[x.ordine.indexOf(n) + 1] ?? '', giro + 1));
    }
    return s;
  }
  return (s) => {
    if (typeof s !== 'string' || !s) return s;
    if (!fatte.has(s)){ if (fatte.size > 500) fatte.clear(); fatte.set(s, t(s)); }
    return fatte.get(s);
  };
}

let trad = null, attesa = null;
const scarica = () => null;   // nella copia in inglese: import('./dal-server.js')
/** L'elenco delle frasi è pronto (in italiano: subito, non serve). Se non si scarica si gioca lo stesso, con le frasi in italiano. */
export function paroleTavolo(){
  if (!attesa) attesa = Promise.resolve(scarica()).then((m) => { trad = m ? traduttore(m.default) : (s) => s; }, () => { attesa = null; trad = (s) => s; });
  return attesa;
}
export const paroleTavoloPronte = () => trad !== null;
/** Una frase del tavolo o della lega nella lingua di questa pagina. */
export const daTavolo = (s) => (trad ? trad(s) : s);

/** Lo stato del tavolo con le frasi nella lingua della pagina (cambia lo stato che riceve). I nomi delle persone e ciò
 *  che scrivono («Nomi, cose, città») non si toccano. */
export function statoTradotto(st){
  const v = st?.view;
  if (!v || !trad) return st;
  if (v.vincolo) v.vincolo = trad(v.vincolo);
  if (st.table?.game === 'quiz'){
    if (v.domanda) v.domanda = trad(v.domanda);
    if (Array.isArray(v.risposte)) v.risposte = v.risposte.map(trad);
  }
  if (st.table?.game === 'mimi'){
    if (v.parola) v.parola = { ...v.parola, testo: trad(v.parola.testo), categoria: trad(v.parola.categoria) };
    if (Array.isArray(v.indovinate)) v.indovinate = v.indovinate.map(trad);
    if (v.ultimo) v.ultimo = { ...v.ultimo, parole: (v.ultimo.parole || []).map(trad), era: v.ultimo.era ? trad(v.ultimo.era) : v.ultimo.era };
  }
  return st;
}

/** Il nome dell'animale nella lingua di questa pagina. */
export const nomeDi = (id) => ANIMALI.find((a) => a.id === id)?.nome || '';
/** Il tavolo scrive i nomi degli animali in italiano; ogni pagina li mostra nella sua lingua, con lo stesso numero
 *  («Volpe 2» → «Fox 2»). Cambia lo stato che riceve. */
export function nomiAperti(st){
  if (!st?.table?.anonimo) return st;
  const nome = (n, animale) => (nomeDi(animale) ? `${nomeDi(animale)}${/ \d+$/.exec(n || '')?.[0] || ''}` : n);
  for (const m of st.table.members || []) if (!m.bot) m.name = nome(m.name, m.animale);
  if (st.me){ const io = st.table.members.find((m) => m.id === st.me.id); if (io) st.me.name = io.name; }
  if (st.table.lasciato?.animale) st.table.lasciato.nome = nome(st.table.lasciato.nome, st.table.lasciato.animale);
  return st;
}
