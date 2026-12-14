package com.oktapratama.lazybreaker.guard

import java.time.Instant
import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class WarnedKeysTest {
    private val now = Instant.parse("2026-12-14T07:00:00Z")
    private val today = LocalDate.parse("2026-12-14")

    @Test
    fun `banyak penanda service mati tidak membuang penanda hari ini`() {
        val stopped = (1..40).map { "stopped:${now.minusSeconds(it * 600L).toEpochMilli()}" }
        val kept = WarnedKeys.prune(stopped.toSet() + "2026-12-14:warn:5", today, now)
        assertTrue("2026-12-14:warn:5" in kept)
    }

    @Test
    fun `penanda lebih dari 3 hari dibuang, yang baru disimpan`() {
        val old = "stopped:${now.minusSeconds(4 * 86400L).toEpochMilli()}"
        val fresh = "stopped:${now.minusSeconds(3600).toEpochMilli()}"
        val kept = WarnedKeys.prune(
            setOf("2026-12-10:quota", "2026-12-12:lazy", "2026-12-14:warn:1", old, fresh, "rusak"),
            today,
            now,
        )
        assertEquals(setOf("2026-12-12:lazy", "2026-12-14:warn:1", fresh), kept)
    }
}
