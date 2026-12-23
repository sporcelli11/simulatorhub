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
/** Un'email con una frase, un pulsante (il link) e le righe sotto: testo semplice e un HTML senza immagini. */
function conLink({ oggetto, saluto, frase, pulsante, url, sotto }){
  const testo = `${saluto}\n\n${frase}\n\n${pulsante}: ${url}\n\n${sotto.join('\n\n')}\n\nDesco`;
  const html = `<p>${escHTML(saluto)}</p><p>${escHTML(frase)}</p>`
    + `<p><a href="${escHTML(url)}" style="display:inline-block;padding:12px 20px;background:#1f6f4a;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold">${escHTML(pulsante)}</a></p>`
    + `<p style="font-size:13px;color:#555">Se il pulsante non si apre, copia questo indirizzo nel browser:<br>${escHTML(url)}</p>`
    + sotto.map((x) => `<p>${escHTML(x)}</p>`).join('') + '<p>Desco</p>';
  return { oggetto, testo, html };
}
const saluto = (nome) => (nome ? `Ciao ${String(nome).split(' ')[0]},` : 'Ciao,');

/** Il gettone di un link per l'email (un JWT di Better Auth): si legge solo il contenuto, senza controllarlo (lo
 *  controlla Better Auth quando lo si usa). → { email, updateTo, requestType, userId } oppure null */
export function leggiGettoneEmail(gettone){
  try {
    const parte = String(gettone || '').split('.')[1];
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(parte.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
  } catch { return null; }
}

/** «Conferma la tua email» (dopo la registrazione o con «Manda di nuovo») e «Conferma il nuovo indirizzo». */
export function emailConferma(url, { cambio = false, nome = '', giorni = 3 } = {}){
  if (cambio) return conLink({
    oggetto: 'Desco: conferma il nuovo indirizzo', saluto: saluto(nome),
    frase: 'Hai chiesto di usare questo indirizzo per il tuo account Desco. Tocca il pulsante per confermarlo.',
    pulsante: 'Conferma l’indirizzo', url,
    sotto: [`Il link vale ${giorni} giorni. Se non l’hai chiesto tu, ignora questa email: senza conferma l’indirizzo non cambierà.`],
  });
  return conLink({
    oggetto: 'Desco: conferma la tua email', saluto: saluto(nome),
    frase: 'Grazie per esserti registrato su Desco. Tocca il pulsante per confermare la tua email.',
    pulsante: 'Conferma l’email', url,
    sotto: [`Il link vale ${giorni} giorni. Finché non confermi, le partite non entrano nelle tue statistiche.`,
      'Se non hai creato tu l’account, non toccare il link e ignora questa email: senza conferma l’account si cancella da solo dopo 7 giorni.'],
  });
}

/** «Password dimenticata?»: il link per sceglierne una nuova. */
export function emailNuovaPassword(url, minuti = 60){
  return conLink({
    oggetto: 'Desco: scegli una nuova password', saluto: 'Ciao,',
    frase: 'Hai chiesto di cambiare la password del tuo account Desco. Tocca il pulsante e scegline una nuova.',
    pulsante: 'Scegli la password', url,
    sotto: [`Il link vale ${minuti === 60 ? 'un’ora' : `${minuti} minuti`} e si può usare una volta sola. Quando salverai la nuova password, uscirai da tutti i dispositivi.`,
      'Se non l’hai chiesto tu, ignora questa email: la password non cambierà.'],
  });
}

/** Un indirizzo mostrato a metà: la prima lettera e il dominio (a•••@esempio.it). */
export function mascheraEmail(email){
  const [locale, dominio] = String(email).split('@');
  return `${locale.slice(0, 1)}•••@${dominio || ''}`;
}

/** Avviso al VECCHIO indirizzo dopo il cambio dell'email (nessun link). */
export function emailCambiata(nuova){
  const frase = `L’email del tuo account Desco ora è ${mascheraEmail(nuova)}.`;
  const seNonTu = 'Se non sei stato tu, qualcuno è entrato nel tuo account: scrivi subito all’indirizzo per la privacy che trovi nell’informativa di Desco.';
  return {
    oggetto: 'Desco: l\'email del tuo account è cambiata',
    testo: `${frase}\n\nSe sei stato tu, non devi fare niente.\n\n${seNonTu}\n\nDesco`,
    html: `<p>${frase}</p><p>Se sei stato tu, non devi fare niente.</p><p>${seNonTu}</p><p>Desco</p>`,
  };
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
