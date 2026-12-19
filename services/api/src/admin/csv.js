// CSV per le esportazioni della console: separatore «;» (Excel in italiano), BOM per gli accenti, e difesa dalle
// formule (una cella che comincia con = + - @ o un carattere di controllo riceve un apostrofo davanti).

const cella = (v) => {
  if (v == null) return '';
  let s = v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** intestazioni: nomi delle colonne; righe: array di array. → testo CSV */
export function csv(intestazioni, righe){
  return '\uFEFF' + [intestazioni, ...righe].map((r) => r.map(cella).join(';')).join('\r\n') + '\r\n';
}

export function rispostaCsv(nome, testo){
  return new Response(testo, { status: 200, headers: {
    'content-type': 'text/csv; charset=utf-8',
    'content-disposition': `attachment; filename="${nome.replace(/[^a-z0-9._-]/gi, '-')}"`,
    'cache-control': 'no-store',
  } });
}
