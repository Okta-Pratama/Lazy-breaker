package com.oktapratama.lazybreaker.sound

import android.app.AlarmManager
import android.app.AutomaticZenRule
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.os.Build
import android.service.notification.Condition
import android.service.notification.ZenPolicy
import android.util.Log
import androidx.annotation.RequiresApi
import androidx.core.net.toUri
import com.oktapratama.lazybreaker.MainActivity
import com.oktapratama.lazybreaker.R
import com.oktapratama.lazybreaker.wakeup.WakePermissions
import java.time.Instant

/**
 * Memasang dan melepas senyap sesuai jadwal (About #167), lepas dari Lazy Guard aktif atau tidak.
 *
 * Senyap = aturan Jangan Ganggu milik Lazybreaker sendiri (Android 10+), jadi Jangan Ganggu yang
 * dinyalakan pengguna tidak ikut dimatikan saat jadwal selesai. Android 8–9 belum punya cara itu dan
 * memakai saringan global. Getar = mode dering. Alarm selalu diizinkan di semua jalur.
 */
object SoundController {
    private const val TAG = "LazySound"
    const val ACTION_EDGE = "com.oktapratama.lazybreaker.sound.EDGE"
    private val CONDITION = "condition://com.oktapratama.lazybreaker/schedule".toUri()

    fun hasAccess(context: Context): Boolean = notifications(context).isNotificationPolicyAccessGranted

    /** Samakan suara HP dengan jadwal sekarang dan pasang pengingat untuk perubahan berikutnya. */
    @Synchronized
    fun sync(context: Context, now: Instant = Instant.now(), afterBoot: Boolean = false) {
        val store = SoundStore(context)
        val config = store.config
        val windows = config?.windows.orEmpty()
        scheduleNext(context, SoundPlan.nextEdge(windows, now))
        if (!hasAccess(context)) {
            // Izin dicabut: Android sendiri yang menghapus aturan kita.
            store.applied = null
            return
        }
        val window = SoundPlan.current(windows, now)
        val applied = store.applied
        try {
            if (SoundPlan.isSame(applied, window)) {
                // Aturan Jangan Ganggu bisa padam saat HP dimulai ulang; mode dering tidak.
                if (afterBoot && config != null && window?.mode == QuietMode.SILENT) silence(context, store, config)
                return
            }
            if (applied != null) end(context, store, applied)
            store.applied = null
            if (config != null && window != null) {
                val previous = begin(context, store, config, window.mode)
                store.applied = AppliedSound(window.start, window.mode, previous)
            }
        } catch (e: SecurityException) {
            Log.w(TAG, "Izin Jangan Ganggu dicabut di tengah jalan", e)
        }
    }

    private fun begin(context: Context, store: SoundStore, config: SoundConfig, mode: QuietMode): Int {
        if (mode == QuietMode.SILENT) return silence(context, store, config)
        val audio = audio(context)
        val previous = audio.ringerMode
        // HP yang sudah senyap tidak dibuat bergetar.
        if (previous == AudioManager.RINGER_MODE_NORMAL) audio.ringerMode = AudioManager.RINGER_MODE_VIBRATE
        return previous
    }

    private fun end(context: Context, store: SoundStore, applied: AppliedSound) {
        if (applied.mode == QuietMode.VIBRATE) {
            val audio = audio(context)
            SoundPlan.restore(applied.previous, AudioManager.RINGER_MODE_VIBRATE, audio.ringerMode)?.let { audio.ringerMode = it }
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            store.ruleId?.let { notifications(context).setAutomaticZenRuleState(it, condition(context, Condition.STATE_FALSE)) }
        } else {
            val manager = notifications(context)
            val back = SoundPlan.restore(applied.previous, NotificationManager.INTERRUPTION_FILTER_PRIORITY, manager.currentInterruptionFilter)
            store.savedPolicy?.let { (categories, calls, messages) ->
                manager.notificationPolicy = NotificationManager.Policy(categories, calls, messages)
            }
            store.savedPolicy = null
            back?.let { manager.setInterruptionFilter(it) }
        }
    }

    private fun silence(context: Context, store: SoundStore, config: SoundConfig): Int {
        val manager = notifications(context)
        val previous = manager.currentInterruptionFilter
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val id = ensureRule(context, store, config) ?: return previous
            manager.setAutomaticZenRuleState(id, condition(context, Condition.STATE_TRUE))
            return previous
        }
        // Jangan Ganggu yang sudah dinyalakan pengguna dibiarkan apa adanya.
        if (previous != NotificationManager.INTERRUPTION_FILTER_ALL) return previous
        manager.notificationPolicy.let {
            store.savedPolicy = intArrayOf(it.priorityCategories, it.priorityCallSenders, it.priorityMessageSenders)
        }
        manager.notificationPolicy = legacyPolicy(config)
        manager.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY)
        return previous
    }

    private fun legacyPolicy(config: SoundConfig): NotificationManager.Policy {
        var categories = 0
        // Android 8 selalu meloloskan alarm dan media; pilihannya baru ada di Android 9.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            categories = NotificationManager.Policy.PRIORITY_CATEGORY_ALARMS or NotificationManager.Policy.PRIORITY_CATEGORY_MEDIA
        }
        if (config.allowStarredCalls) categories = categories or NotificationManager.Policy.PRIORITY_CATEGORY_CALLS
        if (config.allowRepeatCallers) categories = categories or NotificationManager.Policy.PRIORITY_CATEGORY_REPEAT_CALLERS
        val starred = NotificationManager.Policy.PRIORITY_SENDERS_STARRED
        return NotificationManager.Policy(categories, starred, starred)
    }

    /** Aturan "Lazybreaker: jadwal" di pengaturan Jangan Ganggu; dibuat ulang bila dihapus pengguna. */
    @RequiresApi(Build.VERSION_CODES.Q)
    private fun ensureRule(context: Context, store: SoundStore, config: SoundConfig): String? {
        val manager = notifications(context)
        val policy = ZenPolicy.Builder()
            .allowAlarms(true)
            .allowMedia(true)
            .allowSystem(false)
            .allowReminders(false)
            .allowEvents(false)
            .allowMessages(ZenPolicy.PEOPLE_TYPE_NONE)
            .allowCalls(if (config.allowStarredCalls) ZenPolicy.PEOPLE_TYPE_STARRED else ZenPolicy.PEOPLE_TYPE_NONE)
            .allowRepeatCallers(config.allowRepeatCallers)
            // Notifikasi tetap terlihat; hanya bunyinya yang ditahan.
            .showAllVisualEffects()
            .build()
        val id = store.ruleId
        val existing = id?.let { manager.automaticZenRules[it] }
        if (id != null && existing != null) {
            existing.zenPolicy = policy
            manager.updateAutomaticZenRule(id, existing)
            return id
        }
        val rule = AutomaticZenRule(
            context.getString(R.string.sound_rule_name),
            null,
            ComponentName(context, MainActivity::class.java),
            CONDITION,
            policy,
            NotificationManager.INTERRUPTION_FILTER_PRIORITY,
            true,
        )
        return manager.addAutomaticZenRule(rule).also { store.ruleId = it }
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private fun condition(context: Context, state: Int) =
        Condition(CONDITION, context.getString(R.string.sound_rule_name), state)

    private fun scheduleNext(context: Context, at: Instant?) {
        val manager = context.getSystemService(AlarmManager::class.java)
        val operation = PendingIntent.getBroadcast(
            context,
            0,
            Intent(context, SoundReceiver::class.java).setAction(ACTION_EDGE),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        if (at == null) return manager.cancel(operation)
        try {
            if (WakePermissions.exactAlarm(context)) {
                manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.toEpochMilli(), operation)
                return
            }
        } catch (e: SecurityException) {
            Log.w(TAG, "Pengingat tepat waktu ditolak", e)
        }
        // Tanpa izin tepat waktu, senyap bisa terlambat beberapa menit, tapi tetap terjadi.
        manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.toEpochMilli(), operation)
    }

    private fun notifications(context: Context) = context.getSystemService(NotificationManager::class.java)

    private fun audio(context: Context) = context.getSystemService(AudioManager::class.java)
}
