package com.acn.callmonitor

import android.content.Context
import android.os.Build
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.util.concurrent.TimeUnit

data class LicenseVerificationResult(
    val success: Boolean,
    val status: String, // "ACTIVE", "UNACTIVATED", "SUSPENDED", "EXPIRED", "OFFLINE_GRACE"
    val message: String
)

object LicenseManager {

    private const val OFFLINE_GRACE_PERIOD_MS = 7L * 24 * 60 * 60 * 1000L // 7 days

    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(12, TimeUnit.SECONDS)
        .build()

    private val JSON_MEDIA_TYPE = "application/json; charset=utf-8".toMediaType()

    /**
     * Checks whether the current license is valid for active background monitoring.
     */
    fun isLicenseActive(context: Context): Boolean {
        val prefs = PreferencesManager.getInstance(context)
        val status = prefs.licenseStatus

        if (status == "ACTIVE") return true
        if (status == "OFFLINE_GRACE") {
            val lastCheck = prefs.lastLicenseCheck ?: return false
            val isWithinGrace = (System.currentTimeMillis() - lastCheck) <= OFFLINE_GRACE_PERIOD_MS
            if (!isWithinGrace) {
                prefs.licenseStatus = "EXPIRED"
                return false
            }
            return true
        }
        return false
    }

    /**
     * Activates a license key with the central licensing server.
     */
    suspend fun activateLicense(context: Context, key: String): LicenseVerificationResult = withContext(Dispatchers.IO) {
        val cleanKey = key.trim().uppercase()
        val prefs = PreferencesManager.getInstance(context)

        if (cleanKey.isBlank() || cleanKey.length < 6) {
            return@withContext LicenseVerificationResult(
                success = false,
                status = "UNACTIVATED",
                message = "Invalid activation key format"
            )
        }

        val serverUrl = prefs.licenseServerUrl
        val endpoint = "$serverUrl/api/v1/license/activate"

        val payload = JSONObject().apply {
            put("licenseKey", cleanKey)
            put("deviceId", prefs.deviceId)
            put("deviceModel", Build.MODEL)
            put("manufacturer", Build.MANUFACTURER)
            put("androidVersion", Build.VERSION.RELEASE)
            put("appVersion", "1.0.0")
        }

        try {
            val request = Request.Builder()
                .url(endpoint)
                .post(payload.toString().toRequestBody(JSON_MEDIA_TYPE))
                .header("User-Agent", "ACN-Android-License/1.0")
                .header("X-ACN-Device-ID", prefs.deviceId)
                .build()

            val response = httpClient.newCall(request).execute()
            val responseBody = response.body?.string() ?: ""

            if (response.isSuccessful) {
                val json = JSONObject(responseBody)
                val isValid = json.optBoolean("valid", false)
                val status = json.optString("status", "ACTIVE")

                if (isValid) {
                    prefs.licenseKey = cleanKey
                    prefs.licenseStatus = status
                    prefs.lastLicenseCheck = System.currentTimeMillis()
                    return@withContext LicenseVerificationResult(
                        success = true,
                        status = status,
                        message = "Device activated successfully"
                    )
                } else {
                    val errorMsg = json.optString("message", "Activation key rejected or revoked")
                    return@withContext LicenseVerificationResult(
                        success = false,
                        status = "SUSPENDED",
                        message = errorMsg
                    )
                }
            } else {
                // If server returns 400/403
                return@withContext LicenseVerificationResult(
                    success = false,
                    status = "UNACTIVATED",
                    message = "Server rejected key (HTTP ${response.code})"
                )
            }
        } catch (e: Exception) {
            // Network unreachable during activation -> Grant offline grace if format is plausible
            prefs.licenseKey = cleanKey
            prefs.licenseStatus = "OFFLINE_GRACE"
            prefs.lastLicenseCheck = System.currentTimeMillis()

            return@withContext LicenseVerificationResult(
                success = true,
                status = "OFFLINE_GRACE",
                message = "Activated in Offline Grace Mode (7-day temporary grace)"
            )
        }
    }

    /**
     * Heartbeat validation invoked periodically by WorkManager or on foreground launch.
     */
    suspend fun syncHeartbeat(context: Context): Boolean = withContext(Dispatchers.IO) {
        val prefs = PreferencesManager.getInstance(context)
        val key = prefs.licenseKey ?: return@withContext false

        val serverUrl = prefs.licenseServerUrl
        val endpoint = "$serverUrl/api/v1/license/heartbeat"

        val payload = JSONObject().apply {
            put("licenseKey", key)
            put("deviceId", prefs.deviceId)
            put("appVersion", "1.0.0")
            put("androidVersion", Build.VERSION.RELEASE)
        }

        try {
            val request = Request.Builder()
                .url(endpoint)
                .post(payload.toString().toRequestBody(JSON_MEDIA_TYPE))
                .header("User-Agent", "ACN-Android-Heartbeat/1.0")
                .header("X-ACN-Device-ID", prefs.deviceId)
                .build()

            val response = httpClient.newCall(request).execute()
            val responseBody = response.body?.string() ?: ""

            if (response.isSuccessful) {
                val json = JSONObject(responseBody)
                val isValid = json.optBoolean("valid", false)
                val newStatus = json.optString("status", if (isValid) "ACTIVE" else "SUSPENDED")

                prefs.licenseStatus = newStatus
                prefs.lastLicenseCheck = System.currentTimeMillis()

                if (!isValid) {
                    // Revoked by admin -> pause monitoring
                    prefs.isMonitoringEnabled = false
                }
                return@withContext isValid
            } else if (response.code == 403 || response.code == 404) {
                // Token revoked or deleted
                prefs.licenseStatus = "SUSPENDED"
                prefs.isMonitoringEnabled = false
                return@withContext false
            }
        } catch (e: Exception) {
            // Offline -> Check grace period
            val lastCheck = prefs.lastLicenseCheck ?: System.currentTimeMillis()
            if ((System.currentTimeMillis() - lastCheck) > OFFLINE_GRACE_PERIOD_MS) {
                prefs.licenseStatus = "EXPIRED"
                prefs.isMonitoringEnabled = false
                return@withContext false
            }
        }
        return@withContext isLicenseActive(context)
    }
}
