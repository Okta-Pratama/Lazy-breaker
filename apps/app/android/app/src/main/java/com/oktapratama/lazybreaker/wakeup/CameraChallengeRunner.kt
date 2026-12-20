package com.oktapratama.lazybreaker.wakeup

import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.annotation.OptIn
import androidx.appcompat.app.AppCompatActivity
import androidx.camera.core.CameraSelector
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetector
import com.google.mlkit.vision.face.FaceDetectorOptions
import com.oktapratama.lazybreaker.R
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * Menjalankan tantangan wajah (08 §5) di [container] dengan kamera depan + ML Kit (model ikut APK,
 * berjalan di HP). **Frame tidak disimpan dan tidak dikirim ke mana pun** (CLAUDE.md §9): setiap
 * [ImageProxy] ditutup setelah dianalisis. Keputusan lulus/belum ada di kelas murni [FaceLiveness].
 * Pose, dance, dan cari benda dihapus 2026-12-21 (About #132).
 */
class CameraChallengeRunner(
    private val activity: AppCompatActivity,
    private val container: FrameLayout,
    step: ChallengeStep,
    private val listener: Listener,
) {
    interface Listener {
        fun onPrompt(text: String, progress: Float)
        fun onPassed()
        /** Kamera/model gagal → langsung matematika (08 §6). */
        fun onCameraFailed()
        /** Gelap terdeteksi → layar putih & terang agar wajah terlihat. */
        fun onDark(dark: Boolean)
        /** Macet 90 detik atau gelap 60 detik → tombol "Ganti tantangan". */
        fun onFallbackAvailable()
    }

    private val executor: ExecutorService = Executors.newSingleThreadExecutor()
    private val main = ContextCompat.getMainExecutor(activity)
    private val handler = Handler(Looper.getMainLooper())
    private var provider: ProcessCameraProvider? = null
    private var faceDetector: FaceDetector? = null
    private val stall = StallWatch()
    private val darkWatch = DarkWatch()
    @Volatile private var finished = false
    @Volatile private var frames = 0
    private var errors = 0
    private var lastDark = false
    private var fallbackShown = false

    private val face = FaceLiveness(
        step.params.optInt("holdSeconds", 3),
        step.params.optBoolean("requireEyesOpen", true),
    )

    fun start() {
        val preview = PreviewView(activity).apply { scaleType = PreviewView.ScaleType.FILL_CENTER }
        container.addView(preview, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        stall.mark(-1, SystemClock.elapsedRealtime())
        executor.execute(::createDetectors)
        val future = ProcessCameraProvider.getInstance(activity)
        future.addListener({
            if (finished) return@addListener
            try {
                val p = future.get()
                provider = p
                val selector = if (p.hasCamera(CameraSelector.DEFAULT_FRONT_CAMERA)) {
                    CameraSelector.DEFAULT_FRONT_CAMERA
                } else {
                    CameraSelector.DEFAULT_BACK_CAMERA
                }
                val previewUseCase = Preview.Builder().build().also { it.surfaceProvider = preview.surfaceProvider }
                val analysis = ImageAnalysis.Builder()
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()
                analysis.setAnalyzer(executor, ::analyze)
                p.unbindAll()
                p.bindToLifecycle(activity, selector, previewUseCase, analysis)
            } catch (e: Exception) {
                fail("Kamera tidak bisa dibuka", e)
            }
        }, main)
        // Tidak ada satu frame pun dalam 10 detik = kamera bermasalah.
        handler.postDelayed({ if (!finished && frames == 0) fail("Kamera tidak mengirim gambar", null) }, NO_FRAME_MS)
        handler.post(object : Runnable {
            override fun run() {
                if (finished) return
                val now = SystemClock.elapsedRealtime()
                if (!fallbackShown && (stall.stalled(now) || darkWatch.fallbackAvailable(now))) {
                    fallbackShown = true
                    listener.onFallbackAvailable()
                }
                handler.postDelayed(this, 1000)
            }
        })
    }

    private fun createDetectors() {
        try {
            faceDetector = FaceDetection.getClient(
                FaceDetectorOptions.Builder()
                    .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_FAST)
                    .setClassificationMode(FaceDetectorOptions.CLASSIFICATION_MODE_ALL)
                    .build(),
            )
        } catch (e: Exception) {
            fail("Model wajah gagal dimuat", e)
        }
    }

    @OptIn(ExperimentalGetImage::class)
    private fun analyze(image: ImageProxy) {
        try {
            if (finished) return
            frames++
            val now = SystemClock.elapsedRealtime()
            val y = image.planes[0]
            // duplicate(): posisi buffer asli tetap untuk ML Kit/toBitmap.
            val buffer = y.buffer.duplicate()
            val bytes = ByteArray(buffer.remaining()).also { buffer.get(it) }
            darkWatch.update(DarkWatch.meanLuma(bytes, image.width, image.height, y.rowStride), now)
            val (prompt, progress, passed) = analyzeFace(image, image.imageInfo.rotationDegrees, now)
            errors = 0
            val dark = darkWatch.dark
            main.execute { deliver(prompt, progress, passed, dark) }
        } catch (e: Exception) {
            Log.w(WakeStore.TAG, "Analisis frame gagal", e)
            if (++errors >= MAX_ERRORS) fail("Analisis kamera terus gagal", e)
        } finally {
            image.close() // frame dibuang dari memori; tidak pernah disimpan
        }
    }

    @OptIn(ExperimentalGetImage::class)
    private fun analyzeFace(image: ImageProxy, rotation: Int, now: Long): Triple<String, Float, Boolean> {
        val detector = faceDetector ?: return Triple(text(R.string.wake_face_look), 0f, false)
        val media = image.image ?: return Triple(text(R.string.wake_face_look), 0f, false)
        val faces = Tasks.await(detector.process(InputImage.fromMediaImage(media, rotation)))
        val f = faces.maxByOrNull { it.boundingBox.width() * it.boundingBox.height() }
        val logic = face
        val phase = logic.update(
            FaceFrame(now, f != null, f?.leftEyeOpenProbability, f?.rightEyeOpenProbability, f?.headEulerAngleY ?: 0f),
        )
        stall.mark(phase.ordinal * 100 + (logic.progress * 10).toInt(), now)
        val prompt = when (phase) {
            FaceLiveness.Phase.LOOK -> text(R.string.wake_face_look)
            FaceLiveness.Phase.HOLD -> text(R.string.wake_face_hold)
            FaceLiveness.Phase.LIVENESS -> text(R.string.wake_face_liveness)
            FaceLiveness.Phase.DONE -> text(R.string.wake_face_done)
        }
        return Triple(prompt, logic.progress, phase == FaceLiveness.Phase.DONE)
    }

    private fun deliver(prompt: String, progress: Float, passed: Boolean, dark: Boolean) {
        if (finished) return
        if (dark != lastDark) {
            lastDark = dark
            listener.onDark(dark)
        }
        listener.onPrompt(prompt, progress)
        if (passed) {
            stop()
            listener.onPassed()
        }
    }

    private fun fail(reason: String, e: Exception?) {
        Log.w(WakeStore.TAG, reason, e)
        main.execute {
            if (finished) return@execute
            stop()
            listener.onCameraFailed()
        }
    }

    fun stop() {
        if (finished) return
        finished = true
        handler.removeCallbacksAndMessages(null)
        runCatching { provider?.unbindAll() }
        executor.execute {
            runCatching { faceDetector?.close() }
        }
        executor.shutdown()
        container.removeAllViews()
    }

    private fun text(id: Int) = activity.getString(id)

    private companion object {
        const val NO_FRAME_MS = 10_000L
        const val MAX_ERRORS = 10
    }
}
