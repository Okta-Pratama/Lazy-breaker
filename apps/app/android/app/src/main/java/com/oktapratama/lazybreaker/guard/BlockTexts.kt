package com.oktapratama.lazybreaker.guard

import android.content.Context
import com.oktapratama.lazybreaker.R

/** Judul & pesan layar blokir per alasan (04 §4.4). Teks ada di res/values (id) dan res/values-en. */
object BlockTexts {
    fun title(context: Context, reason: String, appName: String): String = when (reason) {
        "schedule_strict", "schedule_focus" -> context.getString(R.string.block_title_schedule)
        "lazy_lock" -> context.getString(R.string.block_title_lazy_lock)
        "session_focus" -> context.getString(R.string.block_title_session)
        "app_cap" -> context.getString(R.string.block_title_app_cap, appName)
        GuardService.REASON_TEST -> context.getString(R.string.block_title_test)
        else -> context.getString(R.string.block_title_quota)
    }

    fun message(context: Context, c: BlockActivity.Content): String = when (c.reason) {
        "schedule_strict" -> context.getString(R.string.block_msg_strict, c.windowTitle ?: "")
        "schedule_focus" -> context.getString(R.string.block_msg_focus, c.windowTitle ?: "")
        "lazy_lock" -> context.getString(
            R.string.block_msg_lazy_lock, c.productiveMinutes, c.requiredMinutes, c.unlockMinutes,
        )
        "session_focus" -> context.getString(R.string.block_msg_session, c.sessionName ?: "")
        "app_cap" -> context.getString(R.string.block_msg_app_cap, c.appName)
        GuardService.REASON_TEST -> context.getString(R.string.block_msg_test)
        else -> context.getString(R.string.block_msg_quota)
    }
}
