package it.desco.app;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

/**
 * Il piccolo server del telefono per le TV con il motore web vecchio (Modello.vecchia). Sulla rete di casa offre:
 * - «/»: la pagina della TV (assets/tv/index.html, JavaScript del 2009 che anche una Samsung del 2015 capisce);
 * - «/quadro.jpg»: l'ultima immagine del tavolo; aspetta (fino a 10 secondi) che ce ne sia una nuova rispetto a quella
 *   che la TV ha già, così la TV chiede il quadro successivo solo quando ha finito di mostrare il precedente.
 * Solo GET, solo questi due indirizzi; niente dati del giocatore: l'immagine è la vista della TV, uguale per tutti.
 */
public final class Specchio {
  private final byte[] pagina;
  private ServerSocket server;
  private volatile boolean acceso;
  private byte[] quadro;          // ultimo JPEG
  private long numero;            // cresce a ogni quadro nuovo
  private long mandato = -1;      // l'ultimo mandato alla TV

  public Specchio(byte[] pagina) { this.pagina = pagina; }

  /** Accende il server su una porta libera e la restituisce. */
  public synchronized int accendi() throws IOException {
    if (server != null && !server.isClosed()) return server.getLocalPort();
    server = new ServerSocket(0, 8);
    acceso = true;
    Thread t = new Thread(this::ascolta, "desco-specchio");
    t.setDaemon(true);
    t.start();
    return server.getLocalPort();
  }

  public synchronized void spegni() {
    acceso = false;
    try { if (server != null) server.close(); } catch (IOException e) { /* */ }
    server = null;
    quadro = null;
    notifyAll();
  }

  public boolean acceso() { return acceso; }

  /** Un quadro nuovo del tavolo (JPEG). Se è identico al precedente non si manda di nuovo. */
  public synchronized void metti(byte[] jpeg) {
    if (quadro != null && java.util.Arrays.equals(quadro, jpeg)) return;
    quadro = jpeg;
    numero++;
    notifyAll();
  }

  private void ascolta() {
    while (acceso) {
      try {
        Socket s = server.accept();
        Thread t = new Thread(() -> servi(s), "desco-specchio-richiesta");
        t.setDaemon(true);
        t.start();
      } catch (IOException e) {
        if (!acceso) return;
      }
    }
  }

  private void servi(Socket s) {
    try (Socket sock = s; InputStream in = sock.getInputStream(); OutputStream out = sock.getOutputStream()) {
      sock.setSoTimeout(5000);
      BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.US_ASCII));
      String prima = r.readLine();
      String riga;
      while ((riga = r.readLine()) != null && !riga.isEmpty()) { /* intestazioni: non servono */ }
      String via = percorso(prima);
      if ("/".equals(via) || "/index.html".equals(via)) rispondi(out, 200, "text/html; charset=utf-8", pagina);
      else if ("/quadro.jpg".equals(via)) rispondi(out, 200, "image/jpeg", aspetta(10_000));
      else rispondi(out, 404, "text/plain; charset=utf-8", "Non c'è.".getBytes(StandardCharsets.UTF_8));
    } catch (Exception e) {
      // la TV ha chiuso: chiederà di nuovo
    }
  }

  private synchronized byte[] aspetta(long ms) throws InterruptedException {
    long fine = System.currentTimeMillis() + ms;
    while (acceso && (quadro == null || numero == mandato)) {
      long resta = fine - System.currentTimeMillis();
      if (resta <= 0) break;
      wait(resta);
    }
    mandato = numero;
    return quadro != null ? quadro : PANNO;
  }

  /** Il percorso di «GET /quadro.jpg?n=3 HTTP/1.1» senza la domanda, oppure null se non è un GET. */
  static String percorso(String prima) {
    if (prima == null) return null;
    String[] p = prima.split(" ");
    if (p.length < 2 || !"GET".equals(p[0])) return null;
    int q = p[1].indexOf('?');
    return q >= 0 ? p[1].substring(0, q) : p[1];
  }

  static void rispondi(OutputStream out, int codice, String tipo, byte[] corpo) throws IOException {
    String testa = "HTTP/1.1 " + codice + (codice == 200 ? " OK" : " Not Found") + "\r\nContent-Type: " + tipo
        + "\r\nContent-Length: " + corpo.length + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n";
    out.write(testa.getBytes(StandardCharsets.US_ASCII));
    out.write(corpo);
    out.flush();
  }

  /** L'indirizzo del telefono nella rete di casa (IPv4, non di loopback), oppure null. */
  public static String indirizzoLocale() {
    try {
      for (java.net.NetworkInterface ni : java.util.Collections.list(java.net.NetworkInterface.getNetworkInterfaces())) {
        if (!ni.isUp() || ni.isLoopback()) continue;
        String nome = ni.getName();
        if (!(nome.startsWith("wlan") || nome.startsWith("eth") || nome.startsWith("ap"))) continue;
        for (InetAddress a : java.util.Collections.list(ni.getInetAddresses())) {
          if (a instanceof java.net.Inet4Address && !a.isLoopbackAddress()) return a.getHostAddress();
        }
      }
    } catch (Exception e) { /* */ }
    return null;
  }

  // il verde del panno, finché il primo quadro non è pronto
  static final byte[] PANNO = java.util.Base64.getDecoder().decode(
      "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAJABADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDk6KKKZ5x//9k=");
}
