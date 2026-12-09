// Le pagine per le TV Samsung fino al 2017 (motore web del 2013, DECISIONI G17) usano solo JavaScript ES5:
// app Desco per la TV (apps/tv-samsung) e pagina che il telefono offre alla TV (apps/android, assets/tv).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const leggi = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const script = (html) => [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
const SENZA_COMMENTI = (js) => js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');

const PAGINE = {
  'app per la TV': leggi('apps/tv-samsung/desco-tv.js'),
  'pagina del telefono per la TV': script(leggi('apps/android/app/src/main/assets/tv/index.html')),
};

for (const [nome, js] of Object.entries(PAGINE)){
  test(`${nome}: niente sintassi dopo ES5`, () => {
    const pulito = SENZA_COMMENTI(js);
    for (const [cosa, re] of [['freccia', /=>/], ['let', /\blet\s/], ['const', /\bconst\s/], ['classe', /\bclass\s/],
      ['modello di testo', /`/], ['spread', /\.\.\./], ['?.', /\?\./], ['??', /\?\?/], ['fetch', /\bfetch\(/], ['Promise', /\bPromise\b/]]){
      assert.ok(!re.test(pulito), `${nome}: ${cosa}`);
    }
    assert.doesNotThrow(() => new vm.Script(js), 'si legge');
  });
}

test('app per la TV: ascolta «apri» sul canale di Desco e risponde «pronta»; ID uguale a quello dell\'app Android', () => {
  const js = PAGINE['app per la TV'];
  assert.match(js, /channels\/it\.desco\.tavolo/);
  assert.match(js, /event === 'apri'/);
  assert.match(js, /event: 'pronta'/);
  const config = leggi('apps/tv-samsung/config.xml');
  const id = /<tizen:application id="([^"]+)"/.exec(config)[1];
  assert.match(leggi('apps/android/app/src/main/java/it/desco/app/TvSamsung.java'), new RegExp(`APP_TV = "${id.replace('.', '\\.')}"`));
});
