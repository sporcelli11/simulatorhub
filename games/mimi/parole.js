// Mimi · le parole da mimare. Scritte da noi per Desco (10/12/2026, rifatte il 22/12/2026: da 300 a più di 600).
// Che cosa può entrare: si mima senza parlare, la conoscono bambini e nonni, sta in 30 caratteri. Che cosa no: marchi,
// persone vere, titoli di film, canzoni e programmi, parole ferme (l'armadio, la tovaglia, il vischio) e parole che
// quasi si equivalgono (autista, tassista e guidare; tazza e bicchiere): fanno litigare su chi ha indovinato.
// Le fiabe sono quelle antiche, con parole nostre. Ogni parola sta una volta sola in tutto l'elenco: la prova in
// test/games/mimi.test.mjs guarda anche i doppioni travestiti («il lupo» e «lupo»).
//
// Ogni categoria ha tre difficoltà: 1 facili (un gesto basta), 2 medie, 3 difficili. Servono a due cose: il mazzo «Per i
// più piccoli» prende solo le facili, e il mazzo si mescola in modo che ogni turno abbia lo stesso misto (rules.js,
// mescolaParole). I proverbi sono tutti difficili, così ne esce al più uno ogni tanto.
//
// L'indice di una parola in PAROLE è il suo nome nello stato della partita e nel registro delle mosse. Se l'elenco
// cambia, una partita già cominciata va avanti con altre parole (gli indici restano validi finché l'elenco non si
// accorcia) ma non si rigioca più dal seme.

export const CATEGORIE = Object.freeze([
  { id: 'animali', nome: 'Animali', parole: [
    ['gatto', 'cane', 'gallina', 'mucca', 'cavallo', 'maiale', 'coniglio', 'scimmia', 'elefante', 'giraffa',
      'leone', 'canguro', 'pinguino', 'serpente', 'rana', 'farfalla', 'ape', 'pesce', 'squalo', 'gufo',
      'orso', 'topo', 'coccodrillo', 'granchio', 'tartaruga', 'uccellino', 'lumaca', 'pulcino'],
    ['zanzara', 'ragno', 'delfino', 'polpo', 'pappagallo', 'aquila', 'cigno', 'lupo', 'scoiattolo', 'riccio',
      'pipistrello', 'cammello', 'asino', 'formica', 'foca', 'picchio', 'struzzo', 'pavone', 'talpa', 'balena',
      'toro', 'mosca', 'bruco', 'pecora', 'tigre'],
    ['lucciola', 'camaleonte', 'fenicottero', 'bradipo', 'medusa', 'cavalluccio marino', 'castoro'],
  ] },
  { id: 'mestieri', nome: 'Mestieri', parole: [
    ['cuoco', 'dentista', 'pompiere', 'pittore', 'ballerina', 'pagliaccio', 'mago', 'parrucchiera', 'fotografo', 'cantante',
      'pescatore', 'postino', 'maestra', 'dottore', 'imbianchino', 'astronauta'],
    ['pizzaiolo', 'vigile', 'muratore', 'idraulico', 'falegname', 'meccanico', 'giardiniere', 'sarta', 'cameriere', 'barista',
      'violinista', 'direttore d’orchestra', 'giocoliere', 'marinaio', 'bagnino', 'arbitro', 'spazzacamino', 'contadino', 'detective', 'domatore',
      'equilibrista', 'giudice'],
    ['calzolaio', 'scultore', 'veterinario', 'orologiaio', 'apicoltore', 'ipnotizzatore', 'palombaro', 'vasaio', 'arrotino'],
  ] },
  { id: 'azioni', nome: 'Azioni', parole: [
    ['dormire', 'russare', 'sbadigliare', 'starnutire', 'ridere', 'piangere', 'lavarsi i denti', 'pettinarsi', 'farsi la doccia', 'vestirsi',
      'mangiare gli spaghetti', 'lavare i piatti', 'stirare', 'spazzare', 'telefonare', 'fare una foto', 'guidare', 'andare in bicicletta', 'saltare la corda', 'ballare',
      'suonare la chitarra', 'suonare il pianoforte', 'applaudire', 'salutare', 'avere caldo', 'soffiarsi il naso', 'fare il solletico', 'mangiare un gelato', 'gonfiare un palloncino', 'camminare all’indietro',
      'fare la linguaccia', 'bere con la cannuccia', 'mandare un bacio', 'lavarsi le mani'],
    ['allacciarsi le scarpe', 'bere il caffè', 'apparecchiare', 'stendere i panni', 'annaffiare i fiori', 'leggere il giornale', 'scrivere una lettera', 'aspettare l’autobus', 'arrampicarsi', 'remare',
      'fischiare', 'ripararsi dalla pioggia', 'piantare un chiodo', 'cambiare una lampadina', 'fare la valigia', 'farsi la barba', 'mettersi il rossetto', 'portare a spasso il cane', 'cullare un neonato', 'cambiare il pannolino',
      'montare una tenda', 'camminare al buio', 'spingere l’automobile', 'fare benzina', 'pesare la frutta', 'fare l’occhiolino', 'camminare sui tacchi', 'infilarsi i calzini', 'cercare le chiavi', 'tagliare le cipolle'],
    ['infilare l’ago', 'fare la spesa', 'spolverare', 'mettere le lenti a contatto', 'mandare un messaggio', 'fare finta di niente', 'origliare alla porta', 'accordare il violino'],
  ] },
  { id: 'sport', nome: 'Sport e giochi', parole: [
    ['calcio', 'pallacanestro', 'tennis', 'nuoto', 'sci', 'pugilato', 'bowling', 'surf', 'equitazione', 'tiro alla fune',
      'nascondino', 'mosca cieca', 'girotondo', 'altalena', 'scivolo', 'aquilone', 'braccio di ferro', 'karate', 'bolle di sapone', 'trottola'],
    ['pallavolo', 'tuffi', 'sollevamento pesi', 'scherma', 'tiro con l’arco', 'golf', 'bocce', 'biliardo', 'ginnastica', 'yoga',
      'freccette', 'morra cinese', 'salto in alto', 'corsa a ostacoli', 'corsa nei sacchi', 'giocare a campana', 'scacchi', 'videogioco', 'monopattino', 'paracadutismo',
      'rigore', 'guardie e ladri', 'acchiapparella', 'gioco delle sedie'],
    ['lancio del peso', 'vela', 'alpinismo', 'rugby', 'baseball', 'pallanuoto', 'staffetta', 'nuoto sincronizzato', 'salto con l’asta', 'ruba bandiera',
      'andare al rallentatore'],
  ] },
  { id: 'casa', nome: 'Cose di casa', parole: [
    ['letto', 'specchio', 'sveglia', 'telecomando', 'forbici', 'martello', 'ombrello', 'occhiali', 'spazzolino', 'asciugacapelli',
      'sapone', 'ventaglio', 'campanello', 'forchetta', 'chiave', 'aspirapolvere', 'cuscino'],
    ['frigorifero', 'forno', 'lavatrice', 'mattarello', 'grattugia', 'cavatappi', 'scala', 'padella', 'rubinetto', 'frullatore',
      'cacciavite', 'sedia a dondolo', 'zanzariera', 'bilancia', 'ascensore', 'macchina da cucire', 'annaffiatoio', 'orologio a cucù', 'termometro', 'cerotto',
      'cassaforte', 'computer', 'amaca'],
    ['scolapasta', 'attaccapanni', 'tenda della doccia', 'tostapane', 'lucchetto', 'imbuto', 'metro', 'interruttore', 'serranda', 'caricabatterie'],
  ] },
  { id: 'cibo', nome: 'Cose da mangiare', parole: [
    ['pizza', 'banana', 'limone', 'uovo', 'anguria', 'zucchero filato', 'pannocchia', 'panino', 'lecca lecca', 'popcorn'],
    ['peperoncino', 'polenta', 'minestra bollente', 'spiedini', 'cozze', 'ciliegie', 'gomma da masticare', 'macedonia', 'carciofo', 'cocco',
      'formaggio che puzza', 'tiramisù', 'piadina', 'lasagne', 'purè'],
    ['risotto', 'condire l’insalata', 'girare la frittata', 'melagrana'],
  ] },
  { id: 'luoghi', nome: 'Luoghi', parole: [
    ['spiaggia', 'scuola', 'piscina', 'zoo', 'circo', 'castello', 'montagna', 'giostra'],
    ['cinema', 'teatro', 'palestra', 'aeroporto', 'biblioteca', 'ospedale', 'museo', 'stazione', 'discoteca', 'ristorante',
      'campeggio', 'fattoria', 'deserto', 'sala d’attesa', 'spogliatoio', 'supermercato', 'foresta', 'mercato del pesce', 'montagne russe'],
    ['isola deserta', 'labirinto', 'grotta', 'torre di Pisa', 'bagno occupato', 'polo nord', 'sottomarino', 'vulcano'],
  ] },
  { id: 'fiabe', nome: 'Fiabe e fantasia', parole: [
    ['strega', 'drago', 're', 'principessa', 'fantasma', 'pirata', 'gigante', 'sirena', 'robot', 'mostro sotto il letto',
      'i tre porcellini', 'Cappuccetto Rosso', 'bacchetta magica'],
    ['Cenerentola', 'fata', 'cavaliere', 'vampiro', 'mummia', 'orco', 'unicorno', 'scarpetta di cristallo', 'tappeto volante', 'lampada magica',
      'mela avvelenata', 'il gatto con gli stivali', 'il lupo e i sette capretti', 'baciare il ranocchio', 'gnomo', 'lupo mannaro', 'la principessa sul pisello', 'il brutto anatroccolo', 'specchio magico'],
    ['la lepre e la tartaruga', 'la volpe e l’uva', 'la cicala e la formica', 'il pifferaio magico', 'Pollicino', 'il cavallo di Troia', 'il soldatino di piombo'],
  ] },
  { id: 'proverbi', nome: 'Proverbi e modi di dire', parole: [
    [],
    [],
    ['chi dorme non piglia pesci', 'l’unione fa la forza', 'can che abbaia non morde', 'in bocca al lupo', 'dormire come un ghiro', 'due piccioni con una fava', 'chi va piano va sano', 'ride bene chi ride ultimo', 'non svegliare il can che dorme', 'l’abito non fa il monaco',
      'avere la testa fra le nuvole', 'cercare un ago nel pagliaio', 'mettere i bastoni fra le ruote', 'prendere un granchio', 'rompere il ghiaccio', 'camminare sulle uova', 'acqua in bocca', 'cadere dalle nuvole', 'arrampicarsi sugli specchi', 'lacrime di coccodrillo',
      'salvare capra e cavoli', 'avere le mani bucate', 'fare orecchie da mercante', 'un pesce fuor d’acqua', 'avere le mani in pasta', 'stringere la cinghia', 'tirare le orecchie', 'avere le farfalle in pancia', 'mordersi la lingua'],
  ] },
  { id: 'scenette', nome: 'Scenette', parole: [
    ['pestare una gomma', 'scivolare su una buccia', 'scacciare una mosca', 'camminare nel fango', 'avere il singhiozzo', 'sbattere il mignolo', 'fare le facce allo specchio'],
    ['perdere l’autobus', 'dormire in treno', 'il primo giorno di scuola', 'chiudersi fuori casa', 'la porta che non si apre', 'svegliarsi in ritardo', 'il bucato che esce rosa', 'il cane che non vuole uscire', 'il cruciverba difficile', 'copiare in classe',
      'il fidanzato timido', 'aprire un barattolo duro', 'il vicino rumoroso', 'il maglione stretto', 'un sasso nella scarpa', 'camminare controvento'],
    ['dimenticare il pin', 'parlare con le piante', 'rompere il vaso della nonna', 'montare un mobile', 'la sposa in ritardo', 'ballare un lento', 'cercare gli occhiali in testa', 'la dieta del lunedì', 'il massaggio che fa male'],
  ] },
  { id: 'feste', nome: 'Feste', parole: [
    ['soffiare le candeline', 'torta di compleanno', 'maschera', 'coriandoli'],
    ['uovo di Pasqua', 'stelle filanti', 'lanciare il bouquet', 'lancio del riso', 'zucca di Halloween', 'pentolaccia'],
    ['festa a sorpresa', 'sfilata di Carnevale', 'pesce d’aprile'],
  ] },
  { id: 'natale', nome: 'Natale', parole: [
    ['Babbo Natale', 'Befana', 'albero di Natale', 'renna', 'slitta', 'pupazzo di neve', 'palle di neve', 'stella cometa', 'campane', 'angelo',
      'candela', 'calza della Befana', 'scartare un regalo', 'scrivere la letterina', 'sacco dei regali', 'sciarpa', 'guanti', 'berretto di lana', 'pattinare sul ghiaccio', 'panettone',
      'cioccolata calda', 'sbucciare un mandarino', 'tombola', 'elfo', 'orsacchiotto', 'bambola', 'trenino', 'tamburo', 'trombetta', 'appendere le palline',
      'giocare a carte', 'abbracciare la nonna', 'mangiare troppo', 'avere freddo', 'fiocco di neve', 'camino', 'pastorello', 'fuochi d’artificio', 'cantare in coro', 'cavallo a dondolo',
      'naso rosso dal freddo', 'leccarsi le dita', 'scaldarsi le mani', 'spalare la neve', 'dormire sul divano', 'macchinina', 'mettersi il pigiama', 'bussare alla porta', 'tapparsi le orecchie', 'mescolare le carte',
      'caramella', 'fare silenzio', 'saltare di gioia', 'mettersi il cappotto', 'battere i denti', 'suonare la campanella'],
    ['stella sull’albero', 'accendere le lucine', 'sbrogliare le lucine', 'montare l’albero', 'l’albero che cade', 'il gatto sull’albero', 'incartare un regalo', 'fare il fiocco', 'scuotere il pacco', 'nascondere i regali',
      'zampognaro', 're magi', 'il bue e l’asinello', 'costruire il presepe', 'cenone', 'mordere il torrone', 'schiaccianoci', 'tortellini', 'stendere la sfoglia', 'infornare i biscotti',
      'bruciare l’arrosto', 'tagliare il panettone', 'castagne', 'lenticchie', 'brindisi', 'stappare la bottiglia', 'conto alla rovescia', 'aspettare la mezzanotte', 'trenino di Capodanno', 'ballare a Capodanno',
      'trovare il carbone', 'la calza bucata', 'scendere dal camino', 'foto di famiglia', 'il nonno che russa', 'la zia che bacia tutti', 'il regalo sbagliato', 'recitare la poesia', 'recita di Natale', 'aspettare Babbo Natale',
      'biglietto d’auguri', 'portare troppi pacchi', 'la fila alla cassa', 'mercatino di Natale', 'bacio sotto il vischio', 'angelo nella neve', 'bufera di neve', 'scivolare sul ghiaccio', 'snowboard', 'seggiovia',
      'igloo', 'cane da slitta', 'ghiacciolo', 'scuotere il pandoro', 'borsa dell’acqua calda', 'mettersi gli scarponi', 'carillon', 'puzzle', 'telefonare ai nonni', 'arrivano i parenti',
      'cercare i regali nascosti', 'distribuire i regali', 'girare la polenta', 'scottarsi la lingua', 'dare da mangiare alla renna', 'scrollarsi la neve di dosso', 'estrarre i numeri', 'sbirciare le carte', 'il puntale che cade', 'cappello che vola via',
      'tirare la slitta', 'la pallina che si rompe', 'slacciarsi la cintura', 'addormentarsi a tavola', 'macchiare la tovaglia', 'sudare davanti al forno', 'aiutare la nonna in cucina'],
    ['il regalo riciclato', 'fingere che il regalo piaccia', 'i regali all’ultimo minuto', 'le lucine che non vanno', 'calendario dell’avvento', 'palla di vetro con la neve', 'omino di pan di zenzero', 'casetta di marzapane', 'buoni propositi', 'pungitopo',
      'Babbo Natale incastrato', 'Babbo Natale a dieta', 'la renna raffreddata', 'sognare i regali', 'il cugino che vince sempre', 'il bis che non finisce mai', 'litigarsi l’ultima fetta', 'gli avanzi del cenone', 'la bilancia dopo le feste', 'guardare la neve che cade'],
  ] },
].map((c) => Object.freeze({ ...c, parole: Object.freeze(c.parole.map((l) => Object.freeze(l))) })));

/** Tutte le parole in fila: l'indice è il nome della parola nello stato. → [{ testo, categoria (id), livello 1-3 }] */
export const PAROLE = Object.freeze(CATEGORIE.flatMap((c) => c.parole.flatMap((l, i) => l.map((testo) => Object.freeze({ testo, categoria: c.id, livello: i + 1 })))));

/** Il nome di una categoria come si legge sul telefono del mimo. */
export const nomeCategoria = (id) => CATEGORIE.find((c) => c.id === id)?.nome || '';

/** Le categorie con parole facili. Lo legge ancora tools/qa/audit-giochi/feste.mjs; il gioco usa solo il livello. */
export const PER_PICCOLI = Object.freeze(CATEGORIE.filter((c) => c.parole[0].length).map((c) => c.id));
