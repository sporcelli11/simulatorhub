// Informativa sulla privacy e sui cookie in inglese (30/12/2026). Il piano Essentials di Iubenda ha una lingua sola e le
// sue condizioni non permettono di copiarne i testi: queste righe sono scritte da noi, con le stesse informazioni
// dell'informativa italiana di Iubenda, che resta quella che vale. Il nome del titolare sta solo su Iubenda.
// Se cambia l'informativa italiana (un servizio, un dato, un tempo) si cambia anche qui.
// La build la copia in .inglese/apps/hub/src/privacy-inglese.js; la usano le toppe di conto.js in codice.txt.

export const ITALIANA = 'https://www.iubenda.com/privacy-policy/88262218';
const fuori = (href, testo) => `<a href="${href}" target="_blank" rel="noopener">${testo}</a>`;
const SCRIVI = '<a href="mailto:privacy@desco.games">privacy@desco.games</a>';
const CLOUDFLARE = fuori('https://www.cloudflare.com/privacypolicy/', 'Privacy policy');
const GOOGLE = fuori('https://policies.google.com/privacy', 'Privacy policy');
const MICROSOFT = fuori('https://privacy.microsoft.com/privacystatement', 'Privacy policy');

const TITOLARE = { titolo: 'Who is responsible for your data', punti: [
  `Desco is run by one person, who is the data controller. You can find their name at the top of ${fuori(ITALIANA, 'the Italian policy')}. Their address is piazza della Repubblica, 76125 Trani (BT), Italy.`,
  `For any question about your data, write to ${SCRIVI}. A person reads the emails and replies in Italian.`,
] };

export const NOTA = `This is the English version of our privacy policy, updated on 30 December 2026. It gives you the same information as ${fuori(ITALIANA, 'the Italian policy')}, which is the one that counts.`;
export const NOTA_COOKIE = `This is the English version of our cookie policy, updated on 30 December 2026. It gives you the same information as ${fuori(`${ITALIANA}/cookie-policy`, 'the Italian policy')}, which is the one that counts.`;

export const PRIVACY = [
  TITOLARE,
  { titolo: 'What data we collect', punti: [
    'Some data arrives by itself when you use Desco: your IP address, information about your browser and device, your language, usage data and what cookies and similar tools save.',
    'Other data you give us when you create an account: first and last name, sex, date of birth, email, password, country and city.',
    'You need to give us the data we ask for to use the service. When something is optional we say so, and you can leave it out without losing anything. If you’re not sure what is required, write to us.',
    'If you give us data about other people, you are responsible for it.',
  ] },
  { titolo: 'Why we use it', punti: [
    { testo: 'We use your data to run Desco, to meet our legal duties, to answer the authorities, to protect our rights and those of our users, and to find fraud and abuse. In particular, we use it to:', voci: [
      'deliver the pages quickly and share the traffic among servers;', 'keep spam and bots away;', 'let you sign up and sign in;', 'contact you;', 'count visits and games.'] },
    'If you ask for news about Desco, your email goes on a list for messages that may also be promotional. You can stop them from your profile at any time.',
  ] },
  { titolo: 'Which services handle your data', punti: [
    `<b>Cloudflare</b> (Cloudflare, Inc., United States) delivers the site and filters all its traffic. Because its servers are in many countries, it’s hard to say exactly where the content passes. ${CLOUDFLARE}`,
    `<b>Cloudflare Turnstile</b> (Cloudflare, Inc., United States) protects the forms from bots. It uses your IP address, browser information, a browser fingerprint and usage data. ${CLOUDFLARE}`,
    `<b>Cloudflare Web Analytics</b> (Cloudflare, Inc., United States) counts visits without identifying you, and only if you accept. It uses usage data, device information and your language. ${CLOUDFLARE}`,
    `<b>Google Hosted Libraries</b> (Google LLC, United States, or Google Ireland Limited, Ireland) sends the program that connects the TV with Chromecast. It uses usage data and tracking tools. ${GOOGLE}`,
    `<b>Google sign-in</b> (Google Ireland Limited, Ireland) and <b>Microsoft sign-in</b> (Microsoft Corporation, United States) let you in with an account you already have, only if you choose them. ${GOOGLE.replace('Privacy policy', 'Google’s privacy policy')}, ${MICROSOFT.replace('Privacy policy', 'Microsoft’s privacy policy')}`,
    'The other services we use for accounts are in the summary at the top of this page: Neon for the database, Cloudflare for the emails, and Have I Been Pwned for the password check.',
  ] },
  { titolo: 'Where and how we handle it', punti: [
    'We handle your data with computers and take suitable security measures, so that nobody can see, change, spread or destroy it without permission.',
    'Besides the controller, your data may be seen by people who help run Desco and by outside providers, such as those that host the site. Where needed, they are appointed as data processors. You can ask us for the up-to-date list.',
    'Your data is handled where the controller works and where these providers are. This may be a country other than yours, also outside the European Union. You can ask us what the transfer is based on and how the data is protected.',
  ] },
  { titolo: 'How long we keep it', punti: [
    'We keep your data for as long as it’s needed for the purpose we collected it for. The summary at the top of this page gives the exact times for tables, leagues and accounts.',
    'Data needed for a contract with you stays until the contract is completed. Data we use for a legitimate interest stays until that interest is met. Data we use because you agreed stays until you change your mind.',
    'We may have to keep some data for longer if the law or an authority requires it. After that we delete it, and from then on you can no longer ask to see, correct, move or delete it.',
  ] },
  { titolo: 'What the law lets us do', punti: [
    { testo: 'We only use your data when at least one of these is true:', voci: [
      'you agreed, for one or more specific purposes;', 'we need it for a contract with you, or for steps before the contract;', 'a law requires it;', 'it’s needed for a task in the public interest or for the exercise of public powers given to the controller;', 'we or someone else have a legitimate interest.'] },
    'You can always ask us which of these applies to a specific use, and whether giving us the data is required by law or by a contract.',
  ] },
  { titolo: 'Your rights', punti: [
    { testo: 'Under the European data protection regulation (GDPR), within the limits of the law, you can:', voci: [
      'take back your consent at any time;', 'object to a use of your data that isn’t based on your consent;', 'know what data we have about you and get a copy;', 'check it and have it corrected;', 'ask us to limit its use, so that we only store it;', 'have it deleted;',
      'receive it in a common format that a computer can read or, where technically possible, have it sent to someone else;', 'complain to your data protection authority or go to court.'] },
    'When we use your data in the public interest or for a legitimate interest, you can object for reasons linked to your own situation. If we used it for direct marketing, you could object at any time, for free and without giving a reason, and we would stop.',
    `To use your rights, write to ${SCRIVI}. It’s free, and we reply as soon as we can, within one month at most. If your data went to someone else, we tell them about corrections, deletions and limits, unless that’s impossible or takes a disproportionate effort. If you ask, we tell you who they are.`,
  ] },
  { titolo: 'Other things to know', punti: [
    'We may use your data in court, or to prepare a case, if someone misuses Desco. We may have to give data to the authorities if they order it.',
    'To work and to be maintained, Desco and the services it uses may record system logs, which can contain personal data such as an IP address.',
    'For a specific service we may give you more information when you need it. You can also ask us for anything that isn’t written here.',
    'We may change this policy. We say so on this page and, if possible, on Desco or with a message to you. If a change concerns something you agreed to, we ask you again when needed.',
    'Desco uses cookies and similar tools: read the <a href="#/testi/cookie" data-nav>cookie policy</a>.',
  ] },
];

export const COOKIE = [
  TITOLARE,
  { titolo: 'What cookies are', punti: [
    'Cookies are small pieces of data that a site saves in your browser. Other tools do a similar job, for example by saving data on your phone or by recognising a browser from its features. Here we call them all “cookies and similar tools”.',
  ] },
  { titolo: 'What Desco uses because it’s necessary', punti: [
    'Desco uses technical cookies and similar tools that are strictly necessary for the site to work: the account cookie, and the data that stays on your phone (name, animal, preferences).',
    `<b>Cloudflare</b> (Cloudflare, Inc., United States) delivers the site and filters its traffic. Its cookies are _cfuvid (no set expiry) and cf_clearance (30 minutes). ${CLOUDFLARE}`,
    `<b>Cloudflare Turnstile</b> (Cloudflare, Inc., United States) protects the forms from bots. Its cookie is cf_clearance (30 minutes). ${CLOUDFLARE}`,
    `<b>Google Hosted Libraries</b> (Google LLC, United States, or Google Ireland Limited, Ireland) sends the program that connects the TV with Chromecast. ${GOOGLE}`,
  ] },
  { titolo: 'What Desco uses to keep in touch', punti: [
    'If you ask for news about Desco, your email goes on a list for messages that may also be promotional. For this we handle your email, usage data and tracking tools.',
  ] },
  { titolo: 'Statistics', punti: [
    'Desco counts your visit only if you accept, with two Cloudflare tools that don’t use cookies: Workers Analytics Engine and Web Analytics.',
  ] },
  { titolo: 'How to change your mind', punti: [
    'You can accept or refuse the statistics, and change your choice whenever you like, with the button at the bottom of this page.',
    'For the tools of other companies, you can use the choices described in their privacy policies or write to them.',
    'In your browser’s settings you can see, block and delete cookies and similar tools, but you can’t choose by category. On a phone, look also at the settings about advertising and tracking.',
    'You’re free to refuse. If you block the necessary tools, some parts of Desco may not work.',
    `For the duration of the other tools, look at the policies of the companies above or write to ${SCRIVI}.`,
  ] },
];

/** Gli articoli numerati, con la forma dei termini (articoliHTML in conto.js). */
export const documentoHTML = (sezioni) => sezioni.map((x, i) => `<section class="conto-articolo"><h2 class="conto-sezione">${i + 1}. ${x.titolo}</h2>${x.punti.map((p, k) =>
  `<div class="conto-punto"><span class="conto-numero">${i + 1}.${k + 1}</span><div><p>${p.testo || p}</p>${p.voci ? `<ul>${p.voci.map((v, n) => `<li><span>${'abcdefghij'[n]})</span> ${v}</li>`).join('')}</ul>` : ''}</div></div>`).join('')}</section>`).join('');
