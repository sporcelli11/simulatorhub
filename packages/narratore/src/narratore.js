// Desco · il narratore: la coda degli annunci, uguale per tutti i giochi (22/12/2026). I giochi non suonano niente: dicono
// che cosa è successo (games/<id>/voce.js, racconta) e qui si decide che cosa si sente, quando, e che cosa si lascia perdere.
// Le regole:
//   - una voce alla volta, mai due sovrapposte;
//   - un annuncio si sente solo se il livello scelto lo prevede (poco · normale · tanto) e una volta sola (chiave);
//   - prima ciò che serve per giocare, poi ciò che aiuta a seguire, poi le battute; ciò che serve taglia una battuta;
//   - ciò che è passato non si racconta: ogni annuncio scade, e uno nuovo dello stesso gruppo toglie quello di prima;
//   - un annuncio con `entro` che non farebbe in tempo a finire non comincia (la figura della Smorfia prima del numero dopo).
// Nessun DOM e nessun audio qui dentro: chi lo usa gli dà come si suona una battuta (apps/hub/src/voce-tavolo.js).
import { CLASSI, siSente } from './impostazioni.js';

/** Quanto può aspettare un annuncio prima di non avere più senso (ms), per classe. */
export const SCADE = Object.freeze({ serve: 4000, segue: 2000, gioca: 800 });
/** La pausa tra due battute dello stesso annuncio e tra due annunci (ms). */
export const RESPIRO = 160;
/** Se il suono non dice mai di aver finito (una scheda che dorme), si va avanti lo stesso dopo questo tempo in più. */
const GUARDIA = 1500, MEMORIA = 400;

const orologioVero = { adesso: () => Date.now(), dopo: (fn, ms) => setTimeout(fn, ms), ferma: (t) => clearTimeout(t) };

/**
 * suona(battuta, { volume, fine }) → { ferma() } o null se non si può suonare; durata(battuta) → ms (stima);
 * impostazioni() → { voce, volume, livello }.
 * Un annuncio: { chiave, dice: 'battuta' | [battute], classe: 'serve' | 'segue' | 'gioca', gruppo?, entro?, scade?, tra? }
 *   entro: ms da adesso entro cui deve aver finito · scade: ms che può aspettare · tra: ms da aspettare prima di dirlo
 * → { di(annunci), zitto(), parla(), inCoda() }
 */
export function creaNarratore({ suona, durata = () => 0, impostazioni = () => ({ voce: true, volume: 90, livello: 'normale' }), orologio = orologioVero } = {}){
  let coda = [], ora = null, timer = null, n = 0;
  const dette = new Set();
  const peso = (a) => CLASSI[a.classe] ?? 1;
  const quantoDura = (a) => a.dice.reduce((t, b) => t + (durata(b) || 0), 0) + RESPIRO * (a.dice.length - 1);

  function basta(){                                  // ferma la battuta che si sta dicendo
    if (!ora) return;
    const o = ora; ora = null;
    orologio.ferma(o.guardia);
    try { o.voce?.ferma(); } catch { /* già finita */ }
  }
  function battuta(a, i){
    if (i >= a.dice.length){ ora = null; return riprova(RESPIRO); }
    const o = { a, voce: null, guardia: null };
    ora = o;
    let finita = false;
    const fine = () => {
      if (ora !== o || finita) return;
      finita = true;
      orologio.ferma(o.guardia);
      if (i + 1 >= a.dice.length){ ora = null; return riprova(RESPIRO); }
      o.guardia = orologio.dopo(() => { if (ora === o) battuta(a, i + 1); }, RESPIRO);
    };
    o.guardia = orologio.dopo(fine, (durata(a.dice[i]) || 3000) + GUARDIA);
    o.voce = suona(a.dice[i], { volume: impostazioni().volume, fine });
    if (!o.voce) fine();                // non si può suonare: si passa oltre, senza fermare la coda
  }
  const riprova = (ms) => { orologio.ferma(timer); timer = orologio.dopo(avanti, ms); };
  function avanti(){
    orologio.ferma(timer); timer = null;
    if (ora) return;
    const t = orologio.adesso();
    coda = coda.filter((a) => t <= a.fino && (a.limite == null || Math.max(t, a.da) + quantoDura(a) <= a.limite));
    const pronti = coda.filter((a) => a.da <= t);
    if (!pronti.length){ if (coda.length) riprova(Math.max(1, Math.min(...coda.map((a) => a.da)) - t)); return; }
    const a = pronti.sort((x, y) => peso(x) - peso(y) || x.n - y.n)[0];
    coda.splice(coda.indexOf(a), 1);
    battuta(a, 0);
  }

  return {
    /** Gli annunci di un momento del gioco, nell'ordine in cui si dicono. */
    di(annunci){
      const s = impostazioni(), t = orologio.adesso();
      for (const x of annunci || []){
        if (!x?.chiave || dette.has(x.chiave)) continue;
        if (dette.size > MEMORIA) dette.clear();
        dette.add(x.chiave);                         // anche se non si sente: alzare il livello non racconta il passato
        if (!s.voce || !(s.volume > 0) || !siSente(x.classe, s.livello)) continue;
        const dice = [].concat(x.dice || []).filter(Boolean);
        if (!dice.length) continue;
        const da = t + (x.tra || 0);
        const a = { ...x, dice, n: n++, da, fino: da + (x.scade ?? SCADE[x.classe] ?? SCADE.segue), limite: x.entro != null ? t + x.entro : null, giro: t };
        // il numero nuovo toglie ciò che restava di quello di prima (stesso gruppo), non i suoi compagni di adesso
        if (a.gruppo){
          coda = coda.filter((y) => y.gruppo !== a.gruppo || y.giro === t);
          if (ora && ora.a.gruppo === a.gruppo && ora.a.giro !== t) basta();
        }
        if (ora && ora.a.giro !== t && peso(ora.a) > peso(a) && a.classe === 'serve') basta();
        coda.push(a);
      }
      avanti();
    },
    /** Silenzio subito: cambio di pagina, pausa, voce spenta. */
    zitto(){ orologio.ferma(timer); timer = null; coda = []; basta(); },
    parla: () => !!ora,
    inCoda: () => coda.length,
  };
}
