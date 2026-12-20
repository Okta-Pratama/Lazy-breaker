package com.oktapratama.lazybreaker.wakeup

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import kotlin.random.Random

class WakeLogicTest {
    private fun log(id: String, dismissedBy: String? = null, scheduled: String = "2026-12-07T22:00:00Z") =
        WakeLog(id, "a1", Instant.parse(scheduled), Instant.parse(scheduled), null, dismissedBy, 0, emptyList(), 0)

    @Test
    fun `buku log - cursor seq ikut mengirim ulang log yang diperbarui`() {
        val book = WakeLogBook()
        book.put(log("l1"))
        book.put(log("l2"))
        assertEquals(listOf("l1", "l2"), book.since(null).map { it.id })
        val cursor = book.seq.toString()
        assertEquals(emptyList<WakeLog>(), book.since(cursor))
        book.put(book.get("l1")!!.copy(dismissedBy = "challenge"))
        assertEquals(listOf("l1"), book.since(cursor).map { it.id })
        // Bolak-balik JSON tidak mengubah isi.
        val restored = WakeLogBook(book.all().map { WakeLog.fromJson(it.toJson()) })
        assertEquals(book.all(), restored.all())
        assertEquals(book.seq, restored.seq)
    }

    @Test
    fun `buku log - hanya log selesai yang lama yang dibuang`() {
        val book = WakeLogBook()
        book.put(log("old-done", "challenge", "2026-10-01T22:00:00Z"))
        book.put(log("old-open", null, "2026-10-01T22:00:00Z"))
        book.put(log("new", "challenge"))
        book.prune(Instant.parse("2026-12-08T00:00:00Z"))
        assertEquals(listOf("old-open", "new"), book.all().map { it.id })
    }

    @Test
    fun `volume - persen alarm, batas headset, naik bertahap, jeda saat telepon`() {
        val base = RingPolicy.Input(15, 100, headset = false, headphoneCapPercent = 40, elapsedSeconds = 0.0, rampSeconds = 0, inCall = false)
        assertEquals(RingPolicy.Output(15, true), RingPolicy.decide(base))
        assertEquals(6, RingPolicy.decide(base.copy(headset = true)).volumeIndex)
        assertEquals(3, RingPolicy.decide(base.copy(rampSeconds = 30)).volumeIndex)
        assertEquals(15, RingPolicy.decide(base.copy(rampSeconds = 30, elapsedSeconds = 45.0)).volumeIndex)
        assertFalse(RingPolicy.decide(base.copy(inCall = true)).playing)
        assertTrue(RingPolicy.timedOut(900.0, 15))
        assertFalse(RingPolicy.timedOut(899.0, 15))
    }

    @Test
    fun `matematika - jawaban benar diterima, termasuk minus Unicode`() {
        val questions = MathChallenge.generate("hard", 5, Random(42))
        assertEquals(5, questions.size)
        questions.forEach { q ->
            assertTrue(MathChallenge.check(q, " ${q.answer} "))
            assertTrue(MathChallenge.check(q, q.answer.toString().replace('-', '−')))
            assertFalse(MathChallenge.check(q, (q.answer + 1).toString()))
        }
    }

    private val face = JSONObject().put("type", "face")
    private val math = JSONObject().put("type", "math").put("questions", 2).put("difficulty", "easy")
    private fun alarm(vararg challenges: JSONObject, mode: String = "sequence") =
        WakeConfigParser.parse(WakeTestData.config(WakeTestData.alarm(challenges = challenges.toList(), challengeMode = mode))).alarms.single()
    private val ok = ChallengePlan.Context(cameraGranted = true, batteryPercent = 80, sickMode = false)

    @Test
    fun `rencana tantangan - urut, dan kamera diganti satu set matematika bila tidak bisa`() {
        assertEquals(listOf("face", "math"), ChallengePlan.build(alarm(face, math), ok, Random(1)).map { it.type })
        val noCamera = ChallengePlan.build(alarm(face), ok.copy(cameraGranted = false), Random(1))
        assertEquals(listOf("math"), noCamera.map { it.type })
        assertEquals("face", noCamera.single().fallbackFrom)
        assertEquals(listOf("math"), ChallengePlan.build(alarm(face), ok.copy(batteryPercent = 4), Random(1)).map { it.type })
        assertEquals(listOf("math"), ChallengePlan.build(alarm(face), ok.copy(sickMode = true), Random(1)).map { it.type })
        // Jenis lama/tidak dikenal (pose, dance, object; About #132) selalu jadi satu set matematika.
        val legacy = ChallengePlan.build(
            alarm(JSONObject().put("type", "dance"), JSONObject().put("type", "object"), face),
            ok,
            Random(1),
        )
        assertEquals(listOf("math", "face"), legacy.map { it.type })
        assertEquals("dance", legacy.first().fallbackFrom)
    }

    @Test
    fun `rencana tantangan - random_one memilih tepat satu`() {
        val picked = ChallengePlan.build(alarm(face, math, mode = "random_one"), ok, Random(7))
        assertEquals(1, picked.size)
        assertTrue(picked.single().type in setOf("face", "math"))
    }

    @Test
    fun `nada - kelima suara berbunyi keras tanpa melampaui batas`() {
        ToneSynth.SOUNDS.forEach { sound ->
            val samples = ToneSynth.loop(sound)
            assertTrue(sound, samples.size >= ToneSynth.SAMPLE_RATE / 10)
            val peak = samples.maxOf { kotlin.math.abs(it.toInt()) }
            assertTrue("$sound peak=$peak", peak > Short.MAX_VALUE / 2)
            // Ujung putaran senyap (fade) agar tidak ada klik saat diulang.
            assertEquals(0, samples.first().toInt())
        }
    }
}
