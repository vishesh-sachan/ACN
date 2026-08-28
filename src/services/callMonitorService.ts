import {
  PermissionsAndroid,
  Platform,
} from 'react-native';
import {
  startMonitoring as nativeStartMonitoring,
  stopMonitoring as nativeStopMonitoring,
  getMonitoringStatus as nativeGetMonitoringStatus,
  getPermissionsStatus as nativeGetPermissionsStatus,
  getWebhookConfig as nativeGetWebhookConfig,
  saveWebhookConfig as nativeSaveWebhookConfig,
  testWebhook as nativeTestWebhook,
  getRecentEvents as nativeGetRecentEvents,
  getSyncStatus as nativeGetSyncStatus,
  retryFailedEvents as nativeRetryFailedEvents,
  clearEventHistory as nativeClearEventHistory,
  sendTestEvent as nativeSendTestEvent,
  getDiagnostics as nativeGetDiagnostics,
  isBatteryOptimizationIgnored as nativeIsBatteryOptimizationIgnored,
  openBatteryOptimizationSettings as nativeOpenBatteryOptimizationSettings,
  addCallEventListener,
  addSyncStatusListener,
  type CallEventRecord,
  type DiagnosticsData,
  type PermissionsStatus,
  type SyncCounts,
  type WebhookConfig,
  type WebhookTestResult,
} from 'acn-call-monitor';

export class CallMonitorService {
  static async requestAllPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;

    try {
      const permissionsToRequest = [
        PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
        PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
      ];

      if (Platform.Version >= 26 && PermissionsAndroid.PERMISSIONS.READ_PHONE_NUMBERS) {
        permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.READ_PHONE_NUMBERS);
      }

      if (Platform.Version >= 33 && PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS) {
        permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      }

      const results = await PermissionsAndroid.requestMultiple(permissionsToRequest);

      const phoneStateGranted =
        results[PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE] ===
        PermissionsAndroid.RESULTS.GRANTED;
      const callLogGranted =
        results[PermissionsAndroid.PERMISSIONS.READ_CALL_LOG] ===
        PermissionsAndroid.RESULTS.GRANTED;

      return phoneStateGranted && callLogGranted;
    } catch (e) {
      console.warn('Error requesting permissions:', e);
      return false;
    }
  }

  static async getPermissionsStatus(): Promise<PermissionsStatus> {
    if (Platform.OS !== 'android') {
      return {
        readPhoneState: true,
        readCallLog: true,
        readPhoneNumbers: true,
        postNotifications: true,
      };
    }
    return await nativeGetPermissionsStatus();
  }

  static async startMonitoring(): Promise<boolean> {
    return await nativeStartMonitoring();
  }

  static async stopMonitoring(): Promise<boolean> {
    return await nativeStopMonitoring();
  }

  static async getMonitoringStatus(): Promise<{ isEnabled: boolean; isActive: boolean }> {
    return await nativeGetMonitoringStatus();
  }

  static async getWebhookConfig(): Promise<WebhookConfig> {
    return await nativeGetWebhookConfig();
  }

  static async saveWebhookConfig(url: string | null, token: string | null): Promise<boolean> {
    return await nativeSaveWebhookConfig(url, token);
  }

  static async testWebhook(url: string, token?: string | null): Promise<WebhookTestResult> {
    return await nativeTestWebhook(url, token);
  }

  static async getRecentEvents(limit: number = 50): Promise<CallEventRecord[]> {
    return await nativeGetRecentEvents(limit);
  }

  static async getSyncStatus(): Promise<SyncCounts> {
    return await nativeGetSyncStatus();
  }

  static async retryFailedEvents(): Promise<number> {
    return await nativeRetryFailedEvents();
  }

  static async clearEventHistory(): Promise<number> {
    return await nativeClearEventHistory();
  }

  static async sendTestEvent(): Promise<string> {
    return await nativeSendTestEvent();
  }

  static async getDiagnostics(): Promise<DiagnosticsData> {
    return await nativeGetDiagnostics();
  }

  static async isBatteryOptimizationIgnored(): Promise<boolean> {
    return await nativeIsBatteryOptimizationIgnored();
  }

  static async openBatteryOptimizationSettings(): Promise<boolean> {
    return await nativeOpenBatteryOptimizationSettings();
  }

  static onCallEvent(callback: (event: any) => void) {
    return addCallEventListener(callback);
  }

  static onSyncStatusChanged(callback: (counts: SyncCounts) => void) {
    return addSyncStatusListener(callback);
  }
}
