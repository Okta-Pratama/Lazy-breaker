package com.oktapratama.lazybreaker.guard

import android.content.Context
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDate

private val Context.guardDataStore by preferencesDataStore(name = "lazy_guard")

/**
 * ConfigStore (04 §4.2): menyimpan konfigurasi terakhir dari TypeScript dan keadaan kecil native
 * (Akses Darurat, peringatan yang sudah dikirim, detak jantung service). Bertahan walau HP di-reboot.
 *
 * Analogi Laravel: seperti tabel `settings` + cache yang dibaca worker, bukan dari request.
 */
class GuardStore(context: Context) {
    private val store = context.applicationContext.guardDataStore

    data class Snapshot(
        val enabled: Boolean,
        val configJson: String?,
        val emergencyDay: String?,
        val emergencyUsed: Int,
        val emergencyUntil: Instant?,
        val warned: Set<String>,
        val testUntil: Instant?,
        val heartbeatAt: Instant?,
        val heartbeatRunning: Boolean,
        val permissionRevokedReported: Boolean,
        /** Interupsi sesi produktif yang belum diambil JS (04 §2.7). */
        val interruption: Interruption?,
    ) {
        // Tick membaca snapshot tiap 1–3 detik; JSON konfigurasi (jendela kunci 48 jam) hanya
        // di-parse ulang bila isinya berubah (hemat baterai, Review M2).
        val config: GuardConfig? by lazy {
            configJson?.let { ParsedConfigCache.get(it) }
        }

        fun emergencyUsedOn(day: String): Int = if (emergencyDay == day) emergencyUsed else 0
    }

    val snapshots: Flow<Snapshot> = store.data.map(::toSnapshot)

    suspend fun snapshot(): Snapshot = snapshots.first()

    suspend fun setEnabled(enabled: Boolean) = store.edit { it[ENABLED] = enabled }

    /** Melempar bila JSON tidak valid / versinya tidak dikenal, supaya config lama tetap dipakai. */
    suspend fun saveConfig(json: String) {
        GuardJson.parseConfig(JSONObject(json))
        store.edit { it[CONFIG] = json }
    }

    /** Memberi Akses Darurat; false bila jatah hari ini habis (cek ulang di sini, bukan hanya di UI). */
    suspend fun grantEmergency(day: String, now: Instant, grantMinutes: Int, maxPerDay: Int): Boolean {
        var granted = false
        store.edit {
            val used = if (it[EMERGENCY_DAY] == day) it[EMERGENCY_USED] ?: 0 else 0
            if (used < maxPerDay) {
                it[EMERGENCY_DAY] = day
                it[EMERGENCY_USED] = used + 1
                it[EMERGENCY_UNTIL] = now.plusSeconds(grantMinutes * 60L).toEpochMilli()
                granted = true
            }
        }
        return granted
    }

    /** Menandai ambang peringatan sudah dikirim; false bila sudah pernah hari ini. */
    suspend fun markWarned(key: String): Boolean {
        var fresh = false
        store.edit {
            val current = it[WARNED] ?: emptySet()
            if (key !in current) {
                it[WARNED] = WarnedKeys.prune(current + key, LocalDate.now(), Instant.now())
                fresh = true
            }
        }
        return fresh
    }

    suspend fun startTest(until: Instant) = store.edit { it[TEST_UNTIL] = until.toEpochMilli() }

    suspend fun clearTest() = store.edit { it.remove(TEST_UNTIL) }

    suspend fun heartbeat(now: Instant, running: Boolean) = store.edit {
        it[HEARTBEAT_AT] = now.toEpochMilli()
        it[HEARTBEAT_RUNNING] = running
    }

    suspend fun setPermissionRevokedReported(value: Boolean) = store.edit { it[PERMISSION_REPORTED] = value }

    /** Simpan interupsi; false bila sesi ini sudah pernah dilaporkan. */
    suspend fun recordInterruption(value: Interruption): Boolean {
        var fresh = false
        store.edit {
            if (it[INTERRUPTED_SESSION] != value.sessionStartedAt) {
                it[INTERRUPTED_SESSION] = value.sessionStartedAt
                it[INTERRUPT_AT] = value.at.toEpochMilli()
                it[INTERRUPT_APP] = value.appId
                fresh = true
            }
        }
        return fresh
    }

    /** Ambil sekali: dibaca `pullUsage`, lalu dihapus (penanda sesi tetap, supaya tidak dobel). */
    suspend fun takeInterruption(): Interruption? {
        var taken: Interruption? = null
        store.edit {
            taken = interruptionOf(it)
            it.remove(INTERRUPT_AT)
            it.remove(INTERRUPT_APP)
        }
        return taken
    }

    private fun toSnapshot(p: Preferences) = Snapshot(
        enabled = p[ENABLED] ?: false,
        configJson = p[CONFIG],
        emergencyDay = p[EMERGENCY_DAY],
        emergencyUsed = p[EMERGENCY_USED] ?: 0,
        emergencyUntil = p[EMERGENCY_UNTIL]?.let(Instant::ofEpochMilli),
        warned = p[WARNED] ?: emptySet(),
        testUntil = p[TEST_UNTIL]?.let(Instant::ofEpochMilli),
        heartbeatAt = p[HEARTBEAT_AT]?.let(Instant::ofEpochMilli),
        heartbeatRunning = p[HEARTBEAT_RUNNING] ?: false,
        permissionRevokedReported = p[PERMISSION_REPORTED] ?: false,
        interruption = interruptionOf(p),
    )

    private fun interruptionOf(p: Preferences): Interruption? {
        val at = p[INTERRUPT_AT] ?: return null
        return Interruption(Instant.ofEpochMilli(at), p[INTERRUPT_APP] ?: "", p[INTERRUPTED_SESSION] ?: "")
    }

    private companion object {
        val ENABLED = booleanPreferencesKey("enabled")
        val CONFIG = stringPreferencesKey("config_json")
        val EMERGENCY_DAY = stringPreferencesKey("emergency_day")
        val EMERGENCY_USED = intPreferencesKey("emergency_used")
        val EMERGENCY_UNTIL = longPreferencesKey("emergency_until")
        val WARNED = stringSetPreferencesKey("warned")
        val TEST_UNTIL = longPreferencesKey("test_until")
        val HEARTBEAT_AT = longPreferencesKey("heartbeat_at")
        val HEARTBEAT_RUNNING = booleanPreferencesKey("heartbeat_running")
        val PERMISSION_REPORTED = booleanPreferencesKey("permission_revoked_reported")
        val INTERRUPT_AT = longPreferencesKey("interrupt_at")
        val INTERRUPT_APP = stringPreferencesKey("interrupt_app")
        val INTERRUPTED_SESSION = stringPreferencesKey("interrupted_session")
    }
}

/** Aplikasi terbatas terbuka saat sesi produktif berjalan (kunci fokus mati / Akses Darurat). */
data class Interruption(val at: Instant, val appId: String, val sessionStartedAt: String) {
    fun toJson(): JSONObject = JSONObject()
        .put("at", at.toString())
        .put("appId", appId)
        .put("sessionStartedAt", sessionStartedAt)
}

/**
 * Penanda "sudah diberi tahu": `"<hari>:…"` (peringatan, kuota habis, Lazy Lock) dan
 * `"stopped:<epochMs>"` (service mati). Disimpan hanya 3 hari terakhir menurut **umurnya**, bukan
 * urutan string (dulu `stopped:` selalu di atas `2026-…` dan menggeser penanda hari ini).
 */
object WarnedKeys {
    private const val KEEP_DAYS = 3L

    fun prune(keys: Set<String>, today: LocalDate, now: Instant): Set<String> {
        val oldestDay = today.minusDays(KEEP_DAYS - 1)
        val oldestMs = now.minusSeconds(KEEP_DAYS * 86400).toEpochMilli()
        return keys.filterTo(mutableSetOf()) { key ->
            if (key.startsWith("stopped:")) {
                key.removePrefix("stopped:").toLongOrNull()?.let { it >= oldestMs } ?: false
            } else {
                runCatching { LocalDate.parse(key.substringBefore(':')) }.getOrNull()
                    ?.let { !it.isBefore(oldestDay) } ?: false
            }
        }
    }
}

/** Konfigurasi terakhir yang sudah di-parse, dikunci oleh teks JSON-nya. */
private object ParsedConfigCache {
    @Volatile private var entry: Pair<String, GuardConfig?>? = null

    fun get(json: String): GuardConfig? {
        entry?.let { (key, value) -> if (key == json) return value }
        val parsed = runCatching { GuardJson.parseConfig(JSONObject(json)) }.getOrNull()
        entry = json to parsed
        return parsed
    }
}
