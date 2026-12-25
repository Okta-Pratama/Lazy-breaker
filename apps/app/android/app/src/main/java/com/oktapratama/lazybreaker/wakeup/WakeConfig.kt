package com.oktapratama.lazybreaker.wakeup

import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.LocalTime
import java.time.ZoneId

/** Aturan alarm `fixed` berulang: jam lokal + hari ISO (1 = Senin … 7 = Minggu). */
data class RepeatRule(val clock: LocalTime, val days: Set<Int>)

/**
 * Satu alarm dari `buildWakeNativeConfig` (core/wakeup/native-config.ts). Nama field sama dengan
 * kontrak TS. Tantangan disimpan sebagai JSON mentah karena tiap jenis punya parameter berbeda.
 */
data class WakeAlarm(
    val id: String,
    val label: String,
    val timeMode: String,
    val repeat: RepeatRule?,
    val fallbackClock: LocalTime?,
    val times: List<Instant>,
    val sound: String,
    val volumePercent: Int,
    val rampSeconds: Int,
    val vibrate: Boolean,
    val challenges: List<JSONObject>,
    val challengeMode: String,
    val snoozeMax: Int,
    val snoozeMinutes: Int,
    val maxRingMinutes: Int,
    /** Alarm rapat: satu tombol, tanpa tantangan, dan bukan alarm bangun. */
    val buttonOnly: Boolean = false,
)

/** Semua alarm dibungkam (About #167). [until] kosong = sampai dinyalakan lagi. */
data class AlarmMute(val until: Instant?, val vibrate: Boolean)

data class WakeConfig(
    val version: Int,
    val generatedAt: Instant,
    val deviceId: String,
    val timezone: ZoneId,
    val alarms: List<WakeAlarm>,
    val headphoneVolumeCapPercent: Int,
    val sickModeUntil: Instant?,
    val mute: AlarmMute? = null,
) {
    fun alarm(id: String): WakeAlarm? = alarms.firstOrNull { it.id == id }

    fun sickModeActive(now: Instant): Boolean = sickModeUntil?.isAfter(now) == true

    /** Dihitung saat alarm berbunyi, jadi bungkam berakhir sendiri walau aplikasi tidak dibuka. */
    fun muteActive(now: Instant): AlarmMute? = mute?.takeIf { it.until == null || it.until.isAfter(now) }
}

/** Konfigurasi dari JS ditolak utuh bila versinya tidak dikenal atau isinya rusak. */
class WakeConfigException(message: String) : IllegalArgumentException(message)

object WakeConfigParser {
    const val VERSION = 1

    fun parse(json: JSONObject): WakeConfig {
        val version = json.optInt("version", -1)
        if (version != VERSION) throw WakeConfigException("Versi konfigurasi Wake Up tidak dikenal: $version")
        return try {
            WakeConfig(
                version = version,
                generatedAt = Instant.parse(json.getString("generatedAt")),
                deviceId = json.getString("deviceId"),
                timezone = ZoneId.of(json.getString("timezone")),
                alarms = json.getJSONArray("alarms").objects().map(::parseAlarm),
                headphoneVolumeCapPercent = json.getInt("headphoneVolumeCapPercent").coerceIn(10, 100),
                sickModeUntil = json.optStringOrNull("sickModeUntil")?.let(::parseInstant),
                // Tidak ada di konfigurasi dari versi lama: berarti tidak dibungkam.
                mute = json.optJSONObject("mute")?.let {
                    AlarmMute(it.optStringOrNull("until")?.let(::parseInstant), it.getString("mode") == "vibrate")
                },
            )
        } catch (e: WakeConfigException) {
            throw e
        } catch (e: Exception) {
            throw WakeConfigException("Konfigurasi Wake Up rusak: ${e.message}")
        }
    }

    private fun parseAlarm(o: JSONObject): WakeAlarm {
        val challenges = o.getJSONArray("challenges").objects()
        if (challenges.isEmpty()) throw WakeConfigException("Alarm ${o.optString("id")} tanpa tantangan")
        return WakeAlarm(
            id = o.getString("id"),
            label = o.getString("label"),
            timeMode = o.getString("timeMode"),
            repeat = o.optJSONObject("repeat")?.let { r ->
                RepeatRule(
                    clock = LocalTime.parse(r.getString("clock")),
                    days = r.getJSONArray("days").ints().filter { it in 1..7 }.toSet(),
                )
            },
            fallbackClock = o.optStringOrNull("fallbackClock")?.let(LocalTime::parse),
            times = o.getJSONArray("times").strings().map(::parseInstant).sorted(),
            sound = o.getString("sound"),
            volumePercent = o.getInt("volumePercent").coerceIn(10, 100),
            rampSeconds = o.getInt("rampSeconds").coerceIn(0, 120),
            vibrate = o.getBoolean("vibrate"),
            challenges = challenges,
            challengeMode = o.getString("challengeMode"),
            snoozeMax = o.getInt("snoozeMax").coerceIn(0, 5),
            snoozeMinutes = o.getInt("snoozeMinutes").coerceIn(1, 30),
            maxRingMinutes = o.getInt("maxRingMinutes").coerceIn(3, 60),
            // Tidak ada di konfigurasi lama: berarti alarm bangun dengan tantangan.
            buttonOnly = o.optString("dismiss") == "button",
        )
    }

    /** ISO dengan offset (`Z` atau `+07:00`), sesuai `z.iso.datetime({ offset: true })`. */
    fun parseInstant(text: String): Instant = java.time.OffsetDateTime.parse(text).toInstant()
}

internal fun JSONArray.objects(): List<JSONObject> = (0 until length()).map { getJSONObject(it) }

internal fun JSONArray.strings(): List<String> = (0 until length()).map { getString(it) }

internal fun JSONArray.ints(): List<Int> = (0 until length()).map { getInt(it) }

internal fun JSONObject.optStringOrNull(key: String): String? =
    if (!has(key) || isNull(key)) null else getString(key)
