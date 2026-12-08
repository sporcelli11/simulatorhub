// Desco · il filtro dei nomi (piano «Ora», 07/12/2026): il nome al tavolo arriva fino a 16 lettere e lo vedono tutti,
// anche i bambini davanti alla TV. Qui le parole offensive più comuni in italiano (e qualcuna in inglese), confrontate
// dopo aver tolto accenti, numeri al posto delle lettere e lettere ripetute. Si controlla parola per parola, per non
// bloccare cognomi e paesi che contengono una sillaba sbagliata. Non è perfetto: per il resto il capotavola può
// cambiare un nome o togliere un posto (services/table, «rinomina» e «togli»).

// parole intere (dopo la pulizia)
const INTERE = ['cazzo', 'cazzi', 'cazzone', 'cazzona', 'minchia', 'minchione', 'figa', 'fica', 'figone', 'fregna', 'mona',
  'merda', 'merdoso', 'stronzo', 'stronza', 'stronzi', 'troia', 'troie', 'troiona', 'cazzata', 'cazzate', 'cazzaro', 'puttana', 'puttane', 'zoccola', 'baldracca',
  'mignotta', 'vacca', 'culo', 'culattone', 'frocio', 'froci', 'finocchio', 'ricchione', 'recchione', 'checca', 'negro',
  'negri', 'negra', 'terrone', 'terroni', 'polentone', 'zingaro', 'ebreo', 'handicappato', 'mongoloide', 'ritardato',
  'coglione', 'cogliona', 'coglioni', 'vaffanculo', 'fanculo', 'bastardo', 'bastarda', 'porco', 'porca',
  'porcodio', 'porcamadonna', 'dio', 'madonna', 'cristo', 'diocane', 'dioporco', 'pompino', 'sega', 'segaiolo',
  'scopata', 'trombata', 'fottuto', 'fottiti', 'pene', 'vagina', 'tette', 'zinne', 'nazi', 'nazista', 'hitler',
  'duce', 'mussolini', 'fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'nigger', 'nigga', 'fag', 'faggot', 'whore',
  'slut', 'rape', 'stupro', 'stupratore', 'pedofilo', 'suicidio', 'ammazzati', 'muori', 'crepa'];
// radici: bloccano ogni parola che comincia così (abbastanza lunghe da non toccare parole innocue: niente «cazz» né «troi», che sono
// anche in Cazzaniga e Troiano)
const RADICI = ['minchi', 'stronz', 'puttan', 'zoccol', 'mignott', 'coglion', 'vaffancul', 'fancul', 'frocio',
  'ricchion', 'porcodi', 'porcamad', 'diocan', 'dioporc', 'fott', 'merd', 'bastard', 'fuck', 'nigg', 'pedofil'];

const SET = new Set(INTERE);
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' };

/** Le parole del nome, pulite: minuscole, senza accenti, numeri al posto delle lettere tradotti, lettere ripetute una sola volta. */
export function paroleNome(nome){
  const base = String(nome ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[01345789@$!]/g, (c) => LEET[c] || c);
  const parole = base.split(/[^a-z]+/).filter(Boolean);
  // anche il nome tutto attaccato («c a z z o», «s.t.r.o.n.z.o»)
  const tutto = parole.join('');
  return [...new Set([...parole, tutto])].map((p) => p.replace(/(.)\1+/g, '$1')).concat(parole);
}

/** Il nome contiene una parola offensiva? (vale anche con le lettere ripetute: «cazzzo», «c4zz0»). */
export function nomeOffensivo(nome){
  const parole = paroleNome(nome);
  return parole.some((p) => SET.has(p) || SET.has(p.replace(/(.)\1+/g, '$1$1')) || RADICI.some((r) => p.startsWith(r) || p.replace(/(.)\1+/g, '$1').startsWith(r.replace(/(.)\1+/g, '$1'))));
}
