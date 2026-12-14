package com.oktapratama.lazybreaker.guard

import java.time.Instant
import java.time.OffsetDateTime

/** Masukan [DecisionEngine]; bentuknya sama dengan `GuardDecisionState` di TypeScript. */
data class GuardState(
    val timezone: String,
    val dayStartTime: String,
    val limitedApps: List<LimitedApp>,
    val alwaysAllowed: Set<String>,
    val lockWindows: List<LockWindow>,
    val lazyLock: LazyLock,
    val activeSession: ActiveSession?,
    val emergency: Emergency,
    val grantedMinutes: Double,
    val usedMinutesOtherDevices: Double,
    val usedSecondsThisDevice: Long,
    val appSeconds: Map<String, Long>,
    val warnBeforeMinutes: List<Int>,
)

data class LimitedApp(val appId: String, val name: String, val category: String, val dailyCapMinutes: Int?)

data class LockWindow(val start: Instant, val end: Instant, val mode: String, val title: String, val reason: String)

data class LazyLock(
    val enabled: Boolean,
    val checkTime: String,
    val requiredMinutes: Double,
    val productiveMinutesSoFar: Double,
    val unlockSessionMinutes: Int,
    val clearedAt: Instant?,
)

data class ActiveSession(val activityName: String, val startedAt: Instant, val focusLock: Boolean)

data class Emergency(
    val enabled: Boolean,
    val grantMinutes: Int,
    val maxPerDay: Int,
    val waitSeconds: Int,
    val usedToday: Int,
    val activeUntil: Instant?,
)

/** ISO 8601 dengan `Z` atau offset (`+07:00`). */
fun parseInstant(value: String): Instant = OffsetDateTime.parse(value).toInstant()
