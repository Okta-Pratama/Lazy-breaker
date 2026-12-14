package com.oktapratama.lazybreaker.guard

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.oktapratama.lazybreaker.R
import org.json.JSONObject
import java.time.Duration
import java.time.Instant
import java.util.concurrent.TimeUnit

/**
 * GuardHealth (04 §4.2): pemeriksaan berkala tiap 15 menit lewat WorkManager, juga saat service
 * mati. Analogi Laravel: `schedule->everyFifteenMinutes()` yang mengecek worker masih hidup.
 *
 * Android 15+ tidak mengizinkan menyalakan foreground service dari sini (latar belakang), jadi
 * yang dilakukan hanya mencatat + memberi tahu pengguna untuk membuka Lazy Breaker.
 */
object GuardHealth {
    private const val WORK_NAME = "lazy_guard_health"
    private const val STOPPED_NOTIFICATION_ID = 4204
    private const val PERMISSION_NOTIFICATION_ID = 4203

    fun schedule(context: Context) {
        val request = PeriodicWorkRequestBuilder<GuardHealthWorker>(15, TimeUnit.MINUTES).build()
        WorkManager.getInstance(context).enqueueUniquePeriodicWork(WORK_NAME, ExistingPeriodicWorkPolicy.KEEP, request)
    }

    fun cancel(context: Context) {
        WorkManager.getInstance(context).cancelUniqueWork(WORK_NAME)
    }

    /** Izin dicabut → satu event `permission_revoked` + notifikasi, sampai izin kembali. */
    suspend fun checkPermissions(context: Context, store: GuardStore) {
        val snapshot = store.snapshot()
        val ok = GuardPermissions.canBlock(context)
        if (!ok && !snapshot.permissionRevokedReported) {
            store.setPermissionRevokedReported(true)
            GuardEvents.record(
                context,
                "permission_revoked",
                details = JSONObject()
                    .put("usageAccess", GuardPermissions.usageAccess(context))
                    .put("overlay", GuardPermissions.overlay(context)),
            )
            GuardNotifications.alert(
                context,
                PERMISSION_NOTIFICATION_ID,
                context.getString(R.string.guard_permission_title),
                context.getString(R.string.guard_permission_text),
                "/guard/setup",
            )
        } else if (ok && snapshot.permissionRevokedReported) {
            store.setPermissionRevokedReported(false)
        }
    }

    suspend fun check(context: Context) {
        val store = GuardStore(context)
        val snapshot = store.snapshot()
        if (!snapshot.enabled) return
        checkPermissions(context, store)
        val heartbeat = snapshot.heartbeatAt ?: return
        val stale = Duration.between(heartbeat, Instant.now()).seconds > 120
        if (snapshot.heartbeatRunning && stale && !GuardService.running &&
            store.markWarned("stopped:${heartbeat.toEpochMilli()}")
        ) {
            GuardNotifications.alert(
                context,
                STOPPED_NOTIFICATION_ID,
                context.getString(R.string.guard_stopped_title),
                context.getString(R.string.guard_stopped_text),
            )
        }
    }
}

class GuardHealthWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        GuardHealth.check(applicationContext)
        return Result.success()
    }
}
