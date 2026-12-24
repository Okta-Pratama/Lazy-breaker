package com.oktapratama.lazybreaker.sound

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant

class SoundPlanTest {
    /** Bentuk persis keluaran `buildSoundConfig` (core). */
    private val json = """
        {"version":1,"allowStarredCalls":true,"allowRepeatCallers":false,"windows":[
          {"start":"2026-12-25T01:00:00.000Z","end":"2026-12-25T03:00:00.000Z","mode":"silent"},
          {"start":"2026-12-25T05:00:00.000Z","end":"2026-12-25T06:00:00.000Z","mode":"vibrate"}]}
    """
    private val config = SoundConfig.parse(JSONObject(json))
    private fun at(clock: String) = Instant.parse("2026-12-25T$clock:00Z")

    @Test
    fun `kontrak dari core terbaca dan versi asing ditolak`() {
        assertEquals(2, config.windows.size)
        assertEquals(QuietMode.VIBRATE, config.windows[1].mode)
        assertTrue(config.allowStarredCalls)
        assertFalse(config.allowRepeatCallers)
        assertThrows(IllegalArgumentException::class.java) { SoundConfig.parse(JSONObject(json).put("version", 2)) }
        assertThrows(IllegalArgumentException::class.java) { SoundConfig.parse(JSONObject().put("version", 1)) }
    }

    @Test
    fun `mulai termasuk, selesai tidak`() {
        assertNull(SoundPlan.current(config.windows, at("00:59")))
        assertEquals(config.windows[0], SoundPlan.current(config.windows, at("01:00")))
        assertNull(SoundPlan.current(config.windows, at("03:00")))
    }

    @Test
    fun `perubahan berikutnya adalah awal atau akhir terdekat`() {
        assertEquals(at("01:00"), SoundPlan.nextEdge(config.windows, at("00:00")))
        assertEquals(at("03:00"), SoundPlan.nextEdge(config.windows, at("01:00")))
        assertNull(SoundPlan.nextEdge(config.windows, at("06:00")))
    }

    @Test
    fun `jadwal yang sama tidak dipasang dua kali supaya pilihan pengguna dihormati`() {
        val window = config.windows[0]
        val applied = AppliedSound(window.start, window.mode, 1)
        assertTrue(SoundPlan.isSame(applied, window))
        assertTrue(SoundPlan.isSame(null, null))
        assertFalse(SoundPlan.isSame(applied, config.windows[1]))
        assertFalse(SoundPlan.isSame(applied, null))
        assertFalse(SoundPlan.isSame(null, window))
    }

    @Test
    fun `suara dikembalikan kecuali pengguna sudah mengubahnya`() {
        val normal = 2
        val vibrate = 1
        val silent = 0
        assertEquals(normal, SoundPlan.restore(normal, vibrate, actual = vibrate))
        assertNull(SoundPlan.restore(normal, vibrate, actual = silent))
        assertNull(SoundPlan.restore(vibrate, vibrate, actual = vibrate))
        assertNull(SoundPlan.restore(silent, vibrate, actual = silent))
    }
}
