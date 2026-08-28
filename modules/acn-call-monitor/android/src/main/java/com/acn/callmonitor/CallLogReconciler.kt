package com.acn.callmonitor

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.database.Cursor
import android.provider.CallLog
import androidx.core.content.ContextCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.UUID

class CallLogReconciler(private val context: Context) {

    private val db = CallEventDatabase.getInstance(context)
    private val syncManager = WebhookSyncManager.getInstance(context)
    private val prefs = PreferencesManager.getInstance(context)
    private val scope = CoroutineScope(Dispatchers.IO)

    /**
     * Schedules asynchronous reconciliation with Android's Call Log.
     */
    fun reconcileCallSession(session: CallSession, delayMs: Long = 1000L) {
        scope.launch {
            if (delayMs > 0) {
                delay(delayMs)
            }
            reconcileInternal(session)
        }
    }

    private suspend fun reconcileInternal(session: CallSession) = withContext(Dispatchers.IO) {
        var eventType = "unknown"
        var direction = session.direction
        var rawNumber = session.phoneNumber
        var durationSeconds = session.calculateDurationSeconds()
        var timestampEpoch = session.startedAt
        var simSlot: Int? = if (session.simSlot >= 0) session.simSlot else null

        val hasCallLogPermission = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.READ_CALL_LOG
        ) == PackageManager.PERMISSION_GRANTED

        var logMatched = false

        if (hasCallLogPermission) {
            try {
                val projection = arrayOf(
                    CallLog.Calls._ID,
                    CallLog.Calls.NUMBER,
                    CallLog.Calls.DATE,
                    CallLog.Calls.DURATION,
                    CallLog.Calls.TYPE
                )

                val sortOrder = "${CallLog.Calls.DATE} DESC"
                val cursor: Cursor? = context.contentResolver.query(
                    CallLog.Calls.CONTENT_URI,
                    projection,
                    null,
                    null,
                    sortOrder
                )

                cursor?.use {
                    var count = 0
                    while (it.moveToNext() && count < 10) {
                        count++
                        val number = it.getString(it.getColumnIndexOrThrow(CallLog.Calls.NUMBER))
                        val date = it.getLong(it.getColumnIndexOrThrow(CallLog.Calls.DATE))
                        val duration = it.getLong(it.getColumnIndexOrThrow(CallLog.Calls.DURATION)).toInt()
                        val type = it.getInt(it.getColumnIndexOrThrow(CallLog.Calls.TYPE))

                        // Match window: within 45 seconds of session startedAt or endedAt
                        val refTime = session.endedAt ?: session.startedAt
                        val diff = Math.abs(date - refTime)
                        if (diff < 45_000L) {
                            logMatched = true
                            if (!number.isNullOrBlank()) {
                                rawNumber = number
                            }
                            durationSeconds = duration
                            timestampEpoch = date

                            when (type) {
                                CallLog.Calls.INCOMING_TYPE -> {
                                    direction = "inbound"
                                    eventType = "incoming_answered"
                                }
                                CallLog.Calls.OUTGOING_TYPE -> {
                                    direction = "outbound"
                                    eventType = if (durationSeconds > 0) "outgoing_answered" else "outgoing_cancelled"
                                }
                                CallLog.Calls.MISSED_TYPE -> {
                                    direction = "inbound"
                                    eventType = "incoming_missed"
                                    durationSeconds = 0
                                }
                                CallLog.Calls.VOICEMAIL_TYPE -> {
                                    direction = "inbound"
                                    eventType = "incoming_missed"
                                }
                                CallLog.Calls.REJECTED_TYPE -> {
                                    direction = "inbound"
                                    eventType = "incoming_rejected"
                                    durationSeconds = 0
                                }
                                CallLog.Calls.BLOCKED_TYPE -> {
                                    direction = "inbound"
                                    eventType = "incoming_rejected"
                                    durationSeconds = 0
                                }
                                CallLog.Calls.ANSWERED_EXTERNALLY_TYPE -> {
                                    direction = "inbound"
                                    eventType = "incoming_answered"
                                }
                                else -> {
                                    // Fallback to session deduced type
                                }
                            }
                            break
                        }
                    }
                }
            } catch (e: Exception) {
                // CallLog query failed, fallback to state machine
            }
        }

        // Fallback to session state machine if call log was not matched
        if (!logMatched || eventType == "unknown") {
            if (session.direction == "inbound") {
                direction = "inbound"
                eventType = if (session.wasOffHook) {
                    "incoming_answered"
                } else if (session.wasRinging) {
                    "incoming_missed"
                } else {
                    "incoming"
                }
            } else {
                direction = "outbound"
                eventType = if (session.wasOffHook) {
                    "outgoing_answered"
                } else {
                    "outgoing_cancelled"
                }
            }
        }

        val normalizedNumber = PhoneNumberNormalizer.normalize(rawNumber)
        val isoTimestamp = CallEvent.formatIso8601(timestampEpoch)

        // Deduplication check: Do not insert duplicate events within a 5-second window for same number
        if (db.hasRecentEvent(normalizedNumber, 5_000L)) {
            return@withContext
        }

        val callEvent = CallEvent(
            eventId = UUID.randomUUID().toString(),
            eventType = eventType,
            direction = direction,
            phoneNumber = normalizedNumber,
            timestamp = isoTimestamp,
            durationSeconds = durationSeconds,
            simSlot = simSlot,
            source = "android"
        )

        // If monitoring is disabled (paused), discard event completely without saving to SQLite
        if (!prefs.isMonitoringEnabled) {
            return@withContext
        }

        // Insert into SQLite database (durable FIFO queue)
        val rowId = db.insertEvent(callEvent, "PENDING")
        if (rowId != -1L) {
            // Attempt immediate webhook delivery
            syncManager.syncEventAsync(callEvent)
        }
    }
}
