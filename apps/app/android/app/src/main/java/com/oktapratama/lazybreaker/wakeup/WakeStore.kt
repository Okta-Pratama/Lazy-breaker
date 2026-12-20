package com.oktapratama.lazybreaker.wakeup

import android.content.Context
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.time.Instant

/**
 * Penyimpanan lokal Wake Up: `<files>/wake.json` (konfigurasi terakhir dari JS, log, alarm yang
 * sedang dijadwalkan, snooze). Ditulis atomik (file sementara → rename) supaya mati listrik saat
 * menulis tidak merusak alarm. Analogi Laravel: seperti cache file + tabel kecil, tanpa database.
 */
class WakeStore(context: Context) {
    private val file = File(context.filesDir, "wake.json")

    data class Snapshot(
        val configJson: JSONObject?,
        val book: WakeLogBook,
        /** Alarm yang sedang terpasang di AlarmManager (untuk dibatalkan saat konfigurasi berubah). */
        val scheduled: Map<String, Instant>,
        /** Snooze yang menunggu: alarmId → waktu bunyi ulang. */
        val snoozes: Map<String, Instant>,
    ) {
        val config: WakeConfig? by lazy {
            configJson?.let {
                try {
                    WakeConfigParser.parse(it)
                } catch (e: WakeConfigException) {
                    Log.w(TAG, "Konfigurasi tersimpan tidak valid", e)
                    null
                }
            }
        }
    }

    fun read(): Snapshot = synchronized(LOCK) { load() }

    /** Baca-ubah-tulis dalam satu kunci; mengembalikan hasil [block]. */
    fun <T> update(block: (Snapshot) -> Pair<Snapshot, T>): T = synchronized(LOCK) {
        val (next, result) = block(load())
        save(next)
        result
    }

    private fun load(): Snapshot {
        val root = try {
            if (file.exists()) JSONObject(file.readText()) else JSONObject()
        } catch (e: Exception) {
            Log.e(TAG, "wake.json rusak, mulai dari kosong", e)
            JSONObject()
        }
        val logs = root.optJSONArray("logs")?.objects()?.mapNotNull {
            try {
                WakeLog.fromJson(it)
            } catch (e: Exception) {
                Log.w(TAG, "Log Wake Up rusak dilewati", e)
                null
            }
        }.orEmpty()
        return Snapshot(
            configJson = root.optJSONObject("config"),
            book = WakeLogBook(logs, root.optLong("seq", logs.maxOfOrNull { it.seq } ?: 0)),
            scheduled = root.optJSONObject("scheduled").toInstantMap(),
            snoozes = root.optJSONObject("snoozes").toInstantMap(),
        )
    }

    private fun save(s: Snapshot) {
        val root = JSONObject()
            .put("config", s.configJson ?: JSONObject.NULL)
            .put("logs", JSONArray(s.book.all().map { it.toJson() }))
            .put("seq", s.book.seq)
            .put("scheduled", s.scheduled.toJson())
            .put("snoozes", s.snoozes.toJson())
        val tmp = File(file.parentFile, "wake.json.tmp")
        tmp.writeText(root.toString())
        if (!tmp.renameTo(file)) {
            file.writeText(root.toString())
            tmp.delete()
        }
    }

    private fun JSONObject?.toInstantMap(): Map<String, Instant> {
        if (this == null) return emptyMap()
        return keys().asSequence().mapNotNull { key ->
            runCatching { key to Instant.parse(getString(key)) }.getOrNull()
        }.toMap()
    }

    private fun Map<String, Instant>.toJson(): JSONObject =
        JSONObject().also { o -> forEach { (k, v) -> o.put(k, v.toString()) } }

    companion object {
        const val TAG = "LazyWake"
        private val LOCK = Any()
    }
}
