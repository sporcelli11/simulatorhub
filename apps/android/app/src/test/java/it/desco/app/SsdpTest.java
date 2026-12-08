package it.desco.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class SsdpTest {
  @Test public void location() {
    String r = "HTTP/1.1 200 OK\r\nCACHE-CONTROL: max-age=1800\r\nLocation: http://192.168.1.20:7676/rcr/\r\nST: urn:samsung.com:device:RemoteControlReceiver:1\r\n\r\n";
    assertEquals("http://192.168.1.20:7676/rcr/", Ssdp.location(r));
    assertNull(Ssdp.location("HTTP/1.1 200 OK\r\n\r\n"));
  }

  @Test public void descrizione() {
    String xml = "<root><device><friendlyName>[TV] UE32J6300</friendlyName><manufacturer>Samsung Electronics</manufacturer><modelName>UE32J6300</modelName></device></root>";
    assertTrue(Ssdp.samsung(xml));
    assertEquals("[TV] UE32J6300", Ssdp.nome(xml));
    assertFalse(Ssdp.samsung("<root><manufacturer>Sky</manufacturer></root>"));
    assertEquals("Sala &", Ssdp.nome("<friendlyName>Sala &amp;</friendlyName>"));
  }

  @Test public void richiesta() {
    String q = Ssdp.richiesta(Ssdp.CERCA[0]);
    assertTrue(q.startsWith("M-SEARCH * HTTP/1.1\r\n"));
    assertTrue(q.contains("ST: urn:samsung.com:device:RemoteControlReceiver:1\r\n"));
    assertTrue(q.endsWith("\r\n\r\n"));
  }
}
