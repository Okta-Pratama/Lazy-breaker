package com.oktapratama.lazybreaker.guard

import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.view.ContextThemeWrapper
import android.view.LayoutInflater
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.TextView
import com.oktapratama.lazybreaker.R

/**
 * Cadangan layar blokir berupa jendela overlay (izin "tampil di atas aplikasi lain"), dipakai bila
 * Android menolak/menunda BlockActivity. Isinya versi ringkas: pesan + tombol ke beranda.
 * Semua method dipanggil di main thread.
 */
class BlockOverlay(private val context: Context) {
    private val windowManager = context.getSystemService(WindowManager::class.java)
    private var view: View? = null

    // Jendela overlay tidak punya induk; LayoutParams diberikan lewat addView.
    @android.annotation.SuppressLint("InflateParams")
    fun show(appName: String, reason: String) {
        if (!GuardPermissions.overlay(context)) return
        val themed = ContextThemeWrapper(context, R.style.AppTheme_Block)
        val root = view ?: LayoutInflater.from(themed).inflate(R.layout.activity_block, null).also {
            // Overlay tidak memakai windowBackground tema; beri latar sendiri.
            it.setBackgroundColor(context.getColor(R.color.guard_bg))
            windowManager.addView(it, layoutParams())
            view = it
        }
        root.findViewById<TextView>(R.id.block_title).text = BlockTexts.title(context, reason, appName)
        root.findViewById<TextView>(R.id.block_message).text = context.getString(R.string.guard_overlay_message)
        root.findViewById<View>(R.id.block_primary).visibility = View.GONE
        root.findViewById<View>(R.id.block_emergency).visibility = View.GONE
        root.findViewById<View>(R.id.block_emergency_panel).visibility = View.GONE
        root.findViewById<Button>(R.id.block_home).setOnClickListener {
            context.startActivity(
                Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            )
            hide()
        }
    }

    fun hide() {
        view?.let { runCatching { windowManager.removeView(it) } }
        view = null
    }

    private fun layoutParams() = WindowManager.LayoutParams(
        WindowManager.LayoutParams.MATCH_PARENT,
        WindowManager.LayoutParams.MATCH_PARENT,
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
        PixelFormat.OPAQUE,
    )
}
