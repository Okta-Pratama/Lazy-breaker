package com.oktapratama.lazybreaker.guard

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

object GuardNotifications {
    const val STATUS_ID = 4201
    private const val STATUS_CHANNEL = "guard_status"
    private const val ALERT_CHANNEL = "guard_alerts"

    fun ensureChannels(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(STATUS_CHANNEL, context.getString(R.string.guard_channel_status), NotificationManager.IMPORTANCE_LOW)
                .apply { setShowBadge(false) },
        )
        manager.createNotificationChannel(
            NotificationChannel(ALERT_CHANNEL, context.getString(R.string.guard_channel_alerts), NotificationManager.IMPORTANCE_HIGH),
        )
    }

    fun status(context: Context, text: String): Notification =
        NotificationCompat.Builder(context, STATUS_CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_lb)
            .setColor(context.getColor(R.color.notification_accent))
            .setContentTitle(context.getString(R.string.guard_status_title))
            .setContentText(text)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setContentIntent(openApp(context, "/guard"))
            .build()

    fun updateStatus(context: Context, text: String) = notify(context, STATUS_ID, status(context, text))

    fun alert(context: Context, id: Int, title: String, text: String, route: String = "/guard") = notify(
        context,
        id,
        NotificationCompat.Builder(context, ALERT_CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_lb)
            .setColor(context.getColor(R.color.notification_accent))
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setAutoCancel(true)
            .setContentIntent(openApp(context, route))
            .build(),
    )

    fun openApp(context: Context, route: String): PendingIntent = PendingIntent.getActivity(
        context,
        route.hashCode(),
        Intent(context, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(GuardPlugin.EXTRA_ROUTE, route),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    private fun notify(context: Context, id: Int, notification: Notification) {
        if (!GuardPermissions.notifications(context)) return
        try {
            NotificationManagerCompat.from(context).notify(id, notification)
        } catch (_: SecurityException) {
            // Izin notifikasi dicabut di tengah jalan; Guard tetap berjalan tanpa notifikasi.
        }
    }
}
