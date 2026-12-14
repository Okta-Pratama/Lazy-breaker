package com.oktapratama.lazybreaker.guard

import java.time.Instant

/** Event UsageStatsManager yang sudah disederhanakan (nilai `type` = `UsageEvents.Event`). */
data class AppEvent(val packageName: String, val type: Int, val timeMs: Long) {
    companion object {
        const val RESUMED = 1 // UsageEvents.Event.ACTIVITY_RESUMED
        const val PAUSED = 2 // UsageEvents.Event.ACTIVITY_PAUSED
        const val STOPPED = 23 // UsageEvents.Event.ACTIVITY_STOPPED
    }
}

/**
 * Menebak aplikasi yang sedang di depan dari aliran event. Seperti membaca log akses:
 * "resume" = aplikasi masuk ke depan, "pause/stop" milik aplikasi yang sama = keluar.
 */
class ForegroundTracker {
    var current: String? = null
        private set

    fun apply(events: List<AppEvent>): String? {
        for (e in events.sortedBy { it.timeMs }) {
            when (e.type) {
                AppEvent.RESUMED -> current = e.packageName
                AppEvent.PAUSED, AppEvent.STOPPED -> if (e.packageName == current) current = null
            }
        }
        return current
    }

    fun reset() {
        current = null
    }
}

/** Menghitung detik antar-tick; dibatasi supaya jeda panjang (HP tertidur) tidak terhitung. */
class TickClock(private val maxTickSeconds: Long = 5) {
    private var last: Instant? = null

    fun elapsed(now: Instant, tracking: Boolean): Long {
        val previous = last
        last = if (tracking) now else null
        if (!tracking || previous == null) return 0
        return (now.epochSecond - previous.epochSecond).coerceIn(0, maxTickSeconds)
    }

    fun reset() {
        last = null
    }
}

/** Pemakaian hari produktif yang sedang berjalan (cache di memori; sumber tetap Room). */
class DailyUsage {
    private var day: String? = null
    private val seconds = mutableMapOf<String, Long>()

    @Synchronized
    fun add(day: String, appId: String, delta: Long) {
        ensureDay(day)
        seconds[appId] = (seconds[appId] ?: 0L) + delta
    }

    @Synchronized
    fun load(day: String, totals: Map<String, Long>) {
        this.day = day
        seconds.clear()
        seconds.putAll(totals)
    }

    @Synchronized
    fun totalFor(day: String): Long = if (day == this.day) seconds.values.sum() else 0L

    @Synchronized
    fun appsFor(day: String): Map<String, Long> = if (day == this.day) seconds.toMap() else emptyMap()

    @Synchronized
    fun currentDay(): String? = day

    private fun ensureDay(day: String) {
        if (day != this.day) {
            this.day = day
            seconds.clear()
        }
    }
}
