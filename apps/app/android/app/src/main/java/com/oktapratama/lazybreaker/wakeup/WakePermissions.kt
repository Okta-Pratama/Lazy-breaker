package com.oktapratama.lazybreaker.wakeup

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

/** Status izin Wake Up (08 §3, diverifikasi terhadap developer.android.com 2026-12-21). */
object WakePermissions {
    /** Android 12+: `SCHEDULE_EXACT_ALARM` tidak otomatis diberikan untuk instalasi baru (13+). */
    fun exactAlarm(context: Context): Boolean =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
            context.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()

    /** Android 14+: full-screen intent hanya untuk aplikasi telepon & alarm, bisa dicabut pengguna. */
    fun fullScreenIntent(context: Context): Boolean =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE ||
            context.getSystemService(NotificationManager::class.java).canUseFullScreenIntent()

    fun notifications(context: Context): Boolean =
        NotificationManagerCompat.from(context).areNotificationsEnabled()

    fun camera(context: Context): Boolean =
        ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
}
