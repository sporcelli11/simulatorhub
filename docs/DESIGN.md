# Sistema visivo · «il pavimento del palazzetto»

Concept del 29/11/2026, su richiesta dell'utente («un'idea di design»). Tavole del concept (TV, avviso sul telefono,
telefono pronto, sistema visivo): artifact privato dell'utente `https://claude.ai/artifact/GuyAJdK3VBEtmdWDrgnU3k`.
Applicato al sito il 29/11 (`apps/shared/base.css`, `apps/screen/`, `apps/controller/`). Da confermare con l'utente.

## Idea

Un palazzetto multisport visto dall'alto: un solo pavimento blu, i campi di ogni gioco tracciati sopra con il loro
colore, come nelle palestre dove le linee di sport diversi convivono. L'hub è il pavimento: si sceglie un gioco
«accendendo» il suo campo, con il mouse, le frecce o **inclinando il telefono**; un colpo del telefono vale «Gioca».
Il segno distintivo è **la tua linea**: il movimento del telefono disegnato dal vivo come una linea di gesso, sul
pavimento della TV e sul telefono.

## Colori

| Nome | Valore | Uso |
|---|---|---|
| Pavimento | `#1F3F66` | sfondo di TV e telefono |
| Panchina | `#172F4D` | colonna sinistra della TV, pannelli |
| Linea | `#F2F5F8` | testo principale, linee, pulsante principale |
| Testo secondario | `#C9D6E4` | spiegazioni |
| Testo terziario | `#A9BBD0` | note (≥ 4,5:1 sul pavimento) |
| Tennis tavolo | `#FF7A66` | campo, nome, pulsante del gioco |
| Pickleball | `#F2CC4D` | idem |
| Golf | `#5FD39B` | idem |
| Bowling | `#B8A2FF` | idem |

Quattro tinte della stessa intensità, tutte leggibili sul blu. Testo sopra un colore di campo: `#12263F`.

## Caratteri

- **Big Shoulders** (variabile, OFL): titoli grandi, nomi dei giochi, «Pronto», punteggi. Stretto e sportivo, come la
  segnaletica di un palazzetto. Mai per testi lunghi.
- **Atkinson Hyperlegible Next** (variabile, OFL): tutto il resto. Disegnato per chi vede poco: si legge dal divano, a
  tre metri dalla TV. Lo zero è barrato per distinguerlo dalla O.
- Ospitati nel sito (`@fontsource-variable/…`): nessun collegamento ai server di Google (privacy).

## Regole

- Una cosa memorabile per schermata (il pavimento con i campi; «Pronto» sul telefono); tutto il resto calmo.
- Testi in italiano, frasi brevi, verbi attivi; nessuna etichetta tutta maiuscola; niente frecce nei pulsanti; un
  pulsante dice che cosa succede («Continua e attiva i sensori», «Gioca», «Scarica il file»).
- Sicurezza sempre visibile ma mai bloccante: avviso del laccio e dello spazio (decisione D3).
- Strumenti tecnici (numeri del collegamento, curve, laboratorio) in un pannello a parte, «Strumenti di prova».
- Misure fluide per TV, computer e telefono; contrasti ≥ 4,5:1; pulsanti ≥ 44 px; movimento ridotto se il sistema lo
  chiede.
- Ogni gioco eredita il pavimento e il suo colore; la sua scena 3D può avere un'identità propria, ma l'hub, gli avvisi e
  il telefono restano in questo sistema.
