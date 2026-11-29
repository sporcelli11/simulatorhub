# Audit del simulatore di tennis · rapporti di riferimento

Sei rapporti scritti il 29/11/2026 in **sola lettura** sul simulatore di tennis NATPF, repository separato
`sporcellifitp/fitp-simulator` (branch `natpf-simulator`, commit `7714fbff`). Tutti i percorsi `file:riga` citati qui
sono **percorsi di quel repository**, non di SimulatorHub.

SimulatorHub non importa codice dal tennis e non lo modifica (decisione D1 di `docs/DECISIONI.md`): questi rapporti
servono come fonte di lezioni, numeri misurati e ricerca sulle API. Le parti sulla fiera (stand, ledwall, app Android,
LAN dell'evento) descrivono quel prodotto e non sono requisiti di SimulatorHub (decisione D7). La sintesi e la tabella
«che cosa vale per SimulatorHub» sono in `docs/MULTISPORT_AUDIT.md`.

| Rapporto | Contenuto |
|---|---|
| `A1_telefono.md` | pagina del telefono: sensori, permessi, frequenza, assi, segno, calibrazione, invio |
| `A2_host_gesti.md` | riconoscimento dei gesti sul computer, intenzione del colpo, mano |
| `A3_trasporto_sessione.md` | trasporto, abbinamento, vita del collegamento, latenza, orologio |
| `A4_motore_test.md` | motore di gioco, test, build, deploy, debito tecnico |
| `A5_evidenze_lezioni.md` | registri delle partite, playtest, lezioni con i numeri |
| `A6_ricerca_regole_api.md` | ricerca esterna: API dei sensori nei browser, iOS, regole dei quattro sport, latenza, filtri (con le fonti) |

Non copiati: lo script di misura dell'audit (dipende dal repository del tennis). Si consultano, non si aggiornano.
