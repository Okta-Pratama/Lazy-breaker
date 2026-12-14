package com.oktapratama.lazybreaker.guard

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.Instant

class UsageTrackingTest {
    private fun ev(pkg: String, type: Int, t: Long) = AppEvent(pkg, type, t)

    @Test
    fun resumedAppBecomesForeground() {
        val tracker = ForegroundTracker()
        tracker.apply(listOf(ev("a", AppEvent.RESUMED, 1), ev("a", AppEvent.PAUSED, 2), ev("b", AppEvent.RESUMED, 3)))
        assertEquals("b", tracker.current)
    }

    @Test
    fun pauseOfAnotherAppDoesNotClearForeground() {
        val tracker = ForegroundTracker()
        // Urutan event bisa terbalik: B resume dulu, baru A pause.
        tracker.apply(listOf(ev("b", AppEvent.RESUMED, 3), ev("a", AppEvent.PAUSED, 2)))
        assertEquals("b", tracker.current)
    }

    @Test
    fun pauseOrStopOfCurrentClearsForeground() {
        val tracker = ForegroundTracker()
        tracker.apply(listOf(ev("a", AppEvent.RESUMED, 1)))
        tracker.apply(listOf(ev("a", AppEvent.STOPPED, 5)))
        assertNull(tracker.current)
    }

    @Test
    fun noEventsKeepsState() {
        val tracker = ForegroundTracker()
        tracker.apply(listOf(ev("a", AppEvent.RESUMED, 1)))
        tracker.apply(emptyList())
        assertEquals("a", tracker.current)
    }

    @Test
    fun elapsedIsCappedAndResetWhenNothingTracked() {
        val clock = TickClock(maxTickSeconds = 5)
        val t0 = Instant.parse("2026-12-14T07:00:00Z")
        assertEquals(0L, clock.elapsed(t0, tracking = true))
        assertEquals(1L, clock.elapsed(t0.plusSeconds(1), tracking = true))
        // HP tidur 10 menit tanpa layar mati terdeteksi → maksimal 5 detik.
        assertEquals(5L, clock.elapsed(t0.plusSeconds(601), tracking = true))
        assertEquals(0L, clock.elapsed(t0.plusSeconds(602), tracking = false))
        assertEquals(0L, clock.elapsed(t0.plusSeconds(603), tracking = true))
        assertEquals(1L, clock.elapsed(t0.plusSeconds(604), tracking = true))
    }

    @Test
    fun dailyUsageResetsOnNewProductiveDay() {
        val usage = DailyUsage()
        usage.add("2026-12-14", "game", 100)
        usage.add("2026-12-14", "social", 20)
        assertEquals(120L, usage.totalFor("2026-12-14"))
        assertEquals(mapOf("game" to 100L, "social" to 20L), usage.appsFor("2026-12-14"))
        usage.add("2026-12-15", "game", 7)
        assertEquals(7L, usage.totalFor("2026-12-15"))
        assertEquals(0L, usage.totalFor("2026-12-14"))
    }

    @Test
    fun productiveDayUsesDayStartTime() {
        val state = GuardJson.parseState(
            org.json.JSONObject(
                """{"timezone":"Asia/Jakarta","dayStartTime":"04:00","limitedApps":[],"alwaysAllowed":[],
                "lockWindows":[],"lazyLock":{"enabled":false,"checkTime":"20:00","requiredMinutes":0,
                "productiveMinutesSoFar":0,"clearedAt":null},"activeSession":null,
                "emergency":{"enabled":true,"maxPerDay":2,"usedToday":0,"activeUntil":null},
                "quota":{"grantedMinutes":60,"usedMinutesOtherDevices":0},
                "usage":{"usedSecondsThisDevice":0,"appSeconds":{}},"warnBeforeMinutes":[5,1]}""",
            ),
        )
        // 03:59 WIB tanggal 15 masih hari 14; 04:00 sudah hari 15.
        assertEquals("2026-12-14", DecisionEngine.sinceDayStart(Instant.parse("2026-12-14T20:59:00Z"), state).first)
        assertEquals("2026-12-15", DecisionEngine.sinceDayStart(Instant.parse("2026-12-14T21:00:00Z"), state).first)
    }
}
