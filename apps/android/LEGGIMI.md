# App Desco per Android

L'app apre il sito di Desco (`BuildConfig.SITO`) e aggiunge «Collega la TV» con gli schermi di casa (DECISIONI G17).
I giochi arrivano dal sito: quando il sito si aggiorna, l'app mostra subito la versione nuova (la pagina si chiede
prima alla rete, vedi `sw.js`). Un APK nuovo serve solo quando cambia il codice in `apps/android/`.

Il lavoro «Desco app Android» (`.github/workflows/desco-android.yml`) fa le prove e l'APK a ogni push che tocca
`apps/android/` sul ramo pubblicato, oppure a mano da Actions («Run workflow»).

## La chiave di Desco

Senza la chiave, l'APK è firmato con una chiave di debug e resta solo negli Artifacts del lavoro: non si pubblica e non
si aggiorna sopra un'app già installata. Con la chiave, il lavoro pubblica `Desco.apk` e `versione.json` nella Release
fissa `desco-android`, da cui l'app scarica gli aggiornamenti («Cerca aggiornamenti»).

La chiave la tiene l'utente. Non entra mai nel repository né nella bacheca. Quella in uso l'ha creata un agente il
14/12/2026, su richiesta dell'utente (che usa Windows): RSA 2048, valida fino al 2056, nome `desco`, in formato PKCS12;
provata qui con `keytool` e `jarsigner`. File e password sono stati consegnati all'utente nella conversazione e la copia
dell'agente è stata cancellata. Una chiave nuova si fa solo se quella si perde, con i passi qui sotto.

### 1. Creare la chiave (una volta sola)

Sul Mac, nel Terminale, nella cartella dove si vuole tenere il file:

```sh
openssl req -x509 -newkey rsa:4096 -sha256 -days 10950 -nodes -subj "/CN=Desco" -keyout desco.key -out desco.crt
openssl pkcs12 -export -name desco -inkey desco.key -in desco.crt -out desco.p12
rm desco.key desco.crt
base64 -i desco.p12 | pbcopy
```

Il secondo comando chiede la password due volte (non si vede mentre si scrive). L'ultimo copia il file in forma di
testo, pronto da incollare su GitHub. Su Linux lo stesso, con `base64 -w0 desco.p12` al posto dell'ultima riga.

Su Windows, in PowerShell (non provato da un agente: se dà errore, si usa un Mac o si chiede):

```powershell
$pw = Read-Host "Password della chiave" -AsSecureString
$c = New-SelfSignedCertificate -Subject "CN=Desco" -FriendlyName desco -KeyAlgorithm RSA -KeyLength 4096 -HashAlgorithm SHA256 -KeyExportPolicy Exportable -NotAfter (Get-Date).AddYears(30) -CertStoreLocation Cert:\CurrentUser\My
Export-PfxCertificate -Cert $c -FilePath "$HOME\desco.p12" -Password $pw
Remove-Item "Cert:\CurrentUser\My\$($c.Thumbprint)" -DeleteKey
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\desco.p12")) | Set-Clipboard
```

Il file `desco.p12` e la password si tengono al sicuro, con una copia (per esempio in un gestore di password). Se si
perdono, gli APK nuovi non si installano più sopra quelli vecchi: bisogna disinstallare l'app e rimetterla.

### 2. Metterla nei segreti di GitHub

Nel repository: Settings → Secrets and variables → Actions → New repository secret
(`https://github.com/sporcelli11/simulatorhub/settings/secrets/actions`).

| Name | Secret |
|---|---|
| `DESCO_KEYSTORE_B64` | il testo copiato all'ultimo passo (incollare e basta) |
| `DESCO_KEYSTORE_PASSWORD` | la password scelta |

### 3. Rifare l'APK

Actions → «Desco app Android» → «Run workflow» sul ramo `claude/vibrant-cerf-nvguw5`. Dopo qualche minuto `Desco.apk`
è nella Release `desco-android` (`https://github.com/sporcelli11/simulatorhub/releases/tag/desco-android`).

Il lavoro legge da solo il nome della chiave dentro il file (`desco` con i comandi del Mac). Se la password non apre il
file, si ferma con il messaggio «La chiave di Desco non si apre» e non pubblica niente.

Chi aveva installato un APK di prova (chiave di debug) lo disinstalla una volta e installa quello della Release: da lì
in poi l'app si aggiorna con «Cerca aggiornamenti».
