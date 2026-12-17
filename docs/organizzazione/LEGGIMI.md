# Organizzazione di Desco · come lavoriamo verso il lancio

Voluta da Sergio il 17/12/2026: cinque dipartimenti specializzati, una sola base di conoscenza, un coordinamento
centrale. Obiettivo comune: **lanciare Desco nei prossimi giorni** (sito, senza app negli store: `docs/DECISIONI.md`
G24; piano in `docs/lancio/piano-di-lancio.md`). Questa cartella non sostituisce niente di quello che c'è: lo ordina.

## Chi c'è

| Sigla | Dipartimento | Responsabile | Scheda |
|---|---|---|---|
| COORD | Coordinamento centrale | Coordinatore di programma (l'agente della sessione principale) | questo file |
| VIS | Visual e creatività | Direttore creativo | [`dipartimenti/visual.md`](dipartimenti/visual.md) |
| MKT | Marketing e crescita | Responsabile marketing | [`dipartimenti/marketing.md`](dipartimenti/marketing.md) |
| SOC | Social e comunicazione digitale | Responsabile dei canali | [`dipartimenti/social.md`](dipartimenti/social.md) |
| LEG | Legale e conformità | Responsabile della conformità | [`dipartimenti/legale.md`](dipartimenti/legale.md) |
| PRD | Prodotto, ingegneria e IT | Responsabile di prodotto | [`dipartimenti/prodotto.md`](dipartimenti/prodotto.md) |

Ogni dipartimento è un sottoagente di Claude Code (`.claude/agents/desco-<nome>.md`) con i suoi specialisti. Il
coordinatore assegna, controlla e unisce; i dipartimenti lavorano in parallelo, ognuno nei suoi file.

## Una sola base di conoscenza

Indice per argomento in [`conoscenza.md`](conoscenza.md): per ogni argomento **un solo documento fa fede**. Chi trova
due documenti che si contraddicono lo scrive in bacheca come `problema` e il coordinatore decide quale resta.
- **Versioni e storia**: Git. Ogni modifica è un commit; niente copie «v2» dei file.
- **Decisioni**: `docs/DECISIONI.md` (quelle di Sergio, con la sigla G) e i messaggi `decisione` della bacheca.
- **Aree**: ogni dipartimento scrive nei suoi file (colonna «Chi aggiorna» dell'indice) e legge tutto il resto.
- **Limiti di accesso**: nel repository non entrano segreti, dati personali, dati grezzi delle ricerche con nomi di
  altre persone, né il materiale generato che non è stato approvato. I dati del titolare del trattamento li dà Sergio
  e stanno solo nei testi legali pubblicati.

## Come ci si coordina

Il sistema è quello che c'è già, la **bacheca** (`docs/agenti/`, regole in `docs/agenti/LEGGIMI.md`): richieste,
decisioni, problemi, completamenti. In più, ogni dipartimento tiene **il suo elenco di attività** in
`attivita/<nome>.json`, da cui nasce il cruscotto (`npm run org:cruscotto`; `npm run org:controlla` fallisce se un
dato non torna). L'ordine dei lavori è in [`roadmap-lancio.md`](roadmap-lancio.md).

Un'attività ha: `id` (sigla e numero, es. `LEG-3`), `titolo`, `fase` (`lancio` = senza questa non si lancia · `dopo` =
subito dopo il lancio · `futuro`), `priorita` (`alta`, `media`, `bassa`), `stato` (`da-fare`, `in-corso`, `bloccata`,
`attesa-approvazione`, `fatta`), `scadenza` (AAAA-MM-GG), `chi` (il ruolo), `dipende` (id di altre attività),
`risultato` (percorso o link di ciò che è stato prodotto), `nota` (una riga: che cosa manca o chi deve approvare).
Lo stato dice il vero: «fatta» solo se il risultato esiste e chi doveva controllarlo l'ha controllato.

## Chi approva che cosa

| Che cosa | Chi lo prepara | Chi deve dire sì prima che esca |
|---|---|---|
| Frasi che promettono qualcosa (pubblicità, sito, post) | MKT, SOC, VIS | LEG (regole dei testi, minori, premi), poi Sergio |
| Immagini e video della campagna | VIS | controllo qualità di VIS, LEG per diritti e musica, poi Sergio |
| Calendario dei post e inserzioni a pagamento | SOC | MKT (messaggio), LEG, poi Sergio |
| Testi legali (privacy, cookie, condizioni) | LEG | un legale vero per ciò che LEG segna «serve un parere», poi Sergio |
| Modifiche al sito e all'app | PRD | prove verdi; LEG se toccano dati o testi legali; VIS se cambiano l'aspetto |
| Tracciamento, statistiche, cookie | PRD | LEG prima di accendere qualsiasi cosa |
| Tutto ciò che muove denaro vero o costa crediti | chi lo propone | Sergio, sempre, con la cifra scritta |

Una decisione che tocca un altro dipartimento passa da una `richiesta` in bacheca a quel dipartimento. Se due
dipartimenti non sono d'accordo decide il coordinatore; se riguarda il prodotto o una spesa, decide Sergio.

## Regole per i sottoagenti

1. Prima di lavorare: `CLAUDE.md`, questo file, `conoscenza.md` e i documenti della propria area.
2. Si scrive solo nei propri file (`dipartimenti/<nome>.md`, `attivita/<nome>.json`, `consegne/<nome>/`). Per cambiare
   altro si chiede al coordinatore.
3. Non si fa commit né push: unisce il coordinatore. Non si genera niente su Higgsfield e non si spende niente.
4. Niente nomi, email o indirizzi di Sergio verso servizi esterni. L'indirizzo provvisorio del sito non si usa nei
   materiali pubblici.
5. Ciò che non è verificato si scrive come non verificato. Le fonti si citano con il link e la data di lettura.
6. Valgono tutte le regole di prodotto di `CLAUDE.md` (mai «soldi», «scommessa», «vincita»; mai «gratis per sempre»,
   «senza pubblicità»; testi con la skill `scrittura-desco`).
