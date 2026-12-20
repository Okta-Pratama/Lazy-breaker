package com.oktapratama.lazybreaker.wakeup

import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow

/** Kabar dalam proses: alarm dimatikan (→ plugin → JS `wakeDismissed`) dan status berbunyi. */
object WakeEvents {
    private val _dismissed = MutableSharedFlow<String>(replay = 1, extraBufferCapacity = 8)
    val dismissed: SharedFlow<String> = _dismissed

    private val _ringing = MutableStateFlow(false)
    val ringing: StateFlow<Boolean> = _ringing

    fun emitDismissed(logId: String) {
        _dismissed.tryEmit(logId)
    }

    fun setRinging(on: Boolean) {
        _ringing.value = on
    }
}
