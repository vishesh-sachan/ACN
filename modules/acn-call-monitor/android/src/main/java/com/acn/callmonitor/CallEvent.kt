package com.acn.callmonitor

import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID

/**
 * Normalized ACN Call Event model representing the exact payload sent to Webhooks.
 */
data class CallEvent(
    val eventId: String = UUID.randomUUID().toString(),
    val eventType: String, // incoming_answered, incoming_missed, incoming_rejected, outgoing_answered, outgoing_cancelled
    val direction: String, // inbound | outbound
    val phoneNumber: String, // Remote customer phone number
    val remotePhoneNumber: String = phoneNumber,
    val monitoredPhoneNumber: String? = null, // The device's own SIM number that handled the call
    val timestamp: String, // ISO-8601 formatted with timezone offset (e.g. 2026-08-28T09:30:15.000Z)
    val durationSeconds: Int, // Duration of call in seconds
    val simSlot: Int = 0, // 0 for SIM 1, 1 for SIM 2
    val simCarrier: String? = null, // e.g. Jio, Airtel, Verizon
    val simDisplayName: String? = "SIM ${simSlot + 1}", // User-friendly SIM label
    val source: String = "android"
) {
    fun toJsonObject(): JSONObject {
        val json = JSONObject()
        json.put("eventId", eventId)
        json.put("eventType", eventType)
        json.put("direction", direction)
        
        // Remote caller/callee number
        json.put("remotePhoneNumber", remotePhoneNumber)
        json.put("phoneNumber", phoneNumber)
        
        // Monitored device SIM number
        json.put("monitoredPhoneNumber", if (!monitoredPhoneNumber.isNullOrBlank()) monitoredPhoneNumber else JSONObject.NULL)
        
        // SIM Metadata
        json.put("simSlot", simSlot)
        json.put("simCarrier", if (!simCarrier.isNullOrBlank()) simCarrier else JSONObject.NULL)
        json.put("simDisplayName", if (!simDisplayName.isNullOrBlank()) simDisplayName else "SIM ${simSlot + 1}")

        json.put("timestamp", timestamp)
        json.put("durationSeconds", durationSeconds)
        json.put("source", source)
        return json
    }

    fun toJsonString(): String {
        return toJsonObject().toString()
    }

    companion object {
        fun formatIso8601(epochMs: Long): String {
            val date = Date(epochMs)
            val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSXXX", Locale.getDefault())
            return sdf.format(date)
        }

        fun fromJsonObject(json: JSONObject): CallEvent {
            val rawPhone = json.optString("remotePhoneNumber", json.optString("phoneNumber", "UNKNOWN"))
            val slot = json.optInt("simSlot", 0)
            return CallEvent(
                eventId = json.optString("eventId", UUID.randomUUID().toString()),
                eventType = json.optString("eventType", "unknown"),
                direction = json.optString("direction", "inbound"),
                phoneNumber = rawPhone,
                remotePhoneNumber = rawPhone,
                monitoredPhoneNumber = if (json.isNull("monitoredPhoneNumber")) null else json.optString("monitoredPhoneNumber").takeIf { it.isNotBlank() },
                timestamp = json.optString("timestamp", formatIso8601(System.currentTimeMillis())),
                durationSeconds = json.optInt("durationSeconds", 0),
                simSlot = slot,
                simCarrier = if (json.isNull("simCarrier")) null else json.optString("simCarrier").takeIf { it.isNotBlank() },
                simDisplayName = json.optString("simDisplayName", "SIM ${slot + 1}"),
                source = json.optString("source", "android")
            )
        }

        fun createTestEvent(): CallEvent {
            return CallEvent(
                eventId = UUID.randomUUID().toString(),
                eventType = "incoming_answered",
                direction = "inbound",
                phoneNumber = "+18005550199",
                remotePhoneNumber = "+18005550199",
                monitoredPhoneNumber = "+18005550100",
                timestamp = formatIso8601(System.currentTimeMillis()),
                durationSeconds = 42,
                simSlot = 0,
                simCarrier = "ACN Network",
                simDisplayName = "SIM 1",
                source = "android_test"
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
    val remotePhoneNumber: String = phoneNumber,
    val monitoredPhoneNumber: String? = null,
    val timestamp: String,
    val durationSeconds: Int,
    val simSlot: Int = 0,
    val simCarrier: String? = null,
    val simDisplayName: String? = "SIM ${simSlot + 1}",
    val source: String = "android",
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
            "remotePhoneNumber" to remotePhoneNumber,
            "monitoredPhoneNumber" to monitoredPhoneNumber,
            "timestamp" to timestamp,
            "durationSeconds" to durationSeconds,
            "simSlot" to simSlot,
            "simCarrier" to simCarrier,
            "simDisplayName" to simDisplayName,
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
