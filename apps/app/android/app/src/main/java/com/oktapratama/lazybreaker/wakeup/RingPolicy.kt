package com.oktapratama.lazybreaker.wakeup

import kotlin.math.ceil

/**
 * Keputusan saat alarm berbunyi (08 §4), dipisah dari AudioManager agar bisa dites JUnit.
 * - Volume alarm dipaksa ke persen alarm (default 100%); bila pengguna menurunkannya, dikembalikan.
 * - Headset tersambung: dibatasi `headphoneVolumeCapPercent` (default 40%) demi telinga.
 * - Naik bertahap selama `rampSeconds` (mulai 20%).
 * - Sedang menelepon: bunyi dijeda, bukan dimatikan.
 */
object RingPolicy {
    private const val RAMP_START = 0.2

    data class Input(
        val maxIndex: Int,
        val volumePercent: Int,
        val headset: Boolean,
        val headphoneCapPercent: Int,
        val elapsedSeconds: Double,
        val rampSeconds: Int,
        val inCall: Boolean,
    )

    data class Output(val volumeIndex: Int, val playing: Boolean)

    fun decide(i: Input): Output {
        val percent = if (i.headset) minOf(i.volumePercent, i.headphoneCapPercent) else i.volumePercent
        val ramp = if (i.rampSeconds <= 0) 1.0 else (RAMP_START + (1 - RAMP_START) * (i.elapsedSeconds / i.rampSeconds)).coerceIn(RAMP_START, 1.0)
        val index = ceil(i.maxIndex * percent / 100.0 * ramp).toInt().coerceIn(1, i.maxIndex)
        return Output(volumeIndex = index, playing = !i.inCall)
    }

    /** Waktu habis (08 §6): bunyi berhenti sendiri setelah `maxRingMinutes`, tanpa bonus. */
    fun timedOut(elapsedSeconds: Double, maxRingMinutes: Int): Boolean = elapsedSeconds >= maxRingMinutes * 60.0
}
