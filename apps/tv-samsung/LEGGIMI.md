# App Desco per le TV Samsung (piano B per il 2015)

Serve solo se la TV Samsung del 2015 non apre la pagina del telefono come applicazione web (primo tentativo dell'app
Android, DECISIONI G17). Non disegna il tavolo: mostra a schermo intero le immagini che il telefono disegna.

Come funziona: l'app Android, scelta la TV dalla lista, avvia questa app con il servizio Multiscreen della TV
(`ms.application.start`, ID `DescoTavol.Desco`) e manda sul canale `it.desco.tavolo` l'evento `apri` con
l'indirizzo del suo server (`http://<telefono>:<porta>/`) finché l'app risponde `pronta`.

File: `config.xml` (Tizen 2.3, profilo TV), `index.html`, `desco-tv.js` (solo ES5: il motore web è del 2013),
`icon.png`. Prova: `test/hub/tv-vecchia.test.mjs`.

## Installarla sulla TV (una volta, serve un computer)

Samsung lascia installare un'app fuori dal negozio solo in modalità sviluppatore e firmata con un certificato
Samsung legato a quella TV:

1. Sulla TV: «APPS», poi 1 2 3 4 5 sul telecomando, «Developer mode» su On, l'indirizzo del computer, riavvio.
2. Sul computer: Tizen Studio con le estensioni TV e «Samsung Certificate Extension».
3. Device Manager: «Remote Device Manager», indirizzo della TV, collega.
4. Certificate Manager: certificato Samsung (profilo TV) con l'account Samsung; la TV collegata dà il suo DUID.
5. Da riga di comando, nella cartella del repository:
   `tizen package -t wgt -s <profilo> -- apps/tv-samsung` e poi `tizen install -n Desco.wgt -t <nome della TV>`.

Dopo l'installazione l'app compare fra le app della TV. Non serve aprirla: la apre il telefono.

DA VERIFICARE sulla TV dell'utente: che il servizio Multiscreen del 2015 avvii un'app installata con
`ms.application.start` e che l'ultima Tizen Studio installi ancora sulle TV del 2015 (Tizen 2.3).
