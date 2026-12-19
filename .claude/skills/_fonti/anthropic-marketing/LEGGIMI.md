# Skill di marketing di Anthropic (installate il 19/12/2026)

Fonte: plugin «Marketing» di Anthropic, versione 1.2.0, repository ufficiale
https://github.com/anthropics/knowledge-work-plugins (cartella `marketing`, commit `cda82fc` del 18/12/2026), lo stesso
del catalogo «Anthropic Directory». Licenza Apache 2.0 (`LICENSE` qui accanto).

Installate nel progetto, senza modifiche al testo: `campaign-plan`, `content-creation`, `draft-content`,
`brand-review`, `performance-report` (in `.claude/skills/<nome>/SKILL.md`).

Esaminate prima di installarle: sono solo istruzioni in Markdown, senza script, comandi o hook. NON è installato il
file `.mcp.json` del plugin, che aggiungerebbe 13 collegamenti esterni (Slack, Canva, Figma, HubSpot, Amplitude,
Notion, Ahrefs, Similarweb, Klaviyo, Supermetrics, Google Calendar, Gmail): a Desco non servono e ognuno chiederebbe un
accesso. Dove le skill dicono «~~nome del servizio» (vedi `CONNECTORS.md` qui accanto) si lavora senza quel servizio.

Non installate: `competitive-brief`, `email-sequence`, `seo-audit` dello stesso plugin; il plugin «Social Media &
Scheduling» di Poptin (partner del catalogo, licenza MIT, solo Markdown) è stato letto e scartato perché le sue schede
sono brevi e spingono i prodotti di Poptin.

Per Desco le skill si usano insieme a `scrittura-desco` (voce, parole vietate, regole del progetto in CLAUDE.md), che
vale sopra di loro: nessuna funzione inventata, nessun dato inventato, mai «soldi», «scommessa», «vincita».
