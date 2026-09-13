package com.acn.callmonitor

import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking

class ACNCallMonitorModule : Module() {

    private val moduleScope = CoroutineScope(Dispatchers.Main)

    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("React Application Context is null")

    override fun definition() = ModuleDefinition {
        Name("ACNCallMonitor")

        Events("onCallEvent", "onSyncStatusChanged")

        OnCreate {
            WebhookSyncManager.onEventSyncedListener = { event, success ->
                moduleScope.launch {
                    try {
                        this@ACNCallMonitorModule.sendEvent(
                            "onCallEvent",
                            mapOf(
                                "eventId" to event.eventId,
                                "eventType" to event.eventType,
                                "direction" to event.direction,
                                "phoneNumber" to event.phoneNumber,
                                "timestamp" to event.timestamp,
                                "durationSeconds" to event.durationSeconds,
                                "source" to event.source,
                                "success" to success
                            )
                        )
                        val db = CallEventDatabase.getInstance(context)
                        this@ACNCallMonitorModule.sendEvent(
                            "onSyncStatusChanged",
                            db.getSyncCounts().toMap()
                        )
                    } catch (e: Exception) {
                        // Ignore event emission errors if JS context not active
                    }
                }
            }

            CallLogObserver.startObserving(context)
            LicenseHeartbeatWorker.schedule(context)

            val prefs = PreferencesManager.getInstance(context)
            if (prefs.isForegroundServiceEnabled && prefs.isMonitoringEnabled) {
                CallMonitorForegroundService.start(context)
            }
        }

        OnDestroy {
            WebhookSyncManager.onEventSyncedListener = null
        }

        AsyncFunction("startMonitoring") {
            val prefs = PreferencesManager.getInstance(context)
            prefs.isMonitoringEnabled = true
            CallLogObserver.startObserving(context)
            if (prefs.isForegroundServiceEnabled) {
                CallMonitorForegroundService.start(context)
            }
            WebhookSyncManager.getInstance(context).scheduleBackgroundSync()
            true
        }

        AsyncFunction("stopMonitoring") {
            val prefs = PreferencesManager.getInstance(context)
            prefs.isMonitoringEnabled = false
            CallMonitorForegroundService.stop(context)
            true
        }

        AsyncFunction("getMonitoringStatus") {
            val prefs = PreferencesManager.getInstance(context)
            val hasPhoneState = DiagnosticsHelper.getPermissionsStatus(context)["readPhoneState"] == true
            val hasCallLog = DiagnosticsHelper.getPermissionsStatus(context)["readCallLog"] == true
            val isLicenseActive = LicenseManager.isLicenseActive(context)

            mapOf(
                "isEnabled" to prefs.isMonitoringEnabled,
                "isActive" to (prefs.isMonitoringEnabled && hasPhoneState && hasCallLog && isLicenseActive),
                "isLicenseActive" to isLicenseActive,
                "licenseStatus" to prefs.licenseStatus
            )
        }

        AsyncFunction("getPermissionsStatus") {
            DiagnosticsHelper.getPermissionsStatus(context)
        }

        AsyncFunction("getWebhookConfig") {
            val prefs = PreferencesManager.getInstance(context)
            prefs.getWebhookConfigMap()
        }

        AsyncFunction("saveWebhookConfig") { webhookUrl: String?, authToken: String? ->
            val prefs = PreferencesManager.getInstance(context)
            prefs.webhookUrl = webhookUrl
            prefs.authToken = authToken
            true
        }

        AsyncFunction("setWebhookEnabled") { enabled: Boolean ->
            val prefs = PreferencesManager.getInstance(context)
            prefs.isWebhookEnabled = enabled
            if (enabled) {
                WebhookSyncManager.getInstance(context).scheduleBackgroundSync()
            }
            true
        }

        AsyncFunction("setMonitoredSim") { simSetting: String ->
            val prefs = PreferencesManager.getInstance(context)
            prefs.monitoredSim = simSetting
            true
        }

        AsyncFunction("getMonitoredSim") {
            val prefs = PreferencesManager.getInstance(context)
            prefs.monitoredSim
        }

        // Licensing Methods
        AsyncFunction("activateLicense") { key: String ->
            val result = runBlocking(Dispatchers.IO) {
                LicenseManager.activateLicense(context, key)
            }
            mapOf(
                "success" to result.success,
                "status" to result.status,
                "message" to result.message
            )
        }

        AsyncFunction("deactivateLicense") {
            val prefs = PreferencesManager.getInstance(context)
            prefs.licenseKey = null
            prefs.licenseStatus = "UNACTIVATED"
            prefs.isMonitoringEnabled = false
            CallMonitorForegroundService.stop(context)
            true
        }

        AsyncFunction("getLicenseStatus") {
            val prefs = PreferencesManager.getInstance(context)
            mapOf(
                "licenseKey" to prefs.licenseKey,
                "licenseStatus" to prefs.licenseStatus,
                "isLicenseActive" to LicenseManager.isLicenseActive(context),
                "deviceId" to prefs.deviceId,
                "lastCheck" to prefs.lastLicenseCheck
            )
        }

        AsyncFunction("syncLicenseHeartbeat") {
            runBlocking(Dispatchers.IO) {
                LicenseManager.syncHeartbeat(context)
            }
        }

        AsyncFunction("getDeviceId") {
            PreferencesManager.getInstance(context).deviceId
        }

        // Data Retention Policy
        AsyncFunction("getRetentionPolicy") {
            PreferencesManager.getInstance(context).retentionPolicy
        }

        AsyncFunction("setRetentionPolicy") { policy: String ->
            val prefs = PreferencesManager.getInstance(context)
            prefs.retentionPolicy = policy
            val db = CallEventDatabase.getInstance(context)
            db.pruneDatabase(policy)
            true
        }

        // Anti-Kill Foreground Service
        AsyncFunction("isForegroundServiceEnabled") {
            PreferencesManager.getInstance(context).isForegroundServiceEnabled
        }

        AsyncFunction("setForegroundServiceEnabled") { enabled: Boolean ->
            val prefs = PreferencesManager.getInstance(context)
            prefs.isForegroundServiceEnabled = enabled
            if (enabled && prefs.isMonitoringEnabled) {
                CallMonitorForegroundService.start(context)
            } else {
                CallMonitorForegroundService.stop(context)
            }
            true
        }

        AsyncFunction("testWebhook") { webhookUrl: String, authToken: String? ->
            val syncManager = WebhookSyncManager.getInstance(context)
            syncManager.testWebhook(webhookUrl, authToken)
        }

        AsyncFunction("verifyWebhookHandshake") { webhookUrl: String, authToken: String?, challenge: String ->
            val syncManager = WebhookSyncManager.getInstance(context)
            syncManager.verifyWebhookChallenge(webhookUrl, authToken, challenge)
        }

        AsyncFunction("getRecentEvents") { limit: Int?, offset: Int? ->
            val db = CallEventDatabase.getInstance(context)
            val events = db.getRecentEvents(limit ?: 50, offset ?: 0)
            events.map { it.toMap() }
        }

        AsyncFunction("getSyncStatus") {
            val db = CallEventDatabase.getInstance(context)
            db.getSyncCounts().toMap()
        }

        AsyncFunction("retryFailedEvents") {
            val db = CallEventDatabase.getInstance(context)
            val resetCount = db.resetFailedToPending()
            if (resetCount > 0) {
                val syncManager = WebhookSyncManager.getInstance(context)
                syncManager.scheduleBackgroundSync()
            }
            resetCount
        }

        AsyncFunction("resendEvent") { eventId: String ->
            runBlocking(Dispatchers.IO) {
                val syncManager = WebhookSyncManager.getInstance(context)
                syncManager.resendEventById(eventId)
            }
        }

        AsyncFunction("clearEventHistory") {
            val db = CallEventDatabase.getInstance(context)
            db.clearAllEvents()
        }

        AsyncFunction("sendTestEvent") {
            val db = CallEventDatabase.getInstance(context)
            val syncManager = WebhookSyncManager.getInstance(context)
            val testEvent = CallEvent.createTestEvent()
            db.insertEvent(testEvent, "PENDING")
            syncManager.syncEventAsync(testEvent)
            testEvent.eventId
        }

        AsyncFunction("getDiagnostics") {
            DiagnosticsHelper.getDiagnostics(context)
        }

        AsyncFunction("isBatteryOptimizationIgnored") {
            DiagnosticsHelper.isBatteryOptimizationIgnored(context)
        }

        AsyncFunction("openBatteryOptimizationSettings") {
            DiagnosticsHelper.openBatteryOptimizationSettings(context)
            true
        }
    }
}
