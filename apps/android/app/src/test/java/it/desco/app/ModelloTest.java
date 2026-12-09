package it.desco.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class ModelloTest {
  @Test public void laTvDellUtenteE2015EVecchia() {
    int anno = Modello.anno(null, "UE32J6300");
    assertEquals(2015, anno);
    assertTrue(Modello.vecchia(anno));
  }

  @Test public void laRispostaDellaTvVinceSullaSigla() {
    assertEquals(2016, Modello.anno("{\"device\":{\"model\":\"16_JAZZM_UHD\",\"modelName\":\"UE49KU6400\"}}", "UE32J6300"));
    assertEquals(2019, Modello.anno("{\"device\":{\"model\" : \"19_MUSEM_UHD\"}}", null));
  }

  @Test public void sigleDegliAnni() {
    assertEquals(2016, Modello.anno(null, "UE55KU6000"));
    assertEquals(2017, Modello.anno(null, "ue49mu6400"));
    assertEquals(2018, Modello.anno(null, "UE55NU7100"));
    assertEquals(2020, Modello.anno(null, "UE43TU7100"));
  }

  @Test public void annoSconosciutoVaSulSicuro() {
    assertEquals(0, Modello.anno(null, "QE55Q60R"));
    assertEquals(0, Modello.anno("{}", ""));
    assertTrue(Modello.vecchia(0));
    assertFalse(Modello.vecchia(2018));
  }
}
