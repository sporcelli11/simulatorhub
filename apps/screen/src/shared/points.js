// Nucleo dei giochi · punteggio a punti (MS-P3-01), comune agli sport di racchetta: si vince il game a `target` punti
// con almeno `winBy` di scarto, la partita al meglio di `games`; il servizio cambia ogni `serveEvery` punti (ai vantaggi
// ogni `deuceServeEvery`). Copre il tennis tavolo (11, 2 di scarto, servizio ogni 2 e ai vantaggi ogni 1) e il rally
// scoring del pickleball; il side-out del pickleball e il bowling hanno regole proprie nel loro gioco. Puro.

export function createPointsMatch({ players = ['p1', 'cpu'], target = 11, winBy = 2, games = 1, serveEvery = 2, deuceServeEvery = 1, firstServer = 0 } = {}){
  if (players.length !== 2) throw new RangeError('createPointsMatch: due lati');
  const st = { points: [0, 0], games: [0, 0], server: firstServer, served: 0, gameFirstServer: firstServer, over: false, winner: null, log: [] };
  const need = Math.floor(games/2) + 1;
  const inDeuce = () => st.points[0] >= target - 1 && st.points[1] >= target - 1;
  function point(side){
    if (st.over) return snapshot();
    if (side !== 0 && side !== 1) throw new RangeError('point: lato 0 o 1');
    st.points[side]++;
    st.log.push({ side, points: [...st.points] });
    const [a, b] = st.points;
    if ((a >= target || b >= target) && Math.abs(a - b) >= winBy){
      const w = a > b ? 0 : 1;
      st.games[w]++;
      if (st.games[w] >= need){ st.over = true; st.winner = w; }
      else {
        st.points = [0, 0];
        st.gameFirstServer = 1 - st.gameFirstServer;   // a ogni game serve per primo l'altro
        st.server = st.gameFirstServer; st.served = 0;
      }
      return snapshot();
    }
    st.served++;
    const every = inDeuce() ? deuceServeEvery : serveEvery;
    if (st.served >= every){ st.server = 1 - st.server; st.served = 0; }
    return snapshot();
  }
  function snapshot(){
    return { points: [...st.points], games: [...st.games], server: players[st.server], serverSide: st.server,
      over: st.over, winner: st.winner == null ? null : players[st.winner], deuce: inDeuce() && !st.over };
  }
  return { point, get state(){ return snapshot(); }, get log(){ return st.log.map(x => ({ ...x, points: [...x.points] })); } };
}
