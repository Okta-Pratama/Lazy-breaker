package com.oktapratama.lazybreaker.guard

import android.content.Context
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import org.json.JSONObject
import java.time.Instant
import java.util.UUID

/**
 * Pencatat kejadian Guard: disimpan ke Room (nanti ditarik `pullUsage` → `guard_events`) dan
 * diteruskan ke GuardPlugin bila WebView sedang hidup (event `guardEvent`).
 * Analogi Laravel: `event(new GuardBlocked(...))` + listener yang menulis ke tabel log.
 */
object GuardEvents {
    private val live = MutableSharedFlow<JSONObject>(extraBufferCapacity = 64)
    val flow: SharedFlow<JSONObject> = live.asSharedFlow()

    suspend fun record(
        context: Context,
        kind: String,
        appId: String? = null,
        details: JSONObject = JSONObject(),
        at: Instant = Instant.now(),
    ) {
        val entity = GuardEventEntity(
            UUID.randomUUID().toString(), kind, appId, at.toEpochMilli(), details.toString(),
            recordedAt = System.currentTimeMillis(),
        )
        UsageDatabase.get(context).usage().insertEvent(entity)
        live.tryEmit(toJson(entity))
    }

    /** Event langsung tanpa disimpan ke `guard_events` (mis. `session_interrupted`). */
    fun emitLive(kind: String, appId: String?, details: JSONObject, at: Instant = Instant.now()) {
        live.tryEmit(
            JSONObject()
                .put("id", UUID.randomUUID().toString())
                .put("kind", kind)
                .put("appId", appId ?: JSONObject.NULL)
                .put("at", at.toString())
                .put("details", details),
        )
    }

    fun toJson(e: GuardEventEntity): JSONObject = JSONObject()
        .put("id", e.id)
        .put("kind", e.kind)
        .put("appId", e.appId ?: JSONObject.NULL)
        .put("at", Instant.ofEpochMilli(e.at).toString())
        .put("details", JSONObject(e.details))
}
