package com.oktapratama.lazybreaker.wakeup

import org.json.JSONObject
import kotlin.random.Random

/** Satu langkah di layar alarm. `fallbackFrom` terisi bila tantangan kamera diganti matematika. */
data class ChallengeStep(val type: String, val params: JSONObject, val fallbackFrom: String? = null)

/**
 * Menyusun tantangan untuk satu alarm (08 §5–§6):
 * - `sequence` = semua berurutan, `random_one` = satu acak.
 * - Tantangan kamera (wajah) diganti matematika bila izin kamera tidak ada, baterai < 5%, atau
 *   Mode Sakit aktif.
 * - Jenis yang tidak dikenal (pose, dance, cari benda dihapus 2026-12-21, About #132) juga
 *   diganti matematika, agar konfigurasi lama tidak pernah membuat alarm tak bisa dimatikan.
 */
object ChallengePlan {
    private val KNOWN_TYPES = setOf("face", "math")
    private val CAMERA_TYPES = setOf("face")
    private val MATH_FALLBACK: JSONObject get() = JSONObject().put("type", "math").put("questions", 3).put("difficulty", "medium")

    data class Context(
        val cameraGranted: Boolean,
        val batteryPercent: Int,
        val sickMode: Boolean,
    )

    fun build(alarm: WakeAlarm, ctx: Context, random: Random): List<ChallengeStep> {
        val picked = if (alarm.challengeMode == "random_one" && alarm.challenges.size > 1) {
            listOf(alarm.challenges[random.nextInt(alarm.challenges.size)])
        } else {
            alarm.challenges
        }
        val cameraOk = ctx.cameraGranted && ctx.batteryPercent >= 5 && !ctx.sickMode
        val steps = picked.map { c ->
            val type = c.optString("type")
            if (type !in KNOWN_TYPES || (type in CAMERA_TYPES && !cameraOk)) {
                ChallengeStep("math", MATH_FALLBACK, fallbackFrom = type)
            } else {
                ChallengeStep(type, c)
            }
        }
        // Beberapa kamera diganti matematika: cukup satu set soal, tidak perlu diulang-ulang.
        val firstMath = steps.indexOfFirst { it.fallbackFrom != null }
        return steps.filterIndexed { i, s -> s.fallbackFrom == null || i == firstMath }
            .ifEmpty { listOf(ChallengeStep("math", MATH_FALLBACK, fallbackFrom = "none")) }
    }
}
