package com.oktapratama.lazybreaker.wakeup

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioTrack

/**
 * Memutar satu putaran [ToneSynth] berulang di aliran ALARM (tetap berbunyi di mode senyap/DND
 * yang mengizinkan alarm). Volume aliran disimpan dulu lalu dikembalikan saat [release].
 */
class TonePlayer(context: Context, sound: String) {
    private val audio = context.getSystemService(AudioManager::class.java)
    private val originalVolume = audio.getStreamVolume(AudioManager.STREAM_ALARM)
    private var track: AudioTrack
    var playing = false
        private set

    init {
        track = build(sound)
    }

    /** Ganti suara (mis. musik dance) tanpa mengubah volume asli yang akan dikembalikan nanti. */
    fun switchSound(sound: String) {
        val wasPlaying = playing
        runCatching { track.stop() }
        track.release()
        playing = false
        track = build(sound)
        setPlaying(wasPlaying)
    }

    private fun build(sound: String): AudioTrack {
        val samples = ToneSynth.loop(sound)
        val t = AudioTrack.Builder()
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build(),
            )
            .setAudioFormat(
                AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(ToneSynth.SAMPLE_RATE)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                    .build(),
            )
            .setTransferMode(AudioTrack.MODE_STATIC)
            .setBufferSizeInBytes(samples.size * 2)
            .build()
        t.write(samples, 0, samples.size)
        t.setLoopPoints(0, samples.size, -1)
        return t
    }

    val maxIndex: Int get() = audio.getStreamMaxVolume(AudioManager.STREAM_ALARM)

    /** Set volume aliran alarm; bila pengguna menurunkannya, panggilan berikutnya mengembalikannya. */
    fun setVolumeIndex(index: Int) {
        if (audio.getStreamVolume(AudioManager.STREAM_ALARM) != index) {
            try {
                audio.setStreamVolume(AudioManager.STREAM_ALARM, index, 0)
            } catch (_: SecurityException) {
                // Mode Jangan Ganggu tertentu menolak perubahan volume; bunyi tetap berjalan.
            }
        }
    }

    fun setPlaying(on: Boolean) {
        if (on == playing) return
        if (on) track.play() else track.pause()
        playing = on
    }

    fun headsetConnected(): Boolean =
        audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS).any { it.type in HEADSET_TYPES }

    /** Sedang menelepon (biasa atau VoIP): alarm dijeda (08 §4). Tidak butuh izin telepon. */
    fun inCall(): Boolean = audio.mode == AudioManager.MODE_IN_CALL || audio.mode == AudioManager.MODE_IN_COMMUNICATION

    fun release() {
        runCatching { track.stop() }
        track.release()
        playing = false
        runCatching { audio.setStreamVolume(AudioManager.STREAM_ALARM, originalVolume, 0) }
    }

    private companion object {
        val HEADSET_TYPES = setOf(
            AudioDeviceInfo.TYPE_WIRED_HEADSET,
            AudioDeviceInfo.TYPE_WIRED_HEADPHONES,
            AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
            AudioDeviceInfo.TYPE_BLUETOOTH_SCO,
            AudioDeviceInfo.TYPE_USB_HEADSET,
            AudioDeviceInfo.TYPE_BLE_HEADSET,
        )
    }
}
