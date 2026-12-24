package com.oktapratama.lazybreaker.wakeup

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.core.net.toUri
import com.oktapratama.lazybreaker.MainActivity
import com.oktapratama.lazybreaker.guard.GuardPlugin
import java.time.Instant

/**
 * Memasang alarm ke `AlarmManager.setAlarmClock()` (08 §3): tepat waktu, tetap jalan di Doze, dan
 * menampilkan ikon alarm di status bar. Satu PendingIntent per alarm (dibedakan lewat URI data),
 * ditambah satu per snooze. Dipanggil setelah sync, setelah alarm berbunyi, saat boot, saat jam
 * atau zona waktu diubah, saat aplikasi diperbarui, dan saat izin alarm tepat waktu diberikan.
 */
object WakeScheduler {
    const val ACTION_RING = "com.oktapratama.lazybreaker.wakeup.RING"
    const val EXTRA_ALARM_ID = "alarmId"
    const val EXTRA_SCHEDULED_FOR = "scheduledFor"
    const val EXTRA_SNOOZE = "snooze"

    /** Hitung ulang semua alarm dari konfigurasi tersimpan, batalkan yang tidak berlaku. */
    fun reschedule(context: Context, now: Instant = Instant.now()): List<PlannedRing> {
        val store = WakeStore(context)
        return store.update { snap ->
            val plan = snap.config?.let { AlarmPlanner.plan(it, now) }.orEmpty()
            val planned = plan.associate { it.alarmId to it.at }
            (snap.scheduled.keys - planned.keys).forEach { cancel(context, it, snooze = false) }
            plan.forEach { set(context, it.alarmId, it.at, snooze = false) }
            // Snooze yang sudah lewat atau alarmnya dihapus dibuang; sisanya dipasang ulang (boot).
            val snoozes = snap.snoozes.filter { (id, at) -> at.isAfter(now) && snap.config?.alarm(id) != null }
            (snap.snoozes.keys - snoozes.keys).forEach { cancel(context, it, snooze = true) }
            snoozes.forEach { (id, at) -> set(context, id, at, snooze = true) }
            Log.i(WakeStore.TAG, "Dijadwalkan ${plan.size} alarm, ${snoozes.size} snooze")
            snap.copy(scheduled = planned, snoozes = snoozes) to plan
        }
    }

    fun snooze(context: Context, alarmId: String, at: Instant) {
        WakeStore(context).update { snap -> snap.copy(snoozes = snap.snoozes + (alarmId to at)) to Unit }
        set(context, alarmId, at, snooze = true)
    }

    fun clearSnooze(context: Context, alarmId: String) {
        WakeStore(context).update { snap -> snap.copy(snoozes = snap.snoozes - alarmId) to Unit }
        cancel(context, alarmId, snooze = true)
    }

    private fun set(context: Context, alarmId: String, at: Instant, snooze: Boolean) {
        val manager = context.getSystemService(AlarmManager::class.java)
        val operation = ringIntent(context, alarmId, at, snooze)
        try {
            if (WakePermissions.exactAlarm(context)) {
                manager.setAlarmClock(AlarmManager.AlarmClockInfo(at.toEpochMilli(), showIntent(context)), operation)
            } else {
                // Fallback (08 §6): tanpa izin, alarm tetap berbunyi walau bisa terlambat beberapa menit.
                Log.w(WakeStore.TAG, "Izin alarm tepat waktu tidak ada; memakai alarm tidak tepat")
                manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.toEpochMilli(), operation)
            }
        } catch (e: SecurityException) {
            Log.w(WakeStore.TAG, "setAlarmClock ditolak, memakai alarm tidak tepat", e)
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.toEpochMilli(), operation)
        }
    }

    private fun cancel(context: Context, alarmId: String, snooze: Boolean) {
        context.getSystemService(AlarmManager::class.java).cancel(ringIntent(context, alarmId, null, snooze))
    }

    private fun ringIntent(context: Context, alarmId: String, at: Instant?, snooze: Boolean): PendingIntent {
        val intent = Intent(context, AlarmReceiver::class.java)
            .setAction(ACTION_RING)
            // URI membuat PendingIntent tiap alarm berbeda (filterEquals tidak melihat extras).
            .setData("lazybreaker://wake/$alarmId${if (snooze) "/snooze" else ""}".toUri())
            .putExtra(EXTRA_ALARM_ID, alarmId)
            .putExtra(EXTRA_SNOOZE, snooze)
        at?.let { intent.putExtra(EXTRA_SCHEDULED_FOR, it.toEpochMilli()) }
        return PendingIntent.getBroadcast(
            context,
            0,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }

    /** Ketukan ikon alarm di status bar → halaman Alarm & Kunci. */
    private fun showIntent(context: Context): PendingIntent =
        PendingIntent.getActivity(
            context,
            4301,
            Intent(context, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra(GuardPlugin.EXTRA_ROUTE, "/guard"),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
}
