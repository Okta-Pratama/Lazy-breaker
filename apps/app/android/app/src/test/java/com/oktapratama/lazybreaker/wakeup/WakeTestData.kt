package com.oktapratama.lazybreaker.wakeup

import org.json.JSONArray
import org.json.JSONObject

/** Konfigurasi contoh dengan bentuk persis keluaran `buildWakeNativeConfig` (core). */
object WakeTestData {
    fun alarm(
        id: String = "a1",
        timeMode: String = "fixed",
        repeat: JSONObject? = JSONObject().put("clock", "05:00").put("days", JSONArray(listOf(1, 2, 3, 4, 5))),
        fallbackClock: String? = null,
        times: List<String> = listOf("2026-12-07T22:00:00.000Z"),
        challenges: List<JSONObject> = listOf(JSONObject().put("type", "face").put("holdSeconds", 3).put("requireEyesOpen", true)),
        challengeMode: String = "sequence",
    ): JSONObject = JSONObject()
        .put("id", id)
        .put("label", "Kuliah pagi")
        .put("timeMode", timeMode)
        .put("repeat", repeat ?: JSONObject.NULL)
        .put("fallbackClock", fallbackClock ?: JSONObject.NULL)
        .put("times", JSONArray(times))
        .put("sound", "builtin:loud_1")
        .put("volumePercent", 100)
        .put("rampSeconds", 0)
        .put("vibrate", true)
        .put("challenges", JSONArray(challenges))
        .put("challengeMode", challengeMode)
        .put("snoozeMax", 0)
        .put("snoozeMinutes", 5)
        .put("maxRingMinutes", 15)

    fun config(vararg alarms: JSONObject, sickModeUntil: String? = null): JSONObject = JSONObject()
        .put("version", 1)
        .put("generatedAt", "2026-12-07T14:00:00.000Z")
        .put("deviceId", "44444444-4444-4444-8444-444444444444")
        .put("timezone", "Asia/Jakarta")
        .put("alarms", JSONArray(alarms.toList()))
        .put("headphoneVolumeCapPercent", 40)
        .put("sickModeUntil", sickModeUntil ?: JSONObject.NULL)
}
