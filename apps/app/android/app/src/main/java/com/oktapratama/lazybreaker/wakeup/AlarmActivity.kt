package com.oktapratama.lazybreaker.wakeup

import android.content.Intent
import android.graphics.Color
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ProgressBar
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
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import kotlin.random.Random

/**
 * Layar alarm di atas layar kunci (08 §4–§6). Bunyi baru berhenti setelah semua langkah tantangan
 * selesai; tombol kembali tidak menutupnya. Analogi web: halaman "verifikasi" yang tidak bisa
 * dilewati, dengan matematika sebagai jalur cadangan yang selalu tersedia.
 */
class AlarmActivity : AppCompatActivity() {
    private lateinit var steps: MutableList<ChallengeStep>
    private var index = 0
    private val results = mutableListOf<ChallengeResult>()
    private var stepStartedAt = 0L
    private var attempts = 0
    private var questions: List<MathQuestion> = emptyList()
    private var questionIndex = 0
    private var started = false
    private var runner: CameraChallengeRunner? = null
    private val random = Random.Default

    private val clock by lazy { findViewById<TextView>(R.id.alarm_clock) }
    private val prompt by lazy { findViewById<TextView>(R.id.challenge_prompt) }
    private val feedback by lazy { findViewById<TextView>(R.id.challenge_feedback) }
    private val input by lazy { findViewById<EditText>(R.id.challenge_input) }
    private val submit by lazy { findViewById<Button>(R.id.challenge_submit) }
    private val switchButton by lazy { findViewById<Button>(R.id.challenge_switch) }
    private val snoozeButton by lazy { findViewById<Button>(R.id.challenge_snooze) }
    private val cameraBox by lazy { findViewById<FrameLayout>(R.id.challenge_camera) }
    private val progressBar by lazy { findViewById<ProgressBar>(R.id.challenge_bar) }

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
        clock.text = DateTimeFormatter.ofPattern("HH:mm").withZone(ZoneId.systemDefault()).format(Instant.now())
        findViewById<TextView>(R.id.alarm_label).text = ring.alarm.label
        if (ring.alarm.buttonOnly) return showStopButton()
        steps = ChallengePlan.build(
            ring.alarm,
            ChallengePlan.Context(
                cameraGranted = WakePermissions.camera(this),
                batteryPercent = getSystemService(BatteryManager::class.java).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY),
                sickMode = ring.sickMode,
            ),
            random,
        ).toMutableList()
        steps.firstOrNull { it.fallbackFrom != null && it.fallbackFrom != "none" }?.let { showNotice(ring.sickMode) }
        findViewById<Button>(R.id.alarm_start).setOnClickListener { begin() }
        submit.setOnClickListener { submitMath() }
        switchButton.setOnClickListener { switchToMath() }
        HoldToConfirm.attach(findViewById(R.id.alarm_emergency), findViewById(R.id.alarm_emergency_bar), ::stopForEmergency)
        snoozeButton.setOnClickListener {
            RingService.snooze(this)
            finish()
        }

        closeWhenStopped()
    }

    /** Alarm rapat (About #180): tidak perlu membuktikan sudah bangun, cukup satu tombol. */
    private fun showStopButton() {
        findViewById<View>(R.id.alarm_emergency).visibility = View.GONE
        findViewById<Button>(R.id.alarm_start).setOnClickListener {
            RingService.dismiss(this, RingService.DISMISS_BUTTON, emptyList())
            finish()
        }
        started = true
        closeWhenStopped()
    }

    /** Waktu habis / dimatikan dari tempat lain → tutup layar ini. */
    private fun closeWhenStopped() {
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.STARTED) {
                WakeEvents.ringing.collect { ringing -> if (!ringing && started) finish() }
            }
        }
    }

    override fun onDestroy() {
        runner?.stop()
        super.onDestroy()
    }

    /**
     * Darurat (About #167): di rumah sakit atau tempat tenang, alarm harus bisa diam tanpa
     * tantangan. Tidak dihitung bangun; sesudahnya aplikasi menawarkan membungkam alarm lain.
     */
    private fun stopForEmergency() {
        runner?.stop()
        runner = null
        RingService.dismiss(this, RingService.DISMISS_EMERGENCY, emptyList())
        startActivity(
            Intent(this, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra(GuardPlugin.EXTRA_ROUTE, "/guard?mute=1"),
        )
        finish()
    }

    private fun showNotice(sick: Boolean) {
        val notice = findViewById<TextView>(R.id.alarm_notice)
        notice.text = getString(if (sick) R.string.wake_notice_sick else R.string.wake_notice_fallback)
        notice.visibility = View.VISIBLE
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
        feedback.text = ""
        switchButton.visibility = View.GONE
        progressBar.progress = 0
        if (step.type == "math") showMath(step) else showCamera(step)
    }

    private fun showMath(step: ChallengeStep) {
        cameraBox.visibility = View.GONE
        progressBar.visibility = View.GONE
        input.visibility = View.VISIBLE
        submit.visibility = View.VISIBLE
        questions = MathChallenge.generate(step.params.optString("difficulty", "medium"), step.params.optInt("questions", 3), random)
        questionIndex = 0
        findViewById<TextView>(R.id.challenge_title).text = getString(R.string.wake_math_title)
        showQuestion()
    }

    private fun showCamera(step: ChallengeStep) {
        input.visibility = View.GONE
        submit.visibility = View.GONE
        cameraBox.visibility = View.VISIBLE
        progressBar.visibility = View.VISIBLE
        prompt.textSize = 20f
        prompt.text = ""
        findViewById<TextView>(R.id.challenge_title).text = getString(R.string.wake_face_title)
        runner = CameraChallengeRunner(this, cameraBox, step, object : CameraChallengeRunner.Listener {
            override fun onPrompt(text: String, progress: Float) {
                prompt.text = text
                progressBar.progress = (progress * 100).toInt()
            }

            override fun onPassed() {
                runner = null
                setDark(false)
                offerSnooze()
                completeStep()
            }

            override fun onCameraFailed() {
                runner = null
                setDark(false)
                replaceWithMath(step.type)
            }

            override fun onDark(dark: Boolean) = setDark(dark)

            override fun onFallbackAvailable() {
                switchButton.visibility = View.VISIBLE
            }
        }).also { it.start() }
    }

    /**
     * Ruangan gelap: layar jadi putih dan seterang mungkin agar wajah terlihat oleh kamera depan
     * (08 §6).
     */
    private fun setDark(on: Boolean) {
        window.attributes = window.attributes.apply {
            screenBrightness = if (on) 1f else WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
        }
        window.decorView.setBackgroundColor(if (on) Color.WHITE else getColor(R.color.guard_bg))
    }

    /** Snooze hanya setelah lulus tantangan wajah dan bila alarm mengizinkannya (08 §6). */
    private fun offerSnooze() {
        val ring = RingService.current ?: return
        if (ring.snoozeCount >= ring.alarm.snoozeMax) return
        snoozeButton.text = getString(R.string.wake_snooze, ring.alarm.snoozeMinutes)
        snoozeButton.visibility = View.VISIBLE
    }

    private fun switchToMath() {
        val step = steps[index]
        runner?.stop()
        runner = null
        setDark(false)
        replaceWithMath(step.type)
    }

    /** Langkah kamera yang gagal/macet diganti matematika; dicatat sebagai `fallback`. */
    private fun replaceWithMath(from: String) {
        results += ChallengeResult(from, passed = false, seconds = elapsed(), attempts = attempts)
        steps[index] = ChallengeStep("math", JSONMath.default(), fallbackFrom = from)
        showNotice(false)
        showStep()
    }

    private fun showQuestion() {
        prompt.textSize = 36f
        prompt.text = getString(R.string.wake_math_question, questionIndex + 1, questions.size, questions[questionIndex].text)
        input.setText("")
    }

    private fun submitMath() {
        attempts += 1
        if (!MathChallenge.check(questions[questionIndex], input.text.toString())) {
            feedback.text = getString(R.string.wake_math_wrong)
            input.setText("")
            return
        }
        feedback.text = ""
        questionIndex += 1
        if (questionIndex < questions.size) return showQuestion()
        completeStep()
    }

    private fun elapsed() = (SystemClock.elapsedRealtime() - stepStartedAt) / 1000.0

    private fun completeStep() {
        results += ChallengeResult(steps[index].type, passed = true, seconds = elapsed(), attempts = maxOf(1, attempts))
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

private object JSONMath {
    fun default() = org.json.JSONObject().put("type", "math").put("questions", 3).put("difficulty", "medium")
}
