package com.oktapratama.lazybreaker.wakeup

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.oktapratama.lazybreaker.MainActivity
import com.oktapratama.lazybreaker.R
import com.oktapratama.lazybreaker.guard.GuardPlugin

object WakeNotifications {
    const val RING_ID = 4310
    private const val MISSED_ID = 4311
    private const val MUTED_ID = 4312
    private const val RING_CHANNEL = "wake_ring"
    private const val INFO_CHANNEL = "wake_info"

    fun ensureChannels(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            // Tanpa suara kanal: bunyi diputar RingService di aliran alarm.
            NotificationChannel(RING_CHANNEL, context.getString(R.string.wake_channel_ring), NotificationManager.IMPORTANCE_HIGH)
                .apply {
                    setSound(null, null)
                    enableVibration(false)
                    lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                },
        )
        manager.createNotificationChannel(
            NotificationChannel(INFO_CHANNEL, context.getString(R.string.wake_channel_info), NotificationManager.IMPORTANCE_DEFAULT),
        )
    }

    /**
     * Notifikasi kategori alarm dengan full-screen intent: saat layar terkunci, [AlarmActivity]
     * langsung tampil; saat HP sedang dipakai, muncul sebagai heads-up yang bisa diketuk.
     */
    fun ringing(context: Context, label: String, buttonOnly: Boolean = false): Notification {
        ensureChannels(context)
        val open = PendingIntent.getActivity(
            context,
            RING_ID,
            Intent(context, AlarmActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        return NotificationCompat.Builder(context, RING_CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_lb)
            .setColor(context.getColor(R.color.notification_accent))
            .setContentTitle(label.ifBlank { context.getString(R.string.wake_ring_title) })
            .setContentText(context.getString(if (buttonOnly) R.string.wake_ring_text_button else R.string.wake_ring_text))
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            .setContentIntent(open)
            .setFullScreenIntent(open, true)
            .build()
    }

    /** Selama alarm dibungkam bergetar: tanpa full-screen intent, dengan tombol untuk menghentikannya. */
    fun muted(context: Context, label: String, vibrating: Boolean): Notification {
        ensureChannels(context)
        val stop = PendingIntent.getService(
            context,
            MUTED_ID,
            Intent(context, RingService::class.java).setAction(RingService.ACTION_STOP_MUTED),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        return NotificationCompat.Builder(context, RING_CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_lb)
            .setColor(context.getColor(R.color.notification_accent))
            .setContentTitle(context.getString(R.string.wake_muted_title, label))
            .setContentText(context.getString(R.string.wake_muted_text))
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .apply { if (vibrating) addAction(0, context.getString(R.string.wake_muted_stop), stop) }
            .build()
    }

    /** Yang tertinggal setelah alarm dibungkam lewat; ketukannya membuka Alarm & Kunci. */
    fun mutedDone(context: Context, label: String) = info(
        context,
        MUTED_ID,
        context.getString(R.string.wake_muted_title, label),
        context.getString(R.string.wake_muted_text),
        silent = true,
    )

    /** 08 §6: lewat `maxRingMinutes` → "Kamu melewatkan alarm". */
    fun missed(context: Context, label: String, buttonOnly: Boolean = false) = info(
        context,
        MISSED_ID,
        context.getString(R.string.wake_missed_title),
        context.getString(if (buttonOnly) R.string.wake_missed_text_button else R.string.wake_missed_text, label),
    )

    fun ringFailed(context: Context) = info(
        context,
        MISSED_ID,
        context.getString(R.string.wake_failed_title),
        context.getString(R.string.wake_failed_text),
    )

    private fun info(context: Context, id: Int, title: String, text: String, silent: Boolean = false) {
        ensureChannels(context)
        val manager = NotificationManagerCompat.from(context)
        if (!manager.areNotificationsEnabled()) return
        val open = PendingIntent.getActivity(
            context,
            id,
            Intent(context, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra(GuardPlugin.EXTRA_ROUTE, "/guard"),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        try {
            manager.notify(
                id,
                NotificationCompat.Builder(context, INFO_CHANNEL)
                    .setSmallIcon(R.drawable.ic_stat_lb)
                    .setColor(context.getColor(R.color.notification_accent))
                    .setContentTitle(title)
                    .setContentText(text)
                    .setSilent(silent)
                    .setStyle(NotificationCompat.BigTextStyle().bigText(text))
                    .setAutoCancel(true)
                    .setContentIntent(open)
                    .build(),
            )
        } catch (_: SecurityException) {
            // Izin notifikasi dicabut di antara pengecekan dan pemanggilan.
        }
    }
}
