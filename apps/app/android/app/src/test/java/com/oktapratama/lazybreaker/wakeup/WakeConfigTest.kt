package com.oktapratama.lazybreaker.wakeup

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.LocalTime

class WakeConfigTest {
    @Test
    fun `membaca konfigurasi dari core`() {
        val config = WakeConfigParser.parse(WakeTestData.config(WakeTestData.alarm()))
        val alarm = config.alarms.single()
        assertEquals("Asia/Jakarta", config.timezone.id)
        assertEquals(RepeatRule(LocalTime.of(5, 0), setOf(1, 2, 3, 4, 5)), alarm.repeat)
        assertEquals(listOf(Instant.parse("2026-12-07T22:00:00Z")), alarm.times)
        assertEquals("face", alarm.challenges.single().getString("type"))
        assertEquals(40, config.headphoneVolumeCapPercent)
        assertNull(config.sickModeUntil)
    }

    @Test
    fun `offset waktu diterima dan Mode Sakit dibaca`() {
        val config = WakeConfigParser.parse(
            WakeTestData.config(
                WakeTestData.alarm(times = listOf("2026-12-08T05:00:00+07:00")),
                sickModeUntil = "2026-12-08T14:00:00.000Z",
            ),
        )
        assertEquals(Instant.parse("2026-12-07T22:00:00Z"), config.alarms.single().times.single())
        assertTrue(config.sickModeActive(Instant.parse("2026-12-08T00:00:00Z")))
        assertFalse(config.sickModeActive(Instant.parse("2026-12-08T15:00:00Z")))
    }

    @Test
    fun `versi asing atau isi rusak ditolak`() {
        assertThrows(WakeConfigException::class.java) {
            WakeConfigParser.parse(WakeTestData.config().put("version", 2))
        }
        assertThrows(WakeConfigException::class.java) {
            WakeConfigParser.parse(WakeTestData.config(WakeTestData.alarm(challenges = emptyList())))
        }
        assertThrows(WakeConfigException::class.java) {
            WakeConfigParser.parse(WakeTestData.config().put("timezone", "Bukan/Zona"))
        }
    }
}
