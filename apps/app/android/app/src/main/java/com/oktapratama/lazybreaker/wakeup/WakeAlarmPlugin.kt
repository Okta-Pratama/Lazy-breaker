package com.oktapratama.lazybreaker.wakeup

import android.Manifest
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.core.net.toUri
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.json.JSONObject

/**
 * Jembatan `WakeAlarmPort` (packages/platform) ↔ Kotlin (About #125). Analogi Laravel: controller
 * API tipis; logika ada di [WakeScheduler], [RingService], dan kelas murni yang dites JUnit.
 */
@CapacitorPlugin(
    name = "WakeAlarm",
    permissions = [
        Permission(alias = WakeAlarmPlugin.CAMERA, strings = [Manifest.permission.CAMERA]),
        Permission(alias = WakeAlarmPlugin.NOTIFICATIONS, strings = [Manifest.permission.POST_NOTIFICATIONS]),
    ],
)
class WakeAlarmPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val store by lazy { WakeStore(context) }
    private var testPlayer: TonePlayer? = null
    private val handler = Handler(Looper.getMainLooper())

    override fun load() {
        WakeNotifications.ensureChannels(context)
        scope.launch {
            WakeEvents.dismissed.collect { notifyListeners("wakeDismissed", JSObject().put("logId", it), true) }
        }
    }

    override fun handleOnDestroy() {
        scope.cancel()
        stopTest()
        super.handleOnDestroy()
    }

    @PluginMethod
    fun getPermissionStatus(call: PluginCall) {
        call.resolve(
            JSObject()
                .put("exactAlarm", WakePermissions.exactAlarm(context))
                .put("fullScreenIntent", WakePermissions.fullScreenIntent(context))
                .put("notifications", WakePermissions.notifications(context))
                .put("camera", WakePermissions.camera(context)),
        )
    }

    @PluginMethod
    fun openPermissionSettings(call: PluginCall) {
        val pkg = "package:${context.packageName}".toUri()
        val intent = when (call.getString("type")) {
            "exactAlarm" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, pkg)
            } else {
                return call.resolve()
            }
            "fullScreenIntent" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, pkg)
            } else {
                return call.resolve()
            }
            "notifications" -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && getPermissionState(NOTIFICATIONS) == PermissionState.PROMPT) {
                    return requestPermissionForAlias(NOTIFICATIONS, call, "onPermissionResult")
                }
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
            }
            "camera" -> {
                if (getPermissionState(CAMERA) != PermissionState.DENIED) {
                    return requestPermissionForAlias(CAMERA, call, "onPermissionResult")
                }
                // Ditolak permanen: dialog tidak muncul lagi, arahkan ke detail aplikasi.
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkg)
            }
            else -> return call.reject("Jenis izin tidak dikenal", "unknown_type")
        }
        try {
            activity.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: Exception) {
            activity.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkg).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
        call.resolve()
    }

    @PermissionCallback
    private fun onPermissionResult(call: PluginCall) {
        call.resolve()
    }

    @PluginMethod
    fun applyConfig(call: PluginCall) {
        val raw = call.getObject("config") ?: return call.reject("config wajib diisi", "invalid_config")
        scope.launch {
            try {
                val json = JSONObject(raw.toString())
                WakeConfigParser.parse(json) // tolak sebelum menimpa konfigurasi yang masih valid
                store.update { s -> s.copy(configJson = json) to Unit }
                WakeScheduler.reschedule(context)
                call.resolve()
            } catch (e: WakeConfigException) {
                call.reject(e.message, "invalid_config", e)
            } catch (e: Exception) {
                call.reject("Gagal menjadwalkan alarm: ${e.message}", "schedule_failed", e)
            }
        }
    }

    @PluginMethod
    fun getStatus(call: PluginCall) {
        scope.launch {
            val snap = store.read()
            val next = snap.scheduled.entries.plus(snap.snoozes.entries).minByOrNull { it.value }
            call.resolve(
                JSObject()
                    .put("configGeneratedAt", snap.config?.generatedAt?.toString() ?: JSONObject.NULL)
                    .put(
                        "next",
                        next?.let { JSObject().put("alarmId", it.key).put("at", it.value.toString()) } ?: JSONObject.NULL,
                    ),
            )
        }
    }

    /** Uji bunyi singkat dari layar Wake Up (aplikasi di depan, jadi tidak perlu service). */
    @PluginMethod
    fun testRing(call: PluginCall) {
        val seconds = (call.getInt("seconds") ?: 5).coerceIn(1, 15)
        val alarmId = call.getString("alarmId")
        // Dari formulir yang belum disimpan: menang atas suara alarm yang tersimpan.
        val pickedSound = call.getString("sound")
        val pickedVolume = call.getInt("volumePercent")?.coerceIn(10, 100)
        scope.launch {
            val snap = store.read()
            val alarm = alarmId?.let { snap.config?.alarm(it) }
            val cap = snap.config?.headphoneVolumeCapPercent ?: 40
            handler.post {
                try {
                    stopTest()
                    val player = TonePlayer(context, pickedSound ?: alarm?.sound ?: ToneSynth.SOUNDS.first())
                    val decision = RingPolicy.decide(
                        RingPolicy.Input(player.maxIndex, pickedVolume ?: alarm?.volumePercent ?: 100, player.headsetConnected(), cap, 0.0, 0, false),
                    )
                    player.setVolumeIndex(decision.volumeIndex)
                    player.setPlaying(true)
                    testPlayer = player
                    handler.postDelayed(::stopTest, seconds * 1000L)
                    call.resolve()
                } catch (e: Exception) {
                    call.reject("Uji bunyi gagal: ${e.message}", "test_failed", e)
                }
            }
        }
    }

    private fun stopTest() {
        handler.removeCallbacksAndMessages(null)
        testPlayer?.release()
        testPlayer = null
    }

    /** Log sejak cursor (`seq`); JS menyimpan dengan id native sehingga tarik ulang aman. */
    @PluginMethod
    fun pullLogs(call: PluginCall) {
        val since = call.getString("since")
        scope.launch {
            val snap = store.read()
            val logs = JSArray()
            snap.book.since(since).forEach { log ->
                logs.put(JSObject.fromJSONObject(log.toJson().apply { remove("seq") }))
            }
            call.resolve(JSObject().put("logs", logs).put("cursor", snap.book.seq.toString()))
        }
    }

    companion object {
        const val CAMERA = "camera"
        const val NOTIFICATIONS = "notifications"
    }
}
