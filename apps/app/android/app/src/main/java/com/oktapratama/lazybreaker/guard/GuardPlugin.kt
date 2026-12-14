package com.oktapratama.lazybreaker.guard

import android.content.Intent
import android.util.Log
import androidx.core.net.toUri
import android.os.Build
import android.provider.Settings
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.oktapratama.lazybreaker.BuildConfig
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.Instant

/**
 * Jembatan Capacitor TypeScript ↔ Kotlin (kontrak 01 §7). Analogi Laravel: controller API tipis —
 * setiap `@PluginMethod` = satu endpoint yang dipanggil dari `GuardPort` di TypeScript.
 */
@CapacitorPlugin(name = "Guard")
class GuardPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val store by lazy { GuardStore(context) }

    override fun load() {
        scope.launch {
            GuardEvents.flow.collect { notifyListeners("guardEvent", JSObject.fromJSONObject(it)) }
        }
        activity?.intent?.let(::emitRoute)
    }

    /**
     * Aplikasi kembali ke depan: nyalakan lagi service yang dibunuh OEM (aktif, izin ada, tapi tidak
     * berjalan). Saat ini aplikasi terlihat, jadi foreground service boleh dimulai.
     */
    override fun handleOnResume() {
        super.handleOnResume()
        scope.launch {
            if (store.snapshot().enabled && !GuardService.running && GuardPermissions.canBlock(context)) {
                try {
                    GuardService.start(context)
                } catch (e: IllegalStateException) {
                    Log.w(GuardService.TAG, "Guard gagal dinyalakan ulang saat aplikasi dibuka", e)
                }
            }
        }
    }

    override fun handleOnNewIntent(intent: Intent) {
        super.handleOnNewIntent(intent)
        emitRoute(intent)
    }

    override fun handleOnDestroy() {
        scope.cancel()
        super.handleOnDestroy()
    }

    /** Rute dari layar blokir / notifikasi (mis. `/focus?start=25`) diteruskan ke router web. */
    private fun emitRoute(intent: Intent) {
        val route = intent.getStringExtra(EXTRA_ROUTE) ?: return
        intent.removeExtra(EXTRA_ROUTE)
        notifyListeners("guardNavigate", JSObject().put("route", route), true)
    }

    @PluginMethod
    fun getPermissionStatus(call: PluginCall) {
        call.resolve(
            JSObject()
                .put("usageAccess", GuardPermissions.usageAccess(context))
                .put("overlay", GuardPermissions.overlay(context))
                .put("notifications", GuardPermissions.notifications(context))
                .put("ignoringBatteryOptimizations", GuardPermissions.ignoringBatteryOptimizations(context)),
        )
    }

    @PluginMethod
    fun openPermissionSettings(call: PluginCall) {
        val pkg = "package:${context.packageName}".toUri()
        val intent = when (call.getString("type")) {
            "usageAccess" -> Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
            "overlay" -> Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, pkg)
            "notifications" -> Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
            "battery" -> Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
            "appDetails" -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkg)
            else -> return call.reject("Jenis izin tidak dikenal", "unknown_type")
        }
        try {
            activity.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: Exception) {
            // Beberapa OEM tidak punya layar spesifik; buka detail aplikasi sebagai cadangan.
            activity.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkg))
        }
        call.resolve()
    }

    @PluginMethod
    fun getDeviceInfo(call: PluginCall) {
        call.resolve(
            JSObject()
                .put("manufacturer", Build.MANUFACTURER.lowercase())
                .put("brand", Build.BRAND.lowercase())
                .put("model", Build.MODEL)
                .put("sdkInt", Build.VERSION.SDK_INT)
                .put("store", BuildConfig.STORE),
        )
    }

    @PluginMethod
    fun listInstalledApps(call: PluginCall) {
        scope.launch {
            val apps = JSArray()
            AppCatalog.installedApps(context).forEach {
                apps.put(
                    JSObject()
                        .put("id", it.id)
                        .put("label", it.label)
                        .put("category", it.category)
                        .put("iconDataUrl", it.iconDataUrl),
                )
            }
            call.resolve(JSObject().put("apps", apps))
        }
    }

    @PluginMethod
    fun getProtectedApps(call: PluginCall) {
        call.resolve(JSObject().put("apps", JSArray(AppCatalog.protectedApps(context))))
    }

    @PluginMethod
    fun applyConfig(call: PluginCall) {
        val config = call.getObject("config") ?: return call.reject("config wajib diisi", "invalid_config")
        scope.launch {
            try {
                store.saveConfig(config.toString())
                call.resolve()
            } catch (e: Exception) {
                call.reject("Konfigurasi ditolak: ${e.message}", "invalid_config", e)
            }
        }
    }

    @PluginMethod
    fun start(call: PluginCall) {
        if (!GuardPermissions.canBlock(context)) {
            return call.reject("Izin Akses Penggunaan & Tampil di Atas belum diberikan", "missing_permissions")
        }
        scope.launch {
            store.setEnabled(true)
            // Dipanggil saat aplikasi di depan → boleh menyalakan foreground service (Temuan #2).
            // Bila aplikasi sudah ke latar sebelum sampai sini, OS menolak: tolak panggilan, jangan crash.
            try {
                GuardService.start(context)
            } catch (e: IllegalStateException) {
                return@launch call.reject("Guard tidak bisa dinyalakan dari latar", "start_not_allowed", e)
            }
            GuardHealth.schedule(context)
            call.resolve()
        }
    }

    @PluginMethod
    fun stop(call: PluginCall) {
        scope.launch {
            store.setEnabled(false)
            GuardEvents.record(context, "service_stopped", details = JSONObject().put("reason", "user"))
            GuardService.stop(context)
            GuardHealth.cancel(context)
            call.resolve()
        }
    }

    @PluginMethod
    fun getStatus(call: PluginCall) {
        scope.launch {
            val snapshot = store.snapshot()
            call.resolve(
                JSObject()
                    .put("enabled", snapshot.enabled)
                    .put("running", GuardService.running)
                    .put("canBlock", GuardPermissions.canBlock(context))
                    .put("configGeneratedAt", snapshot.config?.generatedAt?.toString()),
            )
        }
    }

    /** Pemakaian & event sejak `since` (ISO). Upsert di TS idempoten, jadi tumpang tindih aman. */
    @PluginMethod
    fun pullUsage(call: PluginCall) {
        val since = call.getString("since")?.let { runCatching { parseInstant(it) }.getOrNull() } ?: Instant.EPOCH
        scope.launch {
            val cursor = Instant.now()
            // Tumpang tindih 2 menit: tulisan yang stempelnya sebelum kursor tetapi selesai setelah
            // query (flush berjalan bersamaan) tetap ikut di tarikan berikutnya. Upsert TS idempoten.
            val from = since.minus(PULL_OVERLAP).toEpochMilli().coerceAtLeast(0)
            val dao = UsageDatabase.get(context).usage()
            val usage = JSArray()
            dao.usageSince(from).forEach {
                usage.put(
                    JSObject()
                        .put("day", it.day)
                        .put("appId", it.appId)
                        .put("seconds", it.seconds)
                        .put("launches", it.launches)
                        .put("blocked", it.blocked),
                )
            }
            val events = JSArray()
            dao.eventsSince(from).forEach { events.put(GuardEvents.toJson(it)) }
            dao.pruneEvents(cursor.minusSeconds(35L * 86400).toEpochMilli())
            // Pemakaian > 35 hari sudah tersinkron dan tidak dibutuhkan native lagi (Review M7).
            dao.pruneUsage(java.time.LocalDate.now().minusDays(35).toString())
            val interruption = store.takeInterruption()?.toJson() ?: JSONObject.NULL
            call.resolve(
                JSObject()
                    .put("usage", usage)
                    .put("events", events)
                    .put("interruption", interruption)
                    .put("cursor", cursor.toString()),
            )
        }
    }

    /** Uji coba onboarding: aplikasi terbatas pertama yang dibuka dalam 1 menit diblokir 10 detik. */
    @PluginMethod
    fun testBlock(call: PluginCall) {
        scope.launch {
            store.startTest(Instant.now().plusSeconds(60))
            call.resolve()
        }
    }

    companion object {
        const val EXTRA_ROUTE = "lazy_guard_route"
        private val PULL_OVERLAP: java.time.Duration = java.time.Duration.ofMinutes(2)
    }
}
