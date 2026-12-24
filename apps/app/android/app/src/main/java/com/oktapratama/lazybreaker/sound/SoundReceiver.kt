package com.oktapratama.lazybreaker.sound

import android.app.AlarmManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Awal/akhir jam senyap, dan kejadian yang menghapus pengingatnya (HP dimulai ulang, jam diubah). */
class SoundReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action !in HANDLED) return
        val pending = goAsync()
        Thread {
            try {
                SoundController.sync(context, afterBoot = intent.action == Intent.ACTION_BOOT_COMPLETED)
            } finally {
                pending.finish()
            }
        }.start()
    }

    private companion object {
        val HANDLED = setOf(
            SoundController.ACTION_EDGE,
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            Intent.ACTION_TIMEZONE_CHANGED,
            Intent.ACTION_TIME_CHANGED,
            AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED,
        )
    }
}
