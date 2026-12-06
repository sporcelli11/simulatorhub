# Rami locali salvati (04/12/2026)

Bundle git dei rami di lavoro che non sono stati pubblicati (G7: il push è permesso solo su
`claude/vibrant-cerf-nvguw5`, che pubblica il sito). Ogni bundle contiene solo i commit che non sono già nel ramo
pubblicato (`^9e2cab4`): si ripristina da una copia di `claude/vibrant-cerf-nvguw5` che contiene `9e2cab4`.

```sh
git fetch docs/handoff/rami-locali/infra-fondamenta.bundle infra/fondamenta:infra/fondamenta   # 5365f5e
```

Ripristino provato il 04/12 da un clone nuovo. Che cosa c'è in ogni ramo, che cosa è verificato e che cosa manca:
`docs/AGENT_HANDOFF.md` §0.4. Quando un ramo è unito e pubblicato, il suo bundle si cancella.

05/12/2026: `redesign/pl-a` unito e pubblicato (`700a433`, `57720a9`), bundle cancellato.
05/12/2026: `redesign/pl-b` unito e pubblicato (`81c06c5`), bundle cancellato.
06/12/2026: `ondate-06-12.bundle` con i rami della terza, quarta e quinta ondata (`^f5a14ec`; comando di ripristino in
`docs/RIPARTENZA_AGENTI.md` §1).
