# Backoffice · fase 4: account dei giocatori

Stato: fatta il 20/12/2026 (ramo `claude/project-thread-9crsjx`). Prove: `test/db/backoffice.db-test.mjs` («account: …»),
`tools/e2e/admin-console.mjs` (passo «account»). Non verificato sul sito vero finché non si fa la migrazione 0011.

## Che cosa fa

Sezione **Account** della console (`apps/admin/src/sezioni.js`, `services/api/src/admin/utenti.js`):

| Operazione | Rotta | Conferma |
|---|---|---|
| Elenco, ricerca (nome e cognome, email, nome al tavolo, codice), filtri (nuovi, email da confermare, sospesi), pagine da 50 | `GET /api/admin/utenti` | - |
| Totali per età, sesso, nazionalità e città, senza nomi | `GET /api/admin/anagrafiche` | - |
| Elenco in CSV | `GET /api/admin/utenti?formato=csv` | - (nel registro) |
| Scheda | `GET /api/admin/utenti/:id` | - (nel registro: `utente.visto`) |
| Scarica i dati (lo stesso file di «Scarica i miei dati») | `GET /api/admin/utenti/:id/dati` | passkey recente |
| Sospendi (con il motivo) / Riattiva | `POST …/sospendi`, `POST …/riattiva` | finestra di conferma |
| Fai uscire da tutti i dispositivi | `POST …/esci` | finestra di conferma |
| Cancella (come «Cancella il mio account») | `DELETE /api/admin/utenti/:id` | email scritta per intero + passkey recente |

- **Sospensione** (migrazione `0011_sospensioni`: `users.suspended_at`, `users.suspended_reason`): le sessioni si
  cancellano subito; una sessione nuova (password, Google, Apple) si cancella appena nasce (`auth.js`, aggancio
  `session.create.after`, dopo la transazione di Better Auth). Con la password giusta l'accesso risponde
  `account-sospeso` («Questo account è sospeso. Per sapere perché scrivi a privacy@desco.games.»); con la password
  sbagliata risponde come sempre, così chi prova un'email altrui non scopre che è sospesa. Il motivo lo vede solo
  l'amministratore. Prima della migrazione le domande usano `to_jsonb(u) ->> 'suspended_at'` e tutto funziona come prima.
- **Cancellazione**: la stessa funzione del giocatore (`cancellaUtente` in `services/api/src/rotte-io.js`): cascata nel
  database, partite con il posto anonimo, riga nel registro delle cancellazioni. Nel registro della console resta
  l'impronta del registro delle cancellazioni, non il codice dell'account. Le voci di prima (scheda vista, sospensione)
  restano con il codice, che dopo la cancellazione non porta più a nessuno.
- **Anonimizzare** senza cancellare non c'è come operazione a sé: la cancellazione lascia già le partite senza nome, e un
  account «anonimo» che resta vivo non serve a niente.

## Dati mostrati (minimo necessario)

Email, **nome, cognome e data di nascita** (Sergio, 31/12/2026: «perché non vedo le anagrafiche dei miei utenti»), quali dati
mancano, nome al tavolo, data di registrazione, email confermata, modi di entrare, dispositivi collegati, punti esperienza e Descoin, ruoli, consensi, numeri per gioco, ultime 20 partite, ultimi
20 eventi di sicurezza. **Sesso, nazionalità e città** si vedono solo come totali («Chi sono, senza nomi»): il
riassunto dell'informativa (`TESTI_ACCOUNT` in `apps/hub/src/conto.js`) dice che servono solo per statistiche senza nomi, e
mostrarli accanto a un nome chiederebbe di cambiarlo. Persona per persona stanno solo nel file dei dati,
che si scarica con la passkey e finisce nel registro. Mai impronte di password o token. Mai l'email nel registro della console.

## Ospiti

Non ci sono: gli ospiti non si tracciano (G28). La sezione lo dice in alto.
