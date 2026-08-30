export type CallEventType =
  | 'incoming'
  | 'incoming_answered'
  | 'incoming_missed'
  | 'incoming_rejected'
  | 'incoming_blocked'
  | 'outgoing'
  | 'outgoing_answered'
  | 'outgoing_failed'
  | 'outgoing_cancelled'
  | 'completed'
  | 'unknown';

export type CallDirection = 'inbound' | 'outbound';

export type SyncStatus = 'PENDING' | 'SYNCING' | 'SYNCED' | 'FAILED';

export type LicenseStatus = 'UNACTIVATED' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'OFFLINE_GRACE';

export type RetentionPolicy = 'NEVER' | '7_DAYS' | '30_DAYS';

export interface LicenseInfo {
  licenseKey: string | null;
  licenseStatus: LicenseStatus;
  isLicenseActive: boolean;
  deviceId: string;
  lastCheck?: number | null;
}

export interface LicenseActivationResult {
  success: boolean;
  status: LicenseStatus;
  message: string;
}

export interface AppUpdateInfo {
  hasUpdate: boolean;
  latestVersion: string;
  currentVersion: string;
  downloadUrl: string;
  releaseNotes?: string;
  mandatory?: boolean;
}

export interface CallEvent {
  eventId: string;
  eventType: CallEventType;
  direction: CallDirection;
  phoneNumber: string;
  remotePhoneNumber?: string;
  monitoredPhoneNumber?: string | null;
  timestamp: string;
  durationSeconds: number;
  simSlot?: number | null;
  simCarrier?: string | null;
  simDisplayName?: string | null;
  source: string;
}

export interface CallEventRecord extends CallEvent {
  id: number;
  createdAt: number;
  syncStatus: SyncStatus;
  retryCount: number;
  lastAttemptAt?: number | null;
  errorMessage?: string | null;
  payloadJson: string;
}

export interface SyncCounts {
  pending: number;
  synced: number;
  failed: number;
  total: number;
}

export interface PermissionsStatus {
  readPhoneState: boolean;
  readCallLog: boolean;
  readPhoneNumbers: boolean;
  postNotifications: boolean;
}

export interface WebhookConfig {
  webhookUrl?: string | null;
  authToken?: string | null;
  hmacSecret?: string | null;
  isWebhookEnabled?: boolean;
  isMonitoringEnabled: boolean;
  monitoredSim?: string;
  retentionPolicy?: RetentionPolicy;
  isForegroundServiceEnabled?: boolean;
  licenseKey?: string | null;
  licenseStatus?: LicenseStatus;
  deviceId?: string;
  lastSuccessfulSync?: number | null;
  lastFailedSync?: number | null;
  lastSyncError?: string | null;
}

export interface WebhookTestResult {
  success: boolean;
  statusCode: number;
  message: string;
  responseBody?: string | null;
}

export interface DiagnosticsData {
  appVersion: string;
  androidVersion: string;
  sdkInt: number;
  manufacturer: string;
  model: string;
  brand: string;
  isMonitoringActive: boolean;
  isMonitoringEnabled: boolean;
  activeSimCount?: number;
  permissions: PermissionsStatus;
  batteryOptimization: {
    isIgnored: boolean;
  };
  network: {
    isConnected: boolean;
  };
  webhook: WebhookConfig;
  syncQueue: SyncCounts;
}
