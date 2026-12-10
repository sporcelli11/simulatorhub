// Comandi del database da terminale o dalla CI (mai dal Worker):
//   npm run db:migrate              porta lo schema all'ultima versione e ricopia il catalogo dei giochi
//   npm run db:status               migrazioni eseguite e da eseguire
//   npm run db:giochi               ricopia solo il catalogo dei giochi
//   npm run db:pulizia              cancella sessioni e codici scaduti, eventi di sicurezza oltre 90 giorni, registro
//                                   delle cancellazioni oltre 35 giorni (services/db/src/pulizia.js)
//   npm run db:indietro -- --sono-sicuro   annulla l'ultima migrazione (SOLO APP_ENV=sviluppo o prova)
// Collegamento: MIGRATION_DATABASE_URL (ruolo proprietario dello schema). Le password non vengono mai stampate.
import { creaDb } from './connessione.js';
import { migraTutto, indietroDiUna, statoMigrazioni, versioneServer } from './migrazioni.js';
import { sincronizzaGiochi } from './giochi.js';
import { pulizia } from './pulizia.js';

const [comando, ...resto] = process.argv.slice(2);
const url = process.env.MIGRATION_DATABASE_URL;
const senzaPassword = (u) => { try { const x = new URL(u); if (x.password) x.password = '***'; return x.toString(); } catch { return '(stringa non leggibile)'; } };

async function main(){
  if (!url){ console.error('Manca MIGRATION_DATABASE_URL (ruolo proprietario dello schema). Vedi .env.example.'); return 2; }
  const { db, chiudi } = creaDb(url, { max: 1, applicationName: 'desco-migrazioni' });
  try {
    const v = await versioneServer(db);
    if (v < 160000){ console.error(`Postgres ${v}: serve la versione 16 o successiva.`); return 1; }
    console.log(`database: ${senzaPassword(url)} · Postgres ${Math.floor(v / 10000)}`);
    switch (comando){
      case 'migra': {
        const { passi, giochi, prodotti } = await migraTutto(db);
        for (const p of passi) console.log(`  ${p.stato === 'Success' ? 'fatta' : p.stato}: ${p.nome}`);
        if (!passi.length) console.log('  nessuna migrazione da fare');
        console.log(`  giochi: ${giochi.giochi} nel catalogo${giochi.ritirati.length ? `, ritirati: ${giochi.ritirati.join(', ')}` : ''}`);
        console.log(`  prodotti: ${prodotti.prodotti}${prodotti.ritirati.length ? `, ritirati: ${prodotti.ritirati.join(', ')}` : ''}`);
        return 0;
      }
      case 'stato': {
        for (const m of await statoMigrazioni(db)) console.log(`  ${m.eseguita ? '✔' : '·'} ${m.nome}${m.quando ? `  (${m.quando.toISOString()})` : '  da fare'}`);
        return 0;
      }
      case 'giochi': { const g = await sincronizzaGiochi(db); console.log(`  giochi: ${g.giochi}, ritirati: ${g.ritirati.join(', ') || 'nessuno'}`); return 0; }
      case 'pulizia': { const p = await pulizia(db); console.log(`  cancellati: ${Object.entries(p).map(([k, n]) => `${k} ${n}`).join(', ')}`); return 0; }
      case 'indietro': {
        const amb = process.env.APP_ENV || '';
        if (!['sviluppo', 'prova'].includes(amb) || !resto.includes('--sono-sicuro')){
          console.error('Il ritorno indietro cancella dati: si fa solo con APP_ENV=sviluppo (o prova) e --sono-sicuro.');
          return 2;
        }
        for (const p of await indietroDiUna(db)) console.log(`  annullata: ${p.nome}`);
        return 0;
      }
      default:
        console.error('Comandi: migra · stato · giochi · pulizia · indietro');
        return 2;
    }
  } finally { await chiudi(); }
}

main().then((code) => { process.exitCode = code; }, (e) => {
  console.error(`errore: ${e.message}`);
  for (const p of e.passi || []) console.error(`  ${p.stato}: ${p.nome}`);
  process.exitCode = 1;
});
