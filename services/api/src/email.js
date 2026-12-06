// Email in uscita: un'interfaccia sola, due modi di consegnarle.
//   registro   · non parte niente: in sviluppo il testo (con il codice) va nel registro del server, nelle prove in
//                un elenco in memoria (postaInviata). Vietato in staging e produzione (config.js).
//   cloudflare · Cloudflare Email Service, binding EMAIL («send_email» in wrangler.jsonc). Serve Workers Paid per
//                scrivere a chiunque (sul piano gratuito solo agli indirizzi verificati) e l'invio è ancora «beta».
// Un altro fornitore (Brevo, azienda europea) si aggiunge qui con la stessa forma: docs/piattaforma/02-scelte.md.
//
// Le email sono solo di servizio (codici di accesso, verifica, nuova password, cambio dell'email), mai pubblicitarie.
// Il codice non sta nell'oggetto: le notifiche del telefono si leggono anche a schermo bloccato.

/** Le email «spedite» nel modo registro durante le prove (si svuota a mano). */
export const postaInviata = [];

const MINUTI_CODICE = 10;
const NON_DARLO = 'Non dare questo codice a nessuno.';
const SE_NON_TU = 'Se non l\'hai chiesto tu, ignora questa email: senza il codice nessuno può entrare.';
const TESTI = {
  'sign-in': { oggetto: 'Tavolata: il codice per entrare', frase: 'Ecco il codice per entrare in Tavolata', avviso: `${NON_DARLO} ${SE_NON_TU}` },
  // l'account non confermato si cancella dopo un giorno (services/db/src/pulizia.js, ogni giorno)
  'email-verification': { oggetto: 'Tavolata: conferma la tua email', frase: 'Ecco il codice per confermare la tua email su Tavolata',
    avviso: `${NON_DARLO} Se non hai chiesto tu un account, ignora questa email: senza codice l'account si cancella da solo dopo un giorno.` },
  'forget-password': { oggetto: 'Tavolata: il codice per la nuova password', frase: 'Ecco il codice per scegliere una nuova password su Tavolata', avviso: `${NON_DARLO} ${SE_NON_TU}` },
  'change-email': { oggetto: 'Tavolata: conferma il nuovo indirizzo', frase: 'Ecco il codice per usare questo indirizzo nel tuo account Tavolata',
    avviso: `${NON_DARLO} Se non l'hai chiesto tu, ignora questa email: senza il codice l'indirizzo non cambia.` },
};

/** Un indirizzo mostrato a metà: la prima lettera e il dominio (a•••@esempio.it). */
export function mascheraEmail(email){
  const [locale, dominio] = String(email).split('@');
  return `${locale.slice(0, 1)}•••@${dominio || ''}`;
}

/** Avviso al VECCHIO indirizzo dopo il cambio dell'email (nessun codice, nessun collegamento). */
export function emailCambiata(nuova){
  const frase = `L'email del tuo account Tavolata adesso è ${mascheraEmail(nuova)}.`;
  const seNonTu = 'Se non sei stato tu, qualcuno è entrato nel tuo account: entra con il nome utente e la password (o con Google o Apple, se li avevi collegati), rimetti la tua email dal profilo e cambia la password. Se non riesci, scrivi al contatto indicato nell\'informativa di Tavolata.';
  return {
    oggetto: 'Tavolata: l\'email del tuo account è cambiata',
    testo: `${frase}\n\nSe sei stato tu, non devi fare niente.\n\n${seNonTu}\n\nTavolata`,
    html: `<p>${frase}</p><p>Se sei stato tu, non devi fare niente.</p><p>${seNonTu}</p><p>Tavolata</p>`,
  };
}

/** Testo dell'email con il codice di 6 cifre (solo testo e un HTML semplicissimo, senza immagini né collegamenti). */
export function emailCodice(tipo, codice){
  const t = TESTI[tipo] || TESTI['sign-in'];
  const testo = `${t.frase}:\n\n${codice}\n\nScade tra ${MINUTI_CODICE} minuti. ${t.avviso}\n\nTavolata`;
  const html = `<p>${t.frase}:</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">${codice}</p><p>Scade tra ${MINUTI_CODICE} minuti. ${t.avviso}</p><p>Tavolata</p>`;
  return { oggetto: t.oggetto, testo, html };
}

/**
 * @param {{ config: object, env: object, log: object }} c
 * @returns {{ invia: (m: { a: string, oggetto: string, testo: string, html?: string, tipo: string }) => Promise<void> }}
 */
export function creaPostino({ config, env, log }){
  const { fornitore, mittente } = config.email;
  if (fornitore === 'cloudflare'){
    return {
      async invia(m){
        try {
          await env.EMAIL.send({ to: m.a, from: { email: mittente.email, name: mittente.nome }, subject: m.oggetto, text: m.testo, html: m.html });
          log.info('email-inviata', { tipo: m.tipo });
        } catch (e){
          // il codice dell'errore (E_RATE_LIMIT_EXCEEDED, E_SENDER_NOT_VERIFIED…) basta: mai l'indirizzo
          log.errore('email-non-inviata', { tipo: m.tipo, codice: e?.code || e?.name || 'sconosciuto' });
          throw e;
        }
      },
    };
  }
  return {
    async invia(m){
      postaInviata.push({ ...m, quando: Date.now() });
      if (postaInviata.length > 200) postaInviata.shift();
      // solo in sviluppo il testo va nel registro, così chi prova in locale legge il codice nel terminale
      log.info('email-nel-registro', { tipo: m.tipo, ...(config.ambiente === 'sviluppo' ? { testo: m.testo } : {}) });
    },
  };
}
