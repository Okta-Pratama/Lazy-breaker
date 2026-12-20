package com.oktapratama.lazybreaker.wakeup

import org.json.JSONObject
import kotlin.random.Random

/**
 * Tantangan cari benda (08 §5): satu target acak dari daftar pengguna harus terlihat dengan skor
 * ≥ `minScore` selama `holdFrames` frame berturut-turut (mencegah salah deteksi sekilas).
 * Label = nama kelas COCO dari EfficientDet-Lite0 (sama dengan `OBJECT_TARGETS` di form).
 */
class ObjectHunt(val target: String, private val holdFrames: Int, private val minScore: Float) {
    private var streak = 0
    var done = false
        private set

    val progress: Float get() = if (done) 1f else streak.toFloat() / holdFrames

    fun update(detections: List<Pair<String, Float>>): Boolean {
        if (done) return true
        streak = if (detections.any { (label, score) -> label == target && score >= minScore }) streak + 1 else 0
        if (streak >= holdFrames) done = true
        return done
    }

    companion object {
        val SUPPORTED = setOf("spoon", "fork", "knife", "cup", "bowl", "bottle", "toothbrush")

        fun fromParams(params: JSONObject, random: Random): ObjectHunt {
            val targets = params.optJSONArray("targets")?.strings()?.filter { it in SUPPORTED }.orEmpty()
                .ifEmpty { listOf("cup") }
            return ObjectHunt(
                target = targets[random.nextInt(targets.size)],
                holdFrames = params.optInt("holdFrames", 5).coerceIn(1, 30),
                minScore = params.optDouble("minScore", 0.5).toFloat().coerceIn(0.1f, 0.95f),
            )
        }
    }
}
