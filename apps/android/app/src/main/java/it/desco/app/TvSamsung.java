package it.desco.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;

import org.json.JSONObject;

import java.security.SecureRandom;
import java.security.cert.X509Certificate;
import java.util.concurrent.TimeUnit;

import javax.net.ssl.HostnameVerifier;
import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.WebSocket;
import okhttp3.WebSocketListener;

/**
 * TV Samsung Tizen (dal 2016): il canale del telecomando di rete (porta 8002 con il permesso salvato, oppure 8001) apre
 * il browser della TV sulla pagina del tavolo (#/tv/CODICE). La prima volta la TV chiede «Consenti»: il permesso
 * (token) resta in memoria per quella TV. Le TV del 2015 (serie J, Tizen 2.3) non hanno questo canale: a loro si chiede
 * di aprire la pagina come applicazione web (apriWeb, servizio Multiscreen sulla porta 8001), cosa che la TV accetta
 * con la modalità sviluppatore accesa. Niente di questo è provato su una TV vera.
 */
public final class TvSamsung {
  public interface Esito { void aperta(); void errore(String perche); void chiediConsenso(); }

  private TvSamsung() {}

  /** Il messaggio che apre il browser della TV su un indirizzo. */
  public static String apriBrowser(String url) throws Exception {
    JSONObject data = new JSONObject().put("appId", "org.tizen.browser").put("action_type", "NATIVE_LAUNCH").put("metaTag", url);
    JSONObject params = new JSONObject().put("event", "ed.apps.launch").put("to", "host").put("data", data);
    return new JSONObject().put("method", "ms.channel.emit").put("params", params).toString();
  }

  public static String canale(String ip, boolean sicuro, String token) {
    String nome = Base64.encodeToString("Desco".getBytes(), Base64.NO_WRAP);
    return (sicuro ? "wss://" + ip + ":8002" : "ws://" + ip + ":8001") + "/api/v2/channels/samsung.remote.control?name=" + nome
        + (token != null && !token.isEmpty() ? "&token=" + token : "");
  }

  public static void apri(Context ctx, String ip, String url, Esito esito) {
    SharedPreferences pref = ctx.getSharedPreferences("desco.tv", Context.MODE_PRIVATE);
    prova(pref, ip, url, true, esito);
  }

  private static void prova(SharedPreferences pref, String ip, String url, boolean sicuro, Esito esito) {
    OkHttpClient client = clientPer(ip);
    String token = pref.getString("token." + ip, null);
    Request req = new Request.Builder().url(canale(ip, sicuro, token)).build();
    client.newWebSocket(req, new WebSocketListener() {
      boolean fatto = false, chiesto = false;
      @Override public void onMessage(WebSocket ws, String testo) {
        try {
          JSONObject m = new JSONObject(testo);
          String ev = m.optString("event");
          if ("ms.channel.connect".equals(ev)) {
            String t = m.optJSONObject("data") != null ? m.optJSONObject("data").optString("token", "") : "";
            if (!t.isEmpty()) pref.edit().putString("token." + ip, t).apply();
            ws.send(apriBrowser(url));
            fatto = true;
            esito.aperta();
            ws.close(1000, null);
          } else if ("ms.channel.unauthorized".equals(ev)) {
            if (!chiesto) { chiesto = true; esito.chiediConsenso(); }
          } else if ("ms.channel.timeOut".equals(ev)) {
            esito.errore("La TV non ha autorizzato il collegamento.");
          }
        } catch (Exception e) { esito.errore("La TV ha dato una risposta non valida."); }
      }
      @Override public void onFailure(WebSocket ws, Throwable t, Response r) {
        if (fatto) return;
        if (sicuro) prova(pref, ip, url, false, esito);   // TV del 2016: solo la porta 8001
        else esito.errore("La TV non risponde.");
      }
    });
  }

  /** Il messaggio Multiscreen che apre una pagina come applicazione web della TV. */
  public static String avviaWeb(String url) throws Exception {
    return new JSONObject().put("method", "ms.webapplication.start").put("id", "desco-avvio")
        .put("params", new JSONObject().put("url", url)).toString();
  }

  /** TV del 2015: apre la pagina del telefono come applicazione web, sul canale Multiscreen di Desco. */
  public static void apriWeb(String ip, String url, Esito esito) {
    String nome = Base64.encodeToString("Desco".getBytes(), Base64.NO_WRAP);
    Request req = new Request.Builder().url("ws://" + ip + ":8001/api/v2/channels/it.desco.tavolo?name=" + nome).build();
    new OkHttpClient.Builder().connectTimeout(5, TimeUnit.SECONDS).readTimeout(20, TimeUnit.SECONDS).build()
        .newWebSocket(req, new WebSocketListener() {
          boolean finito = false;
          @Override public void onMessage(WebSocket ws, String testo) {
            try {
              JSONObject m = new JSONObject(testo);
              if ("ms.channel.connect".equals(m.optString("event"))) { ws.send(avviaWeb(url)); return; }
              if (!"desco-avvio".equals(m.optString("id"))) return;
              finito = true;
              if (m.has("error")) esito.errore("La TV non riesce ad aprire Desco: serve la modalità sviluppatore (vedi «Prepara la TV»).");
              else esito.aperta();
              ws.close(1000, null);
            } catch (Exception e) { finito = true; esito.errore("La TV ha dato una risposta non valida."); }
          }
          @Override public void onFailure(WebSocket ws, Throwable t, Response r) {
            if (!finito) { finito = true; esito.errore("La TV non risponde."); }
          }
        });
  }

  /** L'ID dell'app Desco per la TV (apps/tv-samsung/config.xml), piano B per il 2015: installata una volta sulla TV. */
  public static final String APP_TV = "DescoTavol.Desco";

  public static String avviaApp() throws Exception {
    return new JSONObject().put("method", "ms.application.start").put("id", "desco-app")
        .put("params", new JSONObject().put("id", APP_TV)).toString();
  }

  public static String mandaIndirizzo(String url) throws Exception {
    return new JSONObject().put("method", "ms.channel.emit")
        .put("params", new JSONObject().put("event", "apri").put("to", "broadcast").put("data", url)).toString();
  }

  /** TV del 2015 con l'app Desco installata: la si avvia e le si manda l'indirizzo del telefono finché risponde. */
  public static void apriApp(String ip, String url, Esito esito) {
    String nome = Base64.encodeToString("Desco".getBytes(), Base64.NO_WRAP);
    Request req = new Request.Builder().url("ws://" + ip + ":8001/api/v2/channels/it.desco.tavolo?name=" + nome).build();
    android.os.Handler tempo = new android.os.Handler(android.os.Looper.getMainLooper());
    new OkHttpClient.Builder().connectTimeout(5, TimeUnit.SECONDS).readTimeout(0, TimeUnit.SECONDS).build()
        .newWebSocket(req, new WebSocketListener() {
          boolean finito = false; int giri = 0;
          void fine(WebSocket ws, String errore) {
            if (finito) return;
            finito = true;
            tempo.removeCallbacksAndMessages(null);
            ws.close(1000, null);
            if (errore == null) esito.aperta(); else esito.errore(errore);
          }
          void ripeti(WebSocket ws) {
            if (finito) return;
            if (++giri > 25) { fine(ws, "L’app Desco sulla TV non risponde."); return; }
            try { ws.send(mandaIndirizzo(url)); } catch (Exception e) { /* */ }
            tempo.postDelayed(() -> ripeti(ws), 1000);
          }
          @Override public void onMessage(WebSocket ws, String testo) {
            try {
              JSONObject m = new JSONObject(testo);
              if ("ms.channel.connect".equals(m.optString("event"))) { ws.send(avviaApp()); tempo.postDelayed(() -> ripeti(ws), 1500); return; }
              if ("pronta".equals(m.optString("event"))) { fine(ws, null); return; }
              if ("desco-app".equals(m.optString("id")) && m.has("error")) fine(ws, "L’app Desco non è installata sulla TV.");
            } catch (Exception e) { /* messaggi d'altro tipo */ }
          }
          @Override public void onFailure(WebSocket ws, Throwable t, Response r) {
            if (!finito) { finito = true; tempo.removeCallbacksAndMessages(null); esito.errore("La TV non risponde."); }
          }
        });
  }

  /** La TV ha un certificato suo, non firmato: lo si accetta solo per l'indirizzo della TV nella rete di casa. */
  private static OkHttpClient clientPer(String ip) {
    try {
      X509TrustManager tutti = new X509TrustManager() {
        @Override public void checkClientTrusted(X509Certificate[] c, String a) {}
        @Override public void checkServerTrusted(X509Certificate[] c, String a) {}
        @Override public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
      };
      SSLContext ssl = SSLContext.getInstance("TLS");
      ssl.init(null, new TrustManager[] { tutti }, new SecureRandom());
      HostnameVerifier soloTv = (host, s) -> host.equals(ip);
      return new OkHttpClient.Builder().sslSocketFactory(ssl.getSocketFactory(), tutti).hostnameVerifier(soloTv)
          .connectTimeout(5, TimeUnit.SECONDS).readTimeout(40, TimeUnit.SECONDS).build();
    } catch (Exception e) {
      return new OkHttpClient();
    }
  }
}
