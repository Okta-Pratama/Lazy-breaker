package com.oktapratama.lazybreaker.wakeup

import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.annotation.OptIn
import androidx.appcompat.app.AppCompatActivity
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import com.google.android.gms.tasks.Tasks
import com.google.mediapipe.framework.image.BitmapImageBuilder
import com.google.mediapipe.tasks.core.BaseOptions
import com.google.mediapipe.tasks.vision.core.ImageProcessingOptions
import com.google.mediapipe.tasks.vision.core.RunningMode
import com.google.mediapipe.tasks.vision.objectdetector.ObjectDetector
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetector
import com.google.mlkit.vision.face.FaceDetectorOptions
import com.google.mlkit.vision.pose.PoseDetection
import com.google.mlkit.vision.pose.PoseDetector
import com.google.mlkit.vision.pose.PoseLandmark
import com.google.mlkit.vision.pose.defaults.PoseDetectorOptions
import com.oktapratama.lazybreaker.R
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import kotlin.random.Random

/**
 * Menjalankan satu tantangan kamera (08 §5) di [container]. Semua model ikut APK dan berjalan di
 * HP; **frame tidak disimpan dan tidak dikirim ke mana pun** (CLAUDE.md §9): setiap [ImageProxy]
 * ditutup setelah dianalisis, bitmap sementara di-recycle. Keputusan (lulus/belum) ada di kelas
 * murni [FaceLiveness], [ObjectHunt], [PoseCounter], [DanceRoutine].
 */
class CameraChallengeRunner(
    private val activity: AppCompatActivity,
    private val container: FrameLayout,
    private val step: ChallengeStep,
    random: Random,
    private val listener: Listener,
) {
    interface Listener {
        fun onPrompt(text: String, progress: Float)
        fun onPassed()
        /** Kamera/model gagal → langsung matematika (08 §6). */
        fun onCameraFailed()
        /** Gelap terdeteksi; kamera depan → layar putih & terang, belakang → senter (dinyalakan di sini). */
        fun onDark(dark: Boolean)
        /** Macet 90 detik atau gelap 60 detik → tombol "Ganti tantangan". */
        fun onFallbackAvailable()
    }

    val backCamera = step.type == "object"
    private val executor: ExecutorService = Executors.newSingleThreadExecutor()
    private val main = ContextCompat.getMainExecutor(activity)
    private val handler = Handler(Looper.getMainLooper())
    private var provider: ProcessCameraProvider? = null
    private var camera: Camera? = null
    private var faceDetector: FaceDetector? = null
    private var poseDetector: PoseDetector? = null
    private var objectDetector: ObjectDetector? = null
    private val stall = StallWatch()
    private val darkWatch = DarkWatch()
    @Volatile private var finished = false
    @Volatile private var frames = 0
    private var errors = 0
    private var lastDark = false
    private var fallbackShown = false

    private val face = if (step.type == "face") {
        FaceLiveness(step.params.optInt("holdSeconds", 3), step.params.optBoolean("requireEyesOpen", true))
    } else null
    private val hunt = if (step.type == "object") ObjectHunt.fromParams(step.params, random) else null
    private val counter = if (step.type == "pose") {
        PoseCounter(step.params.optString("move", "arms_up"), step.params.optInt("reps", 10).coerceIn(1, 50))
    } else null
    private val dance = if (step.type == "dance") {
        DanceRoutine(step.params.optInt("steps", 4), step.params.optInt("holdSeconds", 2), random)
    } else null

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
                val selector = when {
                    backCamera && p.hasCamera(CameraSelector.DEFAULT_BACK_CAMERA) -> CameraSelector.DEFAULT_BACK_CAMERA
                    p.hasCamera(CameraSelector.DEFAULT_FRONT_CAMERA) -> CameraSelector.DEFAULT_FRONT_CAMERA
                    else -> CameraSelector.DEFAULT_BACK_CAMERA
                }
                val previewUseCase = Preview.Builder().build().also { it.surfaceProvider = preview.surfaceProvider }
                val analysis = ImageAnalysis.Builder()
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()
                analysis.setAnalyzer(executor, ::analyze)
                p.unbindAll()
                camera = p.bindToLifecycle(activity, selector, previewUseCase, analysis)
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
            when (step.type) {
                "face" -> faceDetector = FaceDetection.getClient(
                    FaceDetectorOptions.Builder()
                        .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_FAST)
                        .setClassificationMode(FaceDetectorOptions.CLASSIFICATION_MODE_ALL)
                        .build(),
                )
                "pose", "dance" -> poseDetector = PoseDetection.getClient(
                    PoseDetectorOptions.Builder().setDetectorMode(PoseDetectorOptions.STREAM_MODE).build(),
                )
                "object" -> objectDetector = ObjectDetector.createFromOptions(
                    activity,
                    ObjectDetector.ObjectDetectorOptions.builder()
                        .setBaseOptions(BaseOptions.builder().setModelAssetPath(MODEL).build())
                        .setRunningMode(RunningMode.IMAGE)
                        .setMaxResults(5)
                        .setScoreThreshold(0.3f)
                        .setCategoryAllowlist(ObjectHunt.SUPPORTED.toList())
                        .build(),
                )
            }
        } catch (e: Exception) {
            fail("Model tantangan gagal dimuat", e)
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
            val rotation = image.imageInfo.rotationDegrees
            val (prompt, progress, passed) = when (step.type) {
                "face" -> analyzeFace(image, rotation, now)
                "object" -> analyzeObject(image, rotation)
                else -> analyzeBody(image, rotation, now)
            }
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
        val logic = face ?: return Triple("", 0f, false)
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

    private fun analyzeObject(image: ImageProxy, rotation: Int): Triple<String, Float, Boolean> {
        val logic = hunt ?: return Triple("", 0f, false)
        val prompt = activity.getString(R.string.wake_object_find, objectName(logic.target))
        val detector = objectDetector ?: return Triple(prompt, 0f, false)
        val bitmap = image.toBitmap()
        try {
            val result = detector.detect(
                BitmapImageBuilder(bitmap).build(),
                ImageProcessingOptions.builder().setRotationDegrees(rotation).build(),
            )
            val labels = result.detections().flatMap { d -> d.categories().map { it.categoryName() to it.score() } }
            val done = logic.update(labels)
            stall.mark((logic.progress * 10).toInt(), SystemClock.elapsedRealtime())
            return Triple(prompt, logic.progress, done)
        } finally {
            bitmap.recycle()
        }
    }

    @OptIn(ExperimentalGetImage::class)
    private fun analyzeBody(image: ImageProxy, rotation: Int, now: Long): Triple<String, Float, Boolean> {
        val detector = poseDetector ?: return Triple(text(R.string.wake_pose_step_back), 0f, false)
        val media = image.image ?: return Triple(text(R.string.wake_pose_step_back), 0f, false)
        val pose = Tasks.await(detector.process(InputImage.fromMediaImage(media, rotation)))
        val body = Body(
            JOINTS.mapNotNull { (joint, type) ->
                pose.getPoseLandmark(type)?.let { joint to BodyPoint(it.position.x, it.position.y, it.inFrameLikelihood) }
            }.toMap(),
        )
        val visible = body.visible(Joint.NOSE, Joint.L_SHOULDER, Joint.R_SHOULDER, Joint.L_WRIST, Joint.R_WRIST)
        counter?.let { c ->
            val done = c.update(body, now)
            stall.mark(c.count, now)
            val prompt = if (!visible && !done) text(R.string.wake_pose_step_back)
            else activity.getString(R.string.wake_pose_count, poseName(c.move), c.count, c.reps)
            return Triple(prompt, c.progress, done)
        }
        val d = dance ?: return Triple("", 0f, false)
        val done = d.update(body, now)
        stall.mark(d.index, now)
        val prompt = when {
            done -> text(R.string.wake_face_done)
            !visible -> text(R.string.wake_pose_step_back)
            else -> activity.getString(R.string.wake_dance_step, poseName(d.current ?: ""), d.index + 1, d.poses.size)
        }
        return Triple(prompt, d.progress, done)
    }

    private fun deliver(prompt: String, progress: Float, passed: Boolean, dark: Boolean) {
        if (finished) return
        if (dark != lastDark) {
            lastDark = dark
            if (backCamera && camera?.cameraInfo?.hasFlashUnit() == true) camera?.cameraControl?.enableTorch(dark)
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
        runCatching { camera?.cameraControl?.enableTorch(false) }
        runCatching { provider?.unbindAll() }
        executor.execute {
            runCatching { faceDetector?.close() }
            runCatching { poseDetector?.close() }
            runCatching { objectDetector?.close() }
        }
        executor.shutdown()
        container.removeAllViews()
    }

    private fun text(id: Int) = activity.getString(id)

    private fun objectName(target: String): String = when (target) {
        "spoon" -> text(R.string.wake_obj_spoon)
        "fork" -> text(R.string.wake_obj_fork)
        "knife" -> text(R.string.wake_obj_knife)
        "bowl" -> text(R.string.wake_obj_bowl)
        "bottle" -> text(R.string.wake_obj_bottle)
        "toothbrush" -> text(R.string.wake_obj_toothbrush)
        else -> text(R.string.wake_obj_cup)
    }

    private fun poseName(move: String): String = when (move) {
        "squat" -> text(R.string.wake_pose_squat)
        "jumping_jack" -> text(R.string.wake_pose_jumping_jack)
        "t_pose" -> text(R.string.wake_pose_t)
        "left_hand_up" -> text(R.string.wake_pose_left_up)
        "right_hand_up" -> text(R.string.wake_pose_right_up)
        else -> text(R.string.wake_pose_arms_up)
    }

    private companion object {
        const val MODEL = "wakeup/efficientdet_lite0.tflite"
        const val NO_FRAME_MS = 10_000L
        const val MAX_ERRORS = 10
        val JOINTS = listOf(
            Joint.NOSE to PoseLandmark.NOSE,
            Joint.L_SHOULDER to PoseLandmark.LEFT_SHOULDER,
            Joint.R_SHOULDER to PoseLandmark.RIGHT_SHOULDER,
            Joint.L_ELBOW to PoseLandmark.LEFT_ELBOW,
            Joint.R_ELBOW to PoseLandmark.RIGHT_ELBOW,
            Joint.L_WRIST to PoseLandmark.LEFT_WRIST,
            Joint.R_WRIST to PoseLandmark.RIGHT_WRIST,
            Joint.L_HIP to PoseLandmark.LEFT_HIP,
            Joint.R_HIP to PoseLandmark.RIGHT_HIP,
            Joint.L_KNEE to PoseLandmark.LEFT_KNEE,
            Joint.R_KNEE to PoseLandmark.RIGHT_KNEE,
            Joint.L_ANKLE to PoseLandmark.LEFT_ANKLE,
            Joint.R_ANKLE to PoseLandmark.RIGHT_ANKLE,
        )
    }
}
