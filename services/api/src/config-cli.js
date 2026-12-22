// Controllo della configurazione da terminale, senza avviare nulla:
//   npm run config:controlla                         (variabili dell'ambiente, come le vede Node)
//   npm run config:controlla -- --file .dev.vars     (file KEY=valore, come quelli di wrangler dev)
// Stampa i problemi (mai i valori dei segreti) ed esce con 1 se la configurazione non è valida.
import { readFileSync } from 'node:fs';
import { leggiConfig, leggiFileVariabili, ConfigError } from './config.js';

const args = process.argv.slice(2);
const i = args.indexOf('--file');
const env = i >= 0 ? leggiFileVariabili(readFileSync(args[i + 1], 'utf8')) : process.env;
const runtime = args.includes('--worker') ? 'worker' : 'node';
try {
  const c = leggiConfig(env, { runtime });
  console.log(`configurazione valida · ambiente ${c.ambiente} · account ${c.account.attivi ? 'accesi' : 'spenti'}` +
    (c.account.attivi ? ` · provider: email${c.auth.google ? ', google' : ''}${c.auth.microsoft ? ', microsoft' : ''}${c.auth.facebook ? ', facebook' : ''}${c.auth.apple ? ', apple' : ''} · email: ${c.email.fornitore}` : ''));
} catch (e){
  if (!(e instanceof ConfigError)) throw e;
  console.error('configurazione NON valida:');
  for (const p of e.problemi) console.error(`  - ${p}`);
  process.exitCode = 1;
}
