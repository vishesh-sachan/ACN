package com.acn.callmonitor

import android.content.Context
import android.content.SharedPreferences

class PreferencesManager private constructor(context: Context) {

    private val prefs: SharedPreferences = context.applicationContext.getSharedPreferences(
        PREFS_NAME,
        Context.MODE_PRIVATE
    )

    companion object {
        private const val PREFS_NAME = "acn_call_monitor_prefs"

        private const val KEY_WEBHOOK_URL = "webhook_url"
        private const val KEY_AUTH_TOKEN = "auth_token"
        private const val KEY_MONITORING_ENABLED = "monitoring_enabled"
        private const val KEY_MONITORED_SIM = "monitored_sim" // "ALL", "SIM_1", "SIM_2"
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

    var isMonitoringEnabled: Boolean
        get() = prefs.getBoolean(KEY_MONITORING_ENABLED, true)
        set(value) = prefs.edit().putBoolean(KEY_MONITORING_ENABLED, value).apply()

    var monitoredSim: String
        get() = prefs.getString(KEY_MONITORED_SIM, "ALL") ?: "ALL"
        set(value) = prefs.edit().putString(KEY_MONITORED_SIM, value).apply()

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
            "isMonitoringEnabled" to isMonitoringEnabled,
            "monitoredSim" to monitoredSim,
            "lastSuccessfulSync" to lastSuccessfulSync,
            "lastFailedSync" to lastFailedSync,
            "lastSyncError" to lastSyncError
        )
    }
}
