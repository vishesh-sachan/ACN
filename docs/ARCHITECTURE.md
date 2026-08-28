# ACN (After Call Notify) Architecture

This document provides a technical deep-dive into the internal architecture of **ACN (After Call Notify)**.

---

## 1. Native Android Subsystems

### A. Call Interception & State Management (`CallStateManager.kt` & `CallStateReceiver.kt`)
* Listens to Android system telephony broadcasts:
  * `EXTRA_STATE_RINGING`
  * `EXTRA_STATE_OFFHOOK`
  * `EXTRA_STATE_IDLE`
* Tracks call state transitions in atomic sessions (`CallSession.kt`).
* **Pause Enforcement**: If monitoring is paused (`PreferencesManager.isMonitoringEnabled == false`), calls are immediately discarded without database persistence.

### B. Call Log Reconciliation (`CallLogReconciler.kt`)
* Because `TelephonyManager` broadcasts do not provide exact call durations or SIM slot details on all Android OEM skins, `CallLogReconciler` inspects the native Android `CallLog.Calls` provider immediately upon call termination.
* Extracts:
  * Duration in seconds
  * Direction (`INCOMING_TYPE`, `OUTGOING_TYPE`, `MISSED_TYPE`, `REJECTED_TYPE`)
  * `PHONE_ACCOUNT_ID` / `SUBSCRIPTION_ID` for SIM slot resolution.

### C. Dual SIM & Device Number Resolver (`SimInfoHelper.kt`)
* Queries `SubscriptionManager` with `READ_PHONE_STATE` / `READ_PHONE_NUMBERS`.
* Accurately maps the call to `simSlot: 0` (SIM 1) or `simSlot: 1` (SIM 2).
* Extracts carrier names (`simCarrier`), labels (`simDisplayName`), and device phone numbers (`monitoredPhoneNumber`).

### D. SQLite Persistence Engine (`CallEventDatabase.kt`)
* Embedded thread-safe SQLite database (`acn_call_events.db`).
* Sync States:
  * `PENDING`: Enqueued for dispatch.
  * `SYNCING`: Currently in-flight over HTTP.
  * `SYNCED`: Successfully delivered (HTTP 200).
  * `FAILED`: Delivery failed; eligible for retry.

### E. Background Offline Queue (`WebhookSyncWorker.kt`)
* Integrates Android `WorkManager` with `NetworkType.CONNECTED` constraints and exponential backoff retry policies.
* Guarantees zero lost calls even during extended airplane mode, network disconnects, or device reboots.

---

## 2. React Native & Expo Bridge (`ACNCallMonitorModule.kt`)
* Bridges native Kotlin coroutines and SQLite event listeners to React Native via Expo Modules API.
* Emits real-time JS events:
  * `onCallEvent`: Triggered upon call completion and sync attempt.
  * `onSyncStatusChanged`: Live badge updates for pending/failed queues.
