// Pickleball · punteggio. Puro. Semplificazione dichiarata: «rally scoring», cioè ogni scambio vale un punto per chi
// lo vince (nel regolamento classico segna solo chi serve). Si arriva a `target` (11 o 7) con almeno 2 punti di scarto.
// Chi vince lo scambio serve il punto dopo. Si serve da destra con il proprio punteggio pari, da sinistra se dispari.
import { serveSideOf } from './physics.js';

export function createScore({ target = 11, winBy = 2, firstServer = 0, cap = 0 } = {}){
  const st = { points: [0, 0], server: firstServer, over: false, winner: null, log: [] };
  function snapshot(){
    const [a, b] = st.points;
    return {
      points: [a, b], server: st.server, serveFrom: serveSideOf(st.points[st.server]), over: st.over, winner: st.winner, target,
      // a un punto dalla fine: chi (0, 1) oppure null
      gamePoint: st.over ? null : (a >= target - 1 && a - b >= winBy - 1) ? 0 : (b >= target - 1 && b - a >= winBy - 1) ? 1 : null,
    };
  }
  return {
    /** un punto a `winner` (0 chi gioca, 1 avversario) */
    point(winner){
      if (st.over) return snapshot();
      if (winner !== 0 && winner !== 1) throw new RangeError('point: lato 0 o 1');
      st.points[winner]++; st.server = winner;
      st.log.push([...st.points]);
      const [a, b] = st.points, top = Math.max(a, b);
      if ((top >= target && Math.abs(a - b) >= winBy) || (cap > 0 && top >= cap)){ st.over = true; st.winner = a > b ? 0 : 1; }
      return snapshot();
    },
    get state(){ return snapshot(); },
    get log(){ return st.log.map(p => [...p]); },
  };
}
