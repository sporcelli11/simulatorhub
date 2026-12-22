// Quiz delle feste · le domande. Scritte da zero per Desco (docs/gaming-hub/ricerca/proprieta-intellettuale.md §2:
// i contenuti di gioco sono nostri), in italiano semplice.
// Forma: [domanda, risposta giusta, sbagliata, sbagliata, sbagliata]. LA GIUSTA È SEMPRE LA PRIMA: l'ordine che si vede
// al tavolo lo decide la mescolata (rules.js, setup), mai questo file.
// Regole per chi aggiunge domande (le controlla test/games/quiz.test.mjs):
// - solo fatti sicuri: niente date o primati dubbi, niente domande con due risposte difendibili;
// - domanda al massimo di 90 caratteri, risposte al massimo di 32 (devono stare nei pulsanti del telefono a 360 px);
// - le sbagliate sono plausibili ma chiaramente sbagliate; nessuna risposta ripetuta nella stessa domanda;
// - le domande si aggiungono IN FONDO: l'indice di una domanda è il suo numero nelle partite salvate. Ogni blocco ha
//   la sua categoria (CATEGORIE); per aggiungere a una categoria si apre un blocco nuovo in fondo con la stessa chiave.
const BLOCCHI = [
  // ---- i giorni delle feste ----
  ['feste', [
    ['In che giorno si festeggia il Natale?', '25 dicembre', '24 dicembre', '26 dicembre', '6 gennaio'],
    ['Che giorno è Santo Stefano?', '26 dicembre', '27 dicembre', '24 dicembre', '1 gennaio'],
    ['In che giorno cade l’Epifania?', '6 gennaio', '1 gennaio', '5 gennaio', '2 febbraio'],
    ['In che giorno è la festa dell’Immacolata?', '8 dicembre', '13 dicembre', '6 dicembre', '1 novembre'],
    ['In che giorno si festeggia Santa Lucia?', '13 dicembre', '8 dicembre', '6 dicembre', '21 dicembre'],
    ['In che giorno è San Silvestro?', '31 dicembre', '30 dicembre', '1 gennaio', '26 dicembre'],
    ['In che giorno si festeggia San Nicola?', '6 dicembre', '13 dicembre', '8 dicembre', '26 dicembre'],
    ['Che giorno è la Vigilia di Natale?', '24 dicembre', '23 dicembre', '25 dicembre', '31 dicembre'],
    ['Quanti giorni dopo Natale arriva l’Epifania?', 'Dodici', 'Sette', 'Dieci', 'Quindici'],
    ['Quanti giorni ha dicembre?', '31', '30', '28', '29'],
    ['Come si chiama il periodo che prepara al Natale?', 'Avvento', 'Quaresima', 'Carnevale', 'Pentecoste'],
    ['Quante candele ha la corona dell’Avvento?', 'Quattro', 'Tre', 'Sette', 'Dodici'],
    ['Come si chiama la grande cena del 31 dicembre?', 'Cenone', 'Merenda', 'Colazione', 'Spuntino'],
    ['A che ora comincia l’anno nuovo?', 'A mezzanotte', 'A mezzogiorno', 'All’alba', 'Al tramonto'],
  ]],
  // ---- Babbo Natale, la Befana, il presepe ----
  ['feste', [
    ['Chi tira la slitta di Babbo Natale?', 'Le renne', 'I cavalli', 'I cani', 'Gli asini'],
    ['Da dove entra in casa Babbo Natale, secondo la tradizione?', 'Dal camino', 'Dalla finestra', 'Dalla porta', 'Dal balcone'],
    ['Come si chiama la renna con il naso rosso?', 'Rudolph', 'Cometa', 'Fulmine', 'Saetta'],
    ['Da quale santo viene la figura di Babbo Natale?', 'San Nicola', 'San Martino', 'San Giuseppe', 'San Silvestro'],
    ['In che paese è Rovaniemi, con il villaggio di Babbo Natale?', 'Finlandia', 'Norvegia', 'Svezia', 'Islanda'],
    ['In che città italiana sono le reliquie di San Nicola?', 'Bari', 'Brindisi', 'Lecce', 'Ancona'],
    ['Che cosa porta la Befana ai bambini che non sono stati buoni?', 'Carbone', 'Sassi', 'Sabbia', 'Foglie secche'],
    ['Su che cosa vola la Befana?', 'Una scopa', 'Una slitta', 'Un tappeto', 'Una nuvola'],
    ['Dove mette i dolci la Befana?', 'Nella calza', 'Sotto il cuscino', 'Nel cappello', 'Nell’armadio'],
    ['In che città c’è la festa della Befana di piazza Navona?', 'Roma', 'Milano', 'Firenze', 'Napoli'],
    ['Chi porta i doni ai bambini il 13 dicembre in molte città del Nord?', 'Santa Lucia', 'La Befana', 'San Martino', 'San Giuseppe'],
    ['Quanti sono i Re Magi nella tradizione?', 'Tre', 'Due', 'Quattro', 'Sette'],
    ['Quale di questi NON è un dono dei Re Magi?', 'Argento', 'Oro', 'Incenso', 'Mirra'],
    ['Che cosa guida i Re Magi fino alla capanna?', 'Una stella', 'La luna', 'Un faro', 'Una colomba'],
    ['Quali animali scaldano Gesù Bambino nel presepe?', 'Il bue e l’asinello', 'La pecora e il cane', 'Il cavallo e la capra', 'Il gallo e il gatto'],
    ['In che città nasce Gesù, secondo i Vangeli?', 'Betlemme', 'Nazaret', 'Gerusalemme', 'Gerico'],
    ['Secondo la tradizione, chi fece il primo presepe a Greccio?', 'San Francesco d’Assisi', 'Sant’Antonio da Padova', 'San Benedetto', 'San Nicola'],
    ['In che strada di Napoli ci sono le botteghe dei presepi?', 'San Gregorio Armeno', 'Via Toledo', 'Via Chiaia', 'Via Caracciolo'],
    ['Che cosa vuol dire la parola «Epifania»?', 'Manifestazione', 'Fine delle feste', 'Dono', 'Viaggio'],
    ['Come si chiamano i suonatori di zampogna del periodo di Natale?', 'Zampognari', 'Menestrelli', 'Cantastorie', 'Tamburini'],
  ]],
  // ---- proverbi, canzoni, storie ----
  ['storie', [
    ['«L’Epifania tutte le feste…»: come finisce il proverbio?', 'si porta via', 'le fa cominciare', 'le raddoppia', 'le fa tornare'],
    ['«Natale con i tuoi, Pasqua…»: come finisce il proverbio?', 'con chi vuoi', 'con i nonni', 'con i suoi', 'da soli'],
    ['Chi ha scritto «Canto di Natale»?', 'Charles Dickens', 'Mark Twain', 'Hans Christian Andersen', 'Carlo Collodi'],
    ['Come si chiama l’avaro di «Canto di Natale»?', 'Ebenezer Scrooge', 'Oliver Twist', 'Il Grinch', 'Mastro Geppetto'],
    ['Chi ha scritto la fiaba «La piccola fiammiferaia»?', 'Hans Christian Andersen', 'I fratelli Grimm', 'Charles Perrault', 'Gianni Rodari'],
    ['Chi ha scritto la musica del balletto «Lo schiaccianoci»?', 'Čajkovskij', 'Mozart', 'Verdi', 'Vivaldi'],
    ['Chi ha scritto «Tu scendi dalle stelle»?', 'Sant’Alfonso Maria de’ Liguori', 'San Francesco d’Assisi', 'Giuseppe Verdi', 'Gioachino Rossini'],
    ['«Astro del ciel» è la versione italiana di quale canto?', 'Stille Nacht', 'Jingle Bells', 'Adeste Fideles', 'O Tannenbaum'],
    ['Come si intitola «Bianco Natale» in inglese?', 'White Christmas', 'Silent Night', 'Jingle Bells', 'Last Christmas'],
    ['Come si dice «Buon Natale» in inglese?', 'Merry Christmas', 'Happy Easter', 'Happy New Year', 'Good Night'],
    ['Come si dice «Buon Natale» in spagnolo?', 'Feliz Navidad', 'Feliz Año Nuevo', 'Buenas Noches', 'Buen Provecho'],
    ['Come si dice «Buon Natale» in francese?', 'Joyeux Noël', 'Bonne Année', 'Bon Appétit', 'Bonne Nuit'],
    ['In che città si tiene il Concerto di Capodanno del Musikverein?', 'Vienna', 'Salisburgo', 'Berlino', 'Praga'],
    ['Quale teatro di Venezia ha il suo Concerto di Capodanno?', 'La Fenice', 'La Scala', 'Il San Carlo', 'Il Regio'],
    ['In che città americana scende la sfera di Times Square a Capodanno?', 'New York', 'Chicago', 'Boston', 'Los Angeles'],
    ['In Spagna, quanti chicchi d’uva si mangiano a mezzanotte di Capodanno?', 'Dodici', 'Sette', 'Tre', 'Ventiquattro'],
    ['In che stagione cade il Natale in Australia?', 'Estate', 'Inverno', 'Autunno', 'Primavera'],
  ]],
  // ---- piante e addobbi ----
  ['casa', [
    ['Di solito, che albero si usa come albero di Natale?', 'L’abete', 'La quercia', 'Il cipresso', 'Il pioppo'],
    ['Quale pianta con le foglie rosse si regala a Natale?', 'La stella di Natale', 'Il ciclamino', 'Il geranio', 'La rosa'],
    ['Sotto quale pianta ci si bacia durante le feste?', 'Il vischio', 'L’agrifoglio', 'Il pungitopo', 'L’abete'],
    ['Quale di queste piante ha foglie che pungono e bacche rosse?', 'L’agrifoglio', 'Il vischio', 'Il pino', 'L’edera'],
    ['Di che colore sono le bacche del vischio?', 'Bianche', 'Rosse', 'Blu', 'Nere'],
  ]],
  // ---- la cucina delle feste ----
  ['cucina', [
    ['Di che città è tipico il panettone?', 'Milano', 'Verona', 'Torino', 'Napoli'],
    ['Di che città è tipico il pandoro?', 'Verona', 'Milano', 'Siena', 'Genova'],
    ['Di che città è tipico il panforte?', 'Siena', 'Firenze', 'Pisa', 'Perugia'],
    ['Di che città sono tipici gli struffoli?', 'Napoli', 'Palermo', 'Bari', 'Roma'],
    ['Di che città è tipico il pandolce?', 'Genova', 'Venezia', 'Bologna', 'Cagliari'],
    ['Di che città è tipico lo zampone?', 'Modena', 'Torino', 'Firenze', 'Napoli'],
    ['Quale città è famosa per il torrone?', 'Cremona', 'Como', 'Ravenna', 'Trieste'],
    ['Di che regione sono le cartellate?', 'Puglia', 'Piemonte', 'Liguria', 'Veneto'],
    ['Di che regione è lo zelten?', 'Trentino-Alto Adige', 'Sicilia', 'Sardegna', 'Lazio'],
    ['Di che regione è il parrozzo?', 'Abruzzo', 'Calabria', 'Umbria', 'Friuli-Venezia Giulia'],
    ['Che cosa c’è nel panettone classico?', 'Uvetta e canditi', 'Crema e cioccolato', 'Noci e miele', 'Mele e cannella'],
    ['Che forma ha il pandoro?', 'Una stella', 'Una ciambella', 'Una cupola', 'Un cuore'],
    ['Che cosa si spolvera sul pandoro?', 'Zucchero a velo', 'Cacao', 'Cannella', 'Farina di cocco'],
    ['Con che cosa si ricoprono gli struffoli?', 'Miele', 'Cioccolato', 'Panna', 'Marmellata'],
    ['Di che cosa è fatto il torrone classico?', 'Miele, albume e mandorle', 'Latte, cacao e nocciole', 'Farina, uova e burro', 'Riso, latte e cannella'],
    ['Che cosa sono i ricciarelli?', 'Biscotti di mandorle', 'Formaggi freschi', 'Pasta ripiena', 'Funghi secchi'],
    ['Quale dolce di Natale ha la forma di un tronco?', 'Il tronchetto', 'Il pandoro', 'Il torrone', 'Il panforte'],
    ['Di che cosa sono fatti i marron glacé?', 'Castagne', 'Noci', 'Mandorle', 'Albicocche'],
    ['Che cosa sono le caldarroste?', 'Castagne arrostite', 'Patate fritte', 'Mandorle tostate', 'Mele cotte'],
    ['Che cosa si mangia a Capodanno come portafortuna, per tradizione?', 'Lenticchie', 'Carciofi', 'Zucchine', 'Melanzane'],
    ['In che cosa è insaccato lo zampone?', 'Nella zampa del maiale', 'In una foglia di vite', 'In una crosta di pane', 'Nel budello di agnello'],
    ['Di che carne è fatto il cotechino?', 'Maiale', 'Manzo', 'Pollo', 'Agnello'],
    ['A Bologna, per tradizione, come si mangiano i tortellini a Natale?', 'In brodo', 'Al ragù', 'Al pesto', 'Al forno'],
    ['Che pesce è il capitone della Vigilia napoletana?', 'Un’anguilla', 'Un tonno', 'Un merluzzo', 'Una trota'],
    ['Che cos’è il baccalà?', 'Merluzzo sotto sale', 'Tonno affumicato', 'Salmone marinato', 'Sardina fritta'],
    ['Che bevanda calda si fa con vino rosso e spezie?', 'Vin brulé', 'Spritz', 'Limoncello', 'Sangria'],
    ['Quale di questi frutti matura d’inverno?', 'Il mandarino', 'La pesca', 'La ciliegia', 'L’albicocca'],
  ]],
  // ---- l'inverno ----
  ['casa', [
    ['In che mese comincia l’inverno in Italia?', 'Dicembre', 'Novembre', 'Gennaio', 'Ottobre'],
    ['In che mese c’è il giorno più corto dell’anno in Italia?', 'Dicembre', 'Gennaio', 'Novembre', 'Febbraio'],
    ['Qual è il mese più corto dell’anno?', 'Febbraio', 'Gennaio', 'Dicembre', 'Novembre'],
    ['Quante punte ha un cristallo di neve?', 'Sei', 'Quattro', 'Cinque', 'Otto'],
    ['A quanti gradi centigradi gela l’acqua?', '0 gradi', '10 gradi', '4 gradi', '100 gradi'],
    ['Quale di questi animali va in letargo d’inverno?', 'Il ghiro', 'La volpe', 'Il lupo', 'La lepre'],
    ['Di solito, con che cosa si fa il naso del pupazzo di neve?', 'Una carota', 'Una patata', 'Una mela', 'Una pigna'],
    ['Quale di questi sport si gioca sul ghiaccio?', 'Il curling', 'La pallavolo', 'Il canottaggio', 'La scherma'],
    ['Come si chiama la pioggia che cade in chicchi di ghiaccio?', 'Grandine', 'Brina', 'Rugiada', 'Nebbia'],
    ['Come si chiama il velo di ghiaccio sui prati nelle mattine fredde?', 'Brina', 'Grandine', 'Rugiada', 'Foschia'],
    ['Quale vento freddo soffia su Trieste?', 'La bora', 'Lo scirocco', 'Il libeccio', 'Il maestrale'],
    ['Da quale albero vengono le castagne?', 'Il castagno', 'La quercia', 'Il noce', 'Il faggio'],
  ]],
  // ---- tombola e giochi di carte ----
  ['giochi', [
    ['Quanti numeri ha la tombola?', '90', '75', '100', '60'],
    ['Nella tombola, quanti numeri ha una cartella?', '15', '10', '12', '20'],
    ['Nella tombola, come si chiamano due numeri usciti sulla stessa riga?', 'Ambo', 'Terno', 'Coppia', 'Duetto'],
    ['Nella tombola, quanti numeri servono per un terno?', 'Tre', 'Due', 'Quattro', 'Cinque'],
    ['Nella tombola, quattro numeri sulla stessa riga: che premio è?', 'Quaterna', 'Cinquina', 'Terno', 'Poker'],
    ['Nella smorfia napoletana, che numero è «la paura»?', '90', '47', '13', '17'],
    ['Nella smorfia napoletana, che numero è «Natale»?', '25', '24', '12', '6'],
    ['Nella smorfia napoletana, che numero è «il morto che parla»?', '48', '47', '90', '33'],
    ['Quante carte ha il mazzo napoletano?', '40', '52', '36', '32'],
    ['Quali sono i semi delle carte napoletane?', 'Coppe, denari, spade e bastoni', 'Cuori, quadri, fiori e picche', 'Coppe, ori, fiori e spade', 'Sole, luna, stelle e spade'],
    ['Nel mazzo napoletano, che numero ha il re?', '10', '8', '9', '12'],
    ['Quante carte ha un mazzo francese senza i jolly?', '52', '40', '54', '48'],
    ['Nella Scopa, quale carta è il settebello?', 'Il sette di denari', 'Il sette di coppe', 'L’asso di denari', 'Il re di denari'],
    ['Nella Scopa, quante carte riceve ognuno all’inizio?', 'Tre', 'Quattro', 'Cinque', 'Dieci'],
    ['Nella Scopa, quante carte si mettono in tavola all’inizio?', 'Quattro', 'Tre', 'Cinque', 'Due'],
    ['Nello Scopone, in quanti si gioca?', 'Quattro', 'Due', 'Tre', 'Sei'],
    ['Nella Briscola, quanti punti vale l’asso?', '11', '10', '4', '3'],
    ['Nella Briscola, quanti punti vale il tre?', '10', '11', '3', '4'],
    ['Quanti punti ci sono in tutto nel mazzo della Briscola?', '120', '100', '90', '61'],
    ['Nella Briscola, quante carte ha in mano ogni giocatore?', 'Tre', 'Quattro', 'Cinque', 'Dieci'],
    ['A Briscola in due, quanti punti servono almeno per vincere?', '61', '60', '51', '120'],
    ['Nel Tressette, qual è la carta più forte di ogni seme?', 'Il tre', 'L’asso', 'Il re', 'Il due'],
    ['Nel Sette e mezzo, quanto vale il fante?', 'Mezzo punto', 'Un punto', 'Otto punti', 'Zero'],
    ['Nel Sette e mezzo, che cosa succede se superi sette e mezzo?', 'Sballi', 'Fai scopa', 'Bussi', 'Raddoppi'],
    ['Nella Scala 40, quanti punti servono per aprire?', '40', '30', '50', '21'],
    ['Nel Burraco, quante carte servono almeno per fare un burraco?', 'Sette', 'Cinque', 'Sei', 'Otto'],
    ['Nei giochi di carte, chi è il mazziere?', 'Chi dà le carte', 'Chi segna i punti', 'Chi gioca per ultimo', 'Chi vince la mano'],
    ['Quanto fa la somma di due facce opposte di un dado?', 'Sette', 'Sei', 'Otto', 'Cinque'],
    ['Quante caselle ha il gioco dell’oca classico?', '63', '90', '50', '100'],
    ['Nella dama italiana, quante pedine ha ognuno all’inizio?', '12', '16', '8', '10'],
  ]],
  // ---- aggiunte il 20/12/2026, con le categorie: canzoni, storie e usanze ----
  ['storie', [
    ['«Din don dan» è la versione italiana di quale canzone?', 'Jingle Bells', 'White Christmas', 'Last Christmas', 'Stille Nacht'],
    ['In che lingua è stato scritto per primo «Astro del ciel»?', 'Tedesco', 'Inglese', 'Latino', 'Francese'],
    ['In che lingua si canta «Adeste Fideles»?', 'Latino', 'Greco', 'Tedesco', 'Spagnolo'],
    ['In che paese per Santa Lucia si sfila con le candele in testa?', 'Svezia', 'Spagna', 'Grecia', 'Portogallo'],
    ['In che città è ambientato «Canto di Natale» di Dickens?', 'Londra', 'Parigi', 'Dublino', 'Edimburgo'],
    ['«Anno nuovo…»: come finisce il proverbio?', 'vita nuova', 'casa nuova', 'amici nuovi', 'festa nuova'],
    ['Chi ha scritto la canzone «Last Christmas»?', 'George Michael', 'Elton John', 'Freddie Mercury', 'Paul McCartney'],
    ['Chi canta «All I Want for Christmas Is You»?', 'Mariah Carey', 'Whitney Houston', 'Céline Dion', 'Madonna'],
    ['Chi ha inventato il personaggio del Grinch?', 'Dr. Seuss', 'Roald Dahl', 'Walt Disney', 'Charles Dickens'],
  ]],
  // ---- aggiunte il 20/12/2026, con le categorie: l'inverno e la casa ----
  ['casa', [
    ['Di solito, che cosa si mette in cima all’albero di Natale?', 'Una stella', 'Una campana', 'Un fiocco', 'Una candela'],
    ['Quale di questi animali vive al Polo Nord?', 'L’orso polare', 'Il pinguino imperatore', 'Il canguro', 'Il cammello'],
    ['In che città italiana ci sono state le Olimpiadi invernali del 2006?', 'Torino', 'Cortina d’Ampezzo', 'Milano', 'Bolzano'],
    ['Quale sport sulla neve si fa con una tavola sola?', 'Lo snowboard', 'Lo sci di fondo', 'Il bob', 'Il pattinaggio'],
    ['Che cosa misura il termometro?', 'La temperatura', 'La pioggia', 'Il vento', 'Il peso'],
    ['Come si chiama la casa di ghiaccio dei popoli dell’Artico?', 'Iglù', 'Baita', 'Capanna', 'Palafitta'],
    ['Quale di questi alberi resta verde anche d’inverno?', 'L’abete', 'Il castagno', 'Il pioppo', 'Il tiglio'],
    ['Come si chiama la neve che scende in massa da una montagna?', 'Valanga', 'Frana', 'Grandine', 'Bufera'],
  ]],
];

/** Le categorie, nell'ordine dei pulsanti (rules.js, opzione «categoria»). Ognuna ha almeno 23 domande: le 20 di una
 *  partita lunga più le 3 dello spareggio. */
export const CATEGORIE = Object.freeze(['feste', 'cucina', 'giochi', 'storie', 'casa']);

/** Le domande, in fila: [domanda, giusta, sbagliata, sbagliata, sbagliata]. */
export const DOMANDE = Object.freeze(BLOCCHI.flatMap(([, d]) => d));
/** La categoria di ogni domanda, allo stesso indice di DOMANDE. */
export const CATEGORIA = Object.freeze(BLOCCHI.flatMap(([c, d]) => d.map(() => c)));
