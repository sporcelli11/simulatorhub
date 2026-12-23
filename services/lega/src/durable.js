// Leghe tra amici · Durable Object «Lega»: un oggetto per lega (nome = codice), stato nello storage, richieste in fila.
// La logica è in lega.js e packages/leghe/src/privata.js (la stessa del server di sviluppo).
// L'allarme fa due cose: chiude l'edizione quando scade (albo d'oro, nuova edizione mensile) e cancella i dati della
// lega finita da 30 giorni o ferma da 90.
// Come il tavolo (services/table/src/durable.js, incidenti del 5 e del 15/12/2026): ogni scrittura nello storage, anche
// setAlarm, conta nel limite giornaliero di Cloudflare. La lega scrive solo ciò che è cambiato, la sveglia è sempre nel
// futuro (svegliaLega) e, se suona troppo spesso senza richieste, smette di riprogrammarsi (SVEGLIA_LEGA).
import { crea, azione, info, risultato, corpo } from './lega.js';
import { scadenzaDati, aggiorna } from '../../../packages/leghe/src/privata.js';

/** La sveglia della lega: minMs è il minimo nel futuro; oltre maxPerFinestra allarmi in finestraMs senza richieste la
 *  lega smette di riprogrammarsi finché non arriva una richiesta. Una lega ha di solito un allarme al mese. */
export const SVEGLIA_LEGA = Object.freeze({ minMs: 1000, finestraMs: 60 * 1000, maxPerFinestra: 20 });

/** Quando richiamare la lega: la fine dell'edizione (se è in corso) o la cancellazione dei dati, mai prima di
 *  now + SVEGLIA_LEGA.minMs. null se la lega non ha un'ora valida (dati rovinati): allora nessuna sveglia. */
export function svegliaLega(l, now = Date.now()){
  const t = l.stato === 'in-corso' ? Math.min(l.fine, scadenzaDati(l)) : scadenzaDati(l);
  return Number.isFinite(t) ? Math.max(t, now + SVEGLIA_LEGA.minMs) : null;
}

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export class Lega {
  constructor(ctx, env){
    this.ctx = ctx; this.env = env; this.lega = undefined; this.queue = Promise.resolve();
    // ultimo stato scritto e ultima sveglia messa (per non riscriverli uguali); allarmi recenti e rete di sicurezza
    this.salvato = undefined; this.sveglia = undefined; this.allarmi = []; this.fermo = false;
  }
  serial(fn){ const run = this.queue.then(fn, fn); this.queue = run.catch(() => {}); return run; }
  async load(){
    if (this.lega === undefined){ this.lega = (await this.ctx.storage.get('lega')) || null; this.salvato = this.lega ? JSON.stringify(this.lega) : undefined; }
    return this.lega;
  }
  async save(){
    const ora = JSON.stringify(this.lega);
    if (ora !== this.salvato){ await this.ctx.storage.put('lega', this.lega); this.salvato = ora; }
    if (this.fermo) return;
    const quando = svegliaLega(this.lega, Date.now());
    if (quando === this.sveglia) return;
    if (quando == null){
      console.warn(`lega ${this.lega.code}: nessuna ora valida per la sveglia, la sveglia si toglie`);
      await this.ctx.storage.deleteAlarm();
    } else await this.ctx.storage.setAlarm(quando);
    this.sveglia = quando;
  }
  async cancella(){ await this.ctx.storage.deleteAll(); this.lega = null; this.salvato = undefined; this.sveglia = undefined; }
  async fetch(request){
    const path = new URL(request.url).pathname;
    const body = await corpo(request);
    this.allarmi = []; this.fermo = false;          // una richiesta vera: la rete di sicurezza riparte da zero
    return this.serial(async () => {
      const now = Date.now();
      if (path.endsWith('/crea')){
        if (await this.load()) return json({ error: 'occupato' }, 409);
        const code = new URL(request.url).searchParams.get('code');
        const r = await crea(code, body, now);
        if (r.lega){ this.lega = r.lega; await this.save(); }
        return json(r.data, r.status);
      }
      if (!(await this.load())) return json({ error: 'non-trovata', msg: 'Non abbiamo trovato questa lega. Controlla il codice.' }, 404);
      let r;
      if (path.endsWith('/interno/info')) r = info(this.lega, body, now);
      else if (path.endsWith('/interno/risultato')) r = risultato(this.lega, body, now);
      else r = await azione(this.lega, body, now);
      if (r.cancella) await this.cancella();
      else if (r.changed || aggiorna(this.lega, now)) await this.save();
      return json(r.data, r.status);
    });
  }
  async alarm(){
    return this.serial(async () => {
      this.sveglia = undefined;                      // la sveglia è suonata: non ce n'è più una in programma
      if (!(await this.load())){ await this.ctx.storage.deleteAlarm(); return; }
      const now = Date.now();
      aggiorna(this.lega, now);
      if (now >= scadenzaDati(this.lega)){ await this.cancella(); return; }
      // rete di sicurezza: troppe sveglie in poco tempo senza richieste → la lega non si riprogramma più
      this.allarmi = this.allarmi.filter((t) => now - t < SVEGLIA_LEGA.finestraMs);
      this.allarmi.push(now);
      if (!this.fermo && this.allarmi.length > SVEGLIA_LEGA.maxPerFinestra){
        this.fermo = true;
        console.warn(`lega ${this.lega.code}: ${this.allarmi.length} sveglie in ${SVEGLIA_LEGA.finestraMs / 1000} secondi, la sveglia si ferma fino alla prossima richiesta`);
        await this.ctx.storage.deleteAlarm();
      }
      await this.save();
    });
  }
}
