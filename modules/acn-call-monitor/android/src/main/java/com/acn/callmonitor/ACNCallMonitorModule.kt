package com.acn.callmonitor

import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.util.UUID

class ACNCallMonitorModule : Module() {

    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("React Application Context is null")

    private val moduleScope = CoroutineScope(Dispatchers.Main)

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
        }

        OnDestroy {
            WebhookSyncManager.onEventSyncedListener = null
        }

        AsyncFunction("startMonitoring") {
            val prefs = PreferencesManager.getInstance(context)
            prefs.isMonitoringEnabled = true
            CallLogObserver.startObserving(context)
            WebhookSyncManager.getInstance(context).scheduleBackgroundSync()
            true
        }

        AsyncFunction("stopMonitoring") {
            val prefs = PreferencesManager.getInstance(context)
            prefs.isMonitoringEnabled = false
            false
        }

        AsyncFunction("getMonitoringStatus") {
            val prefs = PreferencesManager.getInstance(context)
            val diag = DiagnosticsHelper.getDiagnostics(context)
            mapOf(
                "isEnabled" to prefs.isMonitoringEnabled,
                "isActive" to (diag["isMonitoringActive"] as? Boolean ?: false)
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

        AsyncFunction("setMonitoredSim") { simSetting: String ->
            val prefs = PreferencesManager.getInstance(context)
            prefs.monitoredSim = simSetting
            true
        }

        AsyncFunction("getMonitoredSim") {
            val prefs = PreferencesManager.getInstance(context)
            prefs.monitoredSim
        }

        AsyncFunction("testWebhook") { webhookUrl: String, authToken: String? ->
            val syncManager = WebhookSyncManager.getInstance(context)
            syncManager.testWebhook(webhookUrl, authToken)
        }

        AsyncFunction("verifyWebhookHandshake") { webhookUrl: String, authToken: String?, challenge: String ->
            val syncManager = WebhookSyncManager.getInstance(context)
            syncManager.verifyWebhookChallenge(webhookUrl, authToken, challenge)
        }

        AsyncFunction("getRecentEvents") { limit: Int? ->
            val db = CallEventDatabase.getInstance(context)
            val events = db.getRecentEvents(limit ?: 50)
            events.map { it.toMap() }
        }

        AsyncFunction("getSyncStatus") {
            val db = CallEventDatabase.getInstance(context)
            db.getSyncCounts().toMap()
        }

        AsyncFunction("retryFailedEvents") {
            val db = CallEventDatabase.getInstance(context)
            val count = db.resetFailedToPending()
            val syncManager = WebhookSyncManager.getInstance(context)
            syncManager.scheduleBackgroundSync()
            count
        }

        AsyncFunction("clearEventHistory") {
            val db = CallEventDatabase.getInstance(context)
            val count = db.clearAllEvents()
            this@ACNCallMonitorModule.sendEvent("onSyncStatusChanged", db.getSyncCounts().toMap())
            count
        }

        AsyncFunction("sendTestEvent") {
            val db = CallEventDatabase.getInstance(context)
            val syncManager = WebhookSyncManager.getInstance(context)
            val testEvent = CallEvent(
                eventId = UUID.randomUUID().toString(),
                eventType = "incoming_missed",
                direction = "inbound",
                phoneNumber = "+919876543210",
                timestamp = CallEvent.formatIso8601(System.currentTimeMillis()),
                durationSeconds = 0,
                source = "android"
            )
            db.insertEvent(testEvent, "PENDING")
            syncManager.syncEventAsync(testEvent)
            testEvent.toJsonObject().toString()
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
