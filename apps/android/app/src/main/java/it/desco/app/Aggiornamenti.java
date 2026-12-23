package it.desco.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;

/**
 * «Cerca aggiornamenti» (richiesta dell'utente del 09/12): legge versione.json dalla Release «desco-android» di GitHub,
 * confronta il numero con quello dell'app, scarica Desco.apk e lo passa all'installatore di Android. La prima volta
 * Android chiede di consentire «Installa app sconosciute» per Desco. Gli APK sono firmati sempre con la stessa chiave
 * (segreto del repository): solo così Android accetta l'aggiornamento sopra l'app già installata.
 */
public final class Aggiornamenti {
  private final Activity act;
  private final Handler ui = new Handler(Looper.getMainLooper());
  private final OkHttpClient http = new OkHttpClient();

  public Aggiornamenti(Activity act) { this.act = act; }

  /** silenzioso: all'avvio dice qualcosa solo se c'è una versione nuova. */
  public void cerca(boolean silenzioso) {
    new Thread(() -> {
      try (Response r = http.newCall(new Request.Builder().url(BuildConfig.AGGIORNAMENTI + "versione.json").build()).execute()) {
        if (!r.isSuccessful() || r.body() == null) throw new Exception("http " + r.code());
        JSONObject v = new JSONObject(r.body().string());
        int codice = v.getInt("versionCode");
        String nome = v.optString("versionName", String.valueOf(codice));
        if (codice > BuildConfig.VERSION_CODE) ui.post(() -> proponi(nome));
        else if (!silenzioso) ui.post(() -> avviso("Hai già l’ultima versione (" + BuildConfig.VERSION_NAME + ")."));
      } catch (Exception e) {
        if (!silenzioso) ui.post(() -> avviso("Non siamo riusciti a controllare gli aggiornamenti. Controlla la connessione e riprova."));
      }
    }, "desco-aggiornamenti").start();
  }

  private void proponi(String nome) {
    new AlertDialog.Builder(act)
        .setTitle("Aggiornamento disponibile")
        .setMessage("È disponibile Desco " + nome + " (tu hai la " + BuildConfig.VERSION_NAME + ").")
        .setPositiveButton("Aggiorna", (d, i) -> scarica())
        .setNegativeButton("Più tardi", null)
        .show();
  }

  @SuppressWarnings("deprecation")
  private void scarica() {
    if (Build.VERSION.SDK_INT >= 26 && !act.getPackageManager().canRequestPackageInstalls()) {
      new AlertDialog.Builder(act)
          .setMessage("Per aggiornare, Desco deve poter installare app. Tocca «Consenti», accendi l’interruttore, torna qui e tocca di nuovo «Aggiorna».")
          .setPositiveButton("Consenti", (d, i) -> act.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + act.getPackageName()))))
          .setNegativeButton("Annulla", null)
          .show();
      return;
    }
    ProgressDialog attesa = ProgressDialog.show(act, null, "Download dell’aggiornamento in corso…", true, false);
    new Thread(() -> {
      File dir = new File(act.getCacheDir(), "aggiornamenti");
      File apk = new File(dir, "Desco.apk");
      try (Response r = http.newCall(new Request.Builder().url(BuildConfig.AGGIORNAMENTI + "Desco.apk").build()).execute()) {
        if (!r.isSuccessful() || r.body() == null) throw new Exception("http " + r.code());
        if (!dir.isDirectory() && !dir.mkdirs()) throw new Exception("cartella");
        try (InputStream in = r.body().byteStream(); OutputStream out = new FileOutputStream(apk)) {
          byte[] b = new byte[64 * 1024]; int n;
          while ((n = in.read(b)) > 0) out.write(b, 0, n);
        }
        ui.post(() -> { attesa.dismiss(); installa(apk); });
      } catch (Exception e) {
        ui.post(() -> { attesa.dismiss(); avviso("Il download non è riuscito. Riprova."); });
      }
    }, "desco-scarica").start();
  }

  private void installa(File apk) {
    Uri uri = FileProvider.getUriForFile(act, act.getPackageName() + ".file", apk);
    Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
    act.startActivity(i);
  }

  private void avviso(String testo) {
    new AlertDialog.Builder(act).setMessage(testo).setPositiveButton("Ok", null).show();
  }
}
