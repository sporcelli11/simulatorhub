# CLAUDE.md · istruzioni permanenti per ogni agente (SimulatorHub)

Repository: `sporcellifitp/simulatorhub`. Progetto **indipendente**: piattaforma **web** multi-gioco, aperta a tutti,
per uso **domestico**. Lo smartphone è il controller di movimento (pagina web, nessuna app da installare); lo schermo è
il browser del computer (anche collegato alla TV). Visione e decisioni dell'utente: `docs/DECISIONI.md`.

## Separazione dal simulatore di tennis

- Il simulatore di tennis NATPF (`sporcellifitp/fitp-simulator`) è un progetto separato: **non si modifica, non si
  unisce, non se ne importa codice**. Si può solo leggere come fonte di lezioni (rapporti in
  `docs/riferimenti/audit-simulatore-tennis/`). Dati o idee riprese vanno riscritte qui con la provenienza annotata.
- Niente funzioni di fiera o stand (postazioni, staff, ledwall, LAN dedicata, chiosco): non sono una priorità e non
  devono condizionare l'architettura.

## Prima di iniziare

1. Leggere `docs/AGENT_HANDOFF.md` (stato, prossimo passo, domande aperte) e `docs/VALIDAZIONE.md` (che cosa è
   verificato e a quale livello).
2. `git fetch`, `git status -sb`, `git log --oneline -10`: se repository e documenti divergono, vale il repository.

## Durante il lavoro

- Passi piccoli e recuperabili: test verdi (`npm test`) → commit descrittivo → push → `docs/AGENT_HANDOFF.md` aggiornato
  (diario in fondo). Mai `--force`, mai riscrivere la storia del remoto.
- **Validazione progressiva** (`docs/VALIDAZIONE.md`): L0 prove automatiche · L1 browser sul computer di sviluppo ·
  L2 Android dell'utente a casa · L3 altri Android · L4 iPhone (nessun dispositivo per ora) · L5 altre persone. Nulla è
  «validato» perché funziona in sviluppo: ogni funzione dichiara il livello raggiunto.
- **iPhone**: progettare secondo specifiche e documentazione ufficiale; ciò che non si può verificare senza dispositivo
  si scrive «DA VERIFICARE SU IPHONE (L4)». Ordine degli assi e segni si rilevano dai dati, mai per supposizione.
- **Niente app native**: tutto dal browser. Un'app si valuta solo con una misura che dimostri un limite del web
  (porta di decisione in `docs/DECISIONI.md`).
- **Sicurezza**: il laccio da polso è sempre raccomandato con un avviso chiaro, mai un blocco tecnico; nessuna istruzione
  invita a lanciare o lasciare il telefono; spazio libero indicato in metri.
- **Privacy**: nessun dato personale; telemetria anonima e solo con consenso; utenti anche minorenni.
- Niente dipendenze pesanti; prestazioni su computer modesti e telefoni di fascia media.
- Contratti in `packages/platform/src/`: li cambia l'orchestratore; gli altri agenti li chiedono in
  `docs/AGENT_HANDOFF.md` §9. Aree di scrittura: `docs/MULTISPORT_ARCHITECTURE.md` §12.1.
- Testi dell'interfaccia in italiano (inglese in seguito); documenti in italiano.
- Non fingere: ciò che non è stato provato (telefono vero, iPhone, rete di casa, persone) si scrive come non verificato.

## Comandi

```sh
npm test        # prove della piattaforma (node:test, nessuna dipendenza)
npm run check   # prove + controllo di sintassi dei moduli
```
