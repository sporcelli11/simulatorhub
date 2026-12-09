package it.desco.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayOutputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Il tavolo della TV disegnato dal telefono, per le TV con il motore web vecchio (Modello.vecchia). Una seconda pagina
 * del sito, #/tv/CODICE, sta dietro a quella del giocatore (stessa finestra, coperta) con le misure di una TV 1280×720;
 * qualche volta al secondo la si fotografa, la si comprime in JPEG e la si passa allo Specchio, che la manda alla TV.
 * Per il tavolo è un ospite come la TV vera: riceve solo la vista della TV, mai le carte dei giocatori.
 */
public final class TavoloTv {
  static final int LARGO = 1280, ALTO = 720;
  private static final long OGNI_MS = 250;     // fino a 4 quadri al secondo: per le carte basta

  private final Activity act;
  private final FrameLayout contenitore;
  private final Specchio specchio;
  private final Handler ui = new Handler(Looper.getMainLooper());
  private final ExecutorService comprimi = Executors.newSingleThreadExecutor();
  private WebView vista;
  private Bitmap foto;
  private volatile boolean attivo;

  public TavoloTv(Activity act, FrameLayout contenitore, Specchio specchio) {
    this.act = act; this.contenitore = contenitore; this.specchio = specchio;
  }

  public boolean attivo() { return attivo; }

  @SuppressLint("SetJavaScriptEnabled")
  public void apri(String url) {
    if (vista == null) {
      vista = new WebView(act);
      vista.setBackgroundColor(Color.rgb(15, 77, 60));
      WebSettings w = vista.getSettings();
      w.setJavaScriptEnabled(true);
      w.setDomStorageEnabled(true);
      w.setMediaPlaybackRequiresUserGesture(true);   // i suoni del tavolo non escono dal telefono
      w.setUserAgentString(w.getUserAgentString() + " DescoTavolo/" + BuildConfig.VERSION_NAME);
      vista.setWebViewClient(new WebViewClient());
      float d = act.getResources().getDisplayMetrics().density;
      // dietro alla pagina del giocatore (indice 0): resta «visibile» per il browser, così il tavolo si anima
      contenitore.addView(vista, 0, new FrameLayout.LayoutParams(Math.round(LARGO * d), Math.round(ALTO * d)));
    }
    vista.loadUrl(url);
    if (!attivo) { attivo = true; ui.postDelayed(this::scatta, 800); }
  }

  public void chiudi() {
    attivo = false;
    ui.removeCallbacksAndMessages(null);
    if (vista != null) {
      contenitore.removeView(vista);
      vista.destroy();
      vista = null;
    }
  }

  private void scatta() {
    if (!attivo || vista == null) return;
    try {
      if (foto == null) foto = Bitmap.createBitmap(LARGO, ALTO, Bitmap.Config.ARGB_8888);
      float s = (float) LARGO / Math.max(1, vista.getWidth());
      Canvas c = new Canvas(foto);
      c.scale(s, s);
      vista.draw(c);
    } catch (Exception e) {
      ui.postDelayed(this::scatta, 1000);
      return;
    }
    comprimi.execute(() -> {
      ByteArrayOutputStream out = new ByteArrayOutputStream(150_000);
      foto.compress(Bitmap.CompressFormat.JPEG, 72, out);
      specchio.metti(out.toByteArray());
      ui.postDelayed(this::scatta, OGNI_MS);   // la foto successiva solo dopo aver compresso questa
    });
  }
}
