# Rami locali salvati (04/12/2026)

Bundle git dei rami di lavoro che non sono stati pubblicati (G7: il push è permesso solo su
`claude/vibrant-cerf-nvguw5`, che pubblica il sito). Ogni bundle contiene solo i commit che non sono già nel ramo
pubblicato (`^9e2cab4`): si ripristina da una copia di `claude/vibrant-cerf-nvguw5` che contiene `9e2cab4`.

```sh
git fetch docs/handoff/rami-locali/infra-fondamenta.bundle infra/fondamenta:infra/fondamenta   # 5365f5e
git fetch docs/handoff/rami-locali/redesign-pl-a.bundle redesign/pl-a:redesign/pl-a             # f8d833e
git fetch docs/handoff/rami-locali/redesign-pl-b.bundle redesign/pl-b:redesign/pl-b             # 96203ec
```

Ripristino provato il 04/12 da un clone nuovo. Che cosa c'è in ogni ramo, che cosa è verificato e che cosa manca:
`docs/AGENT_HANDOFF.md` §0.4. Quando un ramo è unito e pubblicato, il suo bundle si cancella.
