package com.oktapratama.lazybreaker.wakeup

import android.app.Notification
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import java.time.Duration
import java.time.Instant
import java.util.UUID

/**
 * Foreground service yang membunyikan alarm (08 §4). Tipe `mediaPlayback` (diverifikasi
 * 2026-12-21, About #129): boleh dimulai dari alarm tepat waktu di latar. Analogi Laravel: seperti
 * queue worker yang terus hidup selama "job" alarm belum selesai, dengan log ke `wake.json`.
 *
 * Bunyi berhenti hanya lewat [dismiss] (tantangan selesai atau darurat), [snooze], atau waktu habis.
 * Saat alarm dibungkam (About #167), service hanya bergetar sebentar lalu berhenti sendiri.
 */
class RingService : Service() {
    data class Ringing(
        val logId: String,
        val alarm: WakeAlarm,
        val scheduledFor: Instant,
        val startedAt: Instant,
        val snoozeCount: Int,
        val headphoneCapPercent: Int,
        val sickMode: Boolean,
    )

    private val handler = Handler(Looper.getMainLooper())
    private var player: TonePlayer? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var vibrator: Vibrator? = null
    private var mutedLabel: String? = null

    private val tick = object : Runnable {
        override fun run() {
            val ring = current ?: return
            val elapsed = Duration.between(ring.startedAt, Instant.now()).toMillis() / 1000.0
            if (RingPolicy.timedOut(elapsed, ring.alarm.maxRingMinutes)) {
                finish(DISMISS_TIMEOUT, emptyList())
                return
            }
            applyPolicy(ring, elapsed)
            handler.postDelayed(this, 1000)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START -> start(intent)
            ACTION_DISMISS -> finish(
                intent.getStringExtra(EXTRA_BY) ?: DISMISS_CHALLENGE,
                parseResults(intent.getStringExtra(EXTRA_RESULTS)),
            )
            ACTION_SNOOZE -> snoozeNow()
            ACTION_STOP_MUTED -> if (current == null) stopRinging()
            else -> if (current == null) stopSelf()
        }
        return START_NOT_STICKY
    }

    private fun start(intent: Intent) {
        val alarmId = intent.getStringExtra(WakeScheduler.EXTRA_ALARM_ID)
        val scheduledFor = Instant.ofEpochMilli(intent.getLongExtra(WakeScheduler.EXTRA_SCHEDULED_FOR, System.currentTimeMillis()))
        val snooze = intent.getBooleanExtra(WakeScheduler.EXTRA_SNOOZE, false)
        val store = WakeStore(this)
        val snap = store.read()
        val config = snap.config
        val alarm = alarmId?.let { config?.alarm(it) }
        val now = Instant.now()
        val mute = config?.muteActive(now)
        if (alarm != null && mute != null && current == null) {
            startMuted(alarm, scheduledFor, snooze, mute, now)
            return
        }
        // startForeground wajib dipanggil cepat setelah startForegroundService, bahkan bila batal.
        goForeground(WakeNotifications.ringing(this, alarm?.label ?: "", alarm?.buttonOnly == true))
        if (config == null || alarm == null) {
            Log.w(WakeStore.TAG, "Alarm $alarmId sudah tidak ada di konfigurasi; tidak dibunyikan")
            stopRinging()
            return
        }
        if (current != null) {
            // Alarm kedua saat yang pertama masih berbunyi: dicatat sebagai dibatalkan, tidak dihitung.
            store.update { s ->
                s.book.put(WakeLog(UUID.randomUUID().toString(), alarm.id, scheduledFor, now, now, DISMISS_CANCELLED, 0, emptyList(), 0))
                s to Unit
            }
            return
        }
        val previous = if (snooze) snap.book.unfinished(alarm.id) else null
        val log = store.update { s ->
            val entry = previous
                ?: WakeLog(UUID.randomUUID().toString(), alarm.id, scheduledFor, now, null, null, 0, emptyList(), 0)
            s.book.prune(now)
            s to s.book.put(entry)
        }
        current = Ringing(
            logId = log.id,
            alarm = alarm,
            scheduledFor = scheduledFor,
            startedAt = now,
            snoozeCount = log.snoozeCount,
            headphoneCapPercent = config.headphoneVolumeCapPercent,
            sickMode = config.sickModeActive(now),
        )
        wakeLock = getSystemService(PowerManager::class.java)
            .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "LazyBreaker:wake")
            .apply { acquire((alarm.maxRingMinutes + 1) * 60_000L) }
        player = TonePlayer(this, alarm.sound)
        if (alarm.vibrate) startVibration()
        WakeEvents.setRinging(true)
        handler.post(tick)
        // Jalur resmi = full-screen intent di notifikasi; ini hanya mempercepat bila OS mengizinkan.
        try {
            startActivity(Intent(this, AlarmActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (e: Exception) {
            Log.i(WakeStore.TAG, "Layar alarm dibuka lewat notifikasi", e)
        }
    }

    /**
     * Alarm dibungkam: tanpa suara dan tanpa layar penuh. Tetap dicatat dan diberi tahu, supaya
     * pengguna tahu alarmnya tidak rusak.
     */
    private fun startMuted(alarm: WakeAlarm, scheduledFor: Instant, snooze: Boolean, mute: AlarmMute, now: Instant) {
        handler.removeCallbacks(stopMuted)
        goForeground(WakeNotifications.muted(this, alarm.label, vibrating = mute.vibrate))
        WakeStore(this).update { s ->
            val entry = (if (snooze) s.book.unfinished(alarm.id) else null)
                ?: WakeLog(UUID.randomUUID().toString(), alarm.id, scheduledFor, now, null, null, 0, emptyList(), 0)
            s.book.prune(now)
            s.book.put(entry.copy(dismissedAt = now, dismissedBy = DISMISS_EMERGENCY))
            s to Unit
        }
        mutedLabel = alarm.label
        if (mute.vibrate) {
            startVibration()
            handler.postDelayed(stopMuted, MUTED_VIBRATION_MS)
        } else {
            stopRinging()
        }
    }

    private val stopMuted = Runnable { if (current == null) stopRinging() }

    private fun goForeground(notification: Notification) {
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0
        ServiceCompat.startForeground(this, WakeNotifications.RING_ID, notification, type)
    }

    private fun applyPolicy(ring: Ringing, elapsed: Double) {
        val p = player ?: return
        val out = RingPolicy.decide(
            RingPolicy.Input(
                maxIndex = p.maxIndex,
                volumePercent = ring.alarm.volumePercent,
                headset = p.headsetConnected(),
                headphoneCapPercent = ring.headphoneCapPercent,
                elapsedSeconds = elapsed,
                rampSeconds = ring.alarm.rampSeconds,
                inCall = p.inCall(),
            ),
        )
        if (out.playing) p.setVolumeIndex(out.volumeIndex)
        p.setPlaying(out.playing)
    }

    private fun startVibration() {
        val v = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            getSystemService(VibratorManager::class.java).defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            getSystemService(Vibrator::class.java)
        }
        vibrator = v
        val effect = VibrationEffect.createWaveform(longArrayOf(0, 800, 400), 0)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            v.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM))
        } else {
            v.vibrate(effect)
        }
    }

    private fun finish(by: String, results: List<ChallengeResult>) {
        val ring = current ?: return stopRinging()
        val now = Instant.now()
        WakeStore(this).update { s ->
            val log = s.book.get(ring.logId)
            if (log != null) s.book.put(log.copy(dismissedAt = now, dismissedBy = by, challengeResults = results))
            s to Unit
        }
        WakeScheduler.clearSnooze(this, ring.alarm.id)
        if (by == DISMISS_TIMEOUT) WakeNotifications.missed(this, ring.alarm.label, ring.alarm.buttonOnly)
        // Setelah darurat tidak ada layar pagi: AlarmActivity menawarkan membungkam alarm lain.
        // Alarm rapat bukan alarm bangun, jadi juga tidak membuka layar pagi.
        if (by != DISMISS_EMERGENCY && !ring.alarm.buttonOnly) WakeEvents.emitDismissed(ring.logId)
        stopRinging()
    }

    /** Snooze (08 §6): hanya bila diizinkan alarm dan belum habis; AlarmActivity memastikan wajah lulus dulu. */
    private fun snoozeNow() {
        val ring = current ?: return stopRinging()
        if (ring.snoozeCount >= ring.alarm.snoozeMax) return
        WakeStore(this).update { s ->
            s.book.get(ring.logId)?.let { s.book.put(it.copy(snoozeCount = it.snoozeCount + 1)) }
            s to Unit
        }
        WakeScheduler.snooze(this, ring.alarm.id, Instant.now().plus(Duration.ofMinutes(ring.alarm.snoozeMinutes.toLong())))
        stopRinging()
    }

    private fun stopRinging() {
        handler.removeCallbacks(tick)
        handler.removeCallbacks(stopMuted)
        player?.release()
        player = null
        vibrator?.cancel()
        vibrator = null
        wakeLock?.let { if (it.isHeld) it.release() }
        wakeLock = null
        current = null
        // Pemberitahuan yang tertinggal menggantikan notifikasi service yang ikut hilang.
        mutedLabel?.let { WakeNotifications.mutedDone(this, it) }
        mutedLabel = null
        WakeEvents.setRinging(false)
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        if (current != null) stopRinging()
        super.onDestroy()
    }

    private fun parseResults(json: String?): List<ChallengeResult> = try {
        if (json == null) emptyList() else JSONArray(json).objects().map {
            ChallengeResult(it.getString("type"), it.getBoolean("passed"), it.getDouble("seconds"), it.getInt("attempts"))
        }
    } catch (e: Exception) {
        Log.w(WakeStore.TAG, "Hasil tantangan rusak", e)
        emptyList()
    }

    companion object {
        const val DISMISS_CHALLENGE = "challenge"
        const val DISMISS_FALLBACK = "fallback"
        const val DISMISS_TIMEOUT = "timeout"
        const val DISMISS_CANCELLED = "cancelled"
        const val DISMISS_EMERGENCY = "emergency"
        const val DISMISS_BUTTON = "button"
        private const val MUTED_VIBRATION_MS = 30_000L
        private const val ACTION_START = "com.oktapratama.lazybreaker.wakeup.START"
        private const val ACTION_DISMISS = "com.oktapratama.lazybreaker.wakeup.DISMISS"
        private const val ACTION_SNOOZE = "com.oktapratama.lazybreaker.wakeup.SNOOZE"
        const val ACTION_STOP_MUTED = "com.oktapratama.lazybreaker.wakeup.STOP_MUTED"
        private const val EXTRA_BY = "by"
        private const val EXTRA_RESULTS = "results"

        /** Alarm yang sedang berbunyi (dibaca AlarmActivity). */
        @Volatile
        var current: Ringing? = null
            private set

        fun start(context: Context, alarmId: String, scheduledFor: Instant, snooze: Boolean) {
            ContextCompat.startForegroundService(
                context,
                Intent(context, RingService::class.java)
                    .setAction(ACTION_START)
                    .putExtra(WakeScheduler.EXTRA_ALARM_ID, alarmId)
                    .putExtra(WakeScheduler.EXTRA_SCHEDULED_FOR, scheduledFor.toEpochMilli())
                    .putExtra(WakeScheduler.EXTRA_SNOOZE, snooze),
            )
        }

        fun dismiss(context: Context, by: String, results: List<ChallengeResult>) {
            context.startService(
                Intent(context, RingService::class.java)
                    .setAction(ACTION_DISMISS)
                    .putExtra(EXTRA_BY, by)
                    .putExtra(EXTRA_RESULTS, JSONArray(results.map { it.toJson() }).toString()),
            )
        }

        fun snooze(context: Context) {
            context.startService(Intent(context, RingService::class.java).setAction(ACTION_SNOOZE))
        }
    }
}
