export * from '../../modules/acn-call-monitor/src/types';

export interface SetupState {
  hasPermissions: boolean;
  hasWebhook: boolean;
  isBatteryOptimized: boolean;
  isCompleted: boolean;
}
