package com.oktapratama.lazybreaker.wakeup

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZonedDateTime

/** Waktu bunyi berikutnya satu alarm. */
data class PlannedRing(val alarmId: String, val at: Instant)

/**
 * Menentukan kapan setiap alarm berbunyi berikutnya (08 §3), tanpa kode Android supaya bisa dites
 * JUnit. Analogi Laravel: seperti Scheduler yang menghitung "next run" dari cron + daftar tanggal.
 *
 * Urutan sumber: (1) `times` dari JS (sudah memperhitungkan jadwal & sholat); (2) bila habis, alarm
 * `fixed` berulang dihitung dari aturannya; (3) alarm tertaut memakai `fallbackClock` setiap hari
 * agar tetap berbunyi walau aplikasi lama tidak dibuka (dengan jam terakhir yang diketahui).
 */
object AlarmPlanner {
    /** Batas pencarian aturan berulang; 8 hari cukup karena minimal satu hari dalam seminggu. */
    private const val SEARCH_DAYS = 8L

    fun next(alarm: WakeAlarm, now: Instant, zone: ZoneId): Instant? {
        alarm.times.firstOrNull { it.isAfter(now) }?.let { return it }
        // Setelah `times` habis, jangan mundur ke sebelum waktu terakhir yang diketahui.
        val after = maxOf(now, alarm.times.lastOrNull() ?: now)
        alarm.repeat?.let { rule ->
            if (rule.days.isEmpty()) return null
            return firstDaily(after, zone) { day ->
                if (day.dayOfWeek.value in rule.days) ZonedDateTime.of(day, rule.clock, zone).toInstant() else null
            }
        }
        val fallback = alarm.fallbackClock ?: return null
        return firstDaily(after, zone) { day -> ZonedDateTime.of(day, fallback, zone).toInstant() }
    }

    /** Alarm berikutnya per alarm, urut waktu. */
    fun plan(config: WakeConfig, now: Instant): List<PlannedRing> =
        config.alarms
            .mapNotNull { a -> next(a, now, config.timezone)?.let { PlannedRing(a.id, it) } }
            .sortedBy { it.at }

    private inline fun firstDaily(
        after: Instant,
        zone: ZoneId,
        candidate: (LocalDate) -> Instant?,
    ): Instant? {
        val start = after.atZone(zone).toLocalDate()
        for (offset in 0..SEARCH_DAYS) {
            val at = candidate(start.plusDays(offset)) ?: continue
            if (at.isAfter(after)) return at
        }
        return null
    }
}
