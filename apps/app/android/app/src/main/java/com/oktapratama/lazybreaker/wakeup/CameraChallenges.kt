package com.oktapratama.lazybreaker.wakeup

import android.os.Build

/** Tantangan kamera yang diimplementasikan [CameraChallengeRunner] (sisanya otomatis jadi matematika). */
object CameraChallenges {
    /** MediaPipe (cari benda) butuh Android 9+ (About #131); wajah/pose/dance memakai ML Kit. */
    val SUPPORTED: Set<String>
        get() = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            setOf("face", "object", "pose", "dance")
        } else {
            setOf("face", "pose", "dance")
        }
}
