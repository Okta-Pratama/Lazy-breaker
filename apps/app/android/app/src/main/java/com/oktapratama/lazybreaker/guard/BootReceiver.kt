package com.oktapratama.lazybreaker.guard

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import com.oktapratama.lazybreaker.R
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.Instant

/**
 * Menyalakan ulang Guard setelah HP menyala, jam/zona waktu diubah, atau aplikasi diperbarui.
 * Ketiganya termasuk pengecualian resmi untuk menyalakan foreground service dari latar belakang
 * (Temuan Android #2–3); bila tetap ditolak, pengguna diberi notifikasi.
 */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action !in HANDLED) return
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val store = GuardStore(context)
                // Waktu HP mati bukan "Guard dimatikan": jangan dihitung sebagai celah service.
                if (intent.action == Intent.ACTION_BOOT_COMPLETED) store.heartbeat(Instant.now(), running = false)
                val snapshot = store.snapshot()
                if (!snapshot.enabled) return@launch
                GuardHealth.schedule(context)
                if (!GuardPermissions.canBlock(context)) {
                    GuardHealth.checkPermissions(context, store)
                    return@launch
                }
                try {
                    GuardService.start(context)
                } catch (e: Exception) {
                    Log.w(GuardService.TAG, "Guard tidak boleh dinyalakan dari ${intent.action}", e)
                    GuardEvents.record(
                        context,
                        "service_stopped",
                        details = JSONObject().put("reason", "start_not_allowed").put("trigger", intent.action),
                    )
                    GuardNotifications.alert(
                        context,
                        4205,
                        context.getString(R.string.guard_stopped_title),
                        context.getString(R.string.guard_stopped_text),
                    )
                }
            } finally {
                pending.finish()
            }
        }
    }

    private companion object {
        val HANDLED = setOf(
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            Intent.ACTION_TIMEZONE_CHANGED,
            Intent.ACTION_TIME_CHANGED,
        )
    }
}
