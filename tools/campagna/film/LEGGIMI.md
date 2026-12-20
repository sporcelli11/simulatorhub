# Strumenti dei film della campagna (film 1 e film 3)

Gli strumenti usati per montare i film con le partite vere di Desco dentro gli schermi verdi delle scene generate. I
video, le musiche e le voci non stanno nel repository (sono materiali generati): qui ci sono solo i programmi.

| File | A che cosa serve |
|---|---|
| `cattura.mjs` | Registra una partita vera dall'inizio (TV e telefoni) con lo screencast di Chromium. Esempio: `GIOCO=tombola SEME=103 NOMI="Nonno,Chiara,Zia,Luca" DITO=nessuno FILMA=tv,tel1 MOSSE=6 PASSO=2600 node tools/campagna/film/cattura.mjs <cartella>` |
| (tocchi giusti) | `PUNTI='Nonno:204,364;Marta:110,440' DUE=Marta`: nella mossa di quel giocatore si sceglie la presa con la carta in tavola sotto il punto che il dito della scena tocca (da `tocchi.py`, pixel CSS 400×860), e si fa in due tocchi come in Desco (la carta si alza, poi si tocca la carta da prendere). `DUE` mette «Due tocchi» su quel telefono, per le prese uniche. Il tocco vero cade nel log come `tocca`: da lì si calcola `--inizio`. I telefoni si inseriscono con `schermo3.py` (prospettiva dei quattro angoli), non con `piccolo.py`. |
| `cerca-tombola.mjs` | Cerca il numero di partenza (SEME) in cui il primo ambo lo fa il giocatore voluto. |
| `fotogrammi24.py` | Fotogrammi dello screencast → video a 24 fotogrammi al secondo: `python3 fotogrammi24.py <cartella> <schermo> <out.mp4>` |
| `schermo3.py` | Inserisce la registrazione nello schermo verde di una TV o di un telefono grande (angoli trovati con le rette dei lati): `--clip --schermo --inizio --zona x,y,l,a [--luce 0.9] --out` |
| `piccolo.py` | Lo stesso per i telefoni piccoli tenuti in mano, con le dita davanti allo schermo (`--sfoca`, `--luce`, `--soglia`, `--allarga`). |
| `tempi.py` | Da che secondo della registrazione far partire lo schermo perché un evento cada nel punto giusto della scena. |
| `tocchi.py` | Dove e quando il dito tocca lo schermo verde, per far coincidere il tocco con la mossa vera. |
| `trascrivi.py` | Trascrive l'audio (faster-whisper) per controllare che le voci dicano le parole giuste. |
| `monta-film3.sh` | Montaggio del film 3 «Il tabellone»: dissolvenze, avvicinamento tra la scena 2 e la 3, cinque battute, musica che si abbassa sotto le voci, -16 LUFS. `FILM3=<cartella> tools/campagna/film/monta-film3.sh` |

Regole della campagna: `docs/campagna/LEGGIMI.md` e `docs/campagna/direzione-creativa.md` (solo schermate vere negli
schermi, un telefono per persona, niente scritte sovrapposte, mai «soldi», «scommessa», «vincita»). Ogni film si
controlla fotogramma per fotogramma (niente verde rimasto) e con la trascrizione prima di mandarlo a Sergio.
