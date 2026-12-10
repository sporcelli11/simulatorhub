// Mimi · le parole da mimare. Scritte da zero per Desco (10/12/2026): niente titoli di film, marchi o persone vere.
// Parole che si possono mimare senza parlare e che conoscono bambini e nonni. Sei categorie da 50 parole.
// Ogni parola sta in una sola categoria e non si ripete (prova in test/games/mimi.test.mjs).
// L'ordine di una partita lo decide il `rng` di setup (rules.js); qui l'elenco è fisso: l'indice di una parola
// nell'elenco PAROLE è il suo nome nello stato della partita, quindi le parole nuove si aggiungono IN FONDO alla
// loro categoria solo insieme a un cambio di versione delle partite salvate (oggi non ce ne sono).

export const CATEGORIE = Object.freeze([
  { id: 'animali', nome: 'Animali', parole: [
    'gatto', 'cane', 'gallina', 'mucca', 'cavallo', 'maiale', 'pecora', 'coniglio', 'scimmia', 'elefante',
    'giraffa', 'leone', 'canguro', 'pinguino', 'serpente', 'rana', 'tartaruga', 'farfalla', 'ape', 'zanzara',
    'ragno', 'pesce', 'squalo', 'delfino', 'granchio', 'polpo', 'lumaca', 'gufo', 'pappagallo', 'aquila',
    'anatra', 'cigno', 'gallo', 'tacchino', 'orso', 'lupo', 'volpe', 'scoiattolo', 'riccio', 'topo',
    'pipistrello', 'coccodrillo', 'cammello', 'asino', 'capra', 'formica', 'lucertola', 'foca', 'picchio', 'struzzo',
  ] },
  { id: 'mestieri', nome: 'Mestieri', parole: [
    'cuoco', 'pizzaiolo', 'panettiere', 'barbiere', 'parrucchiera', 'dottore', 'dentista', 'infermiera', 'maestra', 'pompiere',
    'vigile', 'poliziotto', 'postino', 'muratore', 'imbianchino', 'idraulico', 'elettricista', 'falegname', 'meccanico', 'contadino',
    'pescatore', 'pastore', 'giardiniere', 'sarta', 'calzolaio', 'cameriere', 'barista', 'gelataio', 'macellaio', 'fruttivendolo',
    'fotografo', 'pittore', 'scultore', 'violinista', 'direttore d’orchestra', 'cantante', 'ballerina', 'attore', 'pagliaccio', 'mago',
    'giocoliere', 'pilota', 'autista', 'tassista', 'astronauta', 'marinaio', 'bagnino', 'arbitro', 'spazzacamino', 'veterinario',
  ] },
  { id: 'azioni', nome: 'Azioni', parole: [
    'dormire', 'russare', 'sbadigliare', 'starnutire', 'ridere', 'piangere', 'lavarsi i denti', 'pettinarsi', 'farsi la doccia', 'vestirsi',
    'allacciarsi le scarpe', 'mangiare gli spaghetti', 'bere il caffè', 'cucinare', 'apparecchiare', 'lavare i piatti', 'stirare', 'spazzare', 'spolverare', 'stendere i panni',
    'annaffiare i fiori', 'leggere il giornale', 'scrivere una lettera', 'telefonare', 'fare una foto', 'guardare la TV', 'guidare', 'andare in bicicletta', 'aspettare l’autobus', 'fare l’autostop',
    'correre', 'saltare la corda', 'arrampicarsi', 'remare', 'ballare', 'cantare', 'suonare la chitarra', 'suonare il pianoforte', 'applaudire', 'fischiare',
    'salutare', 'abbracciare', 'fare la spesa', 'ripararsi dalla pioggia', 'avere freddo', 'avere caldo', 'infilare l’ago', 'piantare un chiodo', 'cambiare una lampadina', 'fare la valigia',
  ] },
  { id: 'sport', nome: 'Sport e giochi', parole: [
    'calcio', 'pallavolo', 'pallacanestro', 'tennis', 'tennis da tavolo', 'nuoto', 'tuffi', 'sci', 'pattinaggio', 'ciclismo',
    'corsa a ostacoli', 'salto in alto', 'salto in lungo', 'lancio del peso', 'sollevamento pesi', 'pugilato', 'judo', 'karate', 'scherma', 'tiro con l’arco',
    'golf', 'bowling', 'bocce', 'biliardo', 'canottaggio', 'vela', 'surf', 'equitazione', 'ginnastica', 'yoga',
    'alpinismo', 'rugby', 'baseball', 'hockey', 'pallanuoto', 'maratona', 'staffetta', 'tiro alla fune', 'braccio di ferro', 'lotta',
    'nascondino', 'mosca cieca', 'morra cinese', 'girotondo', 'altalena', 'scivolo', 'aquilone', 'freccette', 'calcio balilla', 'trottola',
  ] },
  { id: 'casa', nome: 'Cose di casa', parole: [
    'sedia', 'tavolo', 'letto', 'cuscino', 'coperta', 'armadio', 'specchio', 'lampada', 'orologio', 'sveglia',
    'campanello', 'televisore', 'telecomando', 'radio', 'frigorifero', 'forno', 'lavatrice', 'mattarello', 'aspirapolvere', 'scopa',
    'secchio', 'spugna', 'pentola', 'padella', 'mestolo', 'scolapasta', 'grattugia', 'cavatappi', 'forchetta', 'coltello',
    'cucchiaio', 'bicchiere', 'bottiglia', 'caffettiera', 'tazza', 'tovaglia', 'forbici', 'martello', 'cacciavite', 'scala',
    'chiave', 'ombrello', 'valigia', 'occhiali', 'pettine', 'spazzolino', 'asciugamano', 'sapone', 'asciugacapelli', 'ventaglio',
  ] },
  { id: 'feste', nome: 'Feste', parole: [
    'albero di Natale', 'presepe', 'stella cometa', 'Babbo Natale', 'renna', 'slitta', 'regalo', 'fiocco', 'pallina di Natale', 'candela',
    'panettone', 'torrone', 'spumante', 'brindisi', 'tombola', 'cenone', 'fuochi d’artificio', 'Befana', 'calza della Befana', 'carbone',
    'camino', 'neve', 'pupazzo di neve', 'palla di neve', 'sciarpa', 'guanti', 'zampognaro', 'coro', 'campane', 'angelo',
    're magi', 'vischio', 'ghirlanda', 'biglietto d’auguri', 'letterina', 'tortellini', 'mandarino', 'schiaccianoci', 'mezzanotte', 'conto alla rovescia',
    'trenino di Capodanno', 'coriandoli', 'stelle filanti', 'maschera', 'uovo di Pasqua', 'torta di compleanno', 'soffiare le candeline', 'palloncino', 'girandola', 'lanterna',
  ] },
].map((c) => Object.freeze({ ...c, parole: Object.freeze(c.parole) })));

/** Tutte le parole in fila: l'indice è il nome della parola nello stato. → [{ testo, categoria (id) }] */
export const PAROLE = Object.freeze(CATEGORIE.flatMap((c) => c.parole.map((testo) => Object.freeze({ testo, categoria: c.id }))));

/** Il nome di una categoria come si legge sul telefono del mimo. */
export const nomeCategoria = (id) => CATEGORIE.find((c) => c.id === id)?.nome || '';

/** Le categorie adatte anche ai più piccoli (opzione «parole» di rules.js). */
export const PER_PICCOLI = Object.freeze(['animali', 'azioni', 'casa']);
