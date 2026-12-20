package com.oktapratama.lazybreaker.wakeup

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CameraLogicTest {
    private fun open(t: Long, yaw: Float = 0f) = FaceFrame(t, true, 0.9f, 0.9f, yaw)

    @Test
    fun `wajah - tahan mata terbuka lalu kedip`() {
        val face = FaceLiveness(holdSeconds = 3, requireEyesOpen = true)
        assertEquals(FaceLiveness.Phase.LOOK, face.update(FaceFrame(0, false, null, null, 0f)))
        assertEquals(FaceLiveness.Phase.HOLD, face.update(open(1_000)))
        // Mata tertutup saat menahan → ulang dari awal.
        assertEquals(FaceLiveness.Phase.LOOK, face.update(FaceFrame(2_000, true, 0.1f, 0.1f, 0f)))
        face.update(open(2_500))
        assertEquals(FaceLiveness.Phase.LIVENESS, face.update(open(5_500)))
        // Mata terbuka terus (foto) tidak pernah lulus.
        assertEquals(FaceLiveness.Phase.LIVENESS, face.update(open(6_000)))
        face.update(FaceFrame(6_200, true, 0.1f, 0.2f, 0f))
        assertEquals(FaceLiveness.Phase.DONE, face.update(open(6_400)))
        assertEquals(1f, face.progress)
    }

    @Test
    fun `wajah - menoleh 20 derajat juga bukti hidup`() {
        val face = FaceLiveness(holdSeconds = 1, requireEyesOpen = false)
        face.update(open(0, yaw = 5f))
        face.update(open(1_000, yaw = 5f))
        assertEquals(FaceLiveness.Phase.LIVENESS, face.update(open(1_100, yaw = 15f)))
        assertEquals(FaceLiveness.Phase.DONE, face.update(open(1_200, yaw = 26f)))
    }

    @Test
    fun `pengaman - macet 90 detik, gelap dikonfirmasi 2 detik dan cadangan setelah 60 detik`() {
        val stall = StallWatch()
        stall.mark(0, 0)
        stall.mark(0, 50_000) // kunci sama: bukan kemajuan
        assertFalse(stall.stalled(89_999))
        assertTrue(stall.stalled(90_000))
        stall.mark(1, 90_000)
        assertFalse(stall.stalled(100_000))

        val dark = DarkWatch()
        dark.update(10.0, 0)
        assertFalse(dark.dark)
        dark.update(10.0, 2_000)
        assertTrue(dark.dark)
        assertTrue(dark.fallbackAvailable(60_000))
        dark.update(120.0, 61_000)
        assertFalse(dark.dark)
        assertFalse(dark.fallbackAvailable(62_000))

        val plane = ByteArray(16 * 16) { if (it % 2 == 0) 0 else 200.toByte() }
        assertEquals(200.0 / 2, DarkWatch.meanLuma(plane, 16, 16, 16, step = 1), 0.01)
    }
}
