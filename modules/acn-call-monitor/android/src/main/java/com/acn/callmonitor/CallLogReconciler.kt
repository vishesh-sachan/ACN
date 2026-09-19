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
        // Track recently reconciled CallLog IDs to avoid duplicates between poller & content observer
        private val processedCallLogIds = Collections.synchronizedSet(LinkedHashSet<Long>())
        private const val MAX_PROCESSED_IDS = 100
    }

    /**
     * Schedules progressive multi-pass asynchronous reconciliation with Android's Call Log.
     */
    fun reconcileCallSession(session: CallSession, initialDelayMs: Long = 800L) {
        scope.launch {
            // Progressive retry passes: 800ms -> 1800ms -> 3200ms -> 4800ms
            val retryDelays = longArrayOf(initialDelayMs, 1000L, 1400L, 1600L)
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

            // Fallback: If CallLog was not written by OEM even after 5s, synthesize from in-memory session
            if (!matched) {
                synthesizeSessionFallback(session)
            }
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
        var matchedSlotId: Int = -1
        var matchedSubId: Int = -1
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
            val cursor: Cursor? = try {
                context.contentResolver.query(
                    CallLog.Calls.CONTENT_URI,
                    null,
                    null,
                    null,
                    sortOrder
                )
            } catch (e: Exception) {
                context.contentResolver.query(
                    CallLog.Calls.CONTENT_URI,
                    projection,
                    null,
                    null,
                    sortOrder
                )
            }

            var seenZeroAccountId = false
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

                    if (phoneAccountId == "0") {
                        seenZeroAccountId = true
                    }

                    // Extract OEM SIM/subscription columns
                    var detectedSubId = -1
                    val subIdCols = arrayOf("subscription_id", "sub_id", "sim_id", "simid", "subscription")
                    for (col in subIdCols) {
                        val idx = it.getColumnIndex(col)
                        if (idx >= 0 && !it.isNull(idx)) {
                            val v = try { it.getInt(idx) } catch (_: Exception) { -1 }
                            if (v >= 0) {
                                detectedSubId = v
                                break
                            }
                        }
                    }

                    var detectedSlotId = -1
                    val slotCols = arrayOf("sim_slot", "slot_id", "sim_index", "slot_index", "sim_order")
                    for (col in slotCols) {
                        val idx = it.getColumnIndex(col)
                        if (idx >= 0 && !it.isNull(idx)) {
                            val v = try { it.getInt(idx) } catch (_: Exception) { -1 }
                            if (v in 0..1) {
                                detectedSlotId = v
                                break
                            }
                        }
                    }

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
                        matchedSlotId = detectedSlotId
                        matchedSubId = detectedSubId

                        // Disambiguate slot if OEM column was absent
                        if (matchedSlotId < 0 && !phoneAccountId.isNullOrBlank()) {
                            if (phoneAccountId == "0") {
                                matchedSlotId = 0
                            } else if (phoneAccountId == "2") {
                                matchedSlotId = 1
                            } else if (phoneAccountId == "1") {
                                if (seenZeroAccountId || session.simSlot == 1) {
                                    matchedSlotId = 1
                                } else if (session.simSlot == 0) {
                                    matchedSlotId = 0
                                }
                            }
                        }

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
            val effectiveSlot = if (matchedSlotId >= 0) matchedSlotId else session.simSlot
            emitCallEvent(
                eventType = eventType,
                direction = direction,
                rawNumber = rawNumber,
                durationSeconds = durationSeconds,
                timestampEpoch = timestampEpoch,
                matchedPhoneAccountId = matchedPhoneAccountId,
                hintSlot = effectiveSlot,
                hintSubId = matchedSubId
            )
            return@withContext true
        }

        return@withContext false
    }

    /**
     * Fallback when CallLog.Calls did not commit in time or was inaccessible.
     */
    private suspend fun synthesizeSessionFallback(session: CallSession) = withContext(Dispatchers.IO) {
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
            hintSlot = session.simSlot,
            hintSubId = -1
        )
    }

    private suspend fun emitCallEvent(
        eventType: String,
        direction: String,
        rawNumber: String?,
        durationSeconds: Int,
        timestampEpoch: Long,
        matchedPhoneAccountId: String?,
        hintSlot: Int,
        hintSubId: Int = -1
    ) = withContext(Dispatchers.IO) {
        // If monitoring is disabled (paused) or license is inactive, discard event completely
        if (!prefs.isMonitoringEnabled || !LicenseManager.isLicenseActive(context)) {
            return@withContext
        }

        // Resolve SIM card details (Slot 0/1, monitored phone number, carrier)
        val simDetails = SimInfoHelper.resolveSimDetails(
            context = context,
            hintSlotId = hintSlot,
            hintSubId = hintSubId,
            phoneAccountId = matchedPhoneAccountId
        )

        // Native SIM Slot Filter Rule:
        // "SIM_1" -> Only process calls on SIM 1 (slotIndex 0). Discard SIM 2 (slotIndex 1).
        // "SIM_2" -> Only process calls on SIM 2 (slotIndex 1). Discard SIM 1 (slotIndex 0).
        val monitoredSimSetting = prefs.monitoredSim
        if (monitoredSimSetting == "SIM_1" && simDetails.slotIndex != 0) {
            return@withContext
        } else if (monitoredSimSetting == "SIM_2" && simDetails.slotIndex != 1) {
            return@withContext
        }

        val normalizedNumber = PhoneNumberNormalizer.normalize(rawNumber)
        val isoTimestamp = CallEvent.formatIso8601(timestampEpoch)

        // Deduplication: Do not re-insert identical events within a 4-second window
        if (!normalizedNumber.isNullOrBlank() && normalizedNumber != "UNKNOWN" && db.hasRecentEvent(normalizedNumber, 4_000L)) {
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
