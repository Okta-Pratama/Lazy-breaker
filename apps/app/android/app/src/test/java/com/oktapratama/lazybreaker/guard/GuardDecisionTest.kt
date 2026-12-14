package com.oktapratama.lazybreaker.guard

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Menjalankan fixture bersama `packages/core/fixtures/guard-decisions.json` (juga dipakai Vitest)
 * terhadap [DecisionEngine]. Satu kasus gagal = implementasi Kotlin berbeda dari TypeScript.
 */
class GuardDecisionTest {
    private val fixture: JSONObject = javaClass.classLoader!!
        .getResourceAsStream("guard-decisions.json")!!
        .bufferedReader().use { JSONObject(it.readText()) }

    @Test
    fun fixtureHasAtLeastFortyCases() {
        assertTrue(fixture.getJSONArray("cases").length() >= 40)
    }

    @Test
    fun everyFixtureCaseMatchesTypeScript() {
        val cases = fixture.getJSONArray("cases")
        val failures = mutableListOf<String>()
        for (i in 0 until cases.length()) {
            val c = cases.getJSONObject(i)
            val expected = c.getJSONObject("expected")
            val actual = DecisionEngine.decide(
                c.getString("appId"),
                parseInstant(c.getString("now")),
                GuardJson.parseState(c.getJSONObject("state")),
            )
            val want = Decision(
                action = expected.getString("action"),
                reason = expected.getString("reason"),
                emergencyAllowed = expected.getBoolean("emergencyAllowed"),
                remainingSeconds = if (expected.isNull("remainingSeconds")) null else expected.getLong("remainingSeconds"),
            )
            if (actual != want) failures += "${c.getString("name")}: ingin $want, dapat $actual"
        }
        assertEquals(failures.joinToString("\n"), 0, failures.size)
    }
}
