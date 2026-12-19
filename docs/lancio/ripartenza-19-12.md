# Punto di ripartenza del 19/12/2026 sera (fine del lavoro dell'agente «ripresa-17-12»)

L'agente «ripresa-17-12» ha lavorato dal 17 al 19/12 su un altro account Claude e si è fermato perché i crediti sono
finiti, mentre salvava questo punto. L'ha chiuso l'agente «ripresa-19-12». Chi continua parte da qui, poi legge la
bacheca (`npm run agenti:leggi`) e `docs/lancio/cosa-manca.md`, che resta l'elenco unico di che cosa manca.

## 1. Dov'è il lavoro

- **Codice**: tutto pubblicato. Ramo che pubblica `claude/vibrant-cerf-nvguw5` = `main` = `698a28d` (diario passo 137).
  Il ramo dell'agente, `claude/zealous-cannon-z8icw1`, non ha commit fuori dal ramo pubblicato: si può ignorare.
- **Sito**: desco.games, con gli account accesi, il banner «Cookie e statistiche» (telefono e computer, non sulla TV),
  Web Analytics bloccato dalla CSP, registro con l'IP spento, ospiti mai tracciati (G28).
- **Documenti del lancio**: `docs/campagna/social/lancio-20-12.md` (strategia, calendario, primo post, §E le
  approvazioni di Sergio, §F che cosa non è verificato), `docs/campagna/social/facebook-valutazione.md`,
  `docs/DECISIONI.md` G25-G28, `docs/piattaforma/12-fornitori-e-spegnimento.md`, `docs/legale/punti-per-il-legale.md`.
- **Pagine private dell'altro account** («Lancio di Desco del 20 dicembre», «Burraco corretto», «L'account nuovo»,
  «Campagna di lancio: si rifà…», «V4 rifatto»): da questo account non si aprono. Il loro contenuto di testo è nei
  documenti qui sopra.
- **Materiali della campagna** (immagini, video, voci, musiche): non entrano nel repository, che è pubblico. Le 97
  generazioni di Higgsfield dal 17 al 19/12 (193 MB) sono copiate nei file privati del progetto, cartella
  `campagna/archivio-17-19-12/` (`index.html` per guardarle, `INDICE.md` con data, modello e prompt).
  **Non ci sono i montaggi finiti** (film 1 v8 «Ne manca una», film 3 con le voci, animazioni, caroselli, storie): li
  faceva l'agente nel suo computer, che non esiste più. Se Sergio non li ha scaricati dalla chat dell'altro account, si
  rifanno con `tools/campagna/` (`film/`, `movimento/`, `schermo.py`) partendo dalle scene archiviate, a 0 crediti.
  I materiali fino al 16/12 sono in `campagna/asset/` degli stessi file privati.
- **Higgsfield**: saldo 4.566,83 crediti il 19/12 sera. Nessuna spesa senza il via di Sergio. I 4 scarti che l'agente
  voleva far cancellare sono segnati nell'indice e **non sono stati cancellati**.

## 2. Che cosa deve fare Sergio (in ordine, uno alla volta)

1. Provare desco.games sulla TV vera, su due telefoni e su un iPhone: registrazione, tavolo «Con gli amici», TV
   collegata con il codice, ospite dal QR, una mano. Senza questa prova il primo post non dice come si collega la TV.
2. Rileggere i testi del primo post (`lancio-20-12.md` §C e §E) e decidere giorno e ora della pubblicazione.
3. Spegnere Web Analytics nel pannello di Cloudflare (Web Analytics › desco.games › Manage site › Disable).

Poi, senza fretta: dire solo sì o no sulla chiave delle cancellazioni salvata (senza scriverla) e se accendere i backup
(`BACKUP_ATTIVO`, oggi nessuna copia); far rileggere a un legale il testo del banner e il punto 16 di
`punti-per-il-legale.md`; scaricare i montaggi finiti dalla chat dell'altro account, se ci sono; decidere su Facebook
(proposta: pagina dopo la lettura dei numeri del 28/12, se la TV vera si collega); dare il giudizio sui video che
aspettano (annunci «mazzo» e «natale-tombola», «Le tue carte»).

## 3. Che cosa resta agli agenti

- Campagna: carosello di martedì 22/12 con le foto H1, H2, H3, H5 già pagate (94 crediti); calendario dal 21/12 al 2/1
  dopo il sì di Sergio; segnare come superati `docs/organizzazione/consegne/social/piano-editoriale.md` e
  `testi-primi-post.md` quando Sergio approva `lancio-20-12.md`.
- Prodotto: `cosa-manca.md` 2.8 (documenti della piattaforma che parlano ancora dei codici al posto della password);
  problema aperto sul piano di Cloudflare e chi gioca da solo che passa dal server (bacheca `20261217-1120`).
- Statistiche: richiesta aperta per l'agente del backoffice (`20261219-2106`, gli ospiti non si contano come persone).
- Appunti di Sergio dell'11/12 (Cucù, Scopa, Leghe, uscita dal tavolo, traguardi): ancora da fare.

## 4. Che cosa non è verificato

Il percorso con gli account su dispositivi veri; Desco dentro il browser di Instagram e TikTok; il banner su iPhone e
sulla TV vera; il testo del banner letto da un legale; dove Cloudflare tiene i contatori di Analytics Engine; il
ricevitore Chromecast (non pubblicato); reti diverse. Il film 1 v8 nessun agente di questo account l'ha visto.
