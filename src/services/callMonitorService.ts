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
  setWebhookEnabled as nativeSetWebhookEnabled,
  setMonitoredSim as nativeSetMonitoredSim,
  getMonitoredSim as nativeGetMonitoredSim,
  activateLicense as nativeActivateLicense,
  deactivateLicense as nativeDeactivateLicense,
  getLicenseStatus as nativeGetLicenseStatus,
  syncLicenseHeartbeat as nativeSyncLicenseHeartbeat,
  getRetentionPolicy as nativeGetRetentionPolicy,
  setRetentionPolicy as nativeSetRetentionPolicy,
  isForegroundServiceEnabled as nativeIsForegroundServiceEnabled,
  setForegroundServiceEnabled as nativeSetForegroundServiceEnabled,
  getDeviceId as nativeGetDeviceId,
  testWebhook as nativeTestWebhook,
  verifyWebhookHandshake as nativeVerifyWebhookHandshake,
  getRecentEvents as nativeGetRecentEvents,
  getSyncStatus as nativeGetSyncStatus,
  retryFailedEvents as nativeRetryFailedEvents,
  resendEvent as nativeResendEvent,
  clearEventHistory as nativeClearEventHistory,
  sendTestEvent as nativeSendTestEvent,
  getDiagnostics as nativeGetDiagnostics,
  isBatteryOptimizationIgnored as nativeIsBatteryOptimizationIgnored,
  openBatteryOptimizationSettings as nativeOpenBatteryOptimizationSettings,
  addCallEventListener,
  addSyncStatusListener,
  type CallEventRecord,
  type DiagnosticsData,
  type LicenseActivationResult,
  type LicenseInfo,
  type PermissionsStatus,
  type RetentionPolicy,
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
    } catch {
      return false;
    }
  }

  static async getPermissionsStatus(): Promise<PermissionsStatus> {
    try {
      return await nativeGetPermissionsStatus();
    } catch {
      return {
        readPhoneState: false,
        readCallLog: false,
        readPhoneNumbers: false,
        postNotifications: false,
      };
    }
  }

  static async startMonitoring(): Promise<boolean> {
    try {
      return await nativeStartMonitoring();
    } catch {
      return false;
    }
  }

  static async stopMonitoring(): Promise<boolean> {
    try {
      return await nativeStopMonitoring();
    } catch {
      return false;
    }
  }

  static async getMonitoringStatus(): Promise<{
    isEnabled: boolean;
    isActive: boolean;
    isLicenseActive: boolean;
    licenseStatus: string;
  }> {
    try {
      return await nativeGetMonitoringStatus();
    } catch {
      return {
        isEnabled: true,
        isActive: false,
        isLicenseActive: false,
        licenseStatus: 'UNACTIVATED',
      };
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

  static async setWebhookEnabled(enabled: boolean): Promise<boolean> {
    try {
      if (typeof nativeSetWebhookEnabled === 'function') {
        return await nativeSetWebhookEnabled(enabled);
      }
      return true;
    } catch (e) {
      console.warn('setWebhookEnabled error:', e);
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

  // Licensing
  static async activateLicense(key: string): Promise<LicenseActivationResult> {
    try {
      if (typeof nativeActivateLicense === 'function') {
        const res = await nativeActivateLicense(key);
        return {
          ...res,
          message: ErrorSanitizer.sanitize(res.message || 'Activation completed'),
        };
      }
      return {
        success: true,
        status: 'ACTIVE',
        message: 'Activated successfully',
      };
    } catch (e: any) {
      return {
        success: false,
        status: 'UNACTIVATED',
        message: ErrorSanitizer.sanitize(e),
      };
    }
  }

  static async deactivateLicense(): Promise<boolean> {
    try {
      if (typeof nativeDeactivateLicense === 'function') {
        return await nativeDeactivateLicense();
      }
      return true;
    } catch {
      return false;
    }
  }

  static async getLicenseStatus(): Promise<LicenseInfo> {
    try {
      if (typeof nativeGetLicenseStatus === 'function') {
        return await nativeGetLicenseStatus();
      }
      return {
        licenseKey: null,
        licenseStatus: 'UNACTIVATED',
        isLicenseActive: false,
        deviceId: 'acn_dev_fallback',
      };
    } catch {
      return {
        licenseKey: null,
        licenseStatus: 'UNACTIVATED',
        isLicenseActive: false,
        deviceId: 'acn_dev_fallback',
      };
    }
  }

  static async syncLicenseHeartbeat(): Promise<boolean> {
    try {
      if (typeof nativeSyncLicenseHeartbeat === 'function') {
        return await nativeSyncLicenseHeartbeat();
      }
      return true;
    } catch {
      return false;
    }
  }

  static async getDeviceId(): Promise<string> {
    try {
      if (typeof nativeGetDeviceId === 'function') {
        return await nativeGetDeviceId();
      }
      return 'acn_dev_fallback';
    } catch {
      return 'acn_dev_fallback';
    }
  }

  // Data Retention Policy
  static async getRetentionPolicy(): Promise<RetentionPolicy> {
    try {
      if (typeof nativeGetRetentionPolicy === 'function') {
        return await nativeGetRetentionPolicy();
      }
      return '30_DAYS';
    } catch {
      return '30_DAYS';
    }
  }

  static async setRetentionPolicy(policy: RetentionPolicy): Promise<boolean> {
    try {
      if (typeof nativeSetRetentionPolicy === 'function') {
        return await nativeSetRetentionPolicy(policy);
      }
      return true;
    } catch {
      return false;
    }
  }

  // Anti-Kill Foreground Service
  static async isForegroundServiceEnabled(): Promise<boolean> {
    try {
      if (typeof nativeIsForegroundServiceEnabled === 'function') {
        return await nativeIsForegroundServiceEnabled();
      }
      return false;
    } catch {
      return false;
    }
  }

  static async setForegroundServiceEnabled(enabled: boolean): Promise<boolean> {
    try {
      if (typeof nativeSetForegroundServiceEnabled === 'function') {
        return await nativeSetForegroundServiceEnabled(enabled);
      }
      return true;
    } catch {
      return false;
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

      // JS Fallback for client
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
          if (json.challenge === challenge || json.acn_challenge === challenge) {
            isMatched = true;
          }
        } catch {}
      }

      if (resp.status === 200 && isMatched) {
        return {
          success: true,
          statusCode: 200,
          message: 'Webhook handshake verified successfully (HTTP 200 + challenge match)',
        };
      } else {
        return {
          success: false,
          statusCode: resp.status,
          message: `Verification failed: expected challenge response, got HTTP ${resp.status}`,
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

  static async getRecentEvents(limit: number = 50, offset: number = 0): Promise<CallEventRecord[]> {
    try {
      return await nativeGetRecentEvents(limit, offset);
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

  static async resendEvent(eventId: string): Promise<boolean> {
    try {
      if (typeof nativeResendEvent === 'function') {
        return await nativeResendEvent(eventId);
      }
      return false;
    } catch (e) {
      console.warn('resendEvent error:', e);
      return false;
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
    } catch {
      return 'err';
    }
  }

  static async getDiagnostics(): Promise<DiagnosticsData> {
    try {
      return await nativeGetDiagnostics();
    } catch {
      return {
        appVersion: '1.0.0',
        androidVersion: '14',
        sdkInt: 34,
        manufacturer: 'Android',
        model: 'Device',
        brand: 'Generic',
        isMonitoringActive: false,
        isMonitoringEnabled: true,
        permissions: {
          readPhoneState: false,
          readCallLog: false,
          readPhoneNumbers: false,
          postNotifications: false,
        },
        batteryOptimization: { isIgnored: false },
        network: { isConnected: false },
        webhook: { isMonitoringEnabled: true },
        syncQueue: { pending: 0, synced: 0, failed: 0, total: 0 },
      };
    }
  }

  static async isBatteryOptimizationIgnored(): Promise<boolean> {
    try {
      return await nativeIsBatteryOptimizationIgnored();
    } catch {
      return false;
    }
  }

  static async openBatteryOptimizationSettings(): Promise<boolean> {
    try {
      return await nativeOpenBatteryOptimizationSettings();
    } catch {
      return false;
    }
  }

  static onCallEvent(listener: (event: any) => void) {
    return addCallEventListener(listener);
  }

  static onSyncStatusChanged(listener: (counts: SyncCounts) => void) {
    return addSyncStatusListener(listener);
  }
}
