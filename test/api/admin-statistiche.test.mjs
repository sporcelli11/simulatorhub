// Statistiche della console (fase 2, docs/backoffice/03-statistiche.md): lettura di Analytics Engine con un fetch
// finto, forma dei dati, tipo di dispositivo dallo user agent e punto della visita con il dispositivo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { domande, contatoriDa, leggiContatori, giorniDelPeriodo, PERIODI } from '../../services/api/src/admin/statistiche.js';
import { dispositivoDa, conta } from '../../services/api/src/statistiche.js';
import worker from '../../services/signal/src/worker.js';

const OGGI = new Date('2026-12-20T10:00:00Z');

test('giorniDelPeriodo: dal più vecchio a oggi, in UTC', () => {
  assert.deepEqual(giorniDelPeriodo(3, OGGI), ['2026-12-18', '2026-12-19', '2026-12-20']);
  assert.equal(giorniDelPeriodo(90, OGGI).length, 90);
  assert.deepEqual(PERIODI, [7, 30, 90]);
});

test('domande: solo periodi e dataset ammessi (niente testo libero nell’SQL)', () => {
  const q = domande('desco_statistiche', 30);
  assert.match(q.giorni, /FROM desco_statistiche WHERE timestamp > NOW\(\) - INTERVAL '30' DAY/);
  assert.match(q.prima, /INTERVAL '60' DAY AND timestamp <= NOW\(\) - INTERVAL '30' DAY/);
  assert.match(q.dispositivi, /blob8 AS dispositivo/);
  assert.throws(() => domande('desco_statistiche', 31));
  assert.throws(() => domande('altro; DROP', 7));
});

test('contatoriDa: giorni vuoti a zero, totali, periodo prima, campagne, giochi, fonti', () => {
  const r = contatoriDa({
    giorni: [{ giorno: '2026-12-19 00:00:00', evento: 'visita', volte: '10' }, { giorno: '2026-12-20 00:00:00', evento: 'partita', volte: 4 },
      { giorno: '2026-12-20 00:00:00', evento: 'fine', volte: 3 }, { giorno: '2026-12-20 00:00:00', evento: 'ignoto', volte: 99 }],
    prima: [{ evento: 'visita', volte: 5 }],
    arrivi: [{ arrivo: 'campagna', fonte: 'instagram', mezzo: 'storia', volte: 6 }, { arrivo: 'invito', fonte: '', mezzo: '', volte: 3 }, { arrivo: 'diretto', fonte: '', mezzo: '', volte: 1 }],
    campagne: [{ fonte: 'instagram', campagna: 'lancio', evento: 'visita', volte: 6, prime: 0 }, { fonte: 'instagram', campagna: 'lancio', evento: 'partita', volte: 2, prime: 1 }],
    giochi: [{ gioco: 'scopa', modo: 'tv', evento: 'partita', volte: 4, persone: 12, computer: 0 }, { gioco: 'scopa', modo: 'tv', evento: 'fine', volte: 3, persone: 9, computer: 0 }],
    dispositivi: [{ dispositivo: 'telefono', volte: 7 }, { dispositivo: '', volte: 3 }],
  }, 3, OGGI);
  assert.equal(r.acceso, true);
  assert.deepEqual(r.giorni.map((g) => [g.giorno, g.visita, g.partita, g.fine]), [['2026-12-18', 0, 0, 0], ['2026-12-19', 10, 0, 0], ['2026-12-20', 0, 4, 3]]);
  assert.equal(r.totali.visita, 10); assert.equal(r.totali.partita, 4); assert.equal(r.precedenti.visita, 5);
  assert.deepEqual(r.fonti, [{ fonte: 'instagram', visite: 6 }, { fonte: 'invito', visite: 3 }, { fonte: 'diretto', visite: 1 }]);
  assert.deepEqual(r.campagne, [{ fonte: 'instagram', campagna: 'lancio', visita: 6, tavolo: 0, partita: 2, prime: 1, fine: 0 }]);
  assert.deepEqual(r.giochi, [{ gioco: 'scopa', modo: 'tv', partita: 4, fine: 3, persone: 12, computer: 0 }]);
  assert.deepEqual(r.dispositivi, [{ dispositivo: 'telefono', visite: 7 }, { dispositivo: 'non rilevato', visite: 3 }]);
});

test('leggiContatori: senza token o fuori dalla produzione lo dice, senza chiamare nessuno', async () => {
  let chiamate = 0;
  const chiedi = async () => { chiamate++; return new Response('{}'); };
  assert.deepEqual(await leggiContatori({ APP_ENV: 'produzione' }, 7, { chiedi }), { acceso: false, motivo: 'token', dataset: 'desco_statistiche' });
  assert.deepEqual(await leggiContatori({ APP_ENV: 'sviluppo', CF_STATISTICHE_TOKEN: 'x' }, 7, { chiedi }), { acceso: false, motivo: 'ambiente', dataset: null });
  assert.equal(chiamate, 0);
});

test('leggiContatori: con il token chiede l’account e le sei domande; token rifiutato e dataset vuoto si distinguono', async () => {
  const viste = [];
  const chiedi = async (url, o = {}) => {
    viste.push([url, o.headers?.authorization, o.body?.slice(0, 30)]);
    if (url.endsWith('/accounts?per_page=5')) return Response.json({ success: true, result: [{ id: 'acc1' }] });
    return Response.json({ data: [] });
  };
  const r = await leggiContatori({ APP_ENV: 'staging', CF_STATISTICHE_TOKEN: 'tok' }, 7, { chiedi });
  assert.equal(r.acceso, true); assert.equal(r.dataset, 'desco_statistiche_staging'); assert.equal(r.giorni.length, 7);
  assert.equal(viste.length, 7);
  assert.ok(viste.every(([, a]) => a === 'Bearer tok'));
  assert.ok(viste.slice(1).every(([u]) => u === 'https://api.cloudflare.com/client/v4/accounts/acc1/analytics_engine/sql'));
  const no = await leggiContatori({ APP_ENV: 'produzione', CF_STATISTICHE_TOKEN: 'tok', CF_ACCOUNT_ID: 'acc2' }, 7, { chiedi: async () => new Response('no', { status: 403 }) });
  assert.equal(no.motivo, 'token-rifiutato');
  const vuoto = await leggiContatori({ APP_ENV: 'produzione', CF_STATISTICHE_TOKEN: 'tok', CF_ACCOUNT_ID: 'acc2' }, 7, { chiedi: async () => new Response('unknown table desco_statistiche', { status: 422 }) });
  assert.equal(vuoto.motivo, 'vuoto');
  const rotto = await leggiContatori({ APP_ENV: 'produzione', CF_STATISTICHE_TOKEN: 'tok', CF_ACCOUNT_ID: 'acc2' }, 7, { chiedi: async () => { throw new Error('rete'); } });
  assert.equal(rotto.motivo, 'errore');
});

test('dispositivoDa: telefono, tablet, computer, TV; vuoto se non si capisce', () => {
  const casi = {
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)': 'telefono',
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit Mobile Safari': 'telefono',
    'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)': 'tablet',
    'Mozilla/5.0 (Linux; Android 13; SM-X200) AppleWebKit Safari': 'tablet',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120': 'computer',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)': 'computer',
    'Mozilla/5.0 (SMART-TV; Linux; Tizen 4.0) SamsungBrowser/2.1': 'tv',
    'Mozilla/5.0 (Web0S; Linux/SmartTV) Chrome/94': 'tv',
    'Mozilla/5.0 (Linux; Android 9; AFTMM) Silk': 'tv',
    '': '', 'curl/8': '',
  };
  for (const [ua, atteso] of Object.entries(casi)) assert.equal(dispositivoDa(ua), atteso, ua);
});

test('la visita porta il dispositivo (blob8), mai lo user agent', async () => {
  const punti = [];
  const env = { STATISTICHE: { writeDataPoint: (p) => punti.push(p) }, ASSETS: { fetch: async () => new Response('pagina') } };
  await worker.fetch(new Request('https://sito.example/api/stato?v=1', { headers: { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' } }), env);
  assert.equal(punti.length, 1);
  assert.equal(punti[0].blobs[7], 'telefono');
  assert.ok(!JSON.stringify(punti).includes('iPhone'));
  assert.equal(conta({ STATISTICHE: { writeDataPoint: (p) => punti.push(p) } }, 'visita', { dispositivo: 'frigorifero' }), true);
  assert.equal(punti[1].blobs[7], '');
});
