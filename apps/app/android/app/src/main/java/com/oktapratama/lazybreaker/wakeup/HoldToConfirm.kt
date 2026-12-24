package com.oktapratama.lazybreaker.wakeup

import android.annotation.SuppressLint
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.widget.ProgressBar

/**
 * Tombol "tahan 3 detik": cukup sulit untuk ditekan setengah tidur, cukup mudah saat darurat.
 * Pembaca layar mengirim klik biasa (tidak lewat sentuhan), dan itu langsung diterima.
 */
object HoldToConfirm {
    const val HOLD_MS = 3_000L
    private const val FRAME_MS = 30L

    /** Kemajuan 0..100 setelah ditahan [heldMs]. */
    fun progress(heldMs: Long): Int = (heldMs * 100 / HOLD_MS).toInt().coerceIn(0, 100)

    // performClick sengaja tidak dipanggil dari sentuhan: ketukan singkat tidak boleh menghentikan alarm.
    @SuppressLint("ClickableViewAccessibility")
    fun attach(button: View, bar: ProgressBar, onConfirm: () -> Unit) {
        var startedAt = 0L
        var done = false
        fun confirm() {
            if (done) return
            done = true
            onConfirm()
        }
        val frame = object : Runnable {
            override fun run() {
                bar.progress = progress(SystemClock.elapsedRealtime() - startedAt)
                if (bar.progress >= 100) confirm() else button.postDelayed(this, FRAME_MS)
            }
        }
        button.setOnClickListener { confirm() }
        button.setOnTouchListener { view, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    // Layar bisa digulir; tanpa ini jari yang bergeser sedikit membatalkan tahanan.
                    view.parent.requestDisallowInterceptTouchEvent(true)
                    view.isPressed = true
                    startedAt = SystemClock.elapsedRealtime()
                    bar.visibility = View.VISIBLE
                    view.post(frame)
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    view.isPressed = false
                    view.removeCallbacks(frame)
                    bar.progress = 0
                    bar.visibility = View.INVISIBLE
                }
            }
            true
        }
    }
}
