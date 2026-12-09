package it.desco.app;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * L'anno di una TV Samsung, per scegliere come diventa il tavolo (parti pure, provate in ModelloTest).
 * Le Samsung fino al 2017 hanno un motore web vecchio (WebKit 2013 nel 2015-2016, Chromium 47 nel 2017): non sanno
 * disegnare il tavolo di Desco, quindi lo disegna il telefono e la TV mostra l'immagine (Specchio, TavoloTv).
 */
public final class Modello {
  private Modello() {}

  /** Dal 2018 (Chromium 56 e oltre) il browser della TV disegna il tavolo da solo. */
  public static final int PRIMO_ANNO_MODERNO = 2018;

  private static final Pattern API = Pattern.compile("\"model\"\\s*:\\s*\"(\\d{2})_");
  // UE32J6300, UN55KU6000, UE49MU6400, HG32EJ690: lettera dell'anno dopo i pollici
  private static final Pattern SERIE = Pattern.compile("^(?:UE|UN|UA|UH|UM|UR|UB)?\\d{2}([EFHJKMNRT])");

  /** L'anno, oppure 0 se non si capisce. info: la risposta di :8001/api/v2/ (può mancare); modello: modelName UPnP. */
  public static int anno(String info, String modello) {
    if (info != null) {
      Matcher m = API.matcher(info);
      if (m.find()) return 2000 + Integer.parseInt(m.group(1));
    }
    String n = modello == null ? "" : modello.trim().toUpperCase(java.util.Locale.ROOT);
    Matcher s = SERIE.matcher(n);
    if (s.find()) {
      switch (s.group(1)) {
        case "E": return 2012; case "F": return 2013; case "H": return 2014; case "J": return 2015;
        case "K": return 2016; case "M": return 2017; case "N": return 2018; case "R": return 2019; case "T": return 2020;
        default: return 0;
      }
    }
    return 0;
  }

  // Le QLED (QE55Q60R…) hanno sigle ambigue: per loro vale solo la risposta di :8001/api/v2/.

  /** Con l'anno sconosciuto si va sul sicuro: la TV mostra l'immagine disegnata dal telefono. */
  public static boolean vecchia(int anno) { return anno == 0 || anno < PRIMO_ANNO_MODERNO; }
}
