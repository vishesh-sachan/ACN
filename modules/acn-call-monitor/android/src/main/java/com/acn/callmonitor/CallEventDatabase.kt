package com.acn.callmonitor

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import org.json.JSONObject
import java.util.concurrent.locks.ReentrantLock
import kotlin.concurrent.withLock

/**
 * Thread-safe SQLite Manager for local durable Call Event queuing.
 */
class CallEventDatabase private constructor(context: Context) {

    private val dbHelper = CallEventDbHelper(context)
    private val lock = ReentrantLock()

    companion object {
        @Volatile
        private var INSTANCE: CallEventDatabase? = null

        fun getInstance(context: Context): CallEventDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: CallEventDatabase(context.applicationContext).also { INSTANCE = it }
            }
        }
    }

    /**
     * Inserts a new CallEvent. Returns the new row ID, or -1 if failed or duplicate.
     */
    fun insertEvent(event: CallEvent, initialSyncStatus: String = "PENDING"): Long {
        lock.withLock {
            val db = dbHelper.writableDatabase
            return try {
                val values = ContentValues().apply {
                    put(CallEventDbHelper.COLUMN_EVENT_ID, event.eventId)
                    put(CallEventDbHelper.COLUMN_EVENT_TYPE, event.eventType)
                    put(CallEventDbHelper.COLUMN_DIRECTION, event.direction)
                    put(CallEventDbHelper.COLUMN_PHONE_NUMBER, event.phoneNumber)
                    put(CallEventDbHelper.COLUMN_TIMESTAMP, event.timestamp)
                    put(CallEventDbHelper.COLUMN_DURATION_SECONDS, event.durationSeconds)
                    put(CallEventDbHelper.COLUMN_SIM_SLOT, event.simSlot)
                    put(CallEventDbHelper.COLUMN_SOURCE, event.source)
                    put(CallEventDbHelper.COLUMN_CREATED_AT, System.currentTimeMillis())
                    put(CallEventDbHelper.COLUMN_SYNC_STATUS, initialSyncStatus)
                    put(CallEventDbHelper.COLUMN_RETRY_COUNT, 0)
                    put(CallEventDbHelper.COLUMN_PAYLOAD_JSON, event.toJsonString())
                }
                db.insertWithOnConflict(
                    CallEventDbHelper.TABLE_CALL_EVENTS,
                    null,
                    values,
                    SQLiteDatabase.CONFLICT_IGNORE
                )
            } catch (e: Exception) {
                -1L
            }
        }
    }

    /**
     * Checks whether an event for the given phone number and time window already exists.
     */
    fun hasRecentEvent(phoneNumber: String, createdWindowMs: Long = 10_000L): Boolean {
        lock.withLock {
            val db = dbHelper.readableDatabase
            val cutoff = System.currentTimeMillis() - createdWindowMs
            val cursor = db.query(
                CallEventDbHelper.TABLE_CALL_EVENTS,
                arrayOf(CallEventDbHelper.COLUMN_ID),
                "${CallEventDbHelper.COLUMN_PHONE_NUMBER} = ? AND ${CallEventDbHelper.COLUMN_CREATED_AT} >= ?",
                arrayOf(phoneNumber, cutoff.toString()),
                null,
                null,
                null,
                "1"
            )
            return cursor.use { it.moveToFirst() }
        }
    }

    /**
     * Fetches recent events in reverse chronological order with limit and offset.
     */
    fun getRecentEvents(limit: Int = 50, offset: Int = 0): List<CallEventRecord> {
        lock.withLock {
            val list = mutableListOf<CallEventRecord>()
            val db = dbHelper.readableDatabase
            val limitClause = if (offset > 0) "$offset, $limit" else limit.toString()
            val cursor = db.query(
                CallEventDbHelper.TABLE_CALL_EVENTS,
                null,
                null,
                null,
                null,
                null,
                "${CallEventDbHelper.COLUMN_CREATED_AT} DESC",
                limitClause
            )
            cursor.use {
                while (it.moveToNext()) {
                    list.add(cursorToRecord(it))
                }
            }
            return list
        }
    }

    /**
     * Fetches a single event by eventId.
     */
    fun getEventById(eventId: String): CallEventRecord? {
        lock.withLock {
            val db = dbHelper.readableDatabase
            val cursor = db.query(
                CallEventDbHelper.TABLE_CALL_EVENTS,
                null,
                "${CallEventDbHelper.COLUMN_EVENT_ID} = ?",
                arrayOf(eventId),
                null,
                null,
                null,
                "1"
            )
            return cursor.use {
                if (it.moveToFirst()) cursorToRecord(it) else null
            }
        }
    }

    /**
     * Fetches all events that are either PENDING or FAILED for background retry.
     */
    fun getPendingAndFailedEvents(limit: Int = 100): List<CallEventRecord> {
        lock.withLock {
            val list = mutableListOf<CallEventRecord>()
            val db = dbHelper.readableDatabase
            val cursor = db.query(
                CallEventDbHelper.TABLE_CALL_EVENTS,
                null,
                "${CallEventDbHelper.COLUMN_SYNC_STATUS} IN ('PENDING', 'FAILED')",
                null,
                null,
                null,
                "${CallEventDbHelper.COLUMN_CREATED_AT} ASC",
                limit.toString()
            )
            cursor.use {
                while (it.moveToNext()) {
                    list.add(cursorToRecord(it))
                }
            }
            return list
        }
    }

    /**
     * Updates synchronization status for an event.
     */
    fun updateSyncStatus(
        eventId: String,
        status: String, // PENDING, SYNCING, SYNCED, FAILED
        errorMessage: String? = null,
        incrementRetry: Boolean = false
    ): Boolean {
        lock.withLock {
            val db = dbHelper.writableDatabase
            return try {
                val values = ContentValues().apply {
                    put(CallEventDbHelper.COLUMN_SYNC_STATUS, status)
                    put(CallEventDbHelper.COLUMN_LAST_ATTEMPT_AT, System.currentTimeMillis())
                    if (errorMessage != null) {
                        put(CallEventDbHelper.COLUMN_ERROR_MESSAGE, errorMessage)
                    }
                }
                if (incrementRetry) {
                    db.execSQL(
                        "UPDATE ${CallEventDbHelper.TABLE_CALL_EVENTS} SET ${CallEventDbHelper.COLUMN_RETRY_COUNT} = ${CallEventDbHelper.COLUMN_RETRY_COUNT} + 1 WHERE ${CallEventDbHelper.COLUMN_EVENT_ID} = ?",
                        arrayOf(eventId)
                    )
                }
                val rows = db.update(
                    CallEventDbHelper.TABLE_CALL_EVENTS,
                    values,
                    "${CallEventDbHelper.COLUMN_EVENT_ID} = ?",
                    arrayOf(eventId)
                )
                rows > 0
            } catch (e: Exception) {
                false
            }
        }
    }

    /**
     * Resets all FAILED events back to PENDING for manual retry.
     */
    fun resetFailedToPending(): Int {
        lock.withLock {
            val db = dbHelper.writableDatabase
            return try {
                val values = ContentValues().apply {
                    put(CallEventDbHelper.COLUMN_SYNC_STATUS, "PENDING")
                    put(CallEventDbHelper.COLUMN_ERROR_MESSAGE, null as String?)
                }
                db.update(
                    CallEventDbHelper.TABLE_CALL_EVENTS,
                    values,
                    "${CallEventDbHelper.COLUMN_SYNC_STATUS} = 'FAILED'",
                    null
                )
            } catch (e: Exception) {
                0
            }
        }
    }

    /**
     * Fetches current aggregate sync metrics.
     */
    fun getSyncCounts(): SyncCounts {
        lock.withLock {
            val db = dbHelper.readableDatabase
            var pending = 0
            var synced = 0
            var failed = 0
            var total = 0

            val query = """
                SELECT ${CallEventDbHelper.COLUMN_SYNC_STATUS}, COUNT(*) 
                FROM ${CallEventDbHelper.TABLE_CALL_EVENTS} 
                GROUP BY ${CallEventDbHelper.COLUMN_SYNC_STATUS}
            """.trimIndent()

            val cursor = db.rawQuery(query, null)
            cursor.use {
                val statusCol = 0
                val countCol = 1
                while (it.moveToNext()) {
                    val status = it.getString(statusCol)
                    val count = it.getInt(countCol)
                    total += count
                    when (status) {
                        "PENDING", "SYNCING" -> pending += count
                        "SYNCED" -> synced += count
                        "FAILED" -> failed += count
                    }
                }
            }
            return SyncCounts(pending = pending, synced = synced, failed = failed, total = total)
        }
    }

    /**
     * Automatically prunes SYNCED events based on the retention policy,
     * and keeps total row count capped at maxRows (default 10,000).
     */
    fun pruneDatabase(retentionPolicy: String = "30_DAYS", maxRows: Int = 10_000): Int {
        lock.withLock {
            val db = dbHelper.writableDatabase
            var deletedCount = 0
            try {
                val now = System.currentTimeMillis()
                val cutoffMs = when (retentionPolicy) {
                    "7_DAYS" -> now - (7L * 24 * 60 * 60 * 1000L)
                    "30_DAYS" -> now - (30L * 24 * 60 * 60 * 1000L)
                    else -> null // "NEVER"
                }

                // 1. Delete SYNCED events older than the cutoff threshold
                if (cutoffMs != null) {
                    val rows = db.delete(
                        CallEventDbHelper.TABLE_CALL_EVENTS,
                        "${CallEventDbHelper.COLUMN_SYNC_STATUS} = 'SYNCED' AND ${CallEventDbHelper.COLUMN_CREATED_AT} < ?",
                        arrayOf(cutoffMs.toString())
                    )
                    deletedCount += rows
                }

                // 2. Enforce hard cap of maxRows by deleting oldest SYNCED events if over capacity
                val totalCountQuery = "SELECT COUNT(*) FROM ${CallEventDbHelper.TABLE_CALL_EVENTS}"
                val cursor = db.rawQuery(totalCountQuery, null)
                var currentTotal = 0
                cursor.use {
                    if (it.moveToFirst()) {
                        currentTotal = it.getInt(0)
                    }
                }

                if (currentTotal > maxRows) {
                    val excess = currentTotal - maxRows
                    val pruneExcessSql = """
                        DELETE FROM ${CallEventDbHelper.TABLE_CALL_EVENTS}
                        WHERE ${CallEventDbHelper.COLUMN_ID} IN (
                            SELECT ${CallEventDbHelper.COLUMN_ID} FROM ${CallEventDbHelper.TABLE_CALL_EVENTS}
                            WHERE ${CallEventDbHelper.COLUMN_SYNC_STATUS} = 'SYNCED'
                            ORDER BY ${CallEventDbHelper.COLUMN_CREATED_AT} ASC
                            LIMIT ?
                        )
                    """.trimIndent()
                    db.execSQL(pruneExcessSql, arrayOf(excess.toString()))
                }
            } catch (e: Exception) {
                // Prune non-fatal error
            }
            return deletedCount
        }
    }

    /**
     * Clears all recorded events.
     */
    fun clearAllEvents(): Int {
        lock.withLock {
            val db = dbHelper.writableDatabase
            return try {
                db.delete(CallEventDbHelper.TABLE_CALL_EVENTS, null, null)
            } catch (e: Exception) {
                0
            }
        }
    }

    private fun cursorToRecord(cursor: Cursor): CallEventRecord {
        val payloadJson = cursor.getString(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_PAYLOAD_JSON))
        var simSlot = 0
        var simCarrier: String? = null
        var simDisplayName: String? = null
        var monitoredPhoneNumber: String? = null
        var remotePhoneNumber: String? = null

        // 1. Direct database column check if present
        val simSlotIdx = cursor.getColumnIndex(CallEventDbHelper.COLUMN_SIM_SLOT)
        if (simSlotIdx >= 0 && !cursor.isNull(simSlotIdx)) {
            simSlot = cursor.getInt(simSlotIdx)
        }

        // 2. Parse payloadJson for exact stored SIM metadata & backward compatibility
        if (!payloadJson.isNullOrBlank()) {
            try {
                val json = JSONObject(payloadJson)
                if (json.has("simSlot")) {
                    simSlot = json.optInt("simSlot", simSlot)
                }
                simCarrier = if (json.isNull("simCarrier")) null else json.optString("simCarrier").takeIf { it.isNotBlank() }
                simDisplayName = if (json.isNull("simDisplayName")) null else json.optString("simDisplayName").takeIf { it.isNotBlank() }
                monitoredPhoneNumber = if (json.isNull("monitoredPhoneNumber")) null else json.optString("monitoredPhoneNumber").takeIf { it.isNotBlank() }
                remotePhoneNumber = if (json.isNull("remotePhoneNumber")) null else json.optString("remotePhoneNumber").takeIf { it.isNotBlank() }
            } catch (e: Exception) {
                // Non-fatal json parse
            }
        }

        if (simDisplayName.isNullOrBlank()) {
            simDisplayName = "SIM ${simSlot + 1}"
        }

        val phoneNumber = cursor.getString(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_PHONE_NUMBER))
        if (remotePhoneNumber.isNullOrBlank()) {
            remotePhoneNumber = phoneNumber
        }

        return CallEventRecord(
            id = cursor.getLong(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_ID)),
            eventId = cursor.getString(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_EVENT_ID)),
            eventType = cursor.getString(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_EVENT_TYPE)),
            direction = cursor.getString(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_DIRECTION)),
            phoneNumber = phoneNumber,
            remotePhoneNumber = remotePhoneNumber,
            monitoredPhoneNumber = monitoredPhoneNumber,
            timestamp = cursor.getString(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_TIMESTAMP)),
            durationSeconds = cursor.getInt(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_DURATION_SECONDS)),
            simSlot = simSlot,
            simCarrier = simCarrier,
            simDisplayName = simDisplayName,
            source = cursor.getString(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_SOURCE)),
            createdAt = cursor.getLong(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_CREATED_AT)),
            syncStatus = cursor.getString(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_SYNC_STATUS)),
            retryCount = cursor.getInt(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_RETRY_COUNT)),
            lastAttemptAt = if (cursor.isNull(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_LAST_ATTEMPT_AT))) null else cursor.getLong(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_LAST_ATTEMPT_AT)),
            errorMessage = if (cursor.isNull(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_ERROR_MESSAGE))) null else cursor.getString(cursor.getColumnIndexOrThrow(CallEventDbHelper.COLUMN_ERROR_MESSAGE)),
            payloadJson = payloadJson
        )
    }
}
