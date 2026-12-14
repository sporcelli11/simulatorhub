// Backgammon · il computer al tavolo. Usa solo la vista del suo posto (nel backgammon niente è privato; i dadi futuri
// non sono nella vista e il computer non li conosce).
// Come gioca: prova tutti i modi di giocare per intero i dadi rimasti (rules.sequenze: tutte le combinazioni, già
// con l'obbligo dei dadi), dà un voto alla posizione finale di ognuno e gioca la PRIMA mossa della sequenza migliore;
// alla mossa dopo rifà il conto con i dadi rimasti.
// - facile: spesso a caso tra le mosse valide, ogni tanto la mossa del voto semplice;
// - normale: voto semplice (corsa dei pip, punte fatte, casa, pedine avversarie sulla barra, pedine sole esposte);
// - bravo: lo stesso voto, ma il rischio di ogni pedina sola è contato davvero: quanti dei 36 lanci dell'altro la
//   colpiscono (diretti, somme con la punta di mezzo aperta, doppi), per quanto costa perderla.
// Il dado del raddoppio (negli incontri a 3 e 5 punti): una stima delle probabilità di vincere la partita
// (probabilita: nella corsa i passi e il vantaggio di chi lancia; con il contatto anche il voto della posizione) e le
// soglie di chi gioca a punti. Si raddoppia da circa 70 su 100 (è la regola dell'8-9-12 della corsa: raddoppio con l'8%
// di passi in più) e si accetta se restano circa 22-25 possibilità su 100. Dopo la partita di Crawford chi è indietro
// raddoppia subito (l'altro vince comunque con una partita); se rifiutare fa perdere l'incontro si accetta sempre.
// Il facile non raddoppia mai e accetta quasi tutto.
import { sequenze, propria, pip } from './rules.js';

const stessa = (a, b) => a.type === b.type && a.da === b.da && a.dado === b.dado;

export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  const di = (tipo) => legal.find((m) => m.type === tipo);
  if (di('raddoppia')) return vuoleRaddoppiare(view, view.turn, level) ? di('raddoppia') : di('lancia');
  if (di('accetta')) return accettaRaddoppio(view, view.turn, level) ? di('accetta') : di('rifiuta');
  if (legal.length === 1 || legal[0].type !== 'muovi') return legal[0];
  if (level === 'facile' && rnd() < 0.6) return legal[Math.floor(rnd() * legal.length)];
  const posto = view.turn;
  let migliore = null, top = -Infinity;
  for (const seq of sequenze(view, posto)){
    const v = voto(seq, posto, level) + rnd() * 0.01;
    if (v > top){ top = v; migliore = seq; }
  }
  const scelta = migliore && legal.find((m) => stessa(m, migliore.mosse[0]));
  return scelta || legal[0];
}

/** La funzione di ripartizione della normale (Abramowitz e Stegun 7.1.26, errore sotto 1,5 su 10 milioni). */
function normale(z){
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

/** C'è ancora contatto? (una pedina del Bianco deve ancora passare una del Nero; con pedine sulla barra sì) */
export function contatto(pos){
  let alto0 = pos.barra[0] ? 25 : 0, basso1 = pos.barra[1] ? 0 : 25;
  pos.punte.forEach((p, i) => { if (!p.n) return; if (p.posto === 0) alto0 = Math.max(alto0, i + 1); else basso1 = Math.min(basso1, i + 1); });
  return alto0 > basso1;
}

/**
 * Quante possibilità su 1 ha il `posto` di vincere la partita se tocca a lui lanciare (una stima, senza i gammon).
 * Corsa: passi di vantaggio più 4 (mezzo lancio, il valore di chi lancia) sulla deviazione della corsa (1,5 × la radice
 * dei passi di tutti e due): con 100 passi a testa dà 70 su 100 a 8 passi di vantaggio, come la regola dell'8-9-12.
 * Con il contatto il vantaggio è metà della differenza dei voti delle due posizioni (passi, punte, barra, pedine sole),
 * con una deviazione più larga.
 */
export function probabilita(pos, posto){
  const altro = 1 - posto, mieiPip = pip(pos, posto), suoiPip = pip(pos, altro), tot = Math.max(1, mieiPip + suoiPip);
  if (!contatto(pos)) return normale((suoiPip - mieiPip + 4) / (1.5 * Math.sqrt(tot)));
  const vantaggio = (voto(pos, posto) - voto(pos, altro)) / 2;
  return normale((vantaggio + 4) / (2 * Math.sqrt(tot)));
}

/** Il computer raddoppia? (chiamata solo quando le regole lo permettono: view.puoRaddoppiare) */
export function vuoleRaddoppiare(view, posto, level = 'normale'){
  if (level === 'facile') return false;
  // dopo la partita di Crawford, chi è indietro raddoppia subito: all'altro basta comunque una partita
  if (view.punteggio[1 - posto] === view.punti - 1) return true;
  return probabilita(view, posto) >= (level === 'bravo' ? 0.68 : 0.7);
}

/** Il computer accetta il raddoppio di chi ha view.offerta (che lancerà dopo)? */
export function accettaRaddoppio(view, posto, level = 'normale'){
  const chi = 1 - posto, cubo = view.cubo?.valore || 1;
  if (view.punteggio[chi] + cubo >= view.punti) return true;   // rifiutando perderebbe l'incontro
  const mie = 1 - probabilita(view, chi);
  return mie >= (level === 'facile' ? 0.12 : level === 'bravo' ? 0.21 : 0.23);
}

/** Il voto di una posizione (dopo le mosse del `posto`): più alto è meglio per lui. */
export function voto(pos, posto, level = 'normale'){
  const altro = 1 - posto;
  // a[q]: mie pedine sulla mia punta q · b[q]: pedine dell'altro sulla MIA punta q (lui va da 1 verso 24)
  const a = new Array(26).fill(0), b = new Array(26).fill(0);
  for (const [i, p] of pos.punte.entries()) if (p.n) (p.posto === posto ? a : b)[propria(posto, i + 1)] = p.n;
  const miaBarra = pos.barra[posto], suaBarra = pos.barra[altro];
  const mieiPip = pip(pos, posto), suoiPip = pip(pos, altro);

  // c'è ancora contatto? (una mia pedina deve ancora passare una sua)
  let miaLontana = miaBarra ? 25 : 0, suaIndietro = suaBarra ? 0 : 25;
  for (let q = 1; q <= 24; q++){ if (a[q]) miaLontana = Math.max(miaLontana, q); if (b[q]) suaIndietro = Math.min(suaIndietro, q); }
  const contatto = miaLontana > suaIndietro;

  let v = (suoiPip - mieiPip) + pos.fuori[posto] * 2;
  if (!contatto){
    // solo corsa: togliere pedine, portarle in casa, non sprecare passi
    let fuoriCasa = 0;
    for (let q = 7; q <= 24; q++) fuoriCasa += a[q];
    return v + pos.fuori[posto] * 8 - fuoriCasa * 2;
  }

  let casaChiusa = 0;
  for (let q = 1; q <= 24; q++){
    if (a[q] >= 2){
      v += 2;
      if (q <= 6){ v += 1; casaChiusa++; }
      if (q >= 4 && q <= 8) v += 2;                       // le punte che contano: 4, 5, 6, la 7 e la 8
      if (q >= 3 && q <= 9 && a[q + 1] >= 2) v += 1;      // punte in fila fanno muro
      if (q >= 19) v += 2;                                // un appoggio nella casa dell'altro
      if (a[q] > 4) v -= (a[q] - 4) * 1.5;                // troppe pedine sulla stessa punta
    }
  }
  v += suaBarra * (5 + casaChiusa * 1.5);
  v -= miaBarra * 4;

  // quanto è forte la casa dell'altro (le mie punte 19-24): rientrare è più difficile
  let suaCasa = 0;
  for (let q = 19; q <= 24; q++) if (b[q] >= 2) suaCasa++;
  const costo = (q) => (25 - q) + 6 + suaCasa * 3;

  if (level === 'bravo') v -= rischio(a, b, suaBarra, costo) * 1.1;
  else {
    for (let q = 1; q <= 24; q++){
      if (a[q] !== 1) continue;
      let dietro = suaBarra > 0, vicino = suaBarra > 0 && q <= 6;
      for (let r = 1; r < q; r++) if (b[r]){ dietro = true; if (q - r <= 6) vicino = true; }
      if (dietro) v -= costo(q) * (vicino ? 0.33 : 0.1);
    }
  }
  return v;
}

/** Il costo atteso delle pedine sole: per ognuno dei 36 lanci dell'altro, la pedina più cara che può colpire. */
function rischio(a, b, suaBarra, costo){
  const soli = [];
  for (let q = 1; q <= 24; q++) if (a[q] === 1) soli.push(q);
  if (!soli.length) return 0;
  const sue = [];
  if (suaBarra) sue.push(0);
  for (let r = 1; r <= 24; r++) if (b[r]) sue.push(r);
  const aperta = (q) => q <= 24 && a[q] < 2;
  let tot = 0;
  for (let d1 = 1; d1 <= 6; d1++) for (let d2 = 1; d2 <= 6; d2++){
    let peggio = 0;
    for (const q of soli){
      let colpita = false;
      for (const r of sue){
        // con pedine sulla barra l'altro deve prima rientrare: le altre pedine hanno al più un dado
        if (suaBarra && r !== 0 && d1 !== d2 && suaBarra > 1) continue;
        const dist = q - r;
        if (dist === d1 || dist === d2) colpita = true;
        else if (d1 !== d2){
          if (dist === d1 + d2 && !(suaBarra && r !== 0) && (aperta(r + d1) || aperta(r + d2))) colpita = true;
        } else {
          for (let k = 2; k <= 4 && !colpita; k++){
            if (dist !== k * d1) continue;
            let libero = true;
            for (let j = 1; j < k; j++) if (!aperta(r + j * d1)) libero = false;
            if (libero) colpita = true;
          }
        }
        if (colpita) break;
      }
      if (colpita) peggio = Math.max(peggio, costo(q));
    }
    tot += peggio;
  }
  return tot / 36;
}
