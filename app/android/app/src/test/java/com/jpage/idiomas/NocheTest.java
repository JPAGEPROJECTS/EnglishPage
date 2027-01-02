package com.jpage.idiomas;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class NocheTest {
    @Test
    public void cruzaLaMedianoche() {
        assertTrue(Noche.esDeNoche(20 * 60, 1200, 360));
        assertFalse(Noche.esDeNoche(19 * 60 + 59, 1200, 360));
        assertTrue(Noche.esDeNoche(5 * 60 + 59, 1200, 360));
        assertFalse(Noche.esDeNoche(6 * 60, 1200, 360));
    }

    @Test
    public void igualesNuncaYSinCruce() {
        assertFalse(Noche.esDeNoche(1200, 1200, 1200));
        assertTrue(Noche.esDeNoche(13 * 60, 12 * 60, 14 * 60));
        assertFalse(Noche.esDeNoche(14 * 60, 12 * 60, 14 * 60));
    }
}
