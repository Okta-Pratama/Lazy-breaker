package com.oktapratama.lazybreaker.guard

import org.json.JSONArray
import org.json.JSONObject

/**
 * Membaca JSON dari TypeScript. Memakai org.json bawaan Android supaya tidak perlu plugin
 * serialisasi tambahan. Nama field = nama field di `guardNativeConfigSchema` (TS).
 */
object GuardJson {
    const val SUPPORTED_VERSION = 1

    /** `GuardNativeConfig` (04 §3). Melempar [IllegalArgumentException] bila versinya tidak dikenal. */
    fun parseConfig(json: JSONObject): GuardConfig {
        val version = json.getInt("version")
        require(version == SUPPORTED_VERSION) { "Versi konfigurasi $version tidak didukung" }
        val quota = json.getJSONObject("quota")
        val lazy = json.getJSONObject("lazyLock")
        val emergency = json.getJSONObject("emergency")
        return GuardConfig(
            generatedAt = parseInstant(json.getString("generatedAt")),
            deviceId = json.getString("deviceId"),
            // Zona tidak valid ditolak di sini (applyConfig → invalid_config), bukan gagal tiap tick.
            timezone = json.getString("timezone").also { java.time.ZoneId.of(it) },
            dayStartTime = json.getString("dayStartTime"),
            limitedApps = json.getJSONArray("limitedApps").objects().map(::limitedApp),
            alwaysAllowed = json.getJSONArray("alwaysAllowed").strings().toSet(),
            quotaDate = quota.getString("date"),
            grantedMinutes = quota.getDouble("grantedMinutes"),
            usedMinutesOtherDevices = quota.getDouble("usedMinutesOtherDevices"),
            nextDayBaseEstimate = json.getInt("nextDayBaseEstimate"),
            lockWindows = json.getJSONArray("lockWindows").objects().map(::lockWindow),
            lazyLock = lazyLock(lazy),
            emergency = Emergency(
                enabled = emergency.getBoolean("enabled"),
                grantMinutes = emergency.getInt("grantMinutes"),
                maxPerDay = emergency.getInt("maxPerDay"),
                waitSeconds = emergency.getInt("waitSeconds"),
                usedToday = emergency.getInt("usedToday"),
                activeUntil = null,
            ),
            warnBeforeMinutes = json.getJSONArray("warnBeforeMinutes").ints(),
            activeSession = activeSession(json.optJSONObject("activeSession")),
        )
    }

    /** Bentuk `state` di fixture bersama (`GuardDecisionState` di TS). */
    fun parseState(json: JSONObject): GuardState {
        val emergency = json.getJSONObject("emergency")
        val quota = json.getJSONObject("quota")
        val usage = json.getJSONObject("usage")
        val appSeconds = usage.optJSONObject("appSeconds") ?: JSONObject()
        return GuardState(
            timezone = json.getString("timezone"),
            dayStartTime = json.getString("dayStartTime"),
            limitedApps = json.getJSONArray("limitedApps").objects().map(::limitedApp),
            alwaysAllowed = json.getJSONArray("alwaysAllowed").strings().toSet(),
            lockWindows = json.getJSONArray("lockWindows").objects().map(::lockWindow),
            lazyLock = lazyLock(json.getJSONObject("lazyLock")),
            activeSession = activeSession(json.optJSONObject("activeSession")),
            emergency = Emergency(
                enabled = emergency.getBoolean("enabled"),
                grantMinutes = emergency.optInt("grantMinutes", 5),
                maxPerDay = emergency.getInt("maxPerDay"),
                waitSeconds = emergency.optInt("waitSeconds", 30),
                usedToday = emergency.getInt("usedToday"),
                activeUntil = emergency.optStringOrNull("activeUntil")?.let(::parseInstant),
            ),
            grantedMinutes = quota.getDouble("grantedMinutes"),
            usedMinutesOtherDevices = quota.getDouble("usedMinutesOtherDevices"),
            usedSecondsThisDevice = usage.getLong("usedSecondsThisDevice"),
            appSeconds = appSeconds.keys().asSequence().associateWith { appSeconds.getLong(it) },
            warnBeforeMinutes = json.getJSONArray("warnBeforeMinutes").ints(),
        )
    }

    private fun limitedApp(o: JSONObject) = LimitedApp(
        appId = o.getString("appId"),
        name = o.optString("name", o.getString("appId")),
        category = o.optString("category", "other"),
        dailyCapMinutes = if (o.isNull("dailyCapMinutes")) null else o.getInt("dailyCapMinutes"),
    )

    private fun lockWindow(o: JSONObject) = LockWindow(
        start = parseInstant(o.getString("start")),
        end = parseInstant(o.getString("end")),
        mode = o.getString("mode"),
        title = o.getString("title"),
        reason = o.getString("reason"),
    )

    private fun lazyLock(o: JSONObject) = LazyLock(
        enabled = o.getBoolean("enabled"),
        checkTime = o.getString("checkTime"),
        requiredMinutes = o.getDouble("requiredMinutes"),
        productiveMinutesSoFar = o.getDouble("productiveMinutesSoFar"),
        unlockSessionMinutes = o.optInt("unlockSessionMinutes", 25),
        clearedAt = o.optStringOrNull("clearedAt")?.let(::parseInstant),
    )

    private fun activeSession(o: JSONObject?) = o?.let {
        ActiveSession(it.getString("activityName"), parseInstant(it.getString("startedAt")), it.getBoolean("focusLock"))
    }

    private fun JSONArray.objects(): List<JSONObject> = (0 until length()).map { getJSONObject(it) }
    private fun JSONArray.strings(): List<String> = (0 until length()).map { getString(it) }
    private fun JSONArray.ints(): List<Int> = (0 until length()).map { getInt(it) }
    private fun JSONObject.optStringOrNull(key: String): String? = if (isNull(key)) null else optString(key)
}
