package com.acn.callmonitor

import android.content.Context
import android.content.SharedPreferences
import java.util.UUID

class PreferencesManager private constructor(context: Context) {

    private val prefs: SharedPreferences = context.applicationContext.getSharedPreferences(
        PREFS_NAME,
        Context.MODE_PRIVATE
    )

    companion object {
        private const val PREFS_NAME = "acn_call_monitor_prefs"

        private const val KEY_WEBHOOK_URL = "webhook_url"
        private const val KEY_AUTH_TOKEN = "auth_token"
        private const val KEY_HMAC_SECRET = "hmac_secret"
        private const val KEY_WEBHOOK_ENABLED = "webhook_enabled"
        private const val KEY_MONITORING_ENABLED = "monitoring_enabled"
        private const val KEY_MONITORED_SIM = "monitored_sim" // "ALL", "SIM_1", "SIM_2"
        private const val KEY_RETENTION_POLICY = "retention_policy" // "NEVER", "7_DAYS", "30_DAYS"
        private const val KEY_FOREGROUND_SERVICE = "foreground_service_enabled"
        
        // Licensing
        private const val KEY_LICENSE_KEY = "license_key"
        private const val KEY_LICENSE_STATUS = "license_status" // "UNACTIVATED", "ACTIVE", "SUSPENDED", "EXPIRED", "OFFLINE_GRACE"
        private const val KEY_LAST_LICENSE_CHECK = "last_license_check"
        private const val KEY_LICENSE_SERVER_URL = "license_server_url"
        private const val KEY_DEVICE_ID = "device_id"

        private const val KEY_LAST_SUCCESSFUL_SYNC = "last_successful_sync"
        private const val KEY_LAST_FAILED_SYNC = "last_failed_sync"
        private const val KEY_LAST_SYNC_ERROR = "last_sync_error"

        @Volatile
        private var INSTANCE: PreferencesManager? = null

        fun getInstance(context: Context): PreferencesManager {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: PreferencesManager(context.applicationContext).also { INSTANCE = it }
            }
        }
    }

    var webhookUrl: String?
        get() = prefs.getString(KEY_WEBHOOK_URL, null)
        set(value) = prefs.edit().putString(KEY_WEBHOOK_URL, value?.trim()).apply()

    var authToken: String?
        get() = prefs.getString(KEY_AUTH_TOKEN, null)
        set(value) = prefs.edit().putString(KEY_AUTH_TOKEN, value?.trim()).apply()

    var hmacSecret: String?
        get() = prefs.getString(KEY_HMAC_SECRET, null)
        set(value) = prefs.edit().putString(KEY_HMAC_SECRET, value?.trim()).apply()

    var isWebhookEnabled: Boolean
        get() = prefs.getBoolean(KEY_WEBHOOK_ENABLED, true)
        set(value) = prefs.edit().putBoolean(KEY_WEBHOOK_ENABLED, value).apply()

    var isMonitoringEnabled: Boolean
        get() = prefs.getBoolean(KEY_MONITORING_ENABLED, true)
        set(value) = prefs.edit().putBoolean(KEY_MONITORING_ENABLED, value).apply()

    var monitoredSim: String
        get() = prefs.getString(KEY_MONITORED_SIM, "ALL") ?: "ALL"
        set(value) = prefs.edit().putString(KEY_MONITORED_SIM, value).apply()

    var retentionPolicy: String
        get() = prefs.getString(KEY_RETENTION_POLICY, "30_DAYS") ?: "30_DAYS"
        set(value) = prefs.edit().putString(KEY_RETENTION_POLICY, value).apply()

    var isForegroundServiceEnabled: Boolean
        get() = prefs.getBoolean(KEY_FOREGROUND_SERVICE, false)
        set(value) = prefs.edit().putBoolean(KEY_FOREGROUND_SERVICE, value).apply()

    var licenseKey: String?
        get() = prefs.getString(KEY_LICENSE_KEY, null)
        set(value) = prefs.edit().putString(KEY_LICENSE_KEY, value?.trim()?.uppercase()).apply()

    var licenseStatus: String
        get() = prefs.getString(KEY_LICENSE_STATUS, "UNACTIVATED") ?: "UNACTIVATED"
        set(value) = prefs.edit().putString(KEY_LICENSE_STATUS, value).apply()

    var lastLicenseCheck: Long?
        get() {
            val v = prefs.getLong(KEY_LAST_LICENSE_CHECK, -1L)
            return if (v == -1L) null else v
        }
        set(value) = prefs.edit().putLong(KEY_LAST_LICENSE_CHECK, value ?: -1L).apply()

    var licenseServerUrl: String
        get() = prefs.getString(KEY_LICENSE_SERVER_URL, "https://acn.nytkode.com") ?: "https://acn.nytkode.com"
        set(value) = prefs.edit().putString(KEY_LICENSE_SERVER_URL, value?.trim()).apply()

    val deviceId: String
        get() {
            var id = prefs.getString(KEY_DEVICE_ID, null)
            if (id.isNullOrBlank()) {
                id = "acn_dev_" + UUID.randomUUID().toString().replace("-", "").take(16)
                prefs.edit().putString(KEY_DEVICE_ID, id).apply()
            }
            return id
        }

    var lastSuccessfulSync: Long?
        get() {
            val v = prefs.getLong(KEY_LAST_SUCCESSFUL_SYNC, -1L)
            return if (v == -1L) null else v
        }
        set(value) = prefs.edit().putLong(KEY_LAST_SUCCESSFUL_SYNC, value ?: -1L).apply()

    var lastFailedSync: Long?
        get() {
            val v = prefs.getLong(KEY_LAST_FAILED_SYNC, -1L)
            return if (v == -1L) null else v
        }
        set(value) = prefs.edit().putLong(KEY_LAST_FAILED_SYNC, value ?: -1L).apply()

    var lastSyncError: String?
        get() = prefs.getString(KEY_LAST_SYNC_ERROR, null)
        set(value) = prefs.edit().putString(KEY_LAST_SYNC_ERROR, value).apply()

    fun getWebhookConfigMap(): Map<String, Any?> {
        return mapOf(
            "webhookUrl" to webhookUrl,
            "authToken" to authToken,
            "hmacSecret" to hmacSecret,
            "isWebhookEnabled" to isWebhookEnabled,
            "isMonitoringEnabled" to isMonitoringEnabled,
            "monitoredSim" to monitoredSim,
            "retentionPolicy" to retentionPolicy,
            "isForegroundServiceEnabled" to isForegroundServiceEnabled,
            "licenseKey" to licenseKey,
            "licenseStatus" to licenseStatus,
            "lastLicenseCheck" to lastLicenseCheck,
            "deviceId" to deviceId,
            "lastSuccessfulSync" to lastSuccessfulSync,
            "lastFailedSync" to lastFailedSync,
            "lastSyncError" to lastSyncError
        )
    }
}
