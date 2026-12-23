package it.desco.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.net.wifi.WifiManager;
import android.os.Handler;
import android.os.Looper;
import android.widget.ArrayAdapter;

import androidx.mediarouter.media.MediaRouteSelector;
import androidx.mediarouter.media.MediaRouter;

import com.google.android.gms.cast.CastMediaControlIntent;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.DatagramPacket;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.MulticastSocket;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * La lista degli schermi di casa, come quella di YouTube: i Chromecast e le Google TV (MediaRouter, con il ricevitore
 * Cast «Desco») e le TV Samsung (ricerca SSDP nella rete Wi-Fi). Si aggiorna mentre è aperta.
 */
public final class Schermi {
  /** Uno schermo della lista. tipo: cast, tizen (Samsung dal 2018, il browser della TV disegna il tavolo), vecchia
   *  (Samsung fino al 2017: il tavolo lo disegna il telefono, TavoloTv e Specchio). */
  public static final class Schermo {
    final String id, nome, tipo, ip; final MediaRouter.RouteInfo rotta; int anno;
    Schermo(String id, String nome, String tipo, String ip, MediaRouter.RouteInfo rotta) { this.id = id; this.nome = nome; this.tipo = tipo; this.ip = ip; this.rotta = rotta; }
    @Override public String toString() { return nome; }
  }
  public interface Scelta { void scelto(Schermo s); }

  private final Activity act;
  private final Handler ui = new Handler(Looper.getMainLooper());
  private final MediaRouter router;
  private final MediaRouteSelector selettore;
  private final Map<String, Schermo> trovati = new LinkedHashMap<>();
  private ArrayAdapter<Schermo> lista;
  private AlertDialog dialogo;
  private volatile boolean cerca;
  private final MediaRouter.Callback rotte = new MediaRouter.Callback() {
    @Override public void onRouteAdded(MediaRouter r, MediaRouter.RouteInfo route) { aggiornaCast(); }
    @Override public void onRouteChanged(MediaRouter r, MediaRouter.RouteInfo route) { aggiornaCast(); }
    @Override public void onRouteRemoved(MediaRouter r, MediaRouter.RouteInfo route) { aggiornaCast(); }
  };

  public Schermi(Activity act) {
    this.act = act;
    router = MediaRouter.getInstance(act);
    selettore = new MediaRouteSelector.Builder().addControlCategory(CastMediaControlIntent.categoryForCast(BuildConfig.CAST_APP_ID)).build();
  }

  public MediaRouter router() { return router; }

  public void mostra(Scelta scelta) {
    trovati.clear();
    lista = new ArrayAdapter<>(act, android.R.layout.simple_list_item_1, new ArrayList<>());
    dialogo = new AlertDialog.Builder(act)
        .setTitle("Collega la TV")
        .setAdapter(lista, (d, i) -> { Schermo s = lista.getItem(i); ferma(); if (s != null) scelta.scelto(s); })
        .setNegativeButton("Annulla", (d, i) -> ferma())
        .setOnCancelListener(d -> ferma())
        .create();
    dialogo.show();
    router.addCallback(selettore, rotte, MediaRouter.CALLBACK_FLAG_PERFORM_ACTIVE_SCAN);
    aggiornaCast();
    cerca = true;
    new Thread(this::cercaSamsung, "desco-ssdp").start();
    ui.postDelayed(this::senzaNiente, 6000);
  }

  private void senzaNiente() {
    if (dialogo != null && dialogo.isShowing() && trovati.isEmpty()) dialogo.setTitle("Collega la TV · ricerca in corso…");
  }

  public void ferma() {
    cerca = false;
    router.removeCallback(rotte);
    if (dialogo != null && dialogo.isShowing()) dialogo.dismiss();
  }

  private void aggiornaCast() {
    for (MediaRouter.RouteInfo r : router.getRoutes()) {
      if (r.isDefault() || !r.matchesSelector(selettore) || !r.isEnabled()) continue;
      metti(new Schermo("cast:" + r.getId(), r.getName(), "cast", null, r));
    }
  }

  private void metti(Schermo s) {
    ui.post(() -> {
      if (trovati.containsKey(s.id)) return;
      trovati.put(s.id, s);
      if (lista != null) { lista.add(s); lista.notifyDataSetChanged(); }
    });
  }

  private void cercaSamsung() {
    WifiManager wifi = (WifiManager) act.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
    WifiManager.MulticastLock lock = wifi != null ? wifi.createMulticastLock("desco-ssdp") : null;
    List<String> visti = new ArrayList<>();
    try (MulticastSocket sock = new MulticastSocket()) {
      if (lock != null) lock.acquire();
      sock.setSoTimeout(1500);
      InetAddress gruppo = InetAddress.getByName(Ssdp.INDIRIZZO);
      for (int giro = 0; cerca && giro < 6; giro++) {
        for (String st : Ssdp.CERCA) {
          byte[] b = Ssdp.richiesta(st).getBytes(StandardCharsets.US_ASCII);
          sock.send(new DatagramPacket(b, b.length, gruppo, Ssdp.PORTA));
        }
        long fine = System.currentTimeMillis() + 2500;
        while (cerca && System.currentTimeMillis() < fine) {
          byte[] buf = new byte[2048];
          DatagramPacket p = new DatagramPacket(buf, buf.length);
          try { sock.receive(p); } catch (SocketTimeoutException e) { continue; }
          String loc = Ssdp.location(new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8));
          String ip = p.getAddress().getHostAddress();
          if (loc == null || visti.contains(ip)) continue;
          visti.add(ip);
          descrivi(ip, loc);
        }
      }
    } catch (Exception e) {
      // rete senza multicast: restano i Chromecast
    } finally {
      if (lock != null && lock.isHeld()) lock.release();
    }
  }

  private void descrivi(String ip, String loc) {
    String xml = leggi(loc, 2500);
    if (xml == null || !Ssdp.samsung(xml)) return;
    // le TV Tizen descrivono sé stesse su :8001/api/v2/ («model»: «16_JAZZM…»); altrimenti vale la sigla (UE32J6300)
    String info = leggi("http://" + ip + ":8001/api/v2/", 2000);
    int anno = Modello.anno(info, Ssdp.campo(xml, "modelName"));
    Schermo tv = new Schermo("samsung:" + ip, Ssdp.nome(xml), Modello.vecchia(anno) ? "vecchia" : "tizen", ip, null);
    tv.anno = anno;
    metti(tv);
  }

  static String leggi(String indirizzo, int ms) {
    HttpURLConnection c = null;
    try {
      c = (HttpURLConnection) new URL(indirizzo).openConnection();
      c.setConnectTimeout(ms); c.setReadTimeout(ms);
      if (c.getResponseCode() != 200) return null;
      try (InputStream in = c.getInputStream()) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] b = new byte[4096]; int n;
        while ((n = in.read(b)) > 0 && out.size() < 200_000) out.write(b, 0, n);
        return out.toString("UTF-8");
      }
    } catch (Exception e) {
      return null;
    } finally {
      if (c != null) c.disconnect();
    }
  }
}
