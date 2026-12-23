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
import android.widget.FrameLayout;

import com.google.android.gms.cast.framework.CastContext;
import com.google.android.gms.cast.framework.CastSession;
import com.google.android.gms.cast.framework.SessionManager;
import com.google.android.gms.cast.framework.SessionManagerListener;

import org.json.JSONObject;

/**
 * Desco per Android (DECISIONI G17). Il sito dentro l'app, come nel browser; in più il ponte DescoApp: la pagina chiede
 * collegaTv(codice), l'app mostra la lista degli schermi di casa (Schermi) e quello scelto diventa il tavolo:
 * - Chromecast / Google TV: sessione Cast con il ricevitore «Desco», il codice sul canale urn:x-cast:it.desco.tavolo;
 * - TV Samsung dal 2018: il browser della TV si apre su #/tv/CODICE (TvSamsung);
 * - TV Samsung fino al 2017 (motore web vecchio): il telefono disegna il tavolo (TavoloTv) e lo offre in rete (Specchio);
 *   la TV apre la pagina del telefono con il browser (2016-2017) o come applicazione web (2015, modalità sviluppatore).
 * L'app risponde alla pagina con window.__descoTv({stato, nome}). Niente di questo è provato su un telefono vero.
 */
public class MainActivity extends Activity {
  static final String NS = "urn:x-cast:it.desco.tavolo";
  private final Handler ui = new Handler(Looper.getMainLooper());
  private WebView web;
  private Schermi schermi;
  private Aggiornamenti aggiornamenti;
  private Specchio specchio;
  private TavoloTv tavoloTv;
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
    FrameLayout radice = new FrameLayout(this);
    radice.setBackgroundColor(Color.rgb(15, 77, 60));
    radice.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
    setContentView(radice);
    specchio = new Specchio(leggiAsset("tv/index.html"));
    tavoloTv = new TavoloTv(this, radice, specchio);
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
    fermaTavoloTv();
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

  private byte[] leggiAsset(String nome) {
    try (java.io.InputStream in = getAssets().open(nome)) {
      java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
      byte[] b = new byte[4096]; int n;
      while ((n = in.read(b)) > 0) out.write(b, 0, n);
      return out.toByteArray();
    } catch (java.io.IOException e) {
      return new byte[0];
    }
  }

  private void fermaTavoloTv() {
    tavoloTv.chiudi();
    specchio.spegni();
  }

  /** TV Samsung fino al 2017: il telefono disegna il tavolo e la TV apre la pagina del telefono. */
  private void apriVecchia(Schermi.Schermo s, String tavolo) {
    String ipTel = Specchio.indirizzoLocale();
    if (ipTel == null) { avviso("Collega il telefono al Wi‑Fi di casa, lo stesso della TV."); return; }
    int porta;
    try { porta = specchio.accendi(); } catch (java.io.IOException e) { avviso("Il telefono non riesce a collegarsi alla TV. Riprova."); return; }
    String pagina = "http://" + ipTel + ":" + porta + "/";
    tavoloTv.apri(tavolo);
    stato("apre");
    TvSamsung.Esito comeApp = new TvSamsung.Esito() {
      @Override public void aperta() { stato("collegata"); }
      @Override public void errore(String perche) { ui.post(() -> { fermaTavoloTv(); stato("errore"); prepara(s, ipTel, perche); }); }
      @Override public void chiediConsenso() {}
    };
    TvSamsung.Esito comeBrowser = new TvSamsung.Esito() {
      @Override public void aperta() { stato("collegata"); }
      @Override public void errore(String perche) { comeApp.errore(perche); }
      @Override public void chiediConsenso() { avviso("Sulla TV compare una richiesta: scegli «Consenti» con il telecomando."); }
    };
    if (s.anno >= 2016) {
      // 2016-2017: il browser della TV, comandato dal canale del telecomando («Consenti» la prima volta)
      TvSamsung.apri(this, s.ip, pagina, new TvSamsung.Esito() {
        @Override public void aperta() { comeBrowser.aperta(); }
        @Override public void errore(String perche) { TvSamsung.apriWeb(s.ip, pagina, comeApp); }
        @Override public void chiediConsenso() { comeBrowser.chiediConsenso(); }
      });
    } else {
      // 2015 (o anno sconosciuto): prima l'applicazione web Multiscreen; il canale del telecomando lì non c'è e
      // risponderebbe lo stesso (un canale qualsiasi si apre), quindi lo si prova solo dopo
      TvSamsung.apriWeb(s.ip, pagina, new TvSamsung.Esito() {
        @Override public void aperta() { stato("collegata"); }
        @Override public void errore(String perche) {
          // piano B: l'app Desco installata sulla TV (apps/tv-samsung); poi, con l'anno sconosciuto, il browser
          TvSamsung.apriApp(s.ip, pagina, new TvSamsung.Esito() {
            @Override public void aperta() { stato("collegata"); }
            @Override public void errore(String p2) {
              if (s.anno == 0) TvSamsung.apri(MainActivity.this, s.ip, pagina, comeBrowser); else comeApp.errore(perche);
            }
            @Override public void chiediConsenso() {}
          });
        }
        @Override public void chiediConsenso() {}
      });
    }
  }

  /** I passi da fare una volta sola sulle TV Samsung del 2015 (modalità sviluppatore con l'indirizzo del telefono). */
  private void prepara(Schermi.Schermo s, String ipTel, String perche) {
    new AlertDialog.Builder(this)
        .setTitle("Prepara la TV, una volta sola")
        .setMessage(perche + "\n\n"
            + "1. Sulla TV apri «APPS».\n"
            + "2. Con il telecomando premi 1 2 3 4 5.\n"
            + "3. Metti «Developer mode» su On e scrivi questo indirizzo: " + ipTel + "\n"
            + "4. Spegni e riaccendi la TV.\n"
            + "5. Torna qui e tocca di nuovo «Collega la TV».")
        .setPositiveButton("Ok", null)
        .show();
  }

  private void scegli(Schermi.Schermo s) {
    nomeTv = s.nome;
    if (!"vecchia".equals(s.tipo) && tavoloTv.attivo()) fermaTavoloTv();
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
        apriVecchia(s, tavolo);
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
      ui.post(() -> { if (sessioni != null) sessioni.endCurrentSession(true); fermaTavoloTv(); stato("chiusa"); });
    }
  }
}
