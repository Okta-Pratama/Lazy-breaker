package com.oktapratama.lazybreaker.sound

import org.json.JSONObject
import java.time.Instant
import java.time.OffsetDateTime

enum class QuietMode { VIBRATE, SILENT }

data class SoundWindow(val start: Instant, val end: Instant, val mode: QuietMode)

/** Kontrak `buildSoundConfig` (core/sound). Jam senyap urut dan tidak bertumpuk. */
data class SoundConfig(
    val windows: List<SoundWindow>,
    val allowStarredCalls: Boolean,
    val allowRepeatCallers: Boolean,
) {
    companion object {
        const val VERSION = 1

        /** Melempar [IllegalArgumentException] bila versi tidak dikenal atau isinya rusak. */
        fun parse(json: JSONObject): SoundConfig {
            val version = json.optInt("version", -1)
            require(version == VERSION) { "Versi konfigurasi senyap tidak dikenal: $version" }
            return try {
                val list = json.getJSONArray("windows")
                SoundConfig(
                    windows = (0 until list.length()).map { i ->
                        val o = list.getJSONObject(i)
                        SoundWindow(
                            start = OffsetDateTime.parse(o.getString("start")).toInstant(),
                            end = OffsetDateTime.parse(o.getString("end")).toInstant(),
                            mode = if (o.getString("mode") == "vibrate") QuietMode.VIBRATE else QuietMode.SILENT,
                        )
                    }.sortedBy { it.start },
                    allowStarredCalls = json.getBoolean("allowStarredCalls"),
                    allowRepeatCallers = json.getBoolean("allowRepeatCallers"),
                )
            } catch (e: Exception) {
                throw IllegalArgumentException("Konfigurasi senyap rusak: ${e.message}", e)
            }
        }
    }
}

/** Senyap yang sedang kita pasang. [previous] = keadaan HP sebelumnya, untuk dikembalikan. */
data class AppliedSound(val start: Instant, val mode: QuietMode, val previous: Int)

/** Keputusan murni (dites JUnit): kapan memasang, melepas, dan mengembalikan suara. */
object SoundPlan {
    fun current(windows: List<SoundWindow>, now: Instant): SoundWindow? =
        windows.firstOrNull { !it.start.isAfter(now) && it.end.isAfter(now) }

    /** Saat berikutnya suara perlu diperiksa lagi. */
    fun nextEdge(windows: List<SoundWindow>, now: Instant): Instant? =
        windows.flatMap { listOf(it.start, it.end) }.filter { it.isAfter(now) }.minOrNull()

    /**
     * Jam senyap yang sama tidak dipasang dua kali: bila pengguna menyalakan suara sendiri di tengah
     * jadwal, pilihannya dibiarkan sampai jadwal berikutnya.
     */
    fun isSame(applied: AppliedSound?, window: SoundWindow?): Boolean =
        applied?.start == window?.start && applied?.mode == window?.mode

    /** Nilai yang harus dikembalikan, atau `null` bila pengguna sudah mengubahnya sendiri. */
    fun restore(previous: Int, whatWeSet: Int, actual: Int): Int? =
        previous.takeIf { actual == whatWeSet && previous != whatWeSet }
}
