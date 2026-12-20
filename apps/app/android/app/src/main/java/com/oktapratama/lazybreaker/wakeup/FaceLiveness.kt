package com.oktapratama.lazybreaker.wakeup

import kotlin.math.abs

/** Hasil deteksi wajah satu frame (dari ML Kit). Probabilitas mata `null` = tidak terbaca. */
data class FaceFrame(
    val timeMs: Long,
    val faceFound: Boolean,
    val leftEyeOpen: Float?,
    val rightEyeOpen: Float?,
    /** Sudut toleh kiri-kanan (derajat). */
    val yaw: Float,
)

/**
 * Tantangan wajah (08 §5): wajah dengan mata terbuka selama `holdSeconds`, lalu **bukti hidup**
 * (kedip atau menoleh) agar foto di layar HP lain tidak bisa dipakai. Mesin keadaan murni.
 */
class FaceLiveness(private val holdSeconds: Int, private val requireEyesOpen: Boolean) {
    enum class Phase { LOOK, HOLD, LIVENESS, DONE }

    var phase = Phase.LOOK
        private set
    private var holdStart = 0L
    private var baselineYaw = 0f
    private var sawClosed = false

    /** 0..1 untuk bilah kemajuan. */
    var progress = 0f
        private set

    fun update(f: FaceFrame): Phase {
        when (phase) {
            Phase.LOOK, Phase.HOLD -> {
                if (!f.faceFound || !eyesOpen(f)) {
                    phase = Phase.LOOK
                    progress = 0f
                } else {
                    if (phase == Phase.LOOK) {
                        phase = Phase.HOLD
                        holdStart = f.timeMs
                    }
                    val held = (f.timeMs - holdStart) / 1000f
                    progress = (held / holdSeconds).coerceIn(0f, 1f) * 0.7f
                    if (held >= holdSeconds) {
                        phase = Phase.LIVENESS
                        baselineYaw = f.yaw
                        sawClosed = false
                    }
                }
            }
            Phase.LIVENESS -> if (f.faceFound) {
                if (closed(f)) sawClosed = true
                val blinked = sawClosed && open(f)
                val turned = abs(f.yaw - baselineYaw) >= TURN_DEGREES
                if (blinked || turned) {
                    phase = Phase.DONE
                    progress = 1f
                }
            }
            Phase.DONE -> Unit
        }
        return phase
    }

    private fun eyesOpen(f: FaceFrame) = !requireEyesOpen || open(f)

    private fun open(f: FaceFrame) = (f.leftEyeOpen ?: 0f) >= OPEN && (f.rightEyeOpen ?: 0f) >= OPEN

    private fun closed(f: FaceFrame) =
        f.leftEyeOpen != null && f.rightEyeOpen != null && f.leftEyeOpen < CLOSED && f.rightEyeOpen < CLOSED

    private companion object {
        const val OPEN = 0.6f
        const val CLOSED = 0.3f
        const val TURN_DEGREES = 20f
    }
}
