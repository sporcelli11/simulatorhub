// Classe aggregata del dispositivo (mai identificativi): piattaforma e browser con la versione principale.
// Serve alle capacità del `hello` e alla telemetria tecnica. Si ricava dall'user agent: è un indizio, non una garanzia.

export function deviceClass(ua = globalThis.navigator?.userAgent || ''){
  const platform = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && globalThis.navigator?.maxTouchPoints > 1) ? 'ios'
    : /Android/.test(ua) ? 'android' : /Windows/.test(ua) ? 'windows' : /Mac OS X/.test(ua) ? 'macos' : /Linux/.test(ua) ? 'linux' : 'altro';
  const m = (re, name) => { const x = ua.match(re); return x ? `${name} ${x[1]}` : null; };
  const browser = m(/SamsungBrowser\/(\d+)/, 'samsung') || m(/EdgA?\/(\d+)/, 'edge') || m(/Firefox\/(\d+)/, 'firefox')
    || m(/FxiOS\/(\d+)/, 'firefox') || m(/CriOS\/(\d+)/, 'chrome') || m(/Chrome\/(\d+)/, 'chrome')
    || (/Safari\//.test(ua) ? m(/Version\/(\d+)/, 'safari') : null) || 'altro';
  // browser interni alle app (QR aperto da un'app): possono negare i sensori (docs/VALIDAZIONE.md I8)
  const inApp = /FBAN|FBAV|Instagram|Line\/|WhatsApp|Telegram|MicroMessenger|GSA\//.test(ua) || (platform === 'android' && /; wv\)/.test(ua));
  return { platform, browser, inApp };
}
