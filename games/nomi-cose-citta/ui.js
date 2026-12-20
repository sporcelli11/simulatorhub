// Nomi, cose, città · interfaccia. Non applica regole: disegna la vista e manda le mosse; le parole le giudica il motore.
// table(): la lettera grande e chi scrive (TV; sul telefono solo la lettera); nel confronto, una categoria alla volta,
//   la parola di ognuno con i punti, e la classifica.
// hand(): sul telefono un campo per categoria, uno sotto l'altro, e «Finito»; nel confronto le parole degli altri: un
//   tocco segna «non vale» (data-act="segna:<posto>").
// Testo libero (mosse `libere`, packages/engine/src/match.js). main.js chiama:
//   campo(st, radice)  quando si lascia un campo (evento change): manda tutte le parole scritte («scrivi»);
//   act(st, 'finito', sel, radice)  «Finito»: manda le parole dei campi con la chiusura della manche;
//   dopo(st, radice)   dopo ogni disegno: quando la manche è chiusa da un altro manda subito le parole dei campi
//                      («consegna»), anche quella che si stava scrivendo.
// I campi hanno un id con la manche: da un disegno all'altro restano gli stessi (motion.js, morph) e il testo scritto
// non si perde; alla manche dopo sono campi nuovi, vuoti.
// Regia della TV (13 §5): «Manche 3» / «Ultima manche» (livello 2) quando si apre una manche dopo la prima; «Stop!»
//   (livello 3) con chi ha finito; nel confronto le schede in ordine di esito (20, 10, 5, poi le nulle) con il perché
//   dei punti, il titolo della categoria che salta una volta, «Non vale» (livello 2) sulla scheda annullata; all'ultima
//   categoria la classifica breve con i punti della manche. Nessun conto alla rovescia: il motore non ha orologio.
// SICUREZZA: le parole degli altri passano SEMPRE da esc().
import { esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, rigaFine, conta, pedina, chiRiga, valoreFine, targhetta, GUARDI, nomeDi, voceChi, capoChi, chiFa } from '../../apps/hub/src/frasi.js';
import { scena, chiaveScena } from '../../apps/hub/src/scena.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { CATEGORIE, MAX, PUNTI } from './rules.js';
import { unaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';

const who = (st, seat) => esc(nomeDi(st, seat));
const nomeCat = (id) => CATEGORIE[id] || id;
const puntiTesto = (n) => (n === 1 ? '1 punto' : `${n} punti`);
const can = (st, type) => (st.legal || []).some((a) => a.type === type);
/** La conferma di «Stop» (il capotavola ferma la manche): la scelta in corso. */
const STOP = 'stop';

/** Le parole scritte nei campi, una per categoria; dove il campo non c'è vale quella che il tavolo ha già. */
function daiCampi(st, radice){
  const v = st.view, mie = v.mie || [];
  return v.categorie.map((_, c) => {
    const el = radice?.querySelector?.(`[data-campo="${c}"]`);
    return String(el ? el.value : mie[c] || '').slice(0, MAX);
  });
}

/** Perché una parola non prende punti, in due parole (il confronto). */
function statoVoce(v, lettera){
  if (v.stato === 'vuota') return targhetta('Niente', { tono: 'spento' });
  if (v.stato === 'iniziale') return targhetta(`Non con ${lettera}`, { tono: 'errore' });
  if (v.stato === 'annullata') return targhetta('Non vale', { tono: 'errore' });
  return `<b class="nc-punti">+${v.punti}</b>`;
}
const voceStato = (v, lettera) => (v.stato === 'vuota' ? 'niente' : v.stato === 'iniziale' ? `${esc(v.testo)}, non comincia con ${lettera}` : v.stato === 'annullata' ? `${esc(v.testo)}, non vale` : `${esc(v.testo)}, ${puntiTesto(v.punti)}`);

/** Il perché dei punti di una parola che vale, in parole brevi. È la stessa corrispondenza di giudica() nel motore:
 *  20 se è l'unica parola valida della categoria, 10 se nessun altro ha scritto la stessa, 5 se un altro l'ha scritta
 *  uguale. L'interfaccia non giudica: legge i punti che il motore ha già dato. */
export const PERCHE = Object.freeze({ [PUNTI.sola]: 'l’unica valida', [PUNTI.unica]: 'diversa', [PUNTI.doppia]: 'uguale' });
const ORDINE_STATO = Object.freeze({ vale: 0, annullata: 1, iniziale: 2, vuota: 3 });
/** Le schede del confronto in ordine di esito: le parole che valgono (20, 10, 5: così quelle uguali stanno vicine),
 *  poi quelle annullate, quelle con un'altra iniziale, le vuote; a pari esito in ordine di posto. → posti */
export const ordineEsito = (voci) => voci.map((_, i) => i)
  .sort((a, b) => (ORDINE_STATO[voci[a].stato] ?? 9) - (ORDINE_STATO[voci[b].stato] ?? 9) || voci[b].punti - voci[a].punti || a - b);
/** Quanti nella classifica breve dell'ultima categoria. */
export const PRIMI = 5;

/** La classifica in corsa: i punti delle manche finite più quelli delle categorie già aperte. */
const totali = (v) => v.punti.map((p, i) => p + (v.parziali?.[i] || 0));
/** I punti di un posto accanto al suo nome (TV: la classifica a parte ripeteva tutti i nomi). */
const totale = (tot, i) => `<b class="nc-tot" aria-hidden="true">${tot[i]}</b>`;
const ordineTot = (tot) => tot.map((_, i) => i).sort((a, b) => tot[b] - tot[a] || a - b);
function classifica(st){
  const v = st.view;
  const tot = totali(v);
  const ordine = ordineTot(tot);
  return `<ol class="nc-classifica${ordine.length > 10 ? ' nc-due' : ''}" aria-label="Classifica">${ordine.map((i) => `<li aria-label="${who(st, i)}: ${puntiTesto(tot[i])}"><span class="nc-chi">${pedina(st, i)}<span class="nc-nome">${who(st, i)}</span></span><b>${tot[i]}</b></li>`).join('')}</ol>`;
}
/** All'ultima categoria della manche, sulla TV: i primi PRIMI con il totale e, accanto, i punti di questa manche. */
function classificaBreve(st){
  const v = st.view, tot = totali(v);
  return `<ol class="nc-classifica nc-breve" aria-label="Classifica">${ordineTot(tot).slice(0, PRIMI).map((i) => `<li aria-label="${who(st, i)}: ${puntiTesto(tot[i])}, ${puntiTesto(v.parziali[i])} in questa manche"><span class="nc-chi">${pedina(st, i)}<span class="nc-nome">${who(st, i)}</span></span><span class="nc-manche-punti" aria-hidden="true">+${v.parziali[i]}</span><b aria-hidden="true">${tot[i]}</b></li>`).join('')}</ol>`;
}

/** Chi va avanti (il capotavola): «Prossima lettera: decide Anna», con la corona. cosa: la parola del pulsante. */
function decide(st, cosa){
  const p = capoChi(st);
  return p ? chiFa(p, { ico: 'corona', testo: `${cosa}: decide ${esc(p.nome)}` }) : `${cosa}: decide il capotavola`;
}

/** Il tuo ultimo «consegna» mandato: una volta per manche (si rimanda solo se dopo 4 secondi il tavolo non l'ha avuto). */
let consegnata = { chiave: '', at: 0 };

export default {
  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  /** Nella barra del telefono: i tuoi punti. */
  conti(st){
    const v = st.view, n = v.punti[st.me.seat] + (v.parziali?.[st.me.seat] || 0);
    return conta('punti', n, puntiTesto(n));
  },

  /** Sulla TV, accanto al nome del gioco: la manche. */
  avanza(st){
    const v = st.view;
    return [conta('giro', `${v.manche} di ${v.manches}`, `Manche ${v.manche} di ${v.manches}`, { parola: 'manche', prima: true })];
  },

  /** Sulla TV, la riga in basso: si scrive; si consegna (quanti mancano); nel confronto il voto, e all'ultima
   *  categoria chi fa andare avanti («Prossima lettera: decide Anna»). */
  moment(st){
    const v = st.view;
    if (v.phase === 'scrivi') return 'Una parola per categoria';
    if (v.phase === 'consegna'){
      const mancano = v.consegnato.filter((x) => !x).length;
      return `Si consegna <small>${mancano === 1 ? 'manca 1' : `mancano ${mancano}`}</small>`;
    }
    if (v.phase === 'confronto' && v.cat + 1 >= v.categorie.length) return decide(st, v.manche >= v.manches ? 'Classifica' : 'Prossima lettera');
    return 'Non vale? Toccala sul telefono';
  },

  /** L'arena (arene.js): la lavagna. La matita scrive a ogni lettera nuova; quando qualcuno dice stop, una nuvola di
   *  gesso. */
  arena(st){
    const v = st.view;
    return arena('lavagna', { mossa: v.manche || null, grande: v.primo != null ? v.manche : null });
  },

  table(st){
    const v = st.view, n = v.categorie.length, tot = totali(v);
    // la lettera nuova salta fuori una volta a ogni manche (figurine.js); le scene non la coprono (data-evita)
    const lettera = `<div class="nc-lettera" data-evita role="img" aria-label="Lettera ${v.lettera}">${unaVolta(v.lettera, `nc-lettera-${v.manche}`, { classe: 'au-salta' })}</div>`;
    // «Stop!» (livello 3) con chi ha finito: il segno sta fuori dalla testa, così la targa non nasce sulla lettera
    const stop = v.phase === 'consegna' ? scena({ livello: 3, titolo: 'Stop!', sotto: v.primo != null ? `Ha finito ${nomeDi(st, v.primo)}` : '', figura: 'stop', chiave: chiaveScena('nc-stop', v.manche) }) : '';
    if (v.phase === 'confronto'){
      const c = v.cat, voci = v.confronto[c], ultima = c + 1 >= n;
      const carte = ordineEsito(voci).map((i) => {
        const x = voci[i], vale = x.stato === 'vale';
        // la parola annullata dal tavolo: «Non vale» sulla sua scheda, una volta (è raro e lo decide il voto)
        const annullata = x.stato === 'annullata' ? scena({ livello: 2, titolo: 'Non vale', sotto: nomeDi(st, i), chiave: chiaveScena('nc-nonvale', v.manche, c, i) }) : '';
        return `<li class="nc-voce nc-${x.stato}" aria-label="${who(st, i)}: ${voceStato(x, v.lettera)}${vale ? `, ${PERCHE[x.punti] || ''}` : ''}">${annullata}
        <span class="nc-chi">${pedina(st, i)}<span class="nc-nome">${who(st, i)}</span></span>${totale(tot, i)}
        <span class="nc-parola">${esc(x.testo)}</span>
        <span class="nc-esito">${statoVoce(x, v.lettera)}${vale && PERCHE[x.punti] ? `<span class="nc-perche">${PERCHE[x.punti]}</span>` : ''}${x.no.length && vale ? `<span class="nc-no">${x.no.length} no</span>` : ''}</span></li>`;
      }).join('');
      // il titolo della categoria salta fuori una volta quando la categoria cambia
      return `<div class="nc nc-f-confronto${v.seats <= 4 ? ' nc-pochi' : ''}${v.seats > 8 ? ' nc-molti' : ''}${v.seats > 12 ? ' nc-tanti' : ''}${ultima ? ' nc-ultima' : ''}">
        <div class="nc-testa">${lettera}<h3 class="nc-categoria">${unaVolta(esc(nomeCat(v.categorie[c])), `nc-cat-${v.manche}-${c}`, { classe: 'au-salta' })}</h3><span class="nc-passo">${c + 1} di ${n}</span></div>
        <div class="nc-corpo"><ul class="nc-voci">${carte}</ul>${ultima ? classificaBreve(st) : classifica(st)}</div>
      </div>`;
    }
    // una manche nuova (dalla seconda): «Manche 3» o «Ultima manche», finché nessuno ha ancora scritto
    const manche = v.phase === 'scrivi' && v.manche > 1 && v.scritte.every((x) => !x)
      ? scena({ livello: 2, titolo: v.manche >= v.manches ? 'Ultima manche' : `Manche ${v.manche}`, chiave: chiaveScena('nc-manche', v.manche) }) : '';
    // si scrive: la lettera e chi sta scrivendo (quante parole ha già, chi ha finito)
    const posti = Array.from({ length: v.seats }, (_, i) => {
      const fatto = v.phase === 'consegna' ? v.consegnato[i] : false;
      const segno = v.primo === i ? targhetta('Finito', { ico: 'spunta', tono: 'ok' }) : fatto ? targhetta('Fatto', { tono: 'spento' }) : '';
      return `<li class="nc-posto${v.primo === i ? ' nc-primo' : ''}" aria-label="${who(st, i)}: ${v.scritte[i]} di ${n}"><span class="nc-chi">${pedina(st, i)}<span class="nc-nome">${who(st, i)}</span></span>${totale(tot, i)}
        <span class="nc-scritte" aria-hidden="true">${v.categorie.map((_, k) => `<i class="${k < v.scritte[i] ? 'nc-si' : ''}"></i>`).join('')}</span>${segno}</li>`;
    }).join('');
    // alla prima manche i punti sono tutti zero: accanto ai nomi non dicono niente (vista dinamica)
    const zero = tot.every((x) => !x) ? ' nc-zero' : '';
    return `<div class="nc nc-f-${v.phase}${v.seats > 8 ? ' nc-molti' : ''}${v.seats > 12 ? ' nc-tanti' : ''}${zero}">${stop}
      <div class="nc-testa">${manche}${lettera}<p class="nc-categorie" data-evita>${v.categorie.map((id) => `<span>${esc(nomeCat(id))}</span>`).join('')}</p></div>
      <ul class="nc-posti">${posti}</ul>
    </div>`;
  },

  /** sel: 'stop' quando il capotavola sta confermando che ferma la manche. */
  hand(st, sel){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento(GUARDI);
    const mie = v.mie || [];
    const campi = (fermi) => `<div class="mano-scorre nc-campi">${v.categorie.map((id, c) => `<label class="nc-campo${v.sbagliate?.[c] ? ' nc-sbagliata' : ''}"><span class="nc-etichetta">${esc(nomeCat(id))}</span>
      <input id="nc-${v.manche}-${c}" data-campo="${c}" type="text" inputmode="text" maxlength="${MAX}" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="${c + 1 < v.categorie.length ? 'next' : 'done'}" placeholder="${v.lettera}…" value="${esc(mie[c] || '')}"${fermi ? ' readonly' : ''}></label>`).join('')}</div>`;

    if (v.phase === 'scrivi'){
      if (sel === STOP && can(st, 'avanti')){
        return `${momento('Fermi la manche per tutti?', { turno: true, nastro: false })}${campi(false)}${azioni([
          '<button class="btn" type="button" data-act="avanti">Ferma</button>',
          '<button class="btn chiaro" type="button" data-act="annulla">Annulla</button>'])}`;
      }
      return `${momento(`Parole con la ${v.lettera}`, { turno: true, nastro: false })}${campi(false)}${azioni([
        `<button class="btn" type="button" data-act="finito">${icona('spunta')}Finito</button>`,
        can(st, 'avanti') ? '<button class="btn chiaro nc-btn-stop" type="button" data-act="stop" aria-label="Ferma la manche per tutti">Stop</button>' : ''])}`;
    }
    if (v.phase === 'consegna'){
      const stop = v.primo != null && v.primo !== seat ? `Stop! Ha finito ${who(st, v.primo)}` : v.primo === seat ? 'Hai finito per primo' : 'Stop!';
      // chi non ha ancora consegnato tiene i campi (fermi): dopo() legge da lì le parole e le manda
      const corpo = v.consegnato[seat] ? `<ul class="mano-scorre nc-mie">${v.categorie.map((id, c) => `<li><span class="nc-etichetta">${esc(nomeCat(id))}</span><b>${esc(mie[c] || '')}</b></li>`).join('')}</ul>` : campi(true);
      return `${momento(stop)}${corpo}${azioni([can(st, 'avanti') ? '<button class="btn chiaro" type="button" data-act="avanti" aria-label="Avanti senza aspettare chi manca">Non aspettare</button>' : ''])}`;
    }
    // confronto: le parole di tutti in questa categoria; un tocco su quella di un altro la segna «non vale»
    const c = v.cat, voci = v.confronto[c], ultima = c + 1 >= v.categorie.length;
    const righe = voci.map((x, i) => {
      const mossa = (st.legal || []).some((a) => a.type === 'segna' && a.seat === i);
      const mio = x.no.includes(seat);
      const dentro = `<span class="nc-chi">${pedina(st, i)}<span class="nc-nome">${i === seat ? 'Tu' : who(st, i)}</span></span><span class="nc-parola">${esc(x.testo)}</span>
        <span class="nc-esito">${mio && x.stato === 'vale' ? targhetta('Per te no', { tono: 'attenzione' }) : statoVoce(x, v.lettera)}</span>`;
      return mossa ? `<li><button class="nc-riga nc-${x.stato}${mio ? ' nc-segnata' : ''}" type="button" data-act="segna:${i}" aria-pressed="${mio}" aria-label="${who(st, i)}: ${voceStato(x, v.lettera)}. ${mio ? 'Togli il tuo no' : 'Segna: non vale'}">${dentro}</button></li>`
        : `<li><div class="nc-riga nc-${x.stato}${i === seat ? ' nc-mia' : ''}">${dentro}</div></li>`;
    }).join('');
    const avanti = can(st, 'avanti') ? `<button class="btn" type="button" data-act="avanti">${ultima ? (v.manche >= v.manches ? 'Classifica' : 'Prossima lettera') : 'Avanti'}</button>` : '';
    return `${momento(`${esc(nomeCat(v.categorie[c]))} con la ${v.lettera}`, { turno: !!avanti, nastro: false })}<ul class="mano-scorre nc-righe" aria-label="Tocca una parola che non vale">${righe}</ul>${azioni([avanti])}`;
  },

  keep(st, sel){ return sel === STOP && st.view?.phase === 'scrivi' && can(st, 'avanti') ? STOP : null; },
  tap(){ return { sel: null }; },

  /** Si lascia un campo: le parole scritte vanno al tavolo (restano anche se la pagina si ricarica). */
  campo(st, radice){
    if (st?.me?.seat == null || st.view?.phase !== 'scrivi' || !can(st, 'scrivi')) return null;
    const parole = daiCampi(st, radice);
    return JSON.stringify(parole) === JSON.stringify(st.view.mie) ? null : { type: 'scrivi', parole };
  },

  /** Dopo il disegno: la manche è chiusa e non hai consegnato → le parole dei campi partono subito. → [mosse] */
  dopo(st, radice){
    const v = st?.view;
    if (st?.me?.seat == null || st.table?.phase !== 'partita' || v?.phase !== 'consegna' || !can(st, 'consegna')) return [];
    const chiave = `${st.table.code}:${st.table.played}:${v.manche}`, ora = Date.now();
    if (consegnata.chiave === chiave && ora - consegnata.at < 4000) return [];
    consegnata = { chiave, at: ora };
    return [{ type: 'consegna', parole: daiCampi(st, radice) }];
  },

  /** data-act → mossa. «stop» chiede conferma (sel), «finito» porta le parole dei campi. */
  act(st, act, sel, radice){
    const [type, a] = String(act).split(':');
    if (type === 'stop') return can(st, 'avanti') ? { sel: STOP } : null;
    if (type === 'annulla') return { sel: null };
    if (type === 'finito') return st.view?.phase === 'scrivi' && can(st, 'scrivi') ? { action: { type: 'finito', parole: daiCampi(st, radice) }, sel: null } : null;
    if (type === 'avanti') return can(st, 'avanti') ? { action: { type: 'avanti' }, sel: null } : null;
    if (type === 'segna'){ const m = (st.legal || []).find((x) => x.type === 'segna' && x.seat === Number(a)); return m ? { action: m, sel: null } : null; }
    return null;
  },

  result(st){
    const r = st.status.result, me = st.me?.seat;
    const title = r.draw ? `Pari in testa: ${r.winners.map((s) => who(st, s)).join(', ')}` : (r.winners[0] === me ? 'Hai vinto' : `Vince ${who(st, r.winners[0])}`);
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2>
      <ol class="fine-punti nc-fine${r.ranking.length > 12 ? ' nc-tre' : r.ranking.length > 6 ? ' nc-due' : ''}" aria-label="Classifica">${r.ranking.map((s, k) => `<li${rigaFine({ vince: r.winners.includes(s), mio: s === me })} aria-label="${k + 1}°, ${voceChi(st, [s])}: ${puntiTesto(r.punti[s])}"><span class="fine-chi"><span class="nc-pos">${k + 1}°</span>${chiRiga(st, [s])}</span>${valoreFine(r.punti[s])}</li>`).join('')}</ol>`;
  },
};
