package com.oktapratama.lazybreaker.wakeup

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.random.Random

class CameraLogicTest {
    private fun open(t: Long, yaw: Float = 0f) = FaceFrame(t, true, 0.9f, 0.9f, yaw)

    @Test
    fun `wajah - tahan mata terbuka lalu kedip`() {
        val face = FaceLiveness(holdSeconds = 3, requireEyesOpen = true)
        assertEquals(FaceLiveness.Phase.LOOK, face.update(FaceFrame(0, false, null, null, 0f)))
        assertEquals(FaceLiveness.Phase.HOLD, face.update(open(1_000)))
        // Mata tertutup saat menahan → ulang dari awal.
        assertEquals(FaceLiveness.Phase.LOOK, face.update(FaceFrame(2_000, true, 0.1f, 0.1f, 0f)))
        face.update(open(2_500))
        assertEquals(FaceLiveness.Phase.LIVENESS, face.update(open(5_500)))
        // Mata terbuka terus (foto) tidak pernah lulus.
        assertEquals(FaceLiveness.Phase.LIVENESS, face.update(open(6_000)))
        face.update(FaceFrame(6_200, true, 0.1f, 0.2f, 0f))
        assertEquals(FaceLiveness.Phase.DONE, face.update(open(6_400)))
        assertEquals(1f, face.progress)
    }

    @Test
    fun `wajah - menoleh 20 derajat juga bukti hidup`() {
        val face = FaceLiveness(holdSeconds = 1, requireEyesOpen = false)
        face.update(open(0, yaw = 5f))
        face.update(open(1_000, yaw = 5f))
        assertEquals(FaceLiveness.Phase.LIVENESS, face.update(open(1_100, yaw = 15f)))
        assertEquals(FaceLiveness.Phase.DONE, face.update(open(1_200, yaw = 26f)))
    }

    @Test
    fun `benda - target harus terlihat beberapa frame berturut-turut`() {
        val hunt = ObjectHunt("toothbrush", holdFrames = 3, minScore = 0.5f)
        hunt.update(listOf("toothbrush" to 0.7f))
        hunt.update(listOf("cup" to 0.9f)) // putus → mulai lagi
        hunt.update(listOf("toothbrush" to 0.6f))
        hunt.update(listOf("toothbrush" to 0.4f)) // skor rendah → putus
        assertFalse(hunt.done)
        repeat(3) { hunt.update(listOf("toothbrush" to 0.8f, "cup" to 0.5f)) }
        assertTrue(hunt.done)
        val picked = ObjectHunt.fromParams(JSONObject().put("targets", JSONArray(listOf("spoon", "kursi"))), Random(1))
        assertEquals("spoon", picked.target) // label di luar model diabaikan
    }

    private fun body(vararg points: Pair<Joint, Pair<Float, Float>>) =
        Body(points.associate { (j, xy) -> j to BodyPoint(xy.first, xy.second, 0.9f) })

    private val base = arrayOf(
        Joint.NOSE to (100f to 50f),
        Joint.L_SHOULDER to (120f to 100f),
        Joint.R_SHOULDER to (80f to 100f),
    )
    private val armsUp = body(*base, Joint.L_WRIST to (130f to 20f), Joint.R_WRIST to (70f to 20f))
    private val armsDown = body(*base, Joint.L_WRIST to (125f to 200f), Joint.R_WRIST to (75f to 200f))
    private val tPose = body(*base, Joint.L_WRIST to (200f to 105f), Joint.R_WRIST to (0f to 95f))
    private val leftUp = body(*base, Joint.L_WRIST to (130f to 20f), Joint.R_WRIST to (75f to 200f))

    @Test
    fun `pose - angkat tangan dihitung naik-turun`() {
        val counter = PoseCounter("arms_up", reps = 2)
        counter.update(armsUp, 0)
        counter.update(armsUp, 100) // tetap di atas tidak menambah
        counter.update(armsDown, 200)
        assertEquals(1, counter.count)
        counter.update(armsUp, 300)
        assertTrue(counter.update(armsDown, 400))
    }

    @Test
    fun `pose - T ditahan 3 detik, squat dari sudut lutut`() {
        val t = PoseCounter("t_pose", reps = 1)
        t.update(tPose, 0)
        assertFalse(t.update(tPose, 2_000))
        assertTrue(t.update(tPose, 3_100))
        assertTrue(tPose.tPose())
        assertFalse(armsUp.tPose())

        fun legs(kneeX: Float) = body(
            Joint.L_HIP to (100f to 100f), Joint.L_KNEE to (kneeX to 150f), Joint.L_ANKLE to (100f to 200f),
        )
        val squat = PoseCounter("squat", reps = 1)
        squat.update(legs(102f), 0) // lurus ~180°
        squat.update(legs(160f), 100) // tekuk tajam
        assertTrue(squat.update(legs(101f), 200))
    }

    @Test
    fun `dance - pose acak berurutan, masing-masing ditahan`() {
        val dance = DanceRoutine(steps = 4, holdSeconds = 2, random = Random(3))
        assertEquals(4, dance.poses.size)
        dance.poses.zipWithNext().forEach { (a, b) -> assertTrue(a != b) }
        val shapes = mapOf("arms_up" to armsUp, "t_pose" to tPose, "left_hand_up" to leftUp,
            "right_hand_up" to body(*base, Joint.R_WRIST to (70f to 20f), Joint.L_WRIST to (125f to 200f)))
        var now = 0L
        repeat(4) {
            val pose = shapes.getValue(dance.current!!)
            dance.update(pose, now)
            dance.update(pose, now + 2_100)
            now += 3_000
        }
        assertTrue(dance.done)
        assertTrue(leftUp.leftHandUp())
        assertFalse(leftUp.rightHandUp())
    }

    @Test
    fun `pengaman - macet 90 detik, gelap dikonfirmasi 2 detik dan cadangan setelah 60 detik`() {
        val stall = StallWatch()
        stall.mark(0, 0)
        stall.mark(0, 50_000) // kunci sama: bukan kemajuan
        assertFalse(stall.stalled(89_999))
        assertTrue(stall.stalled(90_000))
        stall.mark(1, 90_000)
        assertFalse(stall.stalled(100_000))

        val dark = DarkWatch()
        dark.update(10.0, 0)
        assertFalse(dark.dark)
        dark.update(10.0, 2_000)
        assertTrue(dark.dark)
        assertTrue(dark.fallbackAvailable(60_000))
        dark.update(120.0, 61_000)
        assertFalse(dark.dark)
        assertFalse(dark.fallbackAvailable(62_000))

        val plane = ByteArray(16 * 16) { if (it % 2 == 0) 0 else 200.toByte() }
        assertEquals(200.0 / 2, DarkWatch.meanLuma(plane, 16, 16, 16, step = 1), 0.01)
    }
}
