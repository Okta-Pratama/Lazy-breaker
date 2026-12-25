package com.oktapratama.lazybreaker.print

import android.content.Context
import android.print.PrintAttributes
import android.print.PrintManager
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** `PrintPort`: dialog cetak Android untuk halaman yang sedang tampil; "Simpan sebagai PDF" ada di sana. */
@CapacitorPlugin(name = "Print")
class PrintPlugin : Plugin() {
    @PluginMethod
    fun print(call: PluginCall) {
        val title = call.getString("title") ?: "Lazybreaker"
        activity.runOnUiThread {
            val manager = activity.getSystemService(Context.PRINT_SERVICE) as? PrintManager
            if (manager == null) {
                call.reject("Perangkat ini tidak punya layanan cetak", "print_unavailable")
            } else {
                manager.print(
                    title,
                    bridge.webView.createPrintDocumentAdapter(title),
                    PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A5).build(),
                )
                call.resolve()
            }
        }
    }
}
