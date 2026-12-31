package app.luma.lens

import org.junit.Assert.*
import org.junit.Test

class CaptionsTest {
    @Test fun bounds() {
        assertArrayEquals(intArrayOf(0,80,100,20),Area(-.1f,.8f,2f,.3f).pixels(100,100))
        assertArrayEquals(intArrayOf(100,0,100,50),Area(.5f,0f,.5f,.5f).pixels(200,100))
    }
    @Test fun rolling() {
        val s=Stabilizer()
        assertNull(s.accept("Le dernier",0))
        assertNull(s.accept("Le dernier traln",200))
        assertNull(s.accept("Le dernier train",400))
        assertEquals("Le dernier train",s.accept("Le dernier  train\nLe dernier train",740))
        assertNull(s.accept("Le dernier train",1200))
        val old=s.revision
        assertNull(s.accept("",1300))
        assertEquals("",s.accept("",2900))
        assertNotEquals(old,s.revision)
    }
    @Test fun continuous() {
        val s=Stabilizer()
        for(i in 0..5) assertNull(s.accept("x".repeat(i+1),i*200L))
        assertEquals("final",s.accept("final",1200))
    }
    @Test fun languages() {
        val key=Caption("fr","en","train")
        assertNotEquals(key,key.copy(to="te"))
        assertNotEquals(key,key.copy(from="es"))
    }
}
