package com.oktapratama.lazybreaker.wakeup

/**
 * Pengaman tantangan kamera (08 §6), murni:
 * - [StallWatch]: tidak ada kemajuan 90 detik di satu langkah → tombol "Ganti tantangan".
 * - [DarkWatch]: rata-rata kecerahan (luma) rendah → layar/senter dinyalakan; setelah 60 detik
 *   tetap gelap, cadangan matematika tersedia.
 */
class StallWatch(private val timeoutMs: Long = 90_000) {
    private var lastKey: Any? = null
    private var lastChange = -1L

    fun mark(progressKey: Any, nowMs: Long) {
        if (lastChange < 0 || progressKey != lastKey) {
            lastKey = progressKey
            lastChange = nowMs
        }
    }

    fun stalled(nowMs: Long): Boolean = lastChange >= 0 && nowMs - lastChange >= timeoutMs
}

class DarkWatch(
    private val threshold: Double = 40.0,
    private val confirmMs: Long = 2_000,
    private val fallbackMs: Long = 60_000,
) {
    private var darkSince: Long? = null

    /** true bila gelap sudah terkonfirmasi (nyalakan layar putih / senter). */
    var dark = false
        private set

    fun update(luma: Double, nowMs: Long) {
        if (luma < threshold) {
            val since = darkSince ?: nowMs.also { darkSince = it }
            dark = nowMs - since >= confirmMs
        } else {
            darkSince = null
            dark = false
        }
    }

    fun fallbackAvailable(nowMs: Long): Boolean = darkSince?.let { nowMs - it >= fallbackMs } == true

    companion object {
        /** Rata-rata bidang Y (luma 0–255) dengan sampel tiap [step] piksel; frame tidak disimpan. */
        fun meanLuma(y: ByteArray, width: Int, height: Int, rowStride: Int, step: Int = 8): Double {
            var sum = 0L
            var n = 0
            var row = 0
            while (row < height) {
                var col = 0
                val base = row * rowStride
                while (col < width) {
                    val i = base + col
                    if (i < y.size) {
                        sum += y[i].toInt() and 0xFF
                        n++
                    }
                    col += step
                }
                row += step
            }
            return if (n == 0) 0.0 else sum.toDouble() / n
        }
    }
}
