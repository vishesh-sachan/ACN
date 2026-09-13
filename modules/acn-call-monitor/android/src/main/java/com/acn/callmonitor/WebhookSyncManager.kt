package com.acn.callmonitor

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class WebhookSyncManager private constructor(private val context: Context) {

    private val db = CallEventDatabase.getInstance(context)
    private val prefs = PreferencesManager.getInstance(context)
    private val scope = CoroutineScope(Dispatchers.IO)
    private val eventQueue = Channel<CallEvent>(Channel.UNLIMITED)

    init {
        scope.launch {
            for (event in eventQueue) {
                try {
                    syncEvent(event)
                } catch (e: Exception) {
                    // Ignore dispatch errors
                }
                delay(250L) // 250ms pacing between consecutive dispatches
            }
        }
    }

    private val httpClient: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .writeTimeout(15, TimeUnit.SECONDS)
        .build()

    companion object {
        private const val JSON_MEDIA_TYPE = "application/json; charset=utf-8"
        private const val WORK_NAME_SYNC = "acn_webhook_sync_work"

        @Volatile
        private var INSTANCE: WebhookSyncManager? = null

        fun getInstance(context: Context): WebhookSyncManager {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: WebhookSyncManager(context.applicationContext).also { INSTANCE = it }
            }
        }

        var onEventSyncedListener: ((CallEvent, Boolean) -> Unit)? = null
    }

    /**
     * Enqueues a single CallEvent for sequential FIFO dispatch.
     */
    fun syncEventAsync(event: CallEvent) {
        scope.launch {
            eventQueue.send(event)
        }
    }

    suspend fun syncEvent(event: CallEvent): Boolean = withContext(Dispatchers.IO) {
        val webhookUrl = prefs.webhookUrl
        if (webhookUrl.isNullOrBlank() || !webhookUrl.startsWith("https://", ignoreCase = true)) {
            db.updateSyncStatus(event.eventId, "PENDING", "Webhook URL not configured or not HTTPS")
            return@withContext false
        }

        if (!prefs.isMonitoringEnabled) {
            db.updateSyncStatus(event.eventId, "PENDING", "Monitoring is currently paused")
            return@withContext false
        }

        if (!prefs.isWebhookEnabled) {
            db.updateSyncStatus(event.eventId, "PENDING", "Webhook delivery is currently paused")
            return@withContext false
        }

        if (!isNetworkAvailable()) {
            db.updateSyncStatus(event.eventId, "PENDING", "No internet connection available")
            scheduleBackgroundSync()
            return@withContext false
        }

        db.updateSyncStatus(event.eventId, "SYNCING")

        val rawPayload = event.toJsonString()
        val authToken = prefs.authToken
        val hmacSecret = prefs.hmacSecret ?: authToken
        val mediaType = JSON_MEDIA_TYPE.toMediaType()
        val body = rawPayload.toRequestBody(mediaType)

        val requestBuilder = Request.Builder()
            .url(webhookUrl)
            .post(body)
            .header("Content-Type", "application/json")
            .header("User-Agent", "ACN-Android/1.0")
            .header("X-ACN-Event-ID", event.eventId)

        if (!authToken.isNullOrBlank()) {
            requestBuilder.header("Authorization", "Bearer $authToken")
        }

        if (!hmacSecret.isNullOrBlank()) {
            val signature = computeHmacSha256(rawPayload, hmacSecret)
            if (signature != null) {
                requestBuilder.header("X-ACN-Signature-256", "sha256=$signature")
            }
        }

        try {
            val response = httpClient.newCall(requestBuilder.build()).execute()
            response.use { res ->
                if (res.isSuccessful) {
                    db.updateSyncStatus(event.eventId, "SYNCED")
                    prefs.lastSuccessfulSync = System.currentTimeMillis()
                    prefs.lastSyncError = null
                    
                    // Run database auto-prune according to retention policy
                    db.pruneDatabase(prefs.retentionPolicy)

                    onEventSyncedListener?.invoke(event, true)
                    true
                } else {
                    val errorMsg = "HTTP ${res.code}: ${res.message}"
                    db.updateSyncStatus(event.eventId, "FAILED", errorMsg, incrementRetry = true)
                    prefs.lastFailedSync = System.currentTimeMillis()
                    prefs.lastSyncError = errorMsg
                    scheduleBackgroundSync()
                    onEventSyncedListener?.invoke(event, false)
                    false
                }
            }
        } catch (e: Exception) {
            val errorMsg = "Network error: ${e.localizedMessage ?: e.javaClass.simpleName}"
            db.updateSyncStatus(event.eventId, "PENDING", errorMsg, incrementRetry = true)
            prefs.lastFailedSync = System.currentTimeMillis()
            prefs.lastSyncError = errorMsg
            scheduleBackgroundSync()
            onEventSyncedListener?.invoke(event, false)
            false
        }
    }

    /**
     * Synchronously processes pending/failed queue, draining all records in batches of 50.
     */
    suspend fun processQueue(): Boolean = withContext(Dispatchers.IO) {
        var allSucceeded = true
        val batchSize = 50

        while (isActive) {
            if (!isNetworkAvailable() || !prefs.isWebhookEnabled || !prefs.isMonitoringEnabled) {
                return@withContext false
            }

            val pendingEvents = db.getPendingAndFailedEvents(batchSize)
            if (pendingEvents.isEmpty()) {
                break
            }

            var batchFailures = 0
            for (record in pendingEvents) {
                if (!isActive) break
                try {
                    val json = JSONObject(record.payloadJson)
                    val event = CallEvent.fromJsonObject(json)
                    val success = syncEvent(event)
                    if (!success) {
                        allSucceeded = false
                        batchFailures++
                        if (!isNetworkAvailable()) {
                            return@withContext false
                        }
                    }
                    delay(250L) // Pacing delay during queue processing
                } catch (e: Exception) {
                    db.updateSyncStatus(record.eventId, "FAILED", "Malformed payload: ${e.message}")
                    allSucceeded = false
                    batchFailures++
                }
            }

            // Circuit breaker: If every item in this batch failed, break to avoid an infinite loop
            // and let WorkManager retry later with exponential backoff.
            if (batchFailures == pendingEvents.size) {
                break
            }
        }
        allSucceeded
    }

    /**
     * Dispatches an immediate HTTP request for a specific event by eventId.
     */
    suspend fun resendEventById(eventId: String): Boolean = withContext(Dispatchers.IO) {
        val record = db.getEventById(eventId) ?: return@withContext false
        return@withContext try {
            val json = JSONObject(record.payloadJson)
            val event = CallEvent.fromJsonObject(json)
            syncEvent(event)
        } catch (e: Exception) {
            db.updateSyncStatus(eventId, "FAILED", "Failed to parse payload: ${e.message}")
            false
        }
    }

    /**
     * Enqueues WorkManager background sync with NetworkType.CONNECTED constraint.
     */
    fun scheduleBackgroundSync() {
        try {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()

            val workRequest = OneTimeWorkRequestBuilder<WebhookSyncWorker>()
                .setConstraints(constraints)
                .build()

            WorkManager.getInstance(context).enqueueUniqueWork(
                WORK_NAME_SYNC,
                ExistingWorkPolicy.KEEP,
                workRequest
            )
        } catch (e: Exception) {
            // Ignore if WorkManager unavailable
        }
    }

    /**
     * Performs a Meta/WhatsApp style GET challenge handshake verification.
     */
    fun verifyWebhookChallenge(url: String, verifyToken: String?, challenge: String): Map<String, Any?> {
        if (url.isBlank() || !url.startsWith("https://", ignoreCase = true)) {
            return mapOf(
                "success" to false,
                "statusCode" to 0,
                "message" to "Endpoint URL must start with https://",
                "responseBody" to null
            )
        }

        val httpUrlBuilder = url.toHttpUrlOrNull()?.newBuilder()
            ?: return mapOf(
                "success" to false,
                "statusCode" to 0,
                "message" to "Malformed endpoint URL",
                "responseBody" to null
            )

        httpUrlBuilder.addQueryParameter("acn_mode", "subscribe")
        httpUrlBuilder.addQueryParameter("acn_challenge", challenge)
        if (!verifyToken.isNullOrBlank()) {
            httpUrlBuilder.addQueryParameter("acn_verify_token", verifyToken)
        }

        val fullUrl = httpUrlBuilder.build()
        val requestBuilder = Request.Builder()
            .url(fullUrl)
            .get()
            .header("User-Agent", "ACN-Webhook-Verifier/1.0")
            .header("X-ACN-Challenge", challenge)

        if (!verifyToken.isNullOrBlank()) {
            requestBuilder.header("Authorization", "Bearer $verifyToken")
        }

        return try {
            val response = httpClient.newCall(requestBuilder.build()).execute()
            response.use { res ->
                val rawBody = res.body?.string()?.trim() ?: ""
                val isChallengeMatched = matchesChallenge(rawBody, challenge)

                if (res.isSuccessful && isChallengeMatched) {
                    mapOf(
                        "success" to true,
                        "statusCode" to res.code,
                        "message" to "Challenge verified successfully (HTTP ${res.code})",
                        "responseBody" to rawBody.take(300)
                    )
                } else if (res.isSuccessful && !isChallengeMatched) {
                    mapOf(
                        "success" to false,
                        "statusCode" to res.code,
                        "message" to "Challenge mismatch: expected '$challenge', received '${rawBody.take(100)}'",
                        "responseBody" to rawBody.take(300)
                    )
                } else {
                    mapOf(
                        "success" to false,
                        "statusCode" to res.code,
                        "message" to "Server returned HTTP ${res.code}: ${res.message}",
                        "responseBody" to rawBody.take(300)
                    )
                }
            }
        } catch (e: Exception) {
            mapOf(
                "success" to false,
                "statusCode" to 0,
                "message" to "Connection error: ${e.localizedMessage ?: e.javaClass.simpleName}",
                "responseBody" to null
            )
        }
    }

    private fun matchesChallenge(body: String, challenge: String): Boolean {
        if (body == challenge) return true
        return try {
            val json = JSONObject(body)
            json.optString("challenge") == challenge ||
            json.optString("acn_challenge") == challenge ||
            json.optString("hub.challenge") == challenge
        } catch (e: Exception) {
            false
        }
    }

    /**
     * Tests webhook endpoint with a diagnostic payload synchronously.
     */
    fun testWebhook(url: String, token: String?): Map<String, Any?> {
        if (url.isBlank() || !url.startsWith("https://", ignoreCase = true)) {
            return mapOf(
                "success" to false,
                "statusCode" to 0,
                "message" to "URL must start with https://",
                "responseBody" to null
            )
        }

        val testPayload = JSONObject().apply {
            put("type", "acn_diagnostic_test")
            put("timestamp", CallEvent.formatIso8601(System.currentTimeMillis()))
            put("source", "android")
            put("message", "ACN Webhook Diagnostic Test Ping")
        }.toString()

        val mediaType = JSON_MEDIA_TYPE.toMediaType()
        val body = testPayload.toRequestBody(mediaType)

        val requestBuilder = Request.Builder()
            .url(url)
            .post(body)
            .header("Content-Type", "application/json")
            .header("User-Agent", "ACN-Android/1.0")
            .header("X-ACN-Test", "true")

        if (!token.isNullOrBlank()) {
            requestBuilder.header("Authorization", "Bearer $token")
        }

        return try {
            val response = httpClient.newCall(requestBuilder.build()).execute()
            response.use { res ->
                val resBody = res.body?.string()?.take(500)
                mapOf(
                    "success" to res.isSuccessful,
                    "statusCode" to res.code,
                    "message" to if (res.isSuccessful) "Webhook test succeeded (HTTP ${res.code})" else "Webhook test returned HTTP ${res.code}",
                    "responseBody" to resBody
                )
            }
        } catch (e: Exception) {
            mapOf(
                "success" to false,
                "statusCode" to 0,
                "message" to "Connection failed: ${e.localizedMessage ?: e.javaClass.simpleName}",
                "responseBody" to null
            )
        }
    }

    private fun computeHmacSha256(data: String, secret: String): String? {
        return try {
            val mac = javax.crypto.Mac.getInstance("HmacSHA256")
            val secretKeySpec = javax.crypto.spec.SecretKeySpec(secret.toByteArray(Charsets.UTF_8), "HmacSHA256")
            mac.init(secretKeySpec)
            val hmacBytes = mac.doFinal(data.toByteArray(Charsets.UTF_8))
            hmacBytes.joinToString("") { "%02x".format(it) }
        } catch (e: Exception) {
            null
        }
    }

    private fun isNetworkAvailable(): Boolean {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return false
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }
}
