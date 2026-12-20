package com.oktapratama.lazybreaker.wakeup

import android.content.Intent
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import com.oktapratama.lazybreaker.MainActivity
import com.oktapratama.lazybreaker.R
import com.oktapratama.lazybreaker.guard.GuardPlugin
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.format.DateTimeFormatter
import kotlin.random.Random

/**
 * Layar alarm di atas layar kunci (08 §4–§6). Bunyi baru berhenti setelah semua langkah tantangan
 * selesai; tombol kembali tidak menutupnya. Analogi web: halaman "verifikasi" yang tidak bisa
 * dilewati, dengan matematika sebagai jalur cadangan yang selalu tersedia.
 */
class AlarmActivity : AppCompatActivity() {
    private lateinit var steps: List<ChallengeStep>
    private var index = 0
    private val results = mutableListOf<ChallengeResult>()
    private var stepStartedAt = 0L
    private var attempts = 0
    private var questions: List<MathQuestion> = emptyList()
    private var questionIndex = 0
    private var started = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            // Android 8.0 (minSdk 26) belum punya API di atas.
            @Suppress("DEPRECATION")
            window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        setContentView(R.layout.activity_alarm)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = Unit
        })
        val ring = RingService.current ?: return finish()
        findViewById<TextView>(R.id.alarm_clock).text =
            DateTimeFormatter.ofPattern("HH:mm").withZone(java.time.ZoneId.systemDefault()).format(Instant.now())
        findViewById<TextView>(R.id.alarm_label).text = ring.alarm.label
        steps = ChallengePlan.build(
            ring.alarm,
            ChallengePlan.Context(
                cameraGranted = WakePermissions.camera(this),
                batteryPercent = getSystemService(BatteryManager::class.java).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY),
                sickMode = ring.sickMode,
                supportedCamera = CameraChallenges.SUPPORTED,
            ),
            Random.Default,
        )
        steps.firstOrNull { it.fallbackFrom != null }?.let { showNotice(it.fallbackFrom, ring.sickMode) }
        findViewById<Button>(R.id.alarm_start).setOnClickListener { begin() }
        findViewById<Button>(R.id.challenge_submit).setOnClickListener { submitMath() }

        // Waktu habis / dimatikan dari tempat lain → tutup layar ini.
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.STARTED) {
                WakeEvents.ringing.collect { ringing -> if (!ringing && started) finish() }
            }
        }
    }

    private fun showNotice(from: String?, sick: Boolean) {
        val notice = findViewById<TextView>(R.id.alarm_notice)
        notice.text = getString(if (sick) R.string.wake_notice_sick else R.string.wake_notice_fallback)
        notice.visibility = if (from == "none") View.GONE else View.VISIBLE
    }

    private fun begin() {
        started = true
        findViewById<View>(R.id.alarm_start).visibility = View.GONE
        findViewById<View>(R.id.challenge_box).visibility = View.VISIBLE
        showStep()
    }

    private fun showStep() {
        val step = steps[index]
        stepStartedAt = SystemClock.elapsedRealtime()
        attempts = 0
        findViewById<TextView>(R.id.challenge_progress).text = getString(R.string.wake_step_progress, index + 1, steps.size)
        findViewById<TextView>(R.id.challenge_feedback).text = ""
        // Langkah 6 menambah tantangan kamera; sampai saat itu ChallengePlan selalu memberi matematika.
        questions = MathChallenge.generate(
            step.params.optString("difficulty", "medium"),
            step.params.optInt("questions", 3),
            Random.Default,
        )
        questionIndex = 0
        findViewById<TextView>(R.id.challenge_title).text = getString(R.string.wake_math_title)
        showQuestion()
    }

    private fun showQuestion() {
        findViewById<TextView>(R.id.challenge_prompt).text =
            getString(R.string.wake_math_question, questionIndex + 1, questions.size, questions[questionIndex].text)
        findViewById<EditText>(R.id.challenge_input).setText("")
    }

    private fun submitMath() {
        val input = findViewById<EditText>(R.id.challenge_input)
        attempts += 1
        if (!MathChallenge.check(questions[questionIndex], input.text.toString())) {
            findViewById<TextView>(R.id.challenge_feedback).text = getString(R.string.wake_math_wrong)
            input.setText("")
            return
        }
        findViewById<TextView>(R.id.challenge_feedback).text = ""
        questionIndex += 1
        if (questionIndex < questions.size) return showQuestion()
        completeStep()
    }

    private fun completeStep() {
        val seconds = (SystemClock.elapsedRealtime() - stepStartedAt) / 1000.0
        results += ChallengeResult(steps[index].type, passed = true, seconds = seconds, attempts = attempts)
        index += 1
        if (index < steps.size) return showStep()
        val fallback = steps.any { it.fallbackFrom != null && it.fallbackFrom != "none" }
        RingService.dismiss(this, if (fallback) RingService.DISMISS_FALLBACK else RingService.DISMISS_CHALLENGE, results)
        // Layar pagi (08 §7) dibuka di aplikasi.
        startActivity(
            Intent(this, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra(GuardPlugin.EXTRA_ROUTE, "/wakeup/morning"),
        )
        finish()
    }
}
