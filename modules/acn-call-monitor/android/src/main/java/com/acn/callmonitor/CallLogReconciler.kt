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
import java.util.Collections
import java.util.UUID

class CallLogReconciler(private val context: Context) {

    private val db = CallEventDatabase.getInstance(context)
    private val syncManager = WebhookSyncManager.getInstance(context)
    private val prefs = PreferencesManager.getInstance(context)
    private val scope = CoroutineScope(Dispatchers.IO)

    companion object {
        // Track recently reconciled CallLog IDs to avoid duplicates
        private val processedCallLogIds = Collections.synchronizedSet(LinkedHashSet<Long>())
        // Track in-flight reconciliation session IDs to avoid concurrent duplicate runs
        private val activeSessionIds = Collections.synchronizedSet(HashSet<String>())
        private const val MAX_PROCESSED_IDS = 200
    }

    /**
     * Schedules progressive multi-pass asynchronous reconciliation with Android's Call Log for a live telephony session.
     */
    fun reconcileCallSession(session: CallSession, initialDelayMs: Long = 800L) {
        // Discard sessions that never rang or went offhook
        if (!session.wasRinging && !session.wasOffHook) {
            return
        }

        // Prevent duplicate concurrent reconciliation for the same session ID
        if (!activeSessionIds.add(session.sessionId)) {
            return
        }

        scope.launch {
            try {
                // Progressive retry passes: 800ms -> 1200ms -> 1800ms -> 2400ms
                val retryDelays = longArrayOf(initialDelayMs, 1200L, 1800L, 2400L)
                var matched = false

                for (delayMs in retryDelays) {
                    if (delayMs > 0) {
                        delay(delayMs)
                    }

                    matched = tryQueryCallLog(session)
                    if (matched) {
                        break
                    }
                }

                // Fallback: ONLY if CallLog did not record the entry after 6s, and ONLY for real identified phone calls
                if (!matched) {
                    synthesizeSessionFallback(session)
                }
            } finally {
                activeSessionIds.remove(session.sessionId)
            }
        }
    }

    /**
     * Called directly by CallLogObserver when Android's CallLog content changes.
     * Reconciles un-processed entries from CallLog WITHOUT creating fake dummy fallbacks.
     */
    suspend fun onCallLogChanged() = withContext(Dispatchers.IO) {
        val hasCallLogPermission = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.READ_CALL_LOG
        ) == PackageManager.PERMISSION_GRANTED

        if (!hasCallLogPermission || !prefs.isMonitoringEnabled) {
            return@withContext
        }

        try {
            val projection = arrayOf(
                CallLog.Calls._ID,
                CallLog.Calls.NUMBER,
                CallLog.Calls.DATE,
                CallLog.Calls.DURATION,
                CallLog.Calls.TYPE,
                CallLog.Calls.PHONE_ACCOUNT_ID
            )

            val sortOrder = "${CallLog.Calls.DATE} DESC"
            val cursor: Cursor? = context.contentResolver.query(
                CallLog.Calls.CONTENT_URI,
                projection,
                null,
                null,
                sortOrder
            )

            val now = System.currentTimeMillis()

            cursor?.use {
                var count = 0
                while (it.moveToNext() && count < 10) {
                    count++
                    val callId = it.getLong(it.getColumnIndexOrThrow(CallLog.Calls._ID))
                    val number = it.getString(it.getColumnIndexOrThrow(CallLog.Calls.NUMBER))
                    val callStartDate = it.getLong(it.getColumnIndexOrThrow(CallLog.Calls.DATE))
                    val duration = it.getLong(it.getColumnIndexOrThrow(CallLog.Calls.DURATION)).toInt()
                    val type = it.getInt(it.getColumnIndexOrThrow(CallLog.Calls.TYPE))
                    val phoneAccountIdx = it.getColumnIndex(CallLog.Calls.PHONE_ACCOUNT_ID)
                    val phoneAccountId = if (phoneAccountIdx >= 0) it.getString(phoneAccountIdx) else null

                    // Skip already processed call log entries
                    if (processedCallLogIds.contains(callId)) {
                        continue
                    }

                    // Ignore calls older than 45 seconds to avoid re-triggering historical records
                    if (callStartDate < (now - 45_000L)) {
                        markCallLogIdProcessed(callId)
                        continue
                    }

                    val normalizedNumber = PhoneNumberNormalizer.normalize(number)

                    // If CallStateManager is currently active with this number, let the active session reconcile it
                    if (CallStateManager.getInstance(context).isNumberInActiveSession(normalizedNumber)) {
                        continue
                    }

                    // Check if an event was already logged for this call within 15 seconds
                    if (db.hasRecentEvent(normalizedNumber, 15_000L)) {
                        markCallLogIdProcessed(callId)
                        continue
                    }

                    // Mark processed immediately
                    markCallLogIdProcessed(callId)

                    // Map event types
                    var direction = "inbound"
                    var eventType = "incoming_missed"
                    var durationSeconds = duration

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
                        CallLog.Calls.REJECTED_TYPE, CallLog.Calls.BLOCKED_TYPE -> {
                            direction = "inbound"
                            eventType = "incoming_rejected"
                            durationSeconds = 0
                        }
                        CallLog.Calls.ANSWERED_EXTERNALLY_TYPE -> {
                            direction = "inbound"
                            eventType = "incoming_answered"
                        }
                    }

                    emitCallEvent(
                        eventType = eventType,
                        direction = direction,
                        rawNumber = number,
                        durationSeconds = durationSeconds,
                        timestampEpoch = callStartDate,
                        matchedPhoneAccountId = phoneAccountId,
                        hintSlot = -1
                    )
                }
            }
        } catch (e: Exception) {
            // Ignore query exceptions
        }
    }

    /**
     * Attempts a single query pass against CallLog.Calls matching the given session.
     */
    private suspend fun tryQueryCallLog(session: CallSession): Boolean = withContext(Dispatchers.IO) {
        val hasCallLogPermission = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.READ_CALL_LOG
        ) == PackageManager.PERMISSION_GRANTED

        if (!hasCallLogPermission) {
            return@withContext false
        }

        var logMatched = false
        var eventType = "unknown"
        var direction = session.direction
        var rawNumber = session.phoneNumber
        var durationSeconds = session.calculateDurationSeconds()
        var timestampEpoch = session.startedAt
        var matchedPhoneAccountId: String? = null
        var matchedCallId: Long = -1L

        try {
            val projection = arrayOf(
                CallLog.Calls._ID,
                CallLog.Calls.NUMBER,
                CallLog.Calls.DATE,
                CallLog.Calls.DURATION,
                CallLog.Calls.TYPE,
                CallLog.Calls.PHONE_ACCOUNT_ID
            )

            // Look up to 20 most recent entries in descending order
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
                while (it.moveToNext() && count < 20) {
                    count++
                    val callId = it.getLong(it.getColumnIndexOrThrow(CallLog.Calls._ID))
                    val number = it.getString(it.getColumnIndexOrThrow(CallLog.Calls.NUMBER))
                    val callStartDate = it.getLong(it.getColumnIndexOrThrow(CallLog.Calls.DATE))
                    val duration = it.getLong(it.getColumnIndexOrThrow(CallLog.Calls.DURATION)).toInt()
                    val type = it.getInt(it.getColumnIndexOrThrow(CallLog.Calls.TYPE))
                    val phoneAccountIdx = it.getColumnIndex(CallLog.Calls.PHONE_ACCOUNT_ID)
                    val phoneAccountId = if (phoneAccountIdx >= 0) it.getString(phoneAccountIdx) else null

                    if (processedCallLogIds.contains(callId)) {
                        continue
                    }

                    // MATCHING LOGIC:
                    // 1. Start-time match: callStartDate vs session.startedAt (within 60s)
                    val startDiff = Math.abs(callStartDate - session.startedAt)
                    val startMatches = startDiff <= 60_000L

                    // 2. End-time match: (callStartDate + duration) vs session.endedAt (within 45s)
                    val callEndDate = callStartDate + (duration * 1000L)
                    val sessionEndTime = session.endedAt ?: (session.startedAt + (session.calculateDurationSeconds() * 1000L))
                    val endDiff = Math.abs(callEndDate - sessionEndTime)
                    val endMatches = endDiff <= 45_000L

                    // 3. Range containment: callStartDate is between (startedAt - 30s) and (endedAt + 10s)
                    val rangeMatches = callStartDate in (session.startedAt - 30_000L)..(sessionEndTime + 10_000L)

                    // 4. Phone number hint check
                    val numberMatches = if (!session.phoneNumber.isNullOrBlank() && !number.isNullOrBlank()) {
                        PhoneNumberNormalizer.areEqual(number, session.phoneNumber)
                    } else {
                        true
                    }

                    if ((startMatches || endMatches || rangeMatches) && numberMatches) {
                        logMatched = true
                        matchedCallId = callId
                        if (!number.isNullOrBlank()) {
                            rawNumber = number
                        }
                        durationSeconds = duration
                        timestampEpoch = callStartDate
                        matchedPhoneAccountId = phoneAccountId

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
                                direction = session.direction
                                eventType = if (session.wasOffHook) "${direction}_answered" else "${direction}_missed"
                            }
                        }
                        break
                    }
                }
            }
        } catch (e: Exception) {
            // Log query error fallback
        }

        if (logMatched && matchedCallId != -1L) {
            markCallLogIdProcessed(matchedCallId)
            emitCallEvent(
                eventType = eventType,
                direction = direction,
                rawNumber = rawNumber,
                durationSeconds = durationSeconds,
                timestampEpoch = timestampEpoch,
                matchedPhoneAccountId = matchedPhoneAccountId,
                hintSlot = session.simSlot
            )
            return@withContext true
        }

        return@withContext false
    }

    /**
     * Fallback when CallLog.Calls did not commit in time or was inaccessible.
     * Guarded: ONLY emits if session has a valid, non-null, non-unknown number and hasn't been emitted recently.
     */
    private suspend fun synthesizeSessionFallback(session: CallSession) = withContext(Dispatchers.IO) {
        val number = session.phoneNumber
        // Do not synthesize phantom unknown calls
        if (number.isNullOrBlank() || number.equals("UNKNOWN", ignoreCase = true) || number.equals("PRIVATE", ignoreCase = true)) {
            return@withContext
        }

        val normalized = PhoneNumberNormalizer.normalize(number)
        if (db.hasRecentEvent(normalized, 15_000L)) {
            return@withContext
        }

        val direction = session.direction
        val eventType = if (direction == "inbound") {
            if (session.wasOffHook) "incoming_answered" else "incoming_missed"
        } else {
            if (session.wasOffHook) "outgoing_answered" else "outgoing_cancelled"
        }

        val durationSeconds = if (eventType.endsWith("_answered")) session.calculateDurationSeconds() else 0

        emitCallEvent(
            eventType = eventType,
            direction = direction,
            rawNumber = session.phoneNumber,
            durationSeconds = durationSeconds,
            timestampEpoch = session.startedAt,
            matchedPhoneAccountId = null,
            hintSlot = session.simSlot
        )
    }

    private suspend fun emitCallEvent(
        eventType: String,
        direction: String,
        rawNumber: String?,
        durationSeconds: Int,
        timestampEpoch: Long,
        matchedPhoneAccountId: String?,
        hintSlot: Int
    ) = withContext(Dispatchers.IO) {
        // If monitoring is disabled (paused) or license is inactive, discard event completely
        if (!prefs.isMonitoringEnabled || !LicenseManager.isLicenseActive(context)) {
            return@withContext
        }

        val normalizedNumber = PhoneNumberNormalizer.normalize(rawNumber)
        val isoTimestamp = CallEvent.formatIso8601(timestampEpoch)

        // Strict Deduplication Window: 15 seconds
        if (db.hasRecentEvent(normalizedNumber, 15_000L)) {
            return@withContext
        }

        // Resolve SIM card details (Slot 0/1, monitored phone number, carrier)
        val simDetails = SimInfoHelper.resolveSimDetails(
            context = context,
            hintSlotId = hintSlot,
            phoneAccountId = matchedPhoneAccountId
        )

        // Native SIM Slot Filter Rule
        val monitoredSimSetting = prefs.monitoredSim
        if (monitoredSimSetting == "SIM_1" && simDetails.slotIndex != 0) {
            return@withContext
        } else if (monitoredSimSetting == "SIM_2" && simDetails.slotIndex != 1) {
            return@withContext
        }

        val callEvent = CallEvent(
            eventId = UUID.randomUUID().toString(),
            eventType = eventType,
            direction = direction,
            phoneNumber = normalizedNumber,
            remotePhoneNumber = normalizedNumber,
            monitoredPhoneNumber = simDetails.phoneNumber,
            timestamp = isoTimestamp,
            durationSeconds = durationSeconds,
            simSlot = simDetails.slotIndex,
            simCarrier = simDetails.carrierName,
            simDisplayName = simDetails.displayName,
            source = "android"
        )

        // Insert into SQLite database (durable FIFO queue)
        val rowId = db.insertEvent(callEvent, "PENDING")
        if (rowId != -1L) {
            // Attempt immediate webhook delivery
            syncManager.syncEventAsync(callEvent)
        }
    }

    private fun markCallLogIdProcessed(callId: Long) {
        processedCallLogIds.add(callId)
        if (processedCallLogIds.size > MAX_PROCESSED_IDS) {
            val iterator = processedCallLogIds.iterator()
            if (iterator.hasNext()) {
                iterator.next()
                iterator.remove()
            }
        }
    }
}
