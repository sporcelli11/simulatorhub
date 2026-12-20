// Per tools/e2e/admin-console.mjs: apre il foglio vero di «Com'è andata?» nella pagina del sito.
import { chiediOpinione } from '../../../apps/hub/src/opinione.js';
window.__chiedi = chiediOpinione;
