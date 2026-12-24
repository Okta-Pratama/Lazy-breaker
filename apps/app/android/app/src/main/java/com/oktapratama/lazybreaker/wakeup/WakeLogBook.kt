package com.oktapratama.lazybreaker.wakeup

import org.json.JSONArray
import org.json.JSONObject
import java.time.Duration
import java.time.Instant

/** Hasil satu tantangan (`challengeResultSchema` di core). */
data class ChallengeResult(val type: String, val passed: Boolean, val seconds: Double, val attempts: Int) {
    fun toJson(): JSONObject =
        JSONObject().put("type", type).put("passed", passed).put("seconds", seconds).put("attempts", attempts)
}

/** Satu alarm yang berbunyi (`wakeLogRecordSchema` di core). `seq` hanya untuk cursor native. */
data class WakeLog(
    val id: String,
    val alarmId: String?,
    val scheduledFor: Instant,
    val rangAt: Instant?,
    val dismissedAt: Instant?,
    val dismissedBy: String?,
    val snoozeCount: Int,
    val challengeResults: List<ChallengeResult>,
    val seq: Long,
) {
    fun toJson(): JSONObject =
        JSONObject()
            .put("id", id)
            .put("alarmId", alarmId ?: JSONObject.NULL)
            .put("scheduledFor", scheduledFor.toString())
            .put("rangAt", rangAt?.toString() ?: JSONObject.NULL)
            .put("dismissedAt", dismissedAt?.toString() ?: JSONObject.NULL)
            .put("dismissedBy", dismissedBy ?: JSONObject.NULL)
            .put("snoozeCount", snoozeCount)
            .put("challengeResults", JSONArray(challengeResults.map { it.toJson() }))
            .put("seq", seq)

    companion object {
        fun fromJson(o: JSONObject) = WakeLog(
            id = o.getString("id"),
            alarmId = o.optStringOrNull("alarmId"),
            scheduledFor = Instant.parse(o.getString("scheduledFor")),
            rangAt = o.optStringOrNull("rangAt")?.let(Instant::parse),
            dismissedAt = o.optStringOrNull("dismissedAt")?.let(Instant::parse),
            dismissedBy = o.optStringOrNull("dismissedBy"),
            snoozeCount = o.optInt("snoozeCount", 0),
            challengeResults = o.optJSONArray("challengeResults")?.objects()?.map {
                ChallengeResult(it.getString("type"), it.getBoolean("passed"), it.getDouble("seconds"), it.getInt("attempts"))
            }.orEmpty(),
            seq = o.optLong("seq", 0),
        )
    }
}

/**
 * Daftar log + nomor urut (`seq`) yang naik setiap kali log dibuat/diubah. Cursor `pullLogs` =
 * `seq` terakhir yang sudah dikirim, jadi log yang diperbarui (mis. snooze lalu dimatikan) ikut
 * terkirim lagi. Logika murni: [WakeStore] yang menyimpannya ke file.
 */
class WakeLogBook(logs: List<WakeLog> = emptyList(), seq: Long = logs.maxOfOrNull { it.seq } ?: 0) {
    var seq: Long = seq
        private set
    private val logs = logs.associateBy { it.id }.toMutableMap()

    fun all(): List<WakeLog> = logs.values.sortedBy { it.seq }

    fun get(id: String): WakeLog? = logs[id]

    /** Log alarm yang sedang ditunda (snooze), belum selesai. */
    fun unfinished(alarmId: String): WakeLog? = all().lastOrNull { it.alarmId == alarmId && it.dismissedBy == null }

    /** Simpan (baru atau ubah) dan beri `seq` berikutnya. */
    fun put(log: WakeLog): WakeLog {
        seq += 1
        val stored = log.copy(seq = seq)
        logs[log.id] = stored
        return stored
    }

    /** Log dengan `seq` > cursor. Cursor rusak/kosong = semua. */
    fun since(cursor: String?): List<WakeLog> {
        val after = cursor?.toLongOrNull() ?: 0
        return all().filter { it.seq > after }
    }

    /** Buang log lebih lama dari [keep] yang sudah selesai (yang sudah ditarik JS tersimpan di Dexie). */
    fun prune(now: Instant, keep: Duration = Duration.ofDays(35)) {
        val limit = now.minus(keep)
        logs.values.removeAll { it.dismissedBy != null && it.scheduledFor.isBefore(limit) }
    }
}
