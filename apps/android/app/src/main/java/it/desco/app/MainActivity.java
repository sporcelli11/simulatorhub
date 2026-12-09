package it.desco.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.google.android.gms.cast.framework.CastContext;
import com.google.android.gms.cast.framework.CastSession;
import com.google.android.gms.cast.framework.SessionManager;
import com.google.android.gms.cast.framework.SessionManagerListener;

import org.json.JSONObject;

/**
 * Desco per Android (DECISIONI G17). Il sito dentro l'app, come nel browser; in più il ponte DescoApp: la pagina chiede
 * collegaTv(codice), l'app mostra la lista degli schermi di casa (Schermi) e quello scelto diventa il tavolo:
 * - Chromecast / Google TV: sessione Cast con il ricevitore «Desco», il codice sul canale urn:x-cast:it.desco.tavolo;
 * - TV Samsung dal 2016: il browser della TV si apre su #/tv/CODICE (TvSamsung);
 * - TV Samsung del 2015: serve l'app Desco sulla TV (passo successivo), qui lo si dice.
 * L'app risponde alla pagina con window.__descoTv({stato, nome}). Niente di questo è provato su un telefono vero.
 */
public class MainActivity extends Activity {
  static final String NS = "urn:x-cast:it.desco.tavolo";
  private final Handler ui = new Handler(Looper.getMainLooper());
  private WebView web;
  private Schermi schermi;
  private Aggiornamenti aggiornamenti;
  private SessionManager sessioni;
  private String codice;
  private String nomeTv = "";

  private final SessionManagerListener<CastSession> ascolta = new SessionManagerListener<CastSession>() {
    @Override public void onSessionStarted(CastSession s, String id) { mandaCodice(s); stato("collegata"); }
    @Override public void onSessionResumed(CastSession s, boolean b) { mandaCodice(s); stato("collegata"); }
    @Override public void onSessionStartFailed(CastSession s, int e) { stato("errore"); avviso("La TV non ha aperto Desco. Riprova."); }
    @Override public void onSessionEnded(CastSession s, int e) { stato("chiusa"); }
    @Override public void onSessionStarting(CastSession s) {}
    @Override public void onSessionEnding(CastSession s) {}
    @Override public void onSessionResuming(CastSession s, String id) {}
    @Override public void onSessionResumeFailed(CastSession s, int e) {}
    @Override public void onSessionSuspended(CastSession s, int r) {}
  };

  @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    web = new WebView(this);
    web.setBackgroundColor(Color.rgb(15, 77, 60));
    WebSettings w = web.getSettings();
    w.setJavaScriptEnabled(true);
    w.setDomStorageEnabled(true);
    w.setMediaPlaybackRequiresUserGesture(false);
    w.setUserAgentString(w.getUserAgentString() + " DescoApp/" + BuildConfig.VERSION_NAME);
    web.addJavascriptInterface(new Ponte(), "DescoApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (u.toString().startsWith(BuildConfig.SITO)) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* nessuna app */ }
        return true;
      }
    });
    setContentView(web);
    schermi = new Schermi(this);
    aggiornamenti = new Aggiornamenti(this);
    aggiornamenti.cerca(true);   // all'avvio, in silenzio: se c'è una versione nuova lo propone
    try {
      sessioni = CastContext.getSharedInstance(this).getSessionManager();
      sessioni.addSessionManagerListener(ascolta, CastSession.class);
    } catch (Exception e) {
      sessioni = null;   // telefono senza Google Play: restano le TV Samsung
    }
    Uri dati = getIntent() != null ? getIntent().getData() : null;
    web.loadUrl(dati != null && dati.toString().startsWith(BuildConfig.SITO) ? dati.toString() : BuildConfig.SITO);
  }

  @Override public void onBackPressed() {
    if (web.canGoBack()) web.goBack(); else super.onBackPressed();
  }

  @Override protected void onDestroy() {
    if (sessioni != null) sessioni.removeSessionManagerListener(ascolta, CastSession.class);
    schermi.ferma();
    web.destroy();
    super.onDestroy();
  }

  private void mandaCodice(CastSession s) {
    if (codice == null || s == null) return;
    try { s.sendMessage(NS, new JSONObject().put("codice", codice).toString()); } catch (Exception e) { /* riprova al prossimo collegamento */ }
  }

  private void stato(String st) {
    ui.post(() -> {
      try {
        String js = "window.__descoTv && window.__descoTv(" + new JSONObject().put("stato", st).put("nome", nomeTv).put("codice", codice == null ? "" : codice) + ")";
        web.evaluateJavascript(js, null);
      } catch (Exception e) { /* */ }
    });
  }

  private void avviso(String testo) {
    ui.post(() -> new AlertDialog.Builder(this).setMessage(testo).setPositiveButton("Ok", null).show());
  }

  private void scegli(Schermi.Schermo s) {
    nomeTv = s.nome;
    String tavolo = BuildConfig.SITO + "#/tv/" + codice;
    switch (s.tipo) {
      case "cast":
        CastSession attuale = sessioni != null ? sessioni.getCurrentCastSession() : null;
        if (attuale != null && attuale.isConnected() && s.rotta.isSelected()) { mandaCodice(attuale); stato("collegata"); }
        else schermi.router().selectRoute(s.rotta);   // la sessione parte (ascolta) e riceve il codice
        break;
      case "tizen":
        stato("apre");
        TvSamsung.apri(this, s.ip, tavolo, new TvSamsung.Esito() {
          @Override public void aperta() { stato("collegata"); }
          @Override public void errore(String perche) { stato("errore"); avviso(perche + " Controlla che la TV sia accesa e riprova."); }
          @Override public void chiediConsenso() { avviso("Sulla TV compare una richiesta: scegli «Consenti» con il telecomando."); }
        });
        break;
      default:
        avviso("«" + s.nome + "» è una TV Samsung del 2015: per lei serve l'app Desco sulla TV, che stiamo preparando.");
    }
  }

  /** Il ponte con la pagina (cast.js). */
  final class Ponte {
    @JavascriptInterface public String versione() { return BuildConfig.VERSION_NAME; }
    @JavascriptInterface public void collegaTv(String c) {
      if (c == null || !c.matches("[A-Z]{5}")) return;
      ui.post(() -> { codice = c; schermi.mostra(MainActivity.this::scegli); });
    }
    @JavascriptInterface public void cercaAggiornamenti() { ui.post(() -> aggiornamenti.cerca(false)); }
    @JavascriptInterface public void scollegaTv() {
      ui.post(() -> { if (sessioni != null) sessioni.endCurrentSession(true); stato("chiusa"); });
    }
  }
}
