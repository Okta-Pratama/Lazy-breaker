package com.oktapratama.lazybreaker.wakeup

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.Instant
import java.time.ZoneId

class AlarmPlannerTest {
    private val zone = ZoneId.of("Asia/Jakarta")
    private fun parse(alarm: JSONObject) = WakeConfigParser.parse(WakeTestData.config(alarm)).alarms.single()
    private fun at(iso: String) = Instant.parse(iso)

    @Test
    fun `memakai times dari JS lebih dulu`() {
        val alarm = parse(WakeTestData.alarm())
        assertEquals(at("2026-12-07T22:00:00Z"), AlarmPlanner.next(alarm, at("2026-12-07T14:00:00Z"), zone))
    }

    @Test
    fun `times habis - alarm berulang dihitung dari aturannya, lewati akhir pekan`() {
        val alarm = parse(WakeTestData.alarm(times = listOf("2026-12-11T22:00:00Z"))) // Sabtu 05:00 WIB
        // Setelah Jumat malam: Sabtu & Minggu dilewati → Senin 05:00 WIB.
        assertEquals(at("2026-12-13T22:00:00Z"), AlarmPlanner.next(alarm, at("2026-12-11T23:00:00Z"), zone))
    }

    @Test
    fun `alarm tertaut memakai fallbackClock setiap hari setelah horizon`() {
        val alarm = parse(
            WakeTestData.alarm(
                timeMode = "linked_prayer",
                repeat = null,
                fallbackClock = "04:10",
                times = listOf("2026-12-07T21:12:00Z"),
            ),
        )
        assertEquals(at("2026-12-07T21:12:00Z"), AlarmPlanner.next(alarm, at("2026-12-07T14:00:00Z"), zone))
        assertEquals(at("2026-12-08T21:10:00Z"), AlarmPlanner.next(alarm, at("2026-12-07T21:12:00Z"), zone))
    }

    @Test
    fun `alarm sekali yang sudah lewat tidak dijadwalkan lagi`() {
        val alarm = parse(WakeTestData.alarm(repeat = null, times = listOf("2026-12-07T22:00:00Z")))
        assertNull(AlarmPlanner.next(alarm, at("2026-12-07T22:00:01Z"), zone))
    }

    @Test
    fun `plan mengurutkan alarm menurut waktu`() {
        val config = WakeConfigParser.parse(
            WakeTestData.config(
                WakeTestData.alarm(id = "late", times = listOf("2026-12-07T23:00:00Z")),
                WakeTestData.alarm(id = "early", repeat = JSONObject().put("clock", "04:30").put("days", JSONArray(listOf(2))), times = emptyList()),
            ),
        )
        val plan = AlarmPlanner.plan(config, at("2026-12-07T14:00:00Z"))
        assertEquals(listOf("early", "late"), plan.map { it.alarmId })
        assertEquals(at("2026-12-07T21:30:00Z"), plan.first().at) // Selasa 04:30 WIB
    }
}
