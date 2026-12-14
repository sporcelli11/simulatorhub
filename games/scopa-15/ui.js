// Scopa a 15 · interfaccia: è quella della Scopa (games/scopa/ui.js, creaScopaUI), che disegna la vista e propone le
// mosse valide senza applicare regole. Le prese a 15 arrivano dal tavolo fra le mosse valide come le altre; le scene
// (scopa, settebello, re bello, napola) sono le stesse. Le regole di disposizione sono in style.css.
import { creaScopaUI } from '../scopa/ui.js';

export default creaScopaUI({ id: 'scopa-15' });
