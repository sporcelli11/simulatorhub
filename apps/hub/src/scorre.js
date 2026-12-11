// Desco · le parti del tavolo che scorrono lo dicono. Un gioco mette data-scorre su un riquadro che può scorrere in
// verticale (i giochi calati della Scala 40 sul telefono): qui, dopo ogni disegno e a ogni scorrimento, il riquadro
// riceve .scorre-giu quando sotto c'è altro da vedere e .scorre-su quando ce n'è sopra. Lo stile del gioco ci disegna
// la sfumatura e la freccia. Nessuna regola di gioco, nessuna misura imposta: solo due classi.
const visti = typeof WeakSet === 'function' ? new WeakSet() : null;
function segna(el){
  const resto = el.scrollHeight - el.clientHeight;
  el.classList.toggle('scorre-giu', resto > 4 && el.scrollTop < resto - 4);
  el.classList.toggle('scorre-su', resto > 4 && el.scrollTop > 4);
}
const osserva = typeof ResizeObserver === 'function' ? new ResizeObserver((voci) => { for (const x of voci) segna(x.target); }) : null;

export function segnaScorre(radice = document){
  for (const el of radice.querySelectorAll('[data-scorre]')){
    segna(el);
    if (visti && !visti.has(el)){
      visti.add(el);
      el.addEventListener('scroll', () => segna(el), { passive: true });
      osserva?.observe(el);
    }
  }
}
