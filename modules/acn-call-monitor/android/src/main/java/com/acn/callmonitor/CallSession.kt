package com.acn.callmonitor

import java.util.UUID

enum class CallState {
    IDLE,
    RINGING,
    OUTGOING,
    OFFHOOK,
    ENDED
}

data class CallSession(
    val sessionId: String = UUID.randomUUID().toString(),
    var direction: String = "inbound", // "inbound" or "outbound"
    var phoneNumber: String? = null,
    var simSlot: Int = -1,
    var startedAt: Long = System.currentTimeMillis(),
    var ringingAt: Long? = null,
    var offHookAt: Long? = null,
    var endedAt: Long? = null,
    var state: CallState = CallState.IDLE,
    var wasRinging: Boolean = false,
    var wasOffHook: Boolean = false,
    var isCallWaiting: Boolean = false
) {
    fun calculateDurationSeconds(): Int {
        val start = offHookAt ?: return 0
        val end = endedAt ?: System.currentTimeMillis()
        val durationMs = end - start
        return if (durationMs > 0) (durationMs / 1000).toInt() else 0
    }
}
