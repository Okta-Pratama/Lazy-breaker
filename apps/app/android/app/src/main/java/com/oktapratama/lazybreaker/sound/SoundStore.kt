package com.oktapratama.lazybreaker.sound

import android.content.Context
import androidx.core.content.edit
import org.json.JSONObject
import java.time.Instant

/** Konfigurasi terakhir dan senyap yang sedang terpasang; bertahan walau HP dimulai ulang. */
class SoundStore(context: Context) {
    private val prefs = context.getSharedPreferences("sound", Context.MODE_PRIVATE)

    val config: SoundConfig?
        get() = prefs.getString("config", null)?.let { runCatching { SoundConfig.parse(JSONObject(it)) }.getOrNull() }

    fun saveConfig(json: JSONObject) = prefs.edit(commit = true) { putString("config", json.toString()) }

    var applied: AppliedSound?
        get() {
            val start = prefs.getLong("start", -1).takeIf { it >= 0 } ?: return null
            val mode = QuietMode.entries.firstOrNull { it.name == prefs.getString("mode", null) } ?: return null
            return AppliedSound(Instant.ofEpochMilli(start), mode, prefs.getInt("previous", 0))
        }
        set(value) = prefs.edit(commit = true) {
            if (value == null) {
                remove("start").remove("mode").remove("previous")
            } else {
                putLong("start", value.start.toEpochMilli())
                putString("mode", value.mode.name)
                putInt("previous", value.previous)
            }
        }

    /** Id aturan Jangan Ganggu milik Lazybreaker (Android 10+). */
    var ruleId: String?
        get() = prefs.getString("rule", null)
        set(value) = prefs.edit(commit = true) { putString("rule", value) }

    /** Aturan Jangan Ganggu milik pengguna sebelum kita ubah (Android 8–9). */
    var savedPolicy: IntArray?
        get() = prefs.getString("policy", null)?.split(",")?.mapNotNull { it.toIntOrNull() }?.toIntArray()?.takeIf { it.size == 3 }
        set(value) = prefs.edit(commit = true) { putString("policy", value?.joinToString(",")) }
}
