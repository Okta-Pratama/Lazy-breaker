package com.oktapratama.lazybreaker

import android.os.Bundle
import androidx.activity.enableEdgeToEdge
import com.getcapacitor.BridgeActivity
import com.oktapratama.lazybreaker.guard.GuardPlugin
import com.oktapratama.lazybreaker.print.PrintPlugin
import com.oktapratama.lazybreaker.sound.SoundModePlugin
import com.oktapratama.lazybreaker.wakeup.WakeAlarmPlugin

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        // Plugin lokal (bukan paket npm) harus didaftarkan sebelum super.onCreate.
        registerPlugin(GuardPlugin::class.java)
        registerPlugin(WakeAlarmPlugin::class.java)
        registerPlugin(SoundModePlugin::class.java)
        registerPlugin(PrintPlugin::class.java)
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
    }
}
