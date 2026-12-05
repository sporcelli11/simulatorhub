// Leghe tra amici · Durable Object «Lega»: un oggetto per lega (nome = codice), stato nello storage, richieste in fila.
// La logica è in lega.js e packages/leghe/src/privata.js (la stessa del server di sviluppo).
// L'allarme fa due cose: chiude l'edizione quando scade (albo d'oro, nuova edizione mensile) e cancella i dati della
// lega finita da 30 giorni o ferma da 90.
import { crea, azione, info, risultato, corpo } from './lega.js';
import { scadenzaDati, aggiorna } from '../../../packages/leghe/src/privata.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export class Lega {
  constructor(ctx, env){ this.ctx = ctx; this.env = env; this.lega = undefined; this.queue = Promise.resolve(); }
  serial(fn){ const run = this.queue.then(fn, fn); this.queue = run.catch(() => {}); return run; }
  async load(){ if (this.lega === undefined) this.lega = (await this.ctx.storage.get('lega')) || null; return this.lega; }
  async save(){
    await this.ctx.storage.put('lega', this.lega);
    const l = this.lega;
    await this.ctx.storage.setAlarm(l.stato === 'in-corso' ? Math.min(l.fine, scadenzaDati(l)) : scadenzaDati(l));
  }
  async cancella(){ await this.ctx.storage.deleteAll(); this.lega = null; }
  async fetch(request){
    const path = new URL(request.url).pathname;
    const body = await corpo(request);
    return this.serial(async () => {
      const now = Date.now();
      if (path.endsWith('/crea')){
        if (await this.load()) return json({ error: 'occupato' }, 409);
        const code = new URL(request.url).searchParams.get('code');
        const r = await crea(code, body, now);
        if (r.lega){ this.lega = r.lega; await this.save(); }
        return json(r.data, r.status);
      }
      if (!(await this.load())) return json({ error: 'non-trovata', msg: 'Questa lega non c’è: controlla il codice.' }, 404);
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
      if (!(await this.load())) return;
      const now = Date.now();
      aggiorna(this.lega, now);
      if (now >= scadenzaDati(this.lega)){ await this.cancella(); return; }
      await this.save();
    });
  }
}
