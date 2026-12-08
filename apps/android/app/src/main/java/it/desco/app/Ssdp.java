package it.desco.app;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Lettura delle risposte SSDP e delle descrizioni UPnP (parti pure, provate in SsdpTest). */
public final class Ssdp {
  private Ssdp() {}

  public static final String INDIRIZZO = "239.255.255.250";
  public static final int PORTA = 1900;
  /** Le TV Samsung rispondono a questo tipo (telecomando di rete); il DIAL lo usano anche Sky, Chromecast e altri. */
  public static final String[] CERCA = { "urn:samsung.com:device:RemoteControlReceiver:1", "urn:dial-multiscreen-org:service:dial:1" };

  public static String richiesta(String st) {
    return "M-SEARCH * HTTP/1.1\r\nHOST: " + INDIRIZZO + ":" + PORTA + "\r\nMAN: \"ssdp:discover\"\r\nMX: 2\r\nST: " + st + "\r\n\r\n";
  }

  /** L'intestazione LOCATION di una risposta SSDP, oppure null. */
  public static String location(String risposta) {
    for (String riga : risposta.split("\r?\n")) {
      int i = riga.indexOf(':');
      if (i > 0 && riga.substring(0, i).trim().equalsIgnoreCase("LOCATION")) return riga.substring(i + 1).trim();
    }
    return null;
  }

  /** Il primo elemento &lt;nome&gt; della descrizione UPnP, senza spazi intorno, oppure "". */
  public static String campo(String xml, String nome) {
    Matcher m = Pattern.compile("<" + nome + ">([^<]*)</" + nome + ">", Pattern.CASE_INSENSITIVE).matcher(xml);
    return m.find() ? decodifica(m.group(1).trim()) : "";
  }

  public static boolean samsung(String xml) {
    return campo(xml, "manufacturer").toLowerCase(Locale.ROOT).contains("samsung");
  }

  /** Il nome da mostrare: quello che la TV dice di sé («[TV] UE32J6300»), come nella lista di YouTube. */
  public static String nome(String xml) {
    String n = campo(xml, "friendlyName");
    return n.isEmpty() ? campo(xml, "modelName") : n;
  }

  private static String decodifica(String s) {
    return s.replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", "\"").replace("&apos;", "'").replace("&amp;", "&");
  }
}
