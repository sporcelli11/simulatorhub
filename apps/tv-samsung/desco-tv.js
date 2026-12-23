// App Desco sulla TV Samsung. Il telefono (app Android) avvia l'app con il servizio Multiscreen e manda sul canale
// «it.desco.tavolo» l'evento «apri» con l'indirizzo del suo piccolo server (http://<telefono>:<porta>/). Da lì l'app
// chiede un'immagine del tavolo dopo l'altra (quadro.jpg aspetta finché ce n'è una nuova). Risponde «pronta» quando
// ha l'indirizzo, così il telefono smette di ripeterlo. Tasto Indietro: esce. Solo ES3/ES5.
(function () {
  var img = document.getElementById('tavolo');
  var attesa = document.getElementById('attesa');
  var sotto = document.getElementById('sotto');
  var base = null, n = 0, ws = null;

  function scrivi(t) { sotto.innerHTML = t; }

  function chiedi() { if (!base) return; n += 1; img.src = base + 'quadro.jpg?n=' + n; }
  img.onload = function () { attesa.style.display = 'none'; img.style.display = 'block'; chiedi(); };
  img.onerror = function () {
    img.style.display = 'none'; attesa.style.display = 'block';
    scrivi('In attesa del telefono…');
    setTimeout(chiedi, 1500);
  };

  function apri(url) {
    if (typeof url !== 'string' || !/^http:\/\/[0-9.]+:[0-9]+\/$/.test(url)) return;
    if (url === base) return;
    base = url; n = 0;
    scrivi('Stiamo aprendo il tavolo…');
    chiedi();
  }

  function collega() {
    try {
      ws = new WebSocket('ws://127.0.0.1:8001/api/v2/channels/it.desco.tavolo?name=' + window.btoa('Desco TV'));
    } catch (e) { setTimeout(collega, 3000); return; }
    ws.onmessage = function (e) {
      var m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m && m.event === 'apri') {
        apri(m.data);
        try { ws.send(JSON.stringify({ method: 'ms.channel.emit', params: { event: 'pronta', to: 'broadcast', data: base || '' } })); } catch (x) { /* */ }
      }
    };
    ws.onclose = function () { setTimeout(collega, 3000); };
  }

  // l'indirizzo può arrivare anche all'avvio, dentro la richiesta di apertura (payload)
  try {
    var richiesta = window.tizen && tizen.application.getCurrentApplication().getRequestedAppControl();
    var dati = richiesta && richiesta.appControl && richiesta.appControl.data;
    for (var i = 0; dati && i < dati.length; i++) if (dati[i].key === 'PAYLOAD' && dati[i].value) apri(String(dati[i].value[0]).replace(/^"|"$/g, ''));
  } catch (e) { /* non è una TV Tizen: si aspetta il canale */ }

  document.addEventListener('keydown', function (e) {
    if (e.keyCode === 10009) { try { tizen.application.getCurrentApplication().exit(); } catch (x) { /* */ } }
  });

  collega();
})();
