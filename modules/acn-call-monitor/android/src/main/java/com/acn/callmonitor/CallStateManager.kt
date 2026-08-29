package com.acn.callmonitor

import android.content.Context
import android.telephony.TelephonyManager
import java.util.concurrent.locks.ReentrantLock
import kotlin.concurrent.withLock

class CallStateManager private constructor(private val context: Context) {

    private val lock = ReentrantLock()
    private var primarySession: CallSession? = null
    private var incomingWaitingSession: CallSession? = null
    private var lastObservedState: String = TelephonyManager.EXTRA_STATE_IDLE
    private var lastStateChangeTimestamp: Long = 0L

    private val reconciler = CallLogReconciler(context)
    private val prefs = PreferencesManager.getInstance(context)

    companion object {
        @Volatile
        private var INSTANCE: CallStateManager? = null

        fun getInstance(context: Context): CallStateManager {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: CallStateManager(context.applicationContext).also { INSTANCE = it }
            }
        }
    }

    /**
     * Handles TelephonyManager PHONE_STATE changes.
     */
    fun onPhoneStateChanged(stateString: String?, incomingNumber: String?, slotId: Int = -1) {
        if (stateString.isNullOrBlank()) return
        if (!prefs.isMonitoringEnabled) {
            primarySession = null
            incomingWaitingSession = null
            return
        }

        lock.withLock {
            val now = System.currentTimeMillis()

            // Filter out duplicate rapid broadcasts unless in call-waiting transition
            if (stateString == lastObservedState && (now - lastStateChangeTimestamp) < 250L && incomingWaitingSession == null) {
                return
            }

            lastObservedState = stateString
            lastStateChangeTimestamp = now

            when (stateString) {
                TelephonyManager.EXTRA_STATE_RINGING -> {
                    handleRinging(incomingNumber, slotId, now)
                }
                TelephonyManager.EXTRA_STATE_OFFHOOK -> {
                    handleOffHook(incomingNumber, slotId, now)
                }
                TelephonyManager.EXTRA_STATE_IDLE -> {
                    handleIdle(now)
                }
            }
        }
    }

    /**
     * Handles outgoing number if captured via legacy broadcast.
     */
    fun onOutgoingCallInitiated(outgoingNumber: String?, slotId: Int = -1) {
        if (!prefs.isMonitoringEnabled) return
        lock.withLock {
            val session = primarySession ?: CallSession().also { primarySession = it }
            session.direction = "outbound"
            session.simSlot = slotId
            session.startedAt = System.currentTimeMillis()
            if (!outgoingNumber.isNullOrBlank()) {
                session.phoneNumber = PhoneNumberNormalizer.normalize(outgoingNumber)
            }
        }
    }

    /**
     * Checks if a phone number is currently part of an in-progress active telephony session.
     */
    fun isNumberInActiveSession(normalizedNumber: String?): Boolean {
        if (normalizedNumber.isNullOrBlank() || normalizedNumber == "UNKNOWN" || normalizedNumber == "PRIVATE") {
            return false
        }
        lock.withLock {
            val primary = primarySession
            if (primary != null && primary.phoneNumber != null &&
                PhoneNumberNormalizer.areEqual(primary.phoneNumber, normalizedNumber)) {
                return true
            }
            val waiting = incomingWaitingSession
            if (waiting != null && waiting.phoneNumber != null &&
                PhoneNumberNormalizer.areEqual(waiting.phoneNumber, normalizedNumber)) {
                return true
            }
            return false
        }
    }

    /**
     * Handles device boot completion.
     */
    fun onBoot() {
        if (prefs.isMonitoringEnabled) {
            WebhookSyncManager.getInstance(context).scheduleBackgroundSync()
        }
    }

    private fun handleRinging(incomingNumber: String?, slotId: Int, timestamp: Long) {
        val currentPrimary = primarySession

        if (currentPrimary != null && currentPrimary.state == CallState.OFFHOOK) {
            // CALL WAITING: An incoming call arrived while already in an active call
            val waitingSession = CallSession(
                direction = "inbound",
                simSlot = slotId,
                startedAt = timestamp,
                ringingAt = timestamp,
                state = CallState.RINGING,
                wasRinging = true,
                isCallWaiting = true
            )
            if (!incomingNumber.isNullOrBlank()) {
                waitingSession.phoneNumber = PhoneNumberNormalizer.normalize(incomingNumber)
            }
            incomingWaitingSession = waitingSession
        } else {
            // Standard Incoming Ringing
            val session = currentPrimary ?: CallSession().also { primarySession = it }
            session.direction = "inbound"
            session.state = CallState.RINGING
            session.ringingAt = timestamp
            session.wasRinging = true
            if (slotId >= 0) {
                session.simSlot = slotId
            }
            if (!incomingNumber.isNullOrBlank()) {
                session.phoneNumber = PhoneNumberNormalizer.normalize(incomingNumber)
            }
        }
    }

    private fun handleOffHook(incomingNumber: String?, slotId: Int, timestamp: Long) {
        val waiting = incomingWaitingSession
        if (waiting != null && waiting.state == CallState.RINGING) {
            // Call waiting was either rejected/hung up by caller, or answered
            // If incomingNumber matches waiting, it was answered; otherwise it was rejected/missed
            if (!incomingNumber.isNullOrBlank() && waiting.phoneNumber != null &&
                PhoneNumberNormalizer.areEqual(incomingNumber, waiting.phoneNumber!!)) {
                // Call waiting was answered
                waiting.state = CallState.OFFHOOK
                waiting.offHookAt = timestamp
                waiting.wasOffHook = true
            } else {
                // Call waiting caller hung up while primary call remained offhook -> reconcile as missed call
                waiting.endedAt = timestamp
                waiting.state = CallState.ENDED
                if (waiting.wasRinging || waiting.wasOffHook) {
                    reconciler.reconcileCallSession(waiting.copy(), initialDelayMs = 800L)
                }
                incomingWaitingSession = null
            }
        }

        var session = primarySession
        if (session == null) {
            // Outbound call or direct off-hook without prior ringing
            session = CallSession(
                direction = "outbound",
                simSlot = slotId,
                startedAt = timestamp,
                offHookAt = timestamp,
                state = CallState.OFFHOOK,
                wasOffHook = true
            )
            if (!incomingNumber.isNullOrBlank()) {
                session.phoneNumber = PhoneNumberNormalizer.normalize(incomingNumber)
            }
            primarySession = session
        } else {
            // Transition from RINGING to OFFHOOK (Call Answered)
            session.state = CallState.OFFHOOK
            if (session.offHookAt == null) {
                session.offHookAt = timestamp
            }
            session.wasOffHook = true
            if (slotId >= 0 && session.simSlot < 0) {
                session.simSlot = slotId
            }
            if (session.phoneNumber == null && !incomingNumber.isNullOrBlank()) {
                session.phoneNumber = PhoneNumberNormalizer.normalize(incomingNumber)
            }
        }
    }

    private fun handleIdle(timestamp: Long) {
        // Reconcile primary call session ONLY if it was active
        primarySession?.let { session ->
            if (session.wasRinging || session.wasOffHook) {
                session.endedAt = timestamp
                session.state = CallState.ENDED
                reconciler.reconcileCallSession(session.copy(), initialDelayMs = 800L)
            }
        }
        primarySession = null

        // Reconcile any unhandled call waiting session ONLY if it was active
        incomingWaitingSession?.let { waiting ->
            if (waiting.wasRinging || waiting.wasOffHook) {
                waiting.endedAt = timestamp
                waiting.state = CallState.ENDED
                reconciler.reconcileCallSession(waiting.copy(), initialDelayMs = 800L)
            }
        }
        incomingWaitingSession = null
    }
}
