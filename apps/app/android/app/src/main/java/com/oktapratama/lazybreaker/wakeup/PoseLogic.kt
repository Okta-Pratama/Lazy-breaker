package com.oktapratama.lazybreaker.wakeup

import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.hypot
import kotlin.random.Random

/** Titik tubuh (koordinat gambar, y ke bawah) + keyakinan berada di dalam frame. */
data class BodyPoint(val x: Float, val y: Float, val likelihood: Float)

enum class Joint { NOSE, L_SHOULDER, R_SHOULDER, L_ELBOW, R_ELBOW, L_WRIST, R_WRIST, L_HIP, R_HIP, L_KNEE, R_KNEE, L_ANKLE, R_ANKLE }

/**
 * Bentuk tubuh dari titik ML Kit Pose. Murni & dites JUnit. Ukuran dinormalkan dengan lebar bahu
 * supaya jarak HP ke badan tidak berpengaruh. Kiri/kanan = kiri/kanan tubuh pengguna.
 */
class Body(private val points: Map<Joint, BodyPoint>) {
    fun visible(vararg joints: Joint): Boolean = joints.all { (points[it]?.likelihood ?: 0f) >= MIN_LIKELIHOOD }

    private fun p(j: Joint) = points.getValue(j)

    private val shoulderWidth get() = maxOf(1f, abs(p(Joint.L_SHOULDER).x - p(Joint.R_SHOULDER).x))
    private val shoulderY get() = (p(Joint.L_SHOULDER).y + p(Joint.R_SHOULDER).y) / 2

    fun armsUp() = visible(Joint.NOSE, Joint.L_WRIST, Joint.R_WRIST) &&
        p(Joint.L_WRIST).y < p(Joint.NOSE).y && p(Joint.R_WRIST).y < p(Joint.NOSE).y

    fun armsDown() = visible(Joint.L_SHOULDER, Joint.R_SHOULDER, Joint.L_WRIST, Joint.R_WRIST) &&
        p(Joint.L_WRIST).y > shoulderY && p(Joint.R_WRIST).y > shoulderY

    fun leftHandUp() = visible(Joint.NOSE, Joint.L_SHOULDER, Joint.R_SHOULDER, Joint.L_WRIST, Joint.R_WRIST) &&
        p(Joint.L_WRIST).y < p(Joint.NOSE).y && p(Joint.R_WRIST).y > shoulderY

    fun rightHandUp() = visible(Joint.NOSE, Joint.L_SHOULDER, Joint.R_SHOULDER, Joint.L_WRIST, Joint.R_WRIST) &&
        p(Joint.R_WRIST).y < p(Joint.NOSE).y && p(Joint.L_WRIST).y > shoulderY

    /** Kedua tangan lurus ke samping setinggi bahu. */
    fun tPose(): Boolean {
        if (!visible(Joint.L_SHOULDER, Joint.R_SHOULDER, Joint.L_WRIST, Joint.R_WRIST)) return false
        val level = shoulderWidth * 0.5f
        val span = abs(p(Joint.L_WRIST).x - p(Joint.R_WRIST).x)
        return abs(p(Joint.L_WRIST).y - shoulderY) < level && abs(p(Joint.R_WRIST).y - shoulderY) < level &&
            span > shoulderWidth * 2.2f
    }

    /** Sudut lutut terkecil (pinggul–lutut–pergelangan kaki), derajat; null bila kaki tak terlihat. */
    fun kneeAngle(): Float? {
        val left = angleOrNull(Joint.L_HIP, Joint.L_KNEE, Joint.L_ANKLE)
        val right = angleOrNull(Joint.R_HIP, Joint.R_KNEE, Joint.R_ANKLE)
        return listOfNotNull(left, right).minOrNull()
    }

    fun feetApartRatio(): Float? =
        if (!visible(Joint.L_ANKLE, Joint.R_ANKLE, Joint.L_SHOULDER, Joint.R_SHOULDER)) null
        else abs(p(Joint.L_ANKLE).x - p(Joint.R_ANKLE).x) / shoulderWidth

    private fun angleOrNull(a: Joint, b: Joint, c: Joint): Float? {
        if (!visible(a, b, c)) return null
        val (pa, pb, pc) = Triple(p(a), p(b), p(c))
        val v1x = pa.x - pb.x
        val v1y = pa.y - pb.y
        val v2x = pc.x - pb.x
        val v2y = pc.y - pb.y
        val denom = hypot(v1x, v1y) * hypot(v2x, v2y)
        if (denom == 0f) return null
        val cos = ((v1x * v2x + v1y * v2y) / denom).coerceIn(-1f, 1f)
        return Math.toDegrees(acos(cos).toDouble()).toFloat()
    }

    private companion object {
        const val MIN_LIKELIHOOD = 0.5f
    }
}

/**
 * Penghitung gerakan pose (08 §5). Satu repetisi = posisi "atas" lalu kembali ke "bawah".
 * `t_pose` = tahan 3 detik.
 */
class PoseCounter(val move: String, val reps: Int) {
    var count = 0
        private set
    private var up = false
    private var holdStart: Long? = null
    val done get() = count >= reps
    val progress get() = (count.toFloat() / reps).coerceIn(0f, 1f)

    fun update(body: Body, timeMs: Long): Boolean {
        if (done) return true
        when (move) {
            "t_pose" -> {
                if (body.tPose()) {
                    val start = holdStart ?: timeMs.also { holdStart = it }
                    if (timeMs - start >= T_POSE_HOLD_MS) count = reps
                } else {
                    holdStart = null
                }
            }
            "squat" -> body.kneeAngle()?.let { angle ->
                if (!up && angle < SQUAT_DOWN) up = true
                else if (up && angle > SQUAT_UP) { up = false; count++ }
            }
            "jumping_jack" -> {
                val feet = body.feetApartRatio() ?: return false
                if (!up && body.armsUp() && feet > 1.5f) up = true
                else if (up && body.armsDown() && feet < 1.2f) { up = false; count++ }
            }
            else -> { // arms_up
                if (!up && body.armsUp()) up = true
                else if (up && body.armsDown()) { up = false; count++ }
            }
        }
        return done
    }

    private companion object {
        const val T_POSE_HOLD_MS = 3_000L
        const val SQUAT_DOWN = 110f
        const val SQUAT_UP = 160f
    }
}

/** Dance (08 §5): tiru `steps` pose acak berurutan, masing-masing ditahan `holdSeconds`. */
class DanceRoutine(steps: Int, private val holdSeconds: Int, random: Random) {
    val poses: List<String> = buildList {
        repeat(steps.coerceIn(1, 10)) {
            var next = POSES[random.nextInt(POSES.size)]
            while (next == lastOrNull()) next = POSES[random.nextInt(POSES.size)]
            add(next)
        }
    }
    var index = 0
        private set
    private var holdStart: Long? = null
    val done get() = index >= poses.size
    val current: String? get() = poses.getOrNull(index)
    val progress get() = index.toFloat() / poses.size

    fun update(body: Body, timeMs: Long): Boolean {
        val pose = current ?: return true
        if (matches(body, pose)) {
            val start = holdStart ?: timeMs.also { holdStart = it }
            if (timeMs - start >= holdSeconds * 1000L) {
                index++
                holdStart = null
            }
        } else {
            holdStart = null
        }
        return done
    }

    companion object {
        val POSES = listOf("arms_up", "t_pose", "left_hand_up", "right_hand_up")

        fun matches(body: Body, pose: String): Boolean = when (pose) {
            "arms_up" -> body.armsUp()
            "t_pose" -> body.tPose()
            "left_hand_up" -> body.leftHandUp()
            "right_hand_up" -> body.rightHandUp()
            else -> false
        }
    }
}
