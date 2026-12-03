// Framework dei giochi · ciclo di vita unico di piattaforma (docs/PRODOTTO.md §4). Puro e provato.
// L'hub e ogni gioco passano da qui: nessun gioco può partire mentre un altro è aperto, e si torna all'hub solo dopo
// che il gioco ha rilasciato tutto (stato «exiting»).
export const LIFE_STATES = Object.freeze(['hub', 'loading', 'title', 'setup', 'playing', 'paused', 'results', 'exiting', 'error']);
const T = {
  select:  { hub: 'loading' },
  loaded:  { loading: 'title' },
  fail:    { loading: 'error', title: 'error', setup: 'error', playing: 'error', paused: 'error', results: 'error' },
  setup:   { title: 'setup' },
  start:   { title: 'playing', setup: 'playing', results: 'playing' },
  pause:   { playing: 'paused' },
  resume:  { paused: 'playing' },
  finish:  { playing: 'results' },
  menu:    { setup: 'title', paused: 'title', results: 'title' },
  exit:    { loading: 'exiting', title: 'exiting', setup: 'exiting', playing: 'exiting', paused: 'exiting', results: 'exiting', error: 'exiting' },
  done:    { exiting: 'hub' },
};
export const LIFE_EVENTS = Object.freeze(Object.keys(T));

export function createLifecycle({ onChange = () => {} } = {}){
  let state = 'hub', game = null;
  const history = [];
  return {
    get state(){ return state; },
    get game(){ return game; },
    get history(){ return history.map(h => ({ ...h })); },
    can: ev => !!T[ev]?.[state],
    /** true se la transizione è avvenuta. `id` serve solo a select. */
    send(ev, id = null){
      const to = T[ev]?.[state];
      if (!to) { history.push({ ev, from: state, ok: false }); return false; }
      const from = state;
      if (ev === 'select') game = id;
      state = to;
      if (to === 'hub') game = null;
      history.push({ ev, from, to, ok: true });
      if (history.length > 100) history.shift();
      try { onChange({ state, from, ev, game }); } catch { /* chi ascolta non rompe il ciclo */ }
      return true;
    },
  };
}
