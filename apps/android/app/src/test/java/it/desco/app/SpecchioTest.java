package it.desco.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;

public class SpecchioTest {
  @Test public void percorsoSoloGet() {
    assertEquals("/quadro.jpg", Specchio.percorso("GET /quadro.jpg?n=12 HTTP/1.1"));
    assertEquals("/", Specchio.percorso("GET / HTTP/1.1"));
    assertNull(Specchio.percorso("POST / HTTP/1.1"));
    assertNull(Specchio.percorso(null));
  }

  @Test public void rispostaConLunghezza() throws Exception {
    ByteArrayOutputStream out = new ByteArrayOutputStream();
    Specchio.rispondi(out, 200, "image/jpeg", new byte[] { 1, 2, 3 });
    String testa = new String(out.toByteArray(), StandardCharsets.ISO_8859_1);
    assertTrue(testa.startsWith("HTTP/1.1 200 OK\r\n"));
    assertTrue(testa.contains("Content-Length: 3\r\n"));
    assertTrue(testa.contains("Cache-Control: no-store"));
  }

  @Test public void ilPannoEUnJpeg() {
    assertEquals((byte) 0xFF, Specchio.PANNO[0]);
    assertEquals((byte) 0xD8, Specchio.PANNO[1]);
  }
}
