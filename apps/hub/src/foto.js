// Le schermate vere delle partite (apps/public/foto/<id>-tv.webp e <id>-tel.webp): la TV e il telefono dello stesso
// tavolo nello stesso momento. Si vedono nella testata dell'Inizio e nella pagina di ogni gioco. Le fa
// tools/e2e/foto-sito.mjs da partite giocate davvero: quando un tavolo cambia aspetto si rifanno da lì.
const TV = 'width="800" height="450"', TEL = 'width="300" height="610"';
export const HA_FOTO = new Set(['tombola', 'cucu', 'cavadduzzu', 'quiz', 'sette-e-mezzo', 'mercante-in-rete', 'oca', 'mimi', 'asino', 'trentuno', 'nomi-cose-citta', 'briscola', 'scopa', 'scala-40', 'tressette', 'scopone', 'rubamazzo', 'ramino', 'briscola-chiamata', 'cirulla', 'scopa-15', 'traversone', 'dama', 'scacchi', 'domino', 'backgammon', 'diecimila']);
/** subito: è nella prima schermata e si scarica senza aspettare lo scorrimento (ma dopo gli stili: con la priorità alta
 *  ritardava la prima schermata su una rete lenta); le altre si caricano quando servono. */
const img = (id, quale, misura, { classe = '', alt = '', subito = false }) => `<img${classe ? ` class="${classe}"` : ''} src="/foto/${id}-${quale}.webp" alt="${alt}" ${misura} decoding="async" ${subito ? '' : 'loading="lazy"'}>`;
export const fotoTV = (id, o = {}) => img(id, 'tv', TV, o);
export const fotoTel = (id, o = {}) => img(id, 'tel', TEL, o);
