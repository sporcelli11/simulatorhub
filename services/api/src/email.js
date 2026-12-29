// Email in uscita: un'interfaccia sola, due modi di consegnarle.
//   registro   · non parte niente: in sviluppo il testo (con il codice) va nel registro del server, nelle prove in
//                un elenco in memoria (postaInviata). Vietato in staging e produzione (config.js).
//   cloudflare · Cloudflare Email Service, binding EMAIL («send_email» in wrangler.jsonc). Serve Workers Paid per
//                scrivere a chiunque (sul piano gratuito solo agli indirizzi verificati) e l'invio è ancora «beta».
// Un altro fornitore (Brevo, azienda europea) si aggiunge qui con la stessa forma: docs/piattaforma/02-scelte.md.
//
// Le email sono solo di servizio (conferma dell'email, password nuova, nuovo indirizzo, avviso di cambio), mai
// pubblicitarie (G27: niente codici, un link come nelle altre piattaforme). Il link porta a una pagina di Desco
// (#/conferma-email/…, #/nuova-password/…): il gettone sta dopo il «#», quindi non arriva nei registri dei server.

/** Le email «spedite» nel modo registro durante le prove (si svuota a mano). */
export const postaInviata = [];

const escHTML = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Le email nelle due lingue di Desco: quella della pagina da cui la persona ha fatto la richiesta (docs/gaming-hub/inglese.md §6). */
const TESTI = {
  it: {
    ciao: (nome) => (nome ? `Ciao ${nome},` : 'Ciao,'), copia: 'Se il pulsante non si apre, copia questo indirizzo nel browser:',
    cambio: (giorni) => ({ oggetto: 'Desco: conferma il nuovo indirizzo', frase: 'Hai chiesto di usare questo indirizzo per il tuo account Desco. Tocca il pulsante per confermarlo.', pulsante: 'Conferma l’indirizzo',
      sotto: [`Il link vale ${giorni} giorni. Se non l’hai chiesto tu, ignora questa email: senza conferma l’indirizzo non cambierà.`] }),
    conferma: (giorni) => ({ oggetto: 'Desco: conferma la tua email', frase: 'Grazie per esserti registrato su Desco. Tocca il pulsante per confermare la tua email.', pulsante: 'Conferma l’email',
      sotto: [`Il link vale ${giorni} giorni. Finché non confermi, le partite non entrano nelle tue statistiche.`,
        'Se non hai creato tu l’account, non toccare il link e ignora questa email: senza conferma l’account si cancella da solo dopo 7 giorni.'] }),
    password: (minuti) => ({ oggetto: 'Desco: scegli una nuova password', frase: 'Hai chiesto di cambiare la password del tuo account Desco. Tocca il pulsante e scegline una nuova.', pulsante: 'Scegli la password',
      sotto: [`Il link vale ${minuti === 60 ? 'un’ora' : `${minuti} minuti`} e si può usare una volta sola. Quando salverai la nuova password, uscirai da tutti i dispositivi.`,
        'Se non l’hai chiesto tu, ignora questa email: la password non cambierà.'] }),
    cambiata: (email) => ({ oggetto: 'Desco: l\'email del tuo account è cambiata', frasi: [`L’email del tuo account Desco ora è ${email}.`, 'Se sei stato tu, non devi fare niente.',
      'Se non sei stato tu, qualcuno è entrato nel tuo account: scrivi subito all’indirizzo per la privacy che trovi nell’informativa di Desco.'] }),
  },
  en: {
    ciao: (nome) => (nome ? `Hi ${nome},` : 'Hi,'), copia: 'If the button doesn’t open, copy this address into your browser:',
    cambio: (giorni) => ({ oggetto: 'Desco: confirm your new address', frase: 'You asked to use this address for your Desco account. Tap the button to confirm it.', pulsante: 'Confirm the address',
      sotto: [`The link works for ${giorni} days. If you didn’t ask for this, ignore this email: your address won’t change unless it’s confirmed.`] }),
    conferma: (giorni) => ({ oggetto: 'Desco: confirm your email', frase: 'Thanks for signing up to Desco. Tap the button to confirm your email.', pulsante: 'Confirm your email',
      sotto: [`The link works for ${giorni} days. Until you confirm, your games don’t count towards your statistics.`,
        'If you didn’t create this account, don’t tap the link and ignore this email: without confirmation the account is deleted automatically after 7 days.'] }),
    password: (minuti) => ({ oggetto: 'Desco: choose a new password', frase: 'You asked to change the password of your Desco account. Tap the button and choose a new one.', pulsante: 'Choose a password',
      sotto: [`The link works for ${minuti === 60 ? 'one hour' : `${minuti} minutes`} and can only be used once. When you save the new password, you’ll be signed out on all your devices.`,
        'If you didn’t ask for this, ignore this email: your password won’t change.'] }),
    cambiata: (email) => ({ oggetto: 'Desco: the email of your account has changed', frasi: [`The email of your Desco account is now ${email}.`, 'If this was you, there’s nothing to do.',
      'If it wasn’t you, someone has got into your account: write straight away to the privacy address you’ll find in the Desco privacy policy.'] }),
  },
};
const testi = (lingua) => TESTI[lingua] || TESTI.it;
/** La lingua di chi chiede, dall'intestazione che manda la pagina (conto.js): 'en' o, per tutto il resto, 'it'. */
export const linguaDi = (request) => (request?.headers?.get('x-lingua') === 'en' ? 'en' : 'it');

/** Un'email con una frase, un pulsante (il link) e le righe sotto: testo semplice e un HTML senza immagini. */
function conLink({ oggetto, frase, pulsante, sotto }, { url, nome = '', lingua }){
  const t = testi(lingua), saluto = t.ciao(String(nome || '').split(' ')[0]);
  const testo = `${saluto}\n\n${frase}\n\n${pulsante}: ${url}\n\n${sotto.join('\n\n')}\n\nDesco`;
  const html = `<p>${escHTML(saluto)}</p><p>${escHTML(frase)}</p>`
    + `<p><a href="${escHTML(url)}" style="display:inline-block;padding:12px 20px;background:#1f6f4a;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold">${escHTML(pulsante)}</a></p>`
    + `<p style="font-size:13px;color:#555">${escHTML(t.copia)}<br>${escHTML(url)}</p>`
    + sotto.map((x) => `<p>${escHTML(x)}</p>`).join('') + '<p>Desco</p>';
  return { oggetto, testo, html };
}

/** Il gettone di un link per l'email (un JWT di Better Auth): si legge solo il contenuto, senza controllarlo (lo
 *  controlla Better Auth quando lo si usa). → { email, updateTo, requestType, userId } oppure null */
export function leggiGettoneEmail(gettone){
  try {
    const parte = String(gettone || '').split('.')[1];
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(parte.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
  } catch { return null; }
}

/** «Conferma la tua email» (dopo la registrazione o con «Manda di nuovo») e «Conferma il nuovo indirizzo». */
export function emailConferma(url, { cambio = false, nome = '', giorni = 3, lingua = 'it' } = {}){
  return conLink(testi(lingua)[cambio ? 'cambio' : 'conferma'](giorni), { url, nome, lingua });
}

/** «Password dimenticata?»: il link per sceglierne una nuova. */
export function emailNuovaPassword(url, minuti = 60, lingua = 'it'){
  return conLink(testi(lingua).password(minuti), { url, lingua });
}

/** Un indirizzo mostrato a metà: la prima lettera e il dominio (a•••@esempio.it). */
export function mascheraEmail(email){
  const [locale, dominio] = String(email).split('@');
  return `${locale.slice(0, 1)}•••@${dominio || ''}`;
}

/** Avviso al VECCHIO indirizzo dopo il cambio dell'email (nessun link). */
export function emailCambiata(nuova, lingua = 'it'){
  const { oggetto, frasi } = testi(lingua).cambiata(mascheraEmail(nuova));
  return { oggetto, testo: [...frasi, 'Desco'].join('\n\n'), html: [...frasi, 'Desco'].map((x) => `<p>${x}</p>`).join('') };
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
      // solo in sviluppo il testo va nel registro, così chi prova in locale apre il link dal terminale
      log.info('email-nel-registro', { tipo: m.tipo, ...(config.ambiente === 'sviluppo' ? { testo: m.testo } : {}) });
    },
  };
}
