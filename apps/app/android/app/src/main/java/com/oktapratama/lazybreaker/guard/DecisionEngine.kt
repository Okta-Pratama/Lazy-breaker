package com.oktapratama.lazybreaker.guard

import java.time.Instant
import java.time.ZoneId

/**
 * Port 1:1 dari `decideBlock` di packages/core/src/guard/decide.ts (04 §2.6).
 *
 * Kelas ini sengaja tidak memakai satu pun kelas Android, supaya bisa dites JUnit biasa
 * dengan fixture JSON yang sama persis dengan Vitest. Kalau urutan di sini berubah,
 * ubah juga versi TypeScript-nya, lalu jalankan kedua tes.
 */
object DecisionEngine {

    fun decide(appId: String, now: Instant, state: GuardState): Decision {
        // 1. Pengecualian: telepon, SMS, peta, bank pilihan, dan Lazy Breaker sendiri.
        if (appId in state.alwaysAllowed) return Decision.allow("always_allowed", null)
        val limited = state.limitedApps.firstOrNull { it.appId == appId }
            ?: return Decision.allow("not_limited", null)

        val remaining = Math.round(state.grantedMinutes * 60) -
            Math.round(state.usedMinutesOtherDevices * 60) -
            state.usedSecondsThisDevice
        val emergencyActive = state.emergency.activeUntil?.let { now.isBefore(it) } == true
        val emergencyAvailable =
            state.emergency.enabled && state.emergency.usedToday < state.emergency.maxPerDay

        // Kunci yang boleh dibuka Akses Darurat (focus, sesi, kuota, batas aplikasi).
        fun unlockable(reason: String): Decision =
            if (emergencyActive) Decision.allow("emergency", remaining)
            else Decision.block(reason, emergencyAvailable, remaining)

        val active = state.lockWindows.filter { !now.isBefore(it.start) && now.isBefore(it.end) }
        // 2. Jadwal strict: tidak bisa dibuka apa pun.
        if (active.any { it.mode == "strict" }) return Decision.block("schedule_strict", false, remaining)
        // 3. Jadwal focus.
        if (active.any { it.mode == "focus" }) return unlockable("schedule_focus")
        // 4. Lazy Lock: hanya dibuka dengan sesi produktif.
        if (lazyLockActive(now, state)) return Decision.block("lazy_lock", false, remaining)
        // 5. Sesi produktif dengan kunci fokus.
        if (state.activeSession?.focusLock == true) return unlockable("session_focus")
        // 6–7. Kuota habis.
        if (remaining <= 0) return unlockable("quota_exhausted")
        // 8. Batas per aplikasi.
        val cap = limited.dailyCapMinutes
        if (cap != null && (state.appSeconds[appId] ?: 0L) >= cap * 60L) return unlockable("app_cap")
        if (emergencyActive) return Decision.allow("emergency", remaining)
        // 9. Peringatan 5/1 menit.
        val warnAt = (state.warnBeforeMinutes.maxOrNull() ?: 0).coerceAtLeast(0) * 60L
        if (remaining <= warnAt) return Decision("warn", "warn_threshold", false, remaining)
        // 10. Bebas.
        return Decision.allow("ok", remaining)
    }

    /** Lazy Lock aktif sejak `checkTime` lokal sampai awal hari produktif berikutnya (04 §2.5). */
    fun lazyLockActive(now: Instant, state: GuardState): Boolean {
        val lock = state.lazyLock
        if (!lock.enabled || lock.productiveMinutesSoFar >= lock.requiredMinutes) return false
        val current = sinceDayStart(now, state)
        val cleared = lock.clearedAt?.let { sinceDayStart(it, state) }
        if (cleared != null && cleared.first == current.first) return false
        val checkMinutes = Math.floorMod(clockMinutes(lock.checkTime) - clockMinutes(state.dayStartTime), 1440)
        return current.second >= checkMinutes
    }

    /** Hari produktif (yyyy-MM-dd) + menit sejak `dayStartTime` untuk satu instan. */
    fun sinceDayStart(instant: Instant, state: GuardState): Pair<String, Int> =
        sinceDayStart(instant, state.timezone, state.dayStartTime)

    fun sinceDayStart(instant: Instant, timezone: String, dayStartTime: String): Pair<String, Int> {
        val local = instant.atZone(ZoneId.of(timezone))
        val shifted = local.hour * 60 + local.minute - clockMinutes(dayStartTime)
        return if (shifted >= 0) local.toLocalDate().toString() to shifted
        else local.toLocalDate().minusDays(1).toString() to shifted + 1440
    }

    fun clockMinutes(clock: String): Int {
        val parts = clock.split(":")
        return parts[0].toInt() * 60 + parts[1].toInt()
    }
}

data class Decision(
    val action: String,
    val reason: String,
    val emergencyAllowed: Boolean,
    val remainingSeconds: Long?,
) {
    val blocked: Boolean get() = action == "block"

    companion object {
        fun allow(reason: String, remaining: Long?) = Decision("allow", reason, false, remaining)
        fun block(reason: String, emergency: Boolean, remaining: Long) =
            Decision("block", reason, emergency, remaining)
    }
}
