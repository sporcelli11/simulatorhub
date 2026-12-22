// Tombola · le Smorfie: il nome di ogni numero, come lo chiama chi estrae. Non sono regole (opzione `smorfia`, una scelta
// del tavolo): cambia come si annuncia il numero, a voce, sulla TV e sui telefoni, e che cosa succede nella stanza (scene.js).
// Fonti: Wikipedia, «La smorfia» (https://it.wikipedia.org/wiki/La_smorfia), tabelle «I numeri della smorfia a Napoli» e
// «I numeri della smorfia in Sicilia» (quest'ultima dalla «smorfia trapanisa» dell'Associazione per la tutela delle
// tradizioni popolari di Trapani), lette il 19/12/2026. Ricerca: docs/gaming-hub/ricerca/tombole-regionali.md.
// DA RILEGGERE su un'edizione a stampa prima del lancio (giochi-delle-feste.md §2.4): Wikipedia non cita una fonte per
// ogni riga, e alcune grafie cambiano da edizione a edizione.
//
// Smorfia «di famiglia»: Desco si gioca anche con i bambini. Le figure volgari o allusive, e quelle che parlano di
// impiccati, ammazzati o disabilità, non hanno il nome (fam: false): per quei numeri si chiama soltanto il numero.
// La Smorfia intera, per adulti, non c'è ancora (scelta da fare con Sergio).
//
// Ogni voce: [nome nel dialetto, nome in italiano, figura disegnata (chiave di FIGURE in figure-smorfia.js) o ''].

/** null = numero senza nome nella Smorfia di famiglia. */
const NO = null;

const NAPOLETANA = [
  null,
  ['L’Italia', 'l’Italia', 'italia'],
  ['’A criatura', 'la bambina', 'bambina'],
  ['’A jatta', 'la gatta', 'gatto'],
  ['’O puorco', 'il maiale', 'maiale'],
  ['’A mano', 'la mano', 'mano'],
  NO,
  ['’O vasetto', 'il vaso di creta', 'vaso'],
  ['’A Madonna', 'la Madonna', ''],
  ['’A figliata', 'la figliolanza', ''],
  ['’E fasule', 'i fagioli', 'fagioli'],
  ['’E surice', 'i topolini', 'topo'],
  ['’O surdato', 'il soldato', 'soldato'],
  ['Sant’Antuono', 'Sant’Antonio', ''],
  ['’O ’mbriaco', 'l’ubriaco', 'fiasco'],
  ['’O guaglione', 'il ragazzo', ''],
  NO,
  ['’A disgrazzia', 'la sfortuna', ''],
  ['’O sanghe', 'il sangue', 'sangue'],
  ['’A resata', 'la risata', 'risata'],
  ['’A festa', 'la festa', 'festa'],
  NO,
  NO, // 22: il pazzo
  NO, // 23: lo scemo
  ['’E gguardie', 'le guardie', 'guardie'],
  ['Natale', 'Natale', 'natale'],
  ['Nanninella', 'la piccola Anna', 'bambina'],
  ['’O càntaro', 'il pitale', ''],
  NO,
  NO,
  NO,
  ['’O patrone ’e casa', 'il padrone di casa', 'chiave'],
  ['’O capitone', 'il capitone', 'capitone'],
  ['L’anne ’e Cristo', 'gli anni di Cristo', ''],
  ['’A capa', 'la testa', ''],
  ['L’auciello', 'l’uccellino', 'uccellino'],
  ['’E castagnelle', 'le nacchere', 'nacchere'],
  ['’O monaco', 'il monaco', 'monaco'],
  ['’E mazzate', 'le botte', 'bastone'],
  NO,
  NO, // 40: l'ernia (giochi-delle-feste.md §2.4); prima qui c'era «la noia», una traduzione sbagliata
  ['’O curtiello', 'il coltello', 'coltello'],
  ['’O ccafè', 'il caffè', 'caffe'],
  NO,
  ['’E cancelle', 'la prigione', 'sbarre'],
  ['’O vino bbuono', 'il vino buono', 'fiasco'],
  NO, // 46: il denaro (le parole sul denaro restano fuori dai testi di Desco)
  ['’O muorto', 'il morto', 'candela'],
  ['’O muorto che pparla', 'il morto che parla', 'fantasma'],
  ['’O piezzo ’e carne', 'la carne', ''],
  ['’O ppane', 'il pane', 'pane'],
  ['’O ciardino', 'il giardino', 'albero'],
  ['’A mamma', 'la mamma', ''],
  ['’O viecchio', 'il vecchio', 'vecchio'],
  ['’O cappiello', 'il cappello', 'cappello'],
  ['’A musica', 'la musica', 'musica'],
  ['’A caduta', 'la caduta', ''],
  NO,
  ['’O paccotto', 'il pacco', 'pacco'],
  NO,
  ['’O lamiento', 'il lamento', ''],
  ['’O cacciatore', 'il cacciatore', ''],
  NO,
  ['’A sposa', 'la sposa', 'sposa'],
  ['’A sciammerìa', 'la marsina', ''],
  ['’O chianto', 'il pianto', 'lacrima'],
  ['’E ddoje zetelle', 'le due zitelle', ''],
  NO,
  ['’A zuppa cotta', 'la zuppa cotta', 'pentola'],
  NO,
  ['’O palazzo', 'il palazzo', 'palazzo'],
  NO,
  ['’A maraviglia', 'lo stupore', 'meraviglia'],
  ['’O spitale', 'l’ospedale', 'ospedale'],
  ['’A rotta', 'la grotta', ''],
  ['Pulecenella', 'Pulcinella', 'pulcinella'],
  ['’A funtana', 'la fontana', 'fontana'],
  ['’E diavulille', 'i diavoletti', 'diavoletto'],
  NO,
  ['’O mariuolo', 'il ladro', 'ladro'],
  ['’A vocca', 'la bocca', 'bocca'],
  ['’E sciure', 'i fiori', 'fiore'],
  ['’A tavula ’mbandita', 'la tavola imbandita', 'tavola'],
  ['’O maletiempo', 'il maltempo', 'pioggia'],
  ['’A chiesa', 'la chiesa', 'chiesa'],
  ['Ll’aneme d’’o priatorio', 'le anime del Purgatorio', ''],
  ['’A puteca', 'la bottega', ''],
  ['’E perucchie', 'i pidocchi', ''],
  ['’E casecavalle', 'i caciocavalli', 'caciocavallo'],
  ['’A vecchia', 'la vecchia', 'vecchia'],
  ['’A paura', 'la paura', 'paura'],
];

const SICILIANA = [
  null,
  ['Pippineddu', 'piccolo Giuseppe', ''],
  ['U vasu', 'il bacio', ''],
  ['U attu', 'il gatto', 'gatto'],
  ['U porcu', 'il maiale', 'maiale'],
  ['A manu', 'la mano', 'mano'],
  ['U cani', 'il cane', 'cane'],
  ['U libbru', 'il libro', 'libro'],
  ['A Mmaculata', 'l’Immacolata', ''],
  NO,
  ['L’aneddu', 'l’anello', 'anello'],
  ['I corna ru ’nsalataru', 'le corna dell’insalataio', ''],
  ['Campanedda', 'la campanella', 'campana'],
  ['Santa Lucia', 'Santa Lucia', ''],
  ['U mbriacu', 'l’ubriaco', 'fiasco'],
  ['A strata', 'la strada', ''],
  ['Si rici e nun si fa', 'si dice e non si fa', ''],
  ['A risgrazia', 'la disgrazia', ''],
  ['U sangu', 'il sangue', 'sangue'],
  ['San Giuseppi', 'San Giuseppe', ''],
  ['U picciriddu', 'il bambino', 'bambina'],
  ['A fimmina', 'la donna', ''],
  NO, // 22: il pazzo
  NO,
  ['A Viggilia', 'la vigilia di Natale', ''],
  ['Natali', 'Natale', 'natale'],
  ['A vecchia', 'la vecchia', 'vecchia'],
  ['U cantaru', 'il vaso da notte', ''],
  ['A sciarra', 'la lite', ''],
  ['San Petru e Paulu', 'San Pietro e Paolo', ''],
  ['L’omu', 'l’uomo', ''],
  ['Stu misi', 'questo mese', ''],
  ['U poveru', 'il povero', ''],
  ['L’anni du Signuri', 'gli anni di Cristo', ''],
  ['Carnilivari', 'Carnevale', 'festa'],
  ['U lampu', 'il lampo', 'lampo'],
  ['L’acidduzzu', 'l’uccellino', 'uccellino'],
  ['A scupetta', 'il fucile', ''],
  ['A strummula', 'la trottola', 'trottola'],
  ['U chiacchiruni', 'il chiacchierone', ''],
  NO,
  ['U cuteddu', 'il coltello', 'coltello'],
  ['L’avvisatu', 'colui che è stato avvisato', ''],
  ['U addu', 'il gallo', 'gallo'],
  ['Ricotta cavura', 'la ricotta calda', 'ricotta'],
  ['A Befana', 'la Befana', 'befana'],
  ['A scarpa', 'la scarpa', 'scarpa'],
  ['Mortu chi parla', 'il morto che parla', 'fantasma'],
  ['U sbirru', 'il poliziotto', ''],
  ['U pisciaru', 'il pescivendolo', 'pesce'],
  ['A nassa', 'la nassa', ''],
  ['U lupu', 'il lupo', ''],
  ['U riggimentu', 'il reggimento', ''],
  ['U pani', 'il pane', 'pane'],
  ['L’alofaru', 'il garofano', 'fiore'],
  ['U vecchiu', 'il vecchio', 'vecchio'],
  ['A rosa', 'la rosa', 'fiore'],
  ['U giuvini', 'il giovane', ''],
  ['A cacocciula', 'il carciofo', 'carciofo'],
  ['A casa', 'la casa', 'casa'],
  ['U babbaluciu', 'la lumaca', 'lumaca'],
  ['U scarparu', 'il calzolaio', ''],
  NO,
  ['A zita', 'la fidanzata', ''],
  ['U purpu', 'il polpo', 'polpo'],
  ['U cuntu', 'il racconto', 'libro'],
  ['Le du schiette', 'le due zitelle', ''],
  ['I filìna', 'le ragnatele', ''],
  ['A pasta', 'la pasta', 'pasta'],
  NO,
  ['U viddanu', 'il contadino', ''],
  ['U tirrenu', 'il terreno', ''],
  ['A rota', 'la ruota', 'ruota'],
  ['A bussula', 'la bussola', ''],
  ['A rutta', 'la grotta', ''],
  ['U bisognu', 'l’aiuto', ''],
  ['A scala', 'la scala', 'scala'],
  ['U riavulu', 'il diavolo', 'diavoletto'],
  NO,
  ['A musca', 'la mosca', 'mosca'],
  NO,
  NO,
  ['A rota di mulini', 'la ruota del mulino', 'mulino'],
  ['A cuccìa', 'la cuccìa', 'cuccia'],
  ['U casciùni', 'il cassetto', ''],
  ['L’armi du priatoriu', 'le anime del Purgatorio', ''],
  ['A putìa', 'la bottega', ''],
  ['Piscari', 'pescare', 'pesce'],
  NO,
  ['U surciu', 'il topo', 'topo'],
  ['U scantu', 'lo spavento', 'paura'],
];

/** Le Smorfie del tavolo, per l'opzione `smorfia`. */
export const SMORFIE = Object.freeze({ napoletana: NAPOLETANA, siciliana: SICILIANA });

/** Il nome del numero nella Smorfia scelta: { dial, it, fig } o null (solo numeri, o figura che la Smorfia di famiglia
 *  lascia senza nome). */
export function figuraDi(smorfia, n){
  const voce = SMORFIE[smorfia]?.[n];
  return voce ? { dial: voce[0], it: voce[1], fig: voce[2] } : null;
}

const UNITA = ['', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici',
  'tredici', 'quattordici', 'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove'];
const DECINE = ['', '', 'venti', 'trenta', 'quaranta', 'cinquanta', 'sessanta', 'settanta', 'ottanta', 'novanta'];
/** Il numero in lettere, da 1 a 90, come lo dice chi estrae: «Novanta», «Ventuno», «Ottantotto». */
export function inLettere(n){
  if (n < 20) return cap(UNITA[n]);
  const d = DECINE[Math.floor(n / 10)], u = n % 10;
  if (!u) return cap(d);
  return cap((u === 1 || u === 8 ? d.slice(0, -1) : d) + (u === 3 ? 'tré' : UNITA[u]));
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** Il nome di un numero a questo tavolo: quello scritto dalla famiglia (casa: { 22: 'Zio Peppe' }) vale al posto di quello
 *  della Smorfia scelta. → { dial, it, fig } o null (il numero non ha nome). Il nome di casa non ha figura: se in casa il
 *  90 è «Nonna Pina», niente paura, né a voce né nella stanza. Le partite salvate prima dell'opzione non la hanno: valgono
 *  come «Smorfia napoletana». */
export function nomeNumero(smorfia, casa, n){
  if (n == null) return null;
  const nome = casa?.[n];
  return nome ? { dial: nome, it: nome, fig: '', casa: true } : figuraDi(smorfia ?? 'napoletana', n);
}

/** I dodici numeri che fanno succedere qualcosa (scene.js): la scena è della FIGURA, non del numero, così vale anche dove
 *  la stessa figura ha un altro numero (il lampo è il 35 in Sicilia) e non parte se la famiglia ha cambiato nome. */
export const SCENA_DI = Object.freeze({ paura: 'paura', natale: 'neve', candela: 'candela', fantasma: 'fantasma', diavoletto: 'diavoletti', gatto: 'gatta',
  pulcinella: 'pulcinella', risata: 'risata', festa: 'festa', capitone: 'capitone', caffe: 'caffe', pioggia: 'temporale', lampo: 'temporale' });
