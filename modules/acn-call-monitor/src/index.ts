import { EventEmitter, type EventSubscription } from 'expo-modules-core';
import ACNCallMonitorModule from './ACNCallMonitorModule';
import type {
  CallEvent,
  CallEventRecord,
  DiagnosticsData,
  LicenseActivationResult,
  LicenseInfo,
  PermissionsStatus,
  RetentionPolicy,
  SyncCounts,
  WebhookConfig,
  WebhookTestResult,
} from './types';

export * from './types';

type ACNCallMonitorEvents = {
  onCallEvent: (event: CallEvent & { success: boolean }) => void;
  onSyncStatusChanged: (counts: SyncCounts) => void;
};

const emitter = new EventEmitter<ACNCallMonitorEvents>(ACNCallMonitorModule);

export async function startMonitoring(): Promise<boolean> {
  return await ACNCallMonitorModule.startMonitoring();
}

export async function stopMonitoring(): Promise<boolean> {
  return await ACNCallMonitorModule.stopMonitoring();
}

export async function getMonitoringStatus(): Promise<{
  isEnabled: boolean;
  isActive: boolean;
  isLicenseActive: boolean;
  licenseStatus: string;
}> {
  return await ACNCallMonitorModule.getMonitoringStatus();
}

export async function getPermissionsStatus(): Promise<PermissionsStatus> {
  return await ACNCallMonitorModule.getPermissionsStatus();
}

export async function getWebhookConfig(): Promise<WebhookConfig> {
  return await ACNCallMonitorModule.getWebhookConfig();
}

export async function saveWebhookConfig(
  webhookUrl: string | null,
  authToken: string | null
): Promise<boolean> {
  return await ACNCallMonitorModule.saveWebhookConfig(webhookUrl, authToken);
}

export async function setWebhookEnabled(enabled: boolean): Promise<boolean> {
  return await ACNCallMonitorModule.setWebhookEnabled(enabled);
}

export async function setMonitoredSim(simSetting: string): Promise<boolean> {
  return await ACNCallMonitorModule.setMonitoredSim(simSetting);
}

export async function getMonitoredSim(): Promise<string> {
  return await ACNCallMonitorModule.getMonitoredSim();
}

// Licensing
export async function activateLicense(key: string): Promise<LicenseActivationResult> {
  return await ACNCallMonitorModule.activateLicense(key);
}

export async function deactivateLicense(): Promise<boolean> {
  return await ACNCallMonitorModule.deactivateLicense();
}

export async function getLicenseStatus(): Promise<LicenseInfo> {
  return await ACNCallMonitorModule.getLicenseStatus();
}

export async function syncLicenseHeartbeat(): Promise<boolean> {
  return await ACNCallMonitorModule.syncLicenseHeartbeat();
}

export async function getDeviceId(): Promise<string> {
  return await ACNCallMonitorModule.getDeviceId();
}

// Data Retention Policy
export async function getRetentionPolicy(): Promise<RetentionPolicy> {
  return await ACNCallMonitorModule.getRetentionPolicy();
}

export async function setRetentionPolicy(policy: RetentionPolicy): Promise<boolean> {
  return await ACNCallMonitorModule.setRetentionPolicy(policy);
}

// Anti-Kill Foreground Service
export async function isForegroundServiceEnabled(): Promise<boolean> {
  return await ACNCallMonitorModule.isForegroundServiceEnabled();
}

export async function setForegroundServiceEnabled(enabled: boolean): Promise<boolean> {
  return await ACNCallMonitorModule.setForegroundServiceEnabled(enabled);
}

export async function testWebhook(
  webhookUrl: string,
  authToken?: string | null
): Promise<WebhookTestResult> {
  return await ACNCallMonitorModule.testWebhook(webhookUrl, authToken ?? null);
}

export async function verifyWebhookHandshake(
  webhookUrl: string,
  authToken: string | null,
  challenge: string
): Promise<WebhookTestResult> {
  return await ACNCallMonitorModule.verifyWebhookHandshake(webhookUrl, authToken ?? null, challenge);
}

export async function getRecentEvents(limit: number = 50, offset: number = 0): Promise<CallEventRecord[]> {
  return await ACNCallMonitorModule.getRecentEvents(limit, offset);
}

export async function getSyncStatus(): Promise<SyncCounts> {
  return await ACNCallMonitorModule.getSyncStatus();
}

export async function retryFailedEvents(): Promise<number> {
  return await ACNCallMonitorModule.retryFailedEvents();
}

export async function resendEvent(eventId: string): Promise<boolean> {
  return await ACNCallMonitorModule.resendEvent(eventId);
}

export async function clearEventHistory(): Promise<number> {
  return await ACNCallMonitorModule.clearEventHistory();
}

export async function sendTestEvent(): Promise<string> {
  return await ACNCallMonitorModule.sendTestEvent();
}

export async function getDiagnostics(): Promise<DiagnosticsData> {
  return await ACNCallMonitorModule.getDiagnostics();
}

export async function isBatteryOptimizationIgnored(): Promise<boolean> {
  return await ACNCallMonitorModule.isBatteryOptimizationIgnored();
}

export async function openBatteryOptimizationSettings(): Promise<boolean> {
  return await ACNCallMonitorModule.openBatteryOptimizationSettings();
}

export function addCallEventListener(
  listener: (event: CallEvent & { success: boolean }) => void
): EventSubscription {
  return emitter.addListener('onCallEvent', listener);
}

export function addSyncStatusListener(
  listener: (counts: SyncCounts) => void
): EventSubscription {
  return emitter.addListener('onSyncStatusChanged', listener);
}
