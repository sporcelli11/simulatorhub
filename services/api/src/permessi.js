// Autorizzazione: ogni rotta dichiara UN permesso (prova: test/api/rotte.test.mjs). Chi ha una sessione ha il ruolo
// base «utente»; i ruoli in più sono nella tabella user_roles. Qui, e solo qui, si decide che cosa può fare un ruolo.
//
// L'autenticazione (chi sei: la sessione) è di Better Auth; l'autorizzazione (che cosa puoi fare) è questa tabella.

export const PUBBLICO = 'pubblico';
/** Solo la console di amministrazione: sessione della console aperta con una passkey (services/api/src/admin/). Nessun
 *  ruolo degli account dei giocatori la dà (non è in RUOLI): il router la controlla a parte. */
export const AMMINISTRAZIONE = 'amministrazione';

export const PERMESSI = Object.freeze({
  [PUBBLICO]: 'chiunque, anche senza account',
  'io:leggi': 'leggere i propri dati (profilo, statistiche, esportazione)',
  'io:modifica': 'cambiare il proprio profilo e i propri consensi',
  'io:cancella': 'cancellare il proprio account',
  'segnalazioni:leggi': 'leggere le segnalazioni (moderazione, futura)',
  'ruoli:gestisci': 'dare e togliere ruoli (futura)',
  [AMMINISTRAZIONE]: 'console di amministrazione (passkey; docs/backoffice/)',
});

export const RUOLI = Object.freeze({
  utente: Object.freeze(['io:leggi', 'io:modifica', 'io:cancella']),
  moderatore: Object.freeze(['segnalazioni:leggi']),
  amministratore: Object.freeze(['segnalazioni:leggi', 'ruoli:gestisci']),
});

/** ruoli: quelli in più dell'utente (il ruolo «utente» c'è sempre per chi ha una sessione). */
export function haPermesso(ruoli, permesso){
  if (permesso === PUBBLICO) return true;
  if (permesso === AMMINISTRAZIONE) return false;   // mai da un ruolo dei giocatori
  return ['utente', ...(ruoli || [])].some((r) => RUOLI[r]?.includes(permesso));
}
