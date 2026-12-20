package com.oktapratama.lazybreaker.wakeup

import kotlin.random.Random

/**
 * Soal hitungan (08 §5): tantangan tanpa kamera dan cadangan wajib untuk semua tantangan kamera
 * (08 §6). Cukup sulit agar otak bangun, tapi bisa dikerjakan di keyboard angka.
 */
data class MathQuestion(val text: String, val answer: Int)

object MathChallenge {
    fun generate(difficulty: String, count: Int, random: Random): List<MathQuestion> =
        List(count.coerceIn(1, 20)) { question(difficulty, random) }

    private fun question(difficulty: String, r: Random): MathQuestion = when (difficulty) {
        "easy" -> {
            val a = r.nextInt(12, 60)
            val b = r.nextInt(12, 40)
            MathQuestion("$a + $b", a + b)
        }
        "hard" -> {
            val a = r.nextInt(12, 30)
            val b = r.nextInt(6, 15)
            val c = r.nextInt(50, 200)
            MathQuestion("$a × $b − $c", a * b - c)
        }
        else -> {
            val a = r.nextInt(3, 13)
            val b = r.nextInt(3, 13)
            val c = r.nextInt(10, 100)
            MathQuestion("$a × $b + $c", a * b + c)
        }
    }

    /** Jawaban diketik pengguna; spasi diabaikan, tanda minus Unicode diterima. */
    fun check(question: MathQuestion, input: String): Boolean =
        input.trim().replace('−', '-').toIntOrNull() == question.answer
}
