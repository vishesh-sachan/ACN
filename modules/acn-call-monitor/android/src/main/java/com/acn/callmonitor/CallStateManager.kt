package com.acn.callmonitor

import android.content.Context
import android.telephony.TelephonyManager
import java.util.concurrent.locks.ReentrantLock
import kotlin.concurrent.withLock

class CallStateManager private constructor(private val context: Context) {

    private val lock = ReentrantLock()
    private var currentSession: CallSession? = null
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
            currentSession = null
            return
        }

        lock.withLock {
            val now = System.currentTimeMillis()

            // Deduplicate rapid consecutive duplicate broadcasts
            if (stateString == lastObservedState && (now - lastStateChangeTimestamp) < 300L) {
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
            val session = currentSession ?: CallSession().also { currentSession = it }
            session.direction = "outbound"
            session.simSlot = slotId
            session.startedAt = System.currentTimeMillis()
            if (!outgoingNumber.isNullOrBlank()) {
                session.phoneNumber = PhoneNumberNormalizer.normalize(outgoingNumber)
            }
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
        val session = currentSession ?: CallSession().also { currentSession = it }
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

    private fun handleOffHook(incomingNumber: String?, slotId: Int, timestamp: Long) {
        var session = currentSession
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
            currentSession = session
        } else {
            // Transition from RINGING or OUTGOING
            session.state = CallState.OFFHOOK
            session.offHookAt = timestamp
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
        val session = currentSession ?: return
        session.endedAt = timestamp
        session.state = CallState.ENDED

        // Reconcile ended session with Call Log after a 1.2s delay for provider to commit
        reconciler.recallSession(session.copy(), delayMs = 1200L)
        currentSession = null
    }

    private fun CallLogReconciler.recallSession(session: CallSession, delayMs: Long) {
        reconcileCallSession(session, delayMs)
    }
}
