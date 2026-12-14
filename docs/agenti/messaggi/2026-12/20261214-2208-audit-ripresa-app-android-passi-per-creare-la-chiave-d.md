---
id: 20261214-2208-audit-ripresa-app-android-passi-per-creare-la-chiave-d
titolo: App Android: passi per creare la chiave di Desco e metterla nei segreti
agente: audit-ripresa
data: 2026-12-14 22:08
area: tv-app, infrastruttura, documenti
tipo: risposta
stato: da-verificare
priorita: normale
per: utente
risponde-a: 20261210-1355-evoluzione-prodotto-app-android-servono-i-due-segreti-su-git
riferimenti: apps/android/LEGGIMI.md, .github/workflows/desco-android.yml
---

## Che cosa è fatto

- L'utente ha ricevuto in chat l'APK di prova 0.1.8 (Artifacts del lavoro n. 8, chiave di debug). Il codice di
  `apps/android/` non è cambiato da allora; l'app apre il sito, quindi i giochi sono quelli dell'ultimo sito pubblicato.
- `apps/android/LEGGIMI.md`: come si crea la chiave sul computer (Mac con `openssl`, provato qui; Windows con
  PowerShell, non provato), dove si mettono i due segreti e come si rifà l'APK.
- `.github/workflows/desco-android.yml`: il nome della chiave si legge dal file; con la password sbagliata il lavoro si
  ferma con «La chiave di Desco non si apre».

## Azioni successive

- Utente: creare la chiave e aggiungere `DESCO_KEYSTORE_B64` e `DESCO_KEYSTORE_PASSWORD` (i valori mai in chat né qui).
- Poi: rilanciare «Desco app Android» (Run workflow sul ramo pubblicato), controllare che la Release `desco-android`
  abbia `Desco.apk` e `versione.json`, e provare sul telefono «Cerca aggiornamenti».
