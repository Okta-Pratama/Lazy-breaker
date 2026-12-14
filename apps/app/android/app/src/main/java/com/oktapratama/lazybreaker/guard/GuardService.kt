package com.oktapratama.lazybreaker.guard

import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.util.Log
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.oktapratama.lazybreaker.R
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.time.Duration
import java.time.Instant
import kotlin.math.max

/**
 * Foreground service `specialUse` yang memantau aplikasi di depan (04 §4.2).
 *
 * Analogi Laravel: ini adalah *queue worker* (`php artisan queue:work`) yang hidup terus. Setiap
 * putaran ia membaca "log akses" Android (UsageStatsManager), menambah detik pemakaian, lalu
 * memanggil [DecisionEngine] — logika yang sama persis dengan TypeScript — untuk memutuskan blokir.
 *
 * Hemat baterai: putaran 1 detik saat aplikasi terbatas terlihat dalam 1 menit terakhir, 3 detik
 * selain itu, dan **berhenti total saat layar mati** (menunggu sinyal layar menyala).
 */
class GuardService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    /** Untuk simpan terakhir saat service berhenti: hidup selama proses, tidak dibatalkan onDestroy. */
    private val persistScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private lateinit var store: GuardStore
    private lateinit var usageStats: UsageStatsManager
    private lateinit var overlay: BlockOverlay

    private val tracker = ForegroundTracker()
    private val clock = TickClock()
    private val usage = DailyUsage()
    private val screenOnSignal = Channel<Unit>(Channel.CONFLATED)

    @Volatile private var screenOn = true
    private var lastEventMs = 0L
    /** Aplikasi yang diblokir di putaran terakhir (untuk tidak menghitung waktu di balik overlay). */
    private var lastBlocked: String? = null
    private var lastForeground: String? = null
    private var lastLimitedSeen = Instant.EPOCH
    private var lastFlush = Instant.now()
    private var lastPermissionCheck = Instant.EPOCH
    private var lastStatusText: String? = null
    private var blockedEntry: String? = null
    private var lastBlockLaunch = Instant.EPOCH

    /**
     * Telepon/SMS/peta/perpesanan bawaan dibaca langsung dari sistem (cache 10 menit), bukan hanya
     * dari konfigurasi TS: aplikasi bawaan yang diganti tetap tidak pernah diblokir (Review M4).
     */
    private var protectedCache: Set<String> = emptySet()
    private var protectedCheckedAt = Instant.EPOCH

    private fun protectedApps(now: Instant): Set<String> {
        if (Duration.between(protectedCheckedAt, now).toMinutes() >= 10) {
            protectedCache = runCatching { AppCatalog.protectedApps(this).toSet() }.getOrDefault(protectedCache)
            protectedCheckedAt = now
        }
        return protectedCache
    }

    /** Detik/launch/blokir yang belum ditulis ke Room, per (hari, aplikasi). */
    private val pending = mutableMapOf<Pair<String, String>, IntArray>()

    private val screenReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            when (intent.action) {
                Intent.ACTION_SCREEN_OFF -> screenOn = false
                Intent.ACTION_SCREEN_ON, Intent.ACTION_USER_PRESENT -> {
                    screenOn = true
                    screenOnSignal.trySend(Unit)
                }
                Intent.ACTION_SHUTDOWN -> {
                    // goAsync: simpan di background tanpa menahan main thread (Review M6).
                    val result = goAsync()
                    persistScope.launch {
                        try {
                            flush()
                            store.heartbeat(Instant.now(), running = false)
                        } finally {
                            result.finish()
                        }
                    }
                }
            }
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        store = GuardStore(this)
        usageStats = getSystemService(UsageStatsManager::class.java)
        overlay = BlockOverlay(this)
        GuardNotifications.ensureChannels(this)
        val notification = GuardNotifications.status(this, getString(R.string.guard_status_starting))
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            ServiceCompat.startForeground(
                this,
                GuardNotifications.STATUS_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE,
            )
        } else {
            startForeground(GuardNotifications.STATUS_ID, notification)
        }
        screenOn = getSystemService(PowerManager::class.java).isInteractive
        ContextCompat.registerReceiver(
            this,
            screenReceiver,
            IntentFilter().apply {
                addAction(Intent.ACTION_SCREEN_OFF)
                addAction(Intent.ACTION_SCREEN_ON)
                addAction(Intent.ACTION_USER_PRESENT)
                addAction(Intent.ACTION_SHUTDOWN)
            },
            ContextCompat.RECEIVER_NOT_EXPORTED,
        )
        running = true
        scope.launch { run() }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int = START_STICKY

    override fun onDestroy() {
        running = false
        unregisterReceiver(screenReceiver)
        // Disimpan di scope proses (tidak ikut dibatalkan), bukan runBlocking di main thread (Review M6).
        persistScope.launch {
            flush()
            store.heartbeat(Instant.now(), running = false)
        }
        scope.launch(Dispatchers.Main) { overlay.hide() }
        scope.cancel()
        super.onDestroy()
    }

    private suspend fun run() {
        reportGapSinceLastRun()
        GuardEvents.record(this, "service_started")
        while (scope.isActive) {
            try {
                if (!screenOn) {
                    sleepUntilScreenOn()
                    continue
                }
                val delayMs = tick()
                delay(delayMs)
            } catch (e: Exception) {
                if (e is kotlinx.coroutines.CancellationException) throw e
                Log.e(TAG, "Putaran Guard gagal", e)
                delay(3000)
            }
        }
    }

    /** Satu putaran pemantauan. Mengembalikan jeda sebelum putaran berikutnya (ms). */
    private suspend fun tick(): Long {
        val snapshot = store.snapshot()
        if (!snapshot.enabled) {
            stopSelf()
            return 60_000
        }
        val now = Instant.now()
        checkPermissions(now)
        val config = snapshot.config ?: return 3000
        val foreground = queryForeground(now)
        val day = productiveDay(config, now)
        if (usage.currentDay() != day) {
            flush()
            usage.load(day, UsageDatabase.get(this).usage().totals(day).associate { it.appId to it.seconds })
        }

        val protectedNow = protectedApps(now)
        val limited = foreground != null && foreground != packageName &&
            foreground !in config.alwaysAllowed && foreground !in protectedNow &&
            config.limitedApps.any { it.appId == foreground }
        // Masih di depan setelah diblokir = tertutup overlay cadangan (BlockActivity tidak bisa tampil):
        // waktunya bukan pemakaian game, jadi tidak dihitung (Review I5).
        val counting = limited && foreground != lastBlocked
        val seconds = clock.elapsed(now, tracking = counting)
        if (limited) {
            lastLimitedSeen = now
            if (counting && seconds > 0) {
                usage.add(day, foreground!!, seconds)
                addPending(day, foreground, 0, seconds.toInt())
            }
            if (foreground != lastForeground) addPending(day, foreground!!, 1, 1)
        }
        if (foreground != lastForeground) blockedEntry = null
        lastForeground = foreground

        val runtime = GuardRuntime(
            usedSecondsToday = usage.totalFor(day),
            appSecondsToday = usage.appsFor(day),
            emergencyUsedToday = snapshot.emergencyUsedOn(day),
            emergencyActiveUntil = snapshot.emergencyUntil,
        )
        val state = config.toState(runtime, day, packageName)
            .let { it.copy(alwaysAllowed = it.alwaysAllowed + protectedNow) }

        if (foreground != null && foreground != packageName) {
            var decision = DecisionEngine.decide(foreground, now, state)
            if (limited && !decision.blocked && snapshot.testUntil?.isAfter(now) == true) {
                decision = Decision.block(REASON_TEST, false, decision.remainingSeconds ?: 0)
                store.clearTest()
            }
            if (limited && !decision.blocked) reportInterruption(foreground, state, now)
            lastBlocked = if (decision.action == "block") foreground else null
            when (decision.action) {
                "block" -> onBlocked(foreground, decision, state, config, day, now)
                "warn" -> onWarn(foreground, decision, day)
                else -> withContext(Dispatchers.Main) { overlay.hide() }
            }
        } else {
            withContext(Dispatchers.Main) { overlay.hide() }
        }

        updateStatus(state, now)
        if (Duration.between(lastFlush, now).seconds >= FLUSH_SECONDS) {
            flush()
            store.heartbeat(now, running = true)
            lastFlush = now
        }
        val recentlyLimited = Duration.between(lastLimitedSeen, now).seconds < 60
        return if (recentlyLimited) FAST_TICK_MS else SLOW_TICK_MS
    }

    private suspend fun onBlocked(
        appId: String,
        decision: Decision,
        state: GuardState,
        config: GuardConfig,
        day: String,
        now: Instant,
    ) {
        if (blockedEntry != appId) {
            blockedEntry = appId
            addPending(day, appId, 2, 1)
            GuardEvents.record(this, "blocked", appId, JSONObject().put("reason", decision.reason))
            when (decision.reason) {
                "quota_exhausted" -> if (store.markWarned("$day:quota")) {
                    GuardEvents.record(this, "quota_exhausted", appId)
                }
                "lazy_lock" -> if (store.markWarned("$day:lazy")) {
                    GuardEvents.record(
                        this,
                        "lazy_lock",
                        appId,
                        JSONObject()
                            .put("productiveMinutes", state.lazyLock.productiveMinutesSoFar)
                            .put("requiredMinutes", state.lazyLock.requiredMinutes),
                    )
                }
            }
        }
        if (BlockActivity.visibleApp == appId) return
        // Jangan membanjiri peluncuran bila Android sedang menunda activity kita.
        if (Duration.between(lastBlockLaunch, now).toMillis() < 1500) return
        lastBlockLaunch = now

        val app = config.limitedApps.firstOrNull { it.appId == appId }
        val intent = BlockActivity.intent(
            this,
            BlockActivity.Content(
                appId = appId,
                appName = app?.name ?: appId,
                reason = decision.reason,
                emergencyAllowed = decision.emergencyAllowed,
                windowTitle = state.lockWindows.firstOrNull { !now.isBefore(it.start) && now.isBefore(it.end) }?.title,
                sessionName = state.activeSession?.activityName,
                productiveMinutes = state.lazyLock.productiveMinutesSoFar.toInt(),
                requiredMinutes = state.lazyLock.requiredMinutes.toInt(),
                unlockMinutes = state.lazyLock.unlockSessionMinutes,
                waitSeconds = state.emergency.waitSeconds,
                grantMinutes = state.emergency.grantMinutes,
                maxPerDay = state.emergency.maxPerDay,
                day = day,
            ),
        )
        try {
            startActivity(intent)
        } catch (e: Exception) {
            Log.w(TAG, "BlockActivity ditolak, pakai overlay", e)
        }
        // Cadangan (Temuan Android #4): bila activity tidak tampil dalam 1 detik, tampilkan overlay.
        scope.launch {
            delay(1000)
            if (BlockActivity.visibleApp != appId && tracker.current == appId) {
                withContext(Dispatchers.Main) { overlay.show(app?.name ?: appId, decision.reason) }
            }
        }
    }

    /** Anti-curang 04 §2.7: aplikasi terbatas terbuka saat sesi berjalan → JS mengakhiri sesi. */
    private suspend fun reportInterruption(appId: String, state: GuardState, now: Instant) {
        val session = state.activeSession ?: return
        val interruption = Interruption(now, appId, session.startedAt.toString())
        if (store.recordInterruption(interruption)) {
            GuardEvents.emitLive("session_interrupted", appId, interruption.toJson(), now)
        }
    }

    private suspend fun onWarn(appId: String, decision: Decision, day: String) {
        val remaining = decision.remainingSeconds ?: return
        val config = store.snapshot().config ?: return
        val crossed = config.warnBeforeMinutes.filter { remaining <= it * 60L }
        if (crossed.isEmpty()) return
        // Tandai semua ambang yang terlewati; kirim satu notifikasi untuk ambang terkecil.
        var fresh = false
        for (minutes in crossed) if (store.markWarned("$day:warn:$minutes")) fresh = true
        if (!fresh) return
        val minutes = crossed.min()
        GuardNotifications.alert(
            this,
            WARN_NOTIFICATION_ID,
            getString(R.string.guard_warn_title),
            resources.getQuantityString(R.plurals.guard_warn_text, minutes, minutes),
        )
        GuardEvents.record(this, "warning", appId, JSONObject().put("minutesLeft", minutes))
    }

    private fun updateStatus(state: GuardState, now: Instant) {
        val remaining = Math.round(state.grantedMinutes * 60) -
            Math.round(state.usedMinutesOtherDevices * 60) - state.usedSecondsThisDevice
        val minutes = max(0L, (remaining + 59) / 60).toInt()
        val text = when {
            DecisionEngine.lazyLockActive(now, state) -> getString(R.string.guard_status_lazy_lock)
            minutes == 0 -> getString(R.string.guard_status_exhausted)
            else -> resources.getQuantityString(R.plurals.guard_status_remaining, minutes, minutes)
        }
        if (text != lastStatusText) {
            lastStatusText = text
            GuardNotifications.updateStatus(this, text)
        }
    }

    /** Membaca event UsageStatsManager sejak putaran sebelumnya. `null` = perangkat terkunci. */
    private fun queryForeground(now: Instant): String? {
        val end = now.toEpochMilli()
        val begin = if (lastEventMs == 0L) end - INITIAL_LOOKBACK_MS else lastEventMs + 1
        @Suppress("DEPRECATION")
        val events = usageStats.queryEvents(begin, end) ?: return tracker.current
        val batch = mutableListOf<AppEvent>()
        val event = UsageEvents.Event()
        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            val type = event.eventType
            if (type == AppEvent.RESUMED || type == AppEvent.PAUSED || type == AppEvent.STOPPED) {
                batch += AppEvent(event.packageName, type, event.timeStamp)
            }
            lastEventMs = max(lastEventMs, event.timeStamp)
        }
        return tracker.apply(batch)
    }

    private suspend fun checkPermissions(now: Instant) {
        if (Duration.between(lastPermissionCheck, now).seconds < PERMISSION_CHECK_SECONDS) return
        lastPermissionCheck = now
        GuardHealth.checkPermissions(this, store)
    }

    /** Service sempat mati saat layar menyala (dibunuh OEM/crash) → catat durasi celahnya. */
    private suspend fun reportGapSinceLastRun() {
        val snapshot = store.snapshot()
        val last = snapshot.heartbeatAt ?: return
        val gap = Duration.between(last, Instant.now()).seconds
        if (snapshot.heartbeatRunning && gap > GAP_SECONDS) {
            GuardEvents.record(
                this,
                "service_stopped",
                details = JSONObject().put("reason", "killed").put("gapSeconds", gap).put("since", last.toString()),
                at = last,
            )
        }
    }

    private suspend fun sleepUntilScreenOn() {
        flush()
        store.heartbeat(Instant.now(), running = false)
        clock.reset()
        withContext(Dispatchers.Main) { overlay.hide() }
        screenOnSignal.receive()
        // Event selama layar mati tidak relevan; mulai baca dari sekarang.
        tracker.reset()
        lastEventMs = 0L
        lastForeground = null
        store.heartbeat(Instant.now(), running = true)
    }

    /** [pending] disentuh loop, receiver SHUTDOWN (main thread), dan onDestroy → selalu lewat lock. */
    private fun addPending(day: String, appId: String, index: Int, amount: Int) = synchronized(pending) {
        pending.getOrPut(day to appId) { IntArray(3) }[index] += amount
    }

    private suspend fun flush() {
        val rows = synchronized(pending) {
            if (pending.isEmpty()) return
            pending.toMap().also { pending.clear() }
        }
        val dao = UsageDatabase.get(this).usage()
        val now = System.currentTimeMillis()
        for ((key, values) in rows) {
            dao.add(key.first, key.second, values[0].toLong(), values[1], values[2], now)
        }
    }

    private fun productiveDay(config: GuardConfig, now: Instant): String =
        DecisionEngine.sinceDayStart(now, config.timezone, config.dayStartTime).first

    companion object {
        const val TAG = "LazyGuard"
        const val REASON_TEST = "test"
        private const val FAST_TICK_MS = 1000L
        private const val SLOW_TICK_MS = 3000L
        private const val FLUSH_SECONDS = 15L
        private const val GAP_SECONDS = 60L
        private const val PERMISSION_CHECK_SECONDS = 30L
        private const val INITIAL_LOOKBACK_MS = 60 * 60 * 1000L
        private const val WARN_NOTIFICATION_ID = 4202

        @Volatile var running = false
            private set

        /** Hanya dipanggil saat aplikasi di depan / dari BOOT_COMPLETED (Temuan Android #2). */
        fun start(context: Context) {
            ContextCompat.startForegroundService(context, Intent(context, GuardService::class.java))
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, GuardService::class.java))
        }
    }
}
