package com.oktapratama.lazybreaker.wakeup

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import java.time.Instant

/**
 * Dipicu `setAlarmClock`. Menyalakan [RingService] (pengecualian resmi: alarm tepat waktu boleh
 * memulai foreground service dari latar), lalu memasang kemunculan berikutnya.
 */
class AlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != WakeScheduler.ACTION_RING) return
        val alarmId = intent.getStringExtra(WakeScheduler.EXTRA_ALARM_ID) ?: return
        val scheduledFor = intent.getLongExtra(WakeScheduler.EXTRA_SCHEDULED_FOR, System.currentTimeMillis())
        val snooze = intent.getBooleanExtra(WakeScheduler.EXTRA_SNOOZE, false)
        try {
            RingService.start(context, alarmId, Instant.ofEpochMilli(scheduledFor), snooze)
        } catch (e: Exception) {
            Log.e(WakeStore.TAG, "Ring service gagal dinyalakan", e)
            WakeNotifications.ringFailed(context)
        }
        val pending = goAsync()
        Thread {
            try {
                if (snooze) WakeStore(context).update { s -> s.copy(snoozes = s.snoozes - alarmId) to Unit }
                WakeScheduler.reschedule(context, maxOf(Instant.now(), Instant.ofEpochMilli(scheduledFor).plusSeconds(1)))
            } finally {
                pending.finish()
            }
        }.start()
    }
}
