package com.acn.callmonitor

import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.UUID

/**
 * Normalized ACN Call Event model representing the exact payload sent to Webhooks.
 */
data class CallEvent(
    val eventId: String = UUID.randomUUID().toString(),
    val eventType: String, // incoming_answered, incoming_missed, incoming_rejected, outgoing_answered, outgoing_cancelled, outgoing_failed, etc.
    val direction: String, // inbound | outbound
    val phoneNumber: String, // Normalized phone number or UNKNOWN/PRIVATE
    val timestamp: String, // ISO-8601 formatted with timezone offset (e.g. 2026-08-27T21:30:00+05:30)
    val durationSeconds: Int, // Duration of call in seconds
    val simSlot: Int? = null, // 0 for SIM 1, 1 for SIM 2 if detected
    val source: String = "android"
) {
    fun toJsonObject(): JSONObject {
        val json = JSONObject()
        json.put("eventId", eventId)
        json.put("eventType", eventType)
        json.put("direction", direction)
        json.put("phoneNumber", phoneNumber)
        json.put("timestamp", timestamp)
        json.put("durationSeconds", durationSeconds)
        if (simSlot != null && simSlot >= 0) {
            json.put("simSlot", simSlot)
        }
        json.put("source", source)
        return json
    }

    fun toJsonString(): String {
        return toJsonObject().toString()
    }

    companion object {
        fun formatIso8601(epochMs: Long): String {
            val date = Date(epochMs)
            val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssXXX", Locale.getDefault())
            return sdf.format(date)
        }

        fun fromJsonObject(json: JSONObject): CallEvent {
            return CallEvent(
                eventId = json.optString("eventId", UUID.randomUUID().toString()),
                eventType = json.optString("eventType", "unknown"),
                direction = json.optString("direction", "inbound"),
                phoneNumber = json.optString("phoneNumber", "UNKNOWN"),
                timestamp = json.optString("timestamp", formatIso8601(System.currentTimeMillis())),
                durationSeconds = json.optInt("durationSeconds", 0),
                simSlot = if (json.has("simSlot")) json.getInt("simSlot") else null,
                source = json.optString("source", "android")
            )
        }
    }
}

/**
 * Represents a stored Call Event row in SQLite with synchronization metadata.
 */
data class CallEventRecord(
    val id: Long,
    val eventId: String,
    val eventType: String,
    val direction: String,
    val phoneNumber: String,
    val timestamp: String,
    val durationSeconds: Int,
    val source: String,
    val createdAt: Long,
    val syncStatus: String, // PENDING, SYNCING, SYNCED, FAILED
    val retryCount: Int,
    val lastAttemptAt: Long?,
    val errorMessage: String?,
    val payloadJson: String
) {
    fun toMap(): Map<String, Any?> {
        return mapOf(
            "id" to id,
            "eventId" to eventId,
            "eventType" to eventType,
            "direction" to direction,
            "phoneNumber" to phoneNumber,
            "timestamp" to timestamp,
            "durationSeconds" to durationSeconds,
            "source" to source,
            "createdAt" to createdAt,
            "syncStatus" to syncStatus,
            "retryCount" to retryCount,
            "lastAttemptAt" to lastAttemptAt,
            "errorMessage" to errorMessage,
            "payloadJson" to payloadJson
        )
    }
}

data class SyncCounts(
    val pending: Int,
    val synced: Int,
    val failed: Int,
    val total: Int
) {
    fun toMap(): Map<String, Int> {
        return mapOf(
            "pending" to pending,
            "synced" to synced,
            "failed" to failed,
            "total" to total
        )
    }
}
