package com.oktapratama.lazybreaker.wakeup

import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin

/**
 * Lima suara alarm "keras" bawaan (08 §2) dibuat dari rumus, bukan file rekaman, supaya bebas hak
 * cipta dan tidak menambah ukuran APK. Hasilnya satu putaran PCM 16-bit mono yang diulang
 * AudioTrack. Murni (tanpa Android) agar bisa dites.
 */
object ToneSynth {
    const val SAMPLE_RATE = 44_100
    private const val AMPLITUDE = 0.9 * Short.MAX_VALUE

    /** Musik tantangan dance (bukan pilihan suara alarm). */
    const val DANCE = "builtin:dance"

    val SOUNDS = listOf("builtin:loud_1", "builtin:loud_2", "builtin:loud_3", "builtin:loud_4", "builtin:loud_5")

    /** Osilator dengan fase terakumulasi: frekuensi boleh berubah tiap sampel tanpa bunyi "klik". */
    private class Osc {
        private var phase = 0.0

        fun next(freq: Double): Double {
            val v = sin(phase)
            phase = (phase + 2 * PI * freq / SAMPLE_RATE) % (2 * PI)
            return v
        }
    }

    fun loop(sound: String): ShortArray = when (sound) {
        "builtin:loud_2" -> bell()
        "builtin:loud_3" -> horn()
        "builtin:loud_4" -> digital()
        "builtin:loud_5" -> rising()
        DANCE -> dance()
        else -> siren()
    }

    /** Sirene: naik-turun 600–1200 Hz dalam 1 detik. */
    private fun siren(): ShortArray {
        val o = Osc()
        return render(1.0) { t -> o.next(900 - 300 * kotlin.math.cos(2 * PI * t)) }
    }

    /** Bel cepat: ketukan 880 Hz (+ harmonik) 120 ms yang meluruh, jeda 80 ms. */
    private fun bell(): ShortArray {
        val a = Osc()
        val b = Osc()
        return render(0.2) { t ->
            val x = a.next(880.0) * exp(-t * 18) + 0.4 * b.next(1760.0) * exp(-t * 25)
            if (t > 0.12) 0.0 else x
        }
    }

    /** Klakson: akor kotak 220 + 277 Hz selama 400 ms, jeda 200 ms. */
    private fun horn(): ShortArray {
        val a = Osc()
        val b = Osc()
        return render(0.6) { t ->
            val x = 0.45 * (square(a.next(220.0)) + square(b.next(277.18)))
            if (t > 0.4) 0.0 else x
        }
    }

    /** Alarm digital: 4 bip 2000 Hz 80 ms, lalu jeda. */
    private fun digital(): ShortArray {
        val o = Osc()
        return render(1.0) { t ->
            val x = 0.7 * square(o.next(2000.0))
            if (t < 0.6 && (t % 0.15) < 0.08) x else 0.0
        }
    }

    /** Nada naik: 400 → 1600 Hz dalam 3 detik. */
    private fun rising(): ShortArray {
        val o = Osc()
        return render(3.0) { t -> o.next(400 + 400 * t) }
    }

    /** Ketukan dance 120 BPM, 2 detik: kick tiap ketukan, hi-hat di sela, bass sederhana. */
    private fun dance(): ShortArray {
        val kick = Osc()
        val bass = Osc()
        val random = kotlin.random.Random(8)
        val notes = doubleArrayOf(110.0, 110.0, 146.83, 130.81)
        return render(2.0) { t ->
            val beat = t % 0.5
            val k = if (beat < 0.12) kick.next(60 + 90 * exp(-beat * 40)) * exp(-beat * 20) else 0.0
            val off = (t + 0.25) % 0.5
            val hat = if (off < 0.03) (random.nextDouble() * 2 - 1) * 0.3 * exp(-off * 120) else 0.0
            val b = 0.35 * square(bass.next(notes[(t / 0.5).toInt() % notes.size]))
            0.8 * k + hat + b
        }
    }

    /** Gelombang kotak yang dihaluskan (lebih tajam terdengar daripada sinus). */
    private fun square(x: Double) = (x * 4).coerceIn(-1.0, 1.0)

    private inline fun render(seconds: Double, wave: (Double) -> Double): ShortArray {
        val n = (seconds * SAMPLE_RATE).toInt()
        val fade = SAMPLE_RATE * 0.005
        return ShortArray(n) { i ->
            val v = wave(i.toDouble() / SAMPLE_RATE).coerceIn(-1.0, 1.0)
            // Fade 5 ms di kedua ujung putaran mencegah klik saat diulang.
            val edge = minOf(1.0, minOf(i, n - 1 - i) / fade)
            (v * AMPLITUDE * edge).toInt().toShort()
        }
    }
}
