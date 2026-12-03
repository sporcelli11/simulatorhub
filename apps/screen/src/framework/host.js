// Framework dei giochi · host: carica un gioco dal suo manifest, gli dà un contesto (ctx) e lo rilascia all'uscita.
// Il gioco è un modulo con `export default { create(ctx) → { dispose?() } }` e disegna dentro ctx.el come vuole: il
// framework non impone schermate. Regole: tutto ciò che il gioco accende passa da ctx.scope; lo stato passa da ctx.life.
import { createScope } from './scope.js';
import { createAudio } from './audio.js';

export function createGameHost({ stage, veil, lifecycle, platform }){
  let current = null;       // { manifest, scope, game }
  const audio = createAudio();
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => audio.unlock(), { passive: true });
  const showVeil = (m, text) => {
    veil.style.setProperty('--veil', m?.color || '#172F4D');
    veil.querySelector('.veil-name').textContent = m?.name || '';
    veil.querySelector('.veil-sub').textContent = text || '';
    veil.classList.add('on');
  };
  const hideVeil = () => veil.classList.remove('on');
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function launch(manifest){
    if (!lifecycle.send('select', manifest.id)) return false;
    showVeil(manifest, 'Si entra…');
    const scope = createScope();
    current = { manifest, scope, game: null };
    stage.hidden = false;
    stage.dataset.game = manifest.id;
    try {
      const [mod] = await Promise.all([manifest.load(), wait(450)]);      // il velo resta almeno il tempo della transizione
      // uscita chiesta durante il caricamento: il gioco non deve nascere
      if (current?.scope !== scope || lifecycle.state !== 'loading') return false;
      const ctx = makeCtx(manifest, scope);
      const game = await mod.default.create(ctx);
      if (current?.scope !== scope || lifecycle.state !== 'loading'){ try { game?.dispose?.(); } catch { /* */ } scope.dispose(); return false; }
      current.game = game;
      lifecycle.send('loaded');
      platform.phase('menu', manifest.id);
      hideVeil();
      return true;
    } catch (e){
      console.error('gioco non caricato', e);
      if (current?.scope !== scope) return false;
      lifecycle.send('fail');
      veil.querySelector('.veil-sub').textContent = 'Il gioco non si è caricato. Torno al centro sportivo…';
      await wait(1800);
      await exit();
      return false;
    }
  }

  async function exit(){
    if (!current || !lifecycle.send('exit')) return false;
    const { manifest, scope, game } = current;
    showVeil(manifest, 'Si torna al centro sportivo');
    await wait(350);
    try { game?.dispose?.(); } catch (e){ console.error(e); }
    scope.dispose();
    stage.replaceChildren();
    stage.hidden = true;
    delete stage.dataset.game;
    current = null;
    lifecycle.send('done');
    platform.phase('menu', null);
    hideVeil();
    return true;
  }

  function makeCtx(manifest, scope){
    const key = `simhub:game:${manifest.id}`;
    const life = {};
    for (const ev of ['setup', 'start', 'pause', 'resume', 'finish', 'menu']) life[ev] = () => lifecycle.send(ev);
    life.exit = () => exit();
    Object.defineProperty(life, 'state', { get: () => lifecycle.state });
    return {
      manifest, el: stage, scope, life,
      /** suoni sintetizzati: audio.tone, audio.noise, audio.tune, audio.muted, audio.setMuted (framework/audio.js) */
      audio,
      /** eventi del controller: 'frame' (seat, frame, t), 'cand' (seat, candidate, t); e 'life' ({state, from, ev}) */
      on(type, fn){ scope.sub(platform.bus.on(type, fn)); },
      /** giocatori collegati: [{ id, ready, healthy }]; focus = chi comanda */
      players: () => platform.players(),
      focus: () => platform.focus(),
      /** testo (≤ 80 caratteri) e vibrazione ai telefoni */
      phone(text, haptic = [], kind = 'hint'){ platform.fb(kind, manifest.id, text, haptic); },
      phase(p){ platform.phase(p, manifest.id); },
      store: {
        get(k, d = null){ try { return JSON.parse(localStorage.getItem(`${key}:${k}`)) ?? d; } catch { return d; } },
        set(k, v){ try { localStorage.setItem(`${key}:${k}`, JSON.stringify(v)); } catch { /* memoria piena o vietata */ } },
      },
    };
  }

  // pausa di piattaforma: in partita, se il telefono che comanda sparisce (schermo spento, rete), il gioco va in pausa.
  // Riprende chi gioca, dal gioco: mai da solo.
  setInterval(() => {
    if (lifecycle.state !== 'playing' || !current || current.manifest.needsController === false) return;
    const f = platform.players().find(p => p.id === platform.focus());
    if (f && !f.healthy) lifecycle.send('pause');
  }, 500);

  return { launch, exit, audio, get current(){ return current?.manifest || null; } };
}
