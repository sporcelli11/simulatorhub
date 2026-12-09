// Indirizzo di chi chiama e sua impronta per il registro di sicurezza.
// - Nel Worker l'indirizzo è in CF-Connecting-IP, scritto da Cloudflare (il client non può cambiarlo). Intestazioni
//   come X-Forwarded-For si ignorano: le scrive chi vuole.
// - In Node (server di sviluppo) lo passa l'adattatore, dalla connessione.
// - Nel database va solo un'impronta con chiave della rete ridotta (/24 IPv4, /48 IPv6): serve a riconoscere una
//   raffica dalla stessa rete, non a sapere chi è (docs/piattaforma/07-dati-personali.md).

export function ipDi(request, ctx = {}){
  if (ctx.ip) return String(ctx.ip);
  return request.headers.get('cf-connecting-ip') || 'sconosciuto';
}

/** Rete ridotta: 203.0.113.77 → 203.0.113.0/24 · 2001:db8:1:2::5 → 2001:db8:1::/48 */
export function reteRidotta(ip){
  const s = String(ip || '').replace(/^::ffff:/, '');
  const v4 = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.\d{1,3}$/);
  if (v4) return `${v4[1]}.${v4[2]}.${v4[3]}.0/24`;
  if (s.includes(':')){
    const [testa] = s.split('::');
    const gruppi = s.includes('::') ? testa.split(':').filter(Boolean) : s.split(':');
    while (gruppi.length < 3) gruppi.push('0');
    return `${gruppi.slice(0, 3).map((g) => g.toLowerCase().replace(/^0+(?=.)/, '')).join(':')}::/48`;
  }
  return 'sconosciuto';
}

const chiaviHmac = new Map();
async function chiave(segreto, scopo){
  const k = `${scopo}\u0000${segreto}`;
  if (!chiaviHmac.has(k)){
    // «tavolata:» resta: cambiarlo cambierebbe tutte le impronte già salvate (limiti e registri)
    chiaviHmac.set(k, crypto.subtle.importKey('raw', new TextEncoder().encode(`tavolata:${scopo}:${segreto}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']));
  }
  return chiaviHmac.get(k);
}

/** HMAC-SHA-256 esadecimale di un testo, con una chiave derivata dal segreto e dallo scopo. */
export async function impronta(testo, segreto, scopo){
  const firma = await crypto.subtle.sign('HMAC', await chiave(segreto, scopo), new TextEncoder().encode(testo));
  return Array.from(new Uint8Array(firma), (x) => x.toString(16).padStart(2, '0')).join('');
}

/** Impronta della rete ridotta per security_events.ip_hash (32 cifre esadecimali). */
export const improntaIp = async (ip, segreto) => (await impronta(reteRidotta(ip), segreto, 'ip')).slice(0, 32);
