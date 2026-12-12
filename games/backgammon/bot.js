// Backgammon · il computer al tavolo. Usa solo la vista del suo posto (nel backgammon niente è privato; i dadi futuri
// non sono nella vista e il computer non li conosce).
// Come gioca: prova tutti i modi di giocare per intero i dadi rimasti (rules.sequenze: tutte le combinazioni, già
// con l'obbligo dei dadi), dà un voto alla posizione finale di ognuno e gioca la PRIMA mossa della sequenza migliore;
// alla mossa dopo rifà il conto con i dadi rimasti.
// - facile: spesso a caso tra le mosse valide, ogni tanto la mossa del voto semplice;
// - normale: voto semplice (corsa dei pip, punte fatte, casa, pedine avversarie sulla barra, pedine sole esposte);
// - bravo: lo stesso voto, ma il rischio di ogni pedina sola è contato davvero: quanti dei 36 lanci dell'altro la
//   colpiscono (diretti, somme con la punta di mezzo aperta, doppi), per quanto costa perderla.
import { sequenze, propria, pip } from './rules.js';

const stessa = (a, b) => a.type === b.type && a.da === b.da && a.dado === b.dado;

export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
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
