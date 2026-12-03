// Gioco di prova del framework (solo con ?gioco=prova): il gioco più piccolo possibile che attraversa tutto il ciclo di
// vita (titolo → partita → pausa → risultato → uscita) e usa lo scope per ogni risorsa. Serve alle prove nel browser:
// se questo funziona, hub, velo, ciclo di vita e rilascio delle risorse funzionano per qualunque gioco.
export default {
  async create(ctx){
    const el = ctx.el, s = ctx.scope;
    let swings = 0;
    const view = () => {
      const st = ctx.life.state;
      el.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-content:center;gap:16px;text-align:center;background:#243447;color:#FBFAF5;font-family:var(--text)">
        <h1 style="font:850 clamp(48px,8vw,120px)/.9 var(--display);margin:0">Prova</h1>
        <p id="prova-state" style="font-size:24px;margin:0">${st} · colpi ${swings}</p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
          ${st === 'title' || st === 'results' ? '<button class="btn" data-a="start">Gioca</button>' : ''}
          ${st === 'playing' ? '<button class="btn" data-a="finish">Fine partita</button><button class="btn secondary" data-a="pause">Pausa</button>' : ''}
          ${st === 'paused' ? '<button class="btn" data-a="resume">Riprendi</button>' : ''}
          <button class="btn secondary" data-a="exit">Torna al centro sportivo</button>
        </div></div>`;
    };
    s.listen(el, 'click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) ctx.life[a](); });
    ctx.on('life', view);
    ctx.on('cand', (id, c) => { if (c.phase === 'peak' && ctx.life.state === 'playing'){ swings++; ctx.phone(`Colpo ${swings}`, [30]); view(); } });
    s.interval(() => { window.__provaTicks = (window.__provaTicks || 0) + 1; }, 100);
    view();
    return { dispose(){ window.__provaDisposed = true; } };
  },
};
