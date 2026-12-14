package com.oktapratama.lazybreaker.guard

import java.time.Instant

/** Salinan `GuardNativeConfig` dari TypeScript (04 §3). Native bekerja dengan ini walau WebView mati. */
data class GuardConfig(
    val generatedAt: Instant,
    val deviceId: String,
    val timezone: String,
    val dayStartTime: String,
    val limitedApps: List<LimitedApp>,
    val alwaysAllowed: Set<String>,
    val quotaDate: String,
    val grantedMinutes: Double,
    val usedMinutesOtherDevices: Double,
    val nextDayBaseEstimate: Int,
    val lockWindows: List<LockWindow>,
    val lazyLock: LazyLock,
    val emergency: Emergency,
    val warnBeforeMinutes: List<Int>,
    val activeSession: ActiveSession?,
) {
    /**
     * Gabungkan dengan keadaan runtime native. Bila hari produktif sudah berganti tetapi aplikasi
     * belum mengirim konfigurasi baru, pakai `nextDayBaseEstimate` dan anggap belum ada pemakaian
     * di perangkat lain / progres produktif (Fokus Review #1).
     */
    fun toState(runtime: GuardRuntime, today: String, selfPackage: String): GuardState {
        val stale = today != quotaDate
        return GuardState(
            timezone = timezone,
            dayStartTime = dayStartTime,
            limitedApps = limitedApps.filter { it.appId != selfPackage },
            alwaysAllowed = alwaysAllowed + selfPackage,
            lockWindows = lockWindows,
            lazyLock = if (stale) lazyLock.copy(productiveMinutesSoFar = 0.0, clearedAt = null) else lazyLock,
            activeSession = activeSession,
            emergency = emergency.copy(
                usedToday = runtime.emergencyUsedToday,
                activeUntil = runtime.emergencyActiveUntil,
            ),
            grantedMinutes = if (stale) nextDayBaseEstimate.toDouble() else grantedMinutes,
            usedMinutesOtherDevices = if (stale) 0.0 else usedMinutesOtherDevices,
            usedSecondsThisDevice = runtime.usedSecondsToday,
            appSeconds = runtime.appSecondsToday,
            warnBeforeMinutes = warnBeforeMinutes,
        )
    }
}

/** Keadaan yang hanya diketahui native, untuk hari produktif yang sedang berjalan. */
data class GuardRuntime(
    val usedSecondsToday: Long,
    val appSecondsToday: Map<String, Long>,
    val emergencyUsedToday: Int,
    val emergencyActiveUntil: Instant?,
)
