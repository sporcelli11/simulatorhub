// npm run test:db · prove che hanno bisogno di un Postgres vero (migrazioni, vincoli, privilegi, account, risultati).
// Non fanno parte di `npm test` (che deve restare verde senza database). Servono:
//   TEST_DATABASE_URL = utente che può creare ruoli e database, es. il Postgres locale di tools/db/pg-locale.sh:
//   TEST_DATABASE_URL=postgres://postgres:sviluppo@127.0.0.1:54329/postgres npm run test:db
// Ogni file di prova crea un database suo (tavolata_prova_…) e lo cancella alla fine. Un file alla volta: i ruoli sono
// comuni a tutto il cluster e la macchina è condivisa.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

if (!process.env.TEST_DATABASE_URL){
  console.error([
    'npm run test:db: manca TEST_DATABASE_URL, quindi queste prove NON sono state eseguite.',
    'Serve un Postgres 16+ con un utente che può creare ruoli e database. In locale:',
    '  npm run db:locale -- avvia',
    '  TEST_DATABASE_URL=postgres://postgres:sviluppo@127.0.0.1:54329/postgres npm run test:db',
  ].join('\n'));
  process.exit(1);
}
const cartella = fileURLToPath(new URL('../../test/db/', import.meta.url));
const filtro = process.argv[2];
const file = readdirSync(cartella).filter((f) => f.endsWith('.db-test.mjs') && (!filtro || f.includes(filtro))).sort().map((f) => cartella + f);
const r = spawnSync(process.execPath, ['--test', '--test-concurrency=1', ...file], { stdio: 'inherit' });
process.exit(r.status ?? 1);
