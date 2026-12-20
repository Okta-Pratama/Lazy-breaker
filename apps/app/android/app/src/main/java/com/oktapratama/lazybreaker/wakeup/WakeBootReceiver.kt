package com.oktapratama.lazybreaker.wakeup

import android.app.AlarmManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Alarm `AlarmManager` hilang saat HP mati dan perlu dihitung ulang saat jam/zona berubah: pasang
 * ulang semuanya (08 §3). Juga saat izin alarm tepat waktu baru diberikan, supaya alarm yang tadinya
 * memakai fallback tidak tepat langsung diganti `setAlarmClock`.
 */
class WakeBootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action !in HANDLED) return
        val pending = goAsync()
        Thread {
            try {
                WakeScheduler.reschedule(context)
            } finally {
                pending.finish()
            }
        }.start()
    }

    private companion object {
        val HANDLED = setOf(
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            Intent.ACTION_TIMEZONE_CHANGED,
            Intent.ACTION_TIME_CHANGED,
            AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED,
        )
    }
}
