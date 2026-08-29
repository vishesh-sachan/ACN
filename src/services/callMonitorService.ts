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
  setMonitoredSim as nativeSetMonitoredSim,
  getMonitoredSim as nativeGetMonitoredSim,
  testWebhook as nativeTestWebhook,
  verifyWebhookHandshake as nativeVerifyWebhookHandshake,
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
import { ErrorSanitizer } from './errorSanitizer';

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
    try {
      return await nativeStartMonitoring();
    } catch (e) {
      console.warn('startMonitoring error:', e);
      return false;
    }
  }

  static async stopMonitoring(): Promise<boolean> {
    try {
      return await nativeStopMonitoring();
    } catch (e) {
      console.warn('stopMonitoring error:', e);
      return false;
    }
  }

  static async getMonitoringStatus(): Promise<{ isEnabled: boolean; isActive: boolean }> {
    try {
      return await nativeGetMonitoringStatus();
    } catch {
      return { isEnabled: true, isActive: false };
    }
  }

  static async getWebhookConfig(): Promise<WebhookConfig> {
    try {
      return await nativeGetWebhookConfig();
    } catch {
      return { isMonitoringEnabled: true };
    }
  }

  static async saveWebhookConfig(url: string | null, token: string | null): Promise<boolean> {
    try {
      return await nativeSaveWebhookConfig(url, token);
    } catch (e) {
      console.warn('saveWebhookConfig error:', e);
      return false;
    }
  }

  static async setMonitoredSim(simSetting: string): Promise<boolean> {
    try {
      if (typeof nativeSetMonitoredSim === 'function') {
        return await nativeSetMonitoredSim(simSetting);
      }
      return true;
    } catch (e) {
      console.warn('setMonitoredSim error:', e);
      return false;
    }
  }

  static async getMonitoredSim(): Promise<string> {
    try {
      if (typeof nativeGetMonitoredSim === 'function') {
        return await nativeGetMonitoredSim();
      }
      return 'ALL';
    } catch {
      return 'ALL';
    }
  }

  static async testWebhook(url: string, token?: string | null): Promise<WebhookTestResult> {
    try {
      const res = await nativeTestWebhook(url, token);
      return {
        ...res,
        message: res.success ? res.message : ErrorSanitizer.sanitize(res.message),
      };
    } catch (e: any) {
      return {
        success: false,
        statusCode: 0,
        message: ErrorSanitizer.sanitize(e),
      };
    }
  }

  static async verifyWebhookHandshake(
    url: string,
    verifyToken: string | null,
    challenge: string
  ): Promise<WebhookTestResult> {
    try {
      if (typeof nativeVerifyWebhookHandshake === 'function') {
        const res = await nativeVerifyWebhookHandshake(url, verifyToken, challenge);
        return {
          ...res,
          message: res.success ? res.message : ErrorSanitizer.sanitize(res.message),
        };
      }

      // JS Fallback for client if native method not yet recompiled
      const targetUrl = new URL(url);
      targetUrl.searchParams.set('acn_mode', 'subscribe');
      targetUrl.searchParams.set('acn_challenge', challenge);
      if (verifyToken) {
        targetUrl.searchParams.set('acn_verify_token', verifyToken);
      }

      const headers: Record<string, string> = {
        'User-Agent': 'ACN-Webhook-Verifier/1.0',
        'X-ACN-Challenge': challenge,
      };
      if (verifyToken) {
        headers['Authorization'] = `Bearer ${verifyToken}`;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const resp = await fetch(targetUrl.toString(), {
        method: 'GET',
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const bodyText = (await resp.text()).trim();
      let isMatched = bodyText === challenge;
      if (!isMatched) {
        try {
          const json = JSON.parse(bodyText);
          isMatched = json.challenge === challenge || json.acn_challenge === challenge;
        } catch {
          // not json
        }
      }

      if (resp.ok && isMatched) {
        return {
          success: true,
          statusCode: resp.status,
          message: 'Challenge verified successfully (HTTP 200)',
          responseBody: bodyText.slice(0, 200),
        };
      } else if (resp.ok && !isMatched) {
        return {
          success: false,
          statusCode: resp.status,
          message: `Challenge mismatch: expected '${challenge}', received '${bodyText.slice(0, 60)}'`,
          responseBody: bodyText.slice(0, 200),
        };
      } else {
        return {
          success: false,
          statusCode: resp.status,
          message: `Server returned HTTP ${resp.status}`,
          responseBody: bodyText.slice(0, 200),
        };
      }
    } catch (e: any) {
      return {
        success: false,
        statusCode: 0,
        message: ErrorSanitizer.sanitize(e),
      };
    }
  }

  static async getRecentEvents(limit: number = 50): Promise<CallEventRecord[]> {
    try {
      return await nativeGetRecentEvents(limit);
    } catch {
      return [];
    }
  }

  static async getSyncStatus(): Promise<SyncCounts> {
    try {
      return await nativeGetSyncStatus();
    } catch {
      return { pending: 0, synced: 0, failed: 0, total: 0 };
    }
  }

  static async retryFailedEvents(): Promise<number> {
    try {
      return await nativeRetryFailedEvents();
    } catch {
      return 0;
    }
  }

  static async clearEventHistory(): Promise<number> {
    try {
      return await nativeClearEventHistory();
    } catch {
      return 0;
    }
  }

  static async sendTestEvent(): Promise<string> {
    try {
      return await nativeSendTestEvent();
    } catch (e: any) {
      throw new Error(ErrorSanitizer.sanitize(e));
    }
  }

  static async getDiagnostics(): Promise<DiagnosticsData> {
    return await nativeGetDiagnostics();
  }

  static async isBatteryOptimizationIgnored(): Promise<boolean> {
    try {
      return await nativeIsBatteryOptimizationIgnored();
    } catch {
      return true;
    }
  }

  static async openBatteryOptimizationSettings(): Promise<boolean> {
    try {
      return await nativeOpenBatteryOptimizationSettings();
    } catch {
      return false;
    }
  }

  static onCallEvent(callback: (event: any) => void) {
    return addCallEventListener(callback);
  }

  static onSyncStatusChanged(callback: (counts: SyncCounts) => void) {
    return addSyncStatusListener(callback);
  }
}
