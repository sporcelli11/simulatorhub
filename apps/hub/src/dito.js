/** Un pulsante che cambia sotto il dito non si preme: se fra quando il dito tocca e quando si alza il tavolo ha ridisegnato
 *  la pagina e lì adesso c'è un'altra mossa (nel Mercante un altro compra e l'elenco scorre), il tocco non vale.
 *  giu(e) al pointerdown, cambiato(e) al click: vero se il tocco va lasciato perdere. */
const MOSSE = '[data-play], [data-act]';
const cosaFa = (el) => el.dataset.play ?? el.dataset.act;
export function creaDito(){
  let premuto = null;
  return {
    giu(e){ const el = e.target.closest?.(MOSSE); premuto = el ? { el, cosa: cosaFa(el) } : null; },
    cambiato(e){
      if (!e.detail) return false;   // tastiera o lettore di schermo: nessun dito
      const el = e.target.closest?.(MOSSE), prima = premuto;
      premuto = null;
      return !!(el && prima?.el === el && prima.cosa !== cosaFa(el));
    },
  };
}
