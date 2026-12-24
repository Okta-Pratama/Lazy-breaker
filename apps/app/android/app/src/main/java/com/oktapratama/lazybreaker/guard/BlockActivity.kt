package com.oktapratama.lazybreaker.guard

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.CountDownTimer
import android.view.View
import android.widget.Button
import android.widget.CheckBox
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.oktapratama.lazybreaker.MainActivity
import com.oktapratama.lazybreaker.R
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.Instant

/**
 * Layar blokir penuh (04 §4.4). Dibuka [GuardService] di atas aplikasi yang diblokir.
 *
 * - Tombol kembali (predictive back, Android 16+) → beranda HP, bukan kembali ke game.
 * - "Akses darurat" hanya muncul bila diizinkan (bukan strict/Lazy Lock, jatah masih ada), dengan
 *   jeda `waitSeconds` + kalimat komitmen sebelum bisa ditekan.
 */
class BlockActivity : AppCompatActivity() {
    data class Content(
        val appId: String,
        val appName: String,
        val reason: String,
        val emergencyAllowed: Boolean,
        val windowTitle: String?,
        val sessionName: String?,
        val productiveMinutes: Int,
        val requiredMinutes: Int,
        val unlockMinutes: Int,
        val waitSeconds: Int,
        val grantMinutes: Int,
        val maxPerDay: Int,
        val day: String,
    )

    private lateinit var content: Content
    private var countdown: CountDownTimer? = null
    private var autoClose: CountDownTimer? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_block)
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() = goHome()
            },
        )
        bind(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        bind(intent)
    }

    override fun onResume() {
        super.onResume()
        visibleApp = content.appId
    }

    override fun onPause() {
        super.onPause()
        if (visibleApp == content.appId) visibleApp = null
    }

    override fun onDestroy() {
        countdown?.cancel()
        autoClose?.cancel()
        super.onDestroy()
    }

    private fun bind(intent: Intent) {
        content = read(intent)
        visibleApp = content.appId
        countdown?.cancel()
        autoClose?.cancel()

        findViewById<TextView>(R.id.block_title).text = BlockTexts.title(this, content.reason, content.appName)
        findViewById<TextView>(R.id.block_message).text = BlockTexts.message(this, content)
        findViewById<View>(R.id.block_emergency_panel).visibility = View.GONE

        val primary = findViewById<Button>(R.id.block_primary)
        val route = primaryRoute(content)
        primary.visibility = if (route == null) View.GONE else View.VISIBLE
        primary.text = when (content.reason) {
            "session_focus" -> getString(R.string.block_cta_session)
            GuardService.REASON_TEST -> getString(R.string.block_cta_done)
            else -> getString(R.string.block_cta_focus, content.unlockMinutes)
        }
        primary.setOnClickListener {
            if (content.reason == GuardService.REASON_TEST) goHome() else openApp(route!!)
        }
        findViewById<Button>(R.id.block_home).setOnClickListener { goHome() }

        val emergency = findViewById<Button>(R.id.block_emergency)
        emergency.visibility = if (content.emergencyAllowed) View.VISIBLE else View.GONE
        emergency.setOnClickListener { showEmergencyPanel() }

        if (content.reason == GuardService.REASON_TEST) {
            autoClose = object : CountDownTimer(TEST_SECONDS * 1000L, 1000) {
                override fun onTick(left: Long) = Unit
                override fun onFinish() = goHome()
            }.start()
        }
    }

    private fun showEmergencyPanel() {
        findViewById<View>(R.id.block_emergency).visibility = View.GONE
        findViewById<View>(R.id.block_emergency_panel).visibility = View.VISIBLE
        val info = findViewById<TextView>(R.id.block_emergency_info)
        val commit = findViewById<CheckBox>(R.id.block_emergency_commit)
        val confirm = findViewById<Button>(R.id.block_emergency_confirm)
        commit.text = resources.getQuantityString(R.plurals.block_emergency_commit, content.grantMinutes, content.grantMinutes)
        commit.isChecked = false
        confirm.isEnabled = false
        var waited = content.waitSeconds <= 0
        fun refresh() {
            confirm.isEnabled = waited && commit.isChecked
        }
        commit.setOnCheckedChangeListener { _, _ -> refresh() }
        countdown = object : CountDownTimer(content.waitSeconds * 1000L, 1000) {
            override fun onTick(left: Long) {
                val seconds = ((left + 999) / 1000).toInt()
                info.text = resources.getQuantityString(R.plurals.block_emergency_wait, seconds, seconds)
            }

            override fun onFinish() {
                waited = true
                info.text = getString(R.string.block_emergency_ready)
                refresh()
            }
        }.start()
        confirm.setOnClickListener { grantEmergency() }
    }

    private fun grantEmergency() {
        lifecycleScope.launch {
            val store = GuardStore(this@BlockActivity)
            val granted = store.grantEmergency(content.day, Instant.now(), content.grantMinutes, content.maxPerDay)
            if (!granted) {
                Toast.makeText(this@BlockActivity, R.string.block_emergency_exhausted, Toast.LENGTH_LONG).show()
                return@launch
            }
            GuardEvents.record(
                this@BlockActivity,
                "emergency_unlock",
                content.appId,
                JSONObject().put("reason", content.reason).put("grantMinutes", content.grantMinutes),
            )
            visibleApp = null
            // Kembali ke aplikasi yang tadi diblokir.
            packageManager.getLaunchIntentForPackage(content.appId)?.let { startActivity(it) }
            finish()
        }
    }

    private fun openApp(route: String) {
        startActivity(
            Intent(this, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra(GuardPlugin.EXTRA_ROUTE, route),
        )
        finish()
    }

    private fun goHome() {
        startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        finish()
    }

    companion object {
        private const val TEST_SECONDS = 10

        /** Aplikasi yang sedang ditutupi layar blokir (dibaca GuardService supaya tidak membuka ulang). */
        @Volatile var visibleApp: String? = null

        fun primaryRoute(c: Content): String? = when (c.reason) {
            "schedule_strict" -> null
            "session_focus" -> "/focus?view=log"
            GuardService.REASON_TEST -> "done"
            else -> "/focus?start=${c.unlockMinutes}"
        }

        fun intent(context: Context, c: Content): Intent = Intent(context, BlockActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
            .putExtra("appId", c.appId)
            .putExtra("appName", c.appName)
            .putExtra("reason", c.reason)
            .putExtra("emergencyAllowed", c.emergencyAllowed)
            .putExtra("windowTitle", c.windowTitle)
            .putExtra("sessionName", c.sessionName)
            .putExtra("productiveMinutes", c.productiveMinutes)
            .putExtra("requiredMinutes", c.requiredMinutes)
            .putExtra("unlockMinutes", c.unlockMinutes)
            .putExtra("waitSeconds", c.waitSeconds)
            .putExtra("grantMinutes", c.grantMinutes)
            .putExtra("maxPerDay", c.maxPerDay)
            .putExtra("day", c.day)

        private fun read(i: Intent) = Content(
            appId = i.getStringExtra("appId") ?: "",
            appName = i.getStringExtra("appName") ?: "",
            reason = i.getStringExtra("reason") ?: "quota_exhausted",
            emergencyAllowed = i.getBooleanExtra("emergencyAllowed", false),
            windowTitle = i.getStringExtra("windowTitle"),
            sessionName = i.getStringExtra("sessionName"),
            productiveMinutes = i.getIntExtra("productiveMinutes", 0),
            requiredMinutes = i.getIntExtra("requiredMinutes", 0),
            unlockMinutes = i.getIntExtra("unlockMinutes", 25),
            waitSeconds = i.getIntExtra("waitSeconds", 30),
            grantMinutes = i.getIntExtra("grantMinutes", 5),
            maxPerDay = i.getIntExtra("maxPerDay", 2),
            day = i.getStringExtra("day") ?: "",
        )
    }
}
