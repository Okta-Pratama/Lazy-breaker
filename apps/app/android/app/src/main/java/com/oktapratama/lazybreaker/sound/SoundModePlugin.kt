package com.oktapratama.lazybreaker.sound

import android.content.Intent
import android.provider.Settings
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.json.JSONObject

/** Jembatan `SoundModePort` (packages/platform) ↔ Kotlin; logikanya di [SoundController]. */
@CapacitorPlugin(name = "SoundMode")
class SoundModePlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun handleOnDestroy() {
        scope.cancel()
        super.handleOnDestroy()
    }

    @PluginMethod
    fun getStatus(call: PluginCall) {
        call.resolve(JSObject().put("access", SoundController.hasAccess(context)))
    }

    /** Android hanya menyediakan daftar aplikasi; pengguna menyalakan Lazybreaker di sana. */
    @PluginMethod
    fun openAccessSettings(call: PluginCall) {
        activity.startActivity(
            Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
        call.resolve()
    }

    @PluginMethod
    fun applyConfig(call: PluginCall) {
        val raw = call.getObject("config") ?: return call.reject("config wajib diisi", "invalid_config")
        scope.launch {
            try {
                val json = JSONObject(raw.toString())
                SoundConfig.parse(json) // tolak sebelum menimpa konfigurasi yang masih valid
                SoundStore(context).saveConfig(json)
                SoundController.sync(context)
                call.resolve()
            } catch (e: IllegalArgumentException) {
                call.reject(e.message, "invalid_config", e)
            } catch (e: Exception) {
                call.reject("Gagal mengatur suara HP: ${e.message}", "sound_failed", e)
            }
        }
    }
}
