package com.oktapratama.lazybreaker.wakeup

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant

class WakeMuteTest {
    private val now = Instant.parse("2026-12-07T21:00:00Z")

    private fun config(mute: Any?) =
        WakeConfigParser.parse(WakeTestData.config(WakeTestData.alarm()).apply { if (mute != null) put("mute", mute) })

    @Test
    fun `konfigurasi versi lama tanpa bungkam tetap terbaca dan alarm berbunyi`() {
        assertNull(config(null).muteActive(now))
        assertNull(config(JSONObject.NULL).muteActive(now))
    }

    @Test
    fun `bungkam berakhir sendiri tepat pada batasnya`() {
        val c = config(JSONObject().put("until", "2026-12-08T05:00:00.000Z").put("mode", "vibrate"))
        assertEquals(true, c.muteActive(now)?.vibrate)
        assertNull(c.muteActive(Instant.parse("2026-12-08T05:00:00Z")))
    }

    @Test
    fun `tanpa batas berlaku sampai dinyalakan lagi`() {
        val c = config(JSONObject().put("until", JSONObject.NULL).put("mode", "silent"))
        assertEquals(false, c.muteActive(now.plusSeconds(86_400L * 365))?.vibrate)
    }

    @Test
    fun `hanya alarm rapat yang berhenti dengan satu tombol dan tetap ikut dibungkam`() {
        val meeting = WakeTestData.alarm(id = "meeting:m1", repeat = null).put("dismiss", "button")
        val parsed = WakeConfigParser.parse(
            WakeTestData.config(WakeTestData.alarm(), meeting)
                .put("mute", JSONObject().put("until", JSONObject.NULL).put("mode", "silent")),
        )
        assertEquals(listOf(false, true), parsed.alarms.map { it.buttonOnly })
        assertEquals(false, parsed.muteActive(now)?.vibrate)
    }

    @Test
    fun `tombol darurat baru penuh setelah tiga detik`() {
        assertEquals(0, HoldToConfirm.progress(0))
        assertTrue(HoldToConfirm.progress(2_900) < 100)
        assertEquals(100, HoldToConfirm.progress(3_000))
    }

    @Test
    fun `log tunda yang belum selesai ditemukan`() {
        val log = WakeLog("l1", "a1", now, now, null, null, 1, emptyList(), 0)
        val book = WakeLogBook()
        book.put(log)
        assertEquals("l1", book.unfinished("a1")?.id)
        book.put(log.copy(dismissedBy = RingService.DISMISS_EMERGENCY))
        assertNull(book.unfinished("a1"))
    }
}
