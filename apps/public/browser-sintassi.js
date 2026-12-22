/* La sintassi che il build lascia nel resto di Desco (vite.config.js: target es2022 e chrome76): async e await, i
   generatori async, «...» negli oggetti, catch senza variabile (Chromium 66). ?. ?? ||= &&= li riscrive il build dal
   22/12/2026, per le TV del 2021 (Chromium 76 e 79). Un browser che non la capisce non fa girare questo file, e
   browser-vecchio.js lo vede (descoSintassi assente). File a parte, caricato prima di browser-vecchio.js: la
   Content-Security-Policy (apps/public/_headers) vieta eval e new Function, che prima servivano a questa prova. */
(function (w) { var g = async function* () { yield 1; }; var a = { ...{ b: 1 } }; try { throw 0; } catch { a.c = 1; } w.descoSintassi = !!g && a.b === 1 && a.c === 1; })(window);
