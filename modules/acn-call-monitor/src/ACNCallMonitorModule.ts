import { requireNativeModule } from 'expo-modules-core';

// This will require the native module object or fallback on unsupported platforms
let nativeModule: any = null;
try {
  nativeModule = requireNativeModule('ACNCallMonitor');
} catch (e) {
  // Graceful fallback for web/unsupported development environments
  nativeModule = {
    startMonitoring: async () => true,
    stopMonitoring: async () => false,
    getMonitoringStatus: async () => ({ isEnabled: true, isActive: false }),
    getPermissionsStatus: async () => ({
      readPhoneState: false,
      readCallLog: false,
      readPhoneNumbers: false,
      postNotifications: false,
    }),
    getWebhookConfig: async () => ({
      webhookUrl: null,
      authToken: null,
      isMonitoringEnabled: true,
      lastSuccessfulSync: null,
      lastFailedSync: null,
      lastSyncError: null,
    }),
    saveWebhookConfig: async () => true,
    testWebhook: async () => ({
      success: false,
      statusCode: 0,
      message: 'Native module unavailable on this platform',
      responseBody: null,
    }),
    getRecentEvents: async () => [],
    getSyncStatus: async () => ({ pending: 0, synced: 0, failed: 0, total: 0 }),
    retryFailedEvents: async () => 0,
    clearEventHistory: async () => 0,
    sendTestEvent: async () => '{}',
    getDiagnostics: async () => ({
      appVersion: '1.0.0',
      androidVersion: 'N/A',
      sdkInt: 0,
      manufacturer: 'N/A',
      model: 'N/A',
      brand: 'N/A',
      isMonitoringActive: false,
      isMonitoringEnabled: true,
      permissions: {
        readPhoneState: false,
        readCallLog: false,
        readPhoneNumbers: false,
        postNotifications: false,
      },
      batteryOptimization: { isIgnored: true },
      network: { isConnected: false },
      webhook: {
        webhookUrl: null,
        authToken: null,
        isMonitoringEnabled: true,
        lastSuccessfulSync: null,
        lastFailedSync: null,
        lastSyncError: null,
      },
      syncQueue: { pending: 0, synced: 0, failed: 0, total: 0 },
    }),
    isBatteryOptimizationIgnored: async () => true,
    openBatteryOptimizationSettings: async () => true,
    addListener: () => ({ remove: () => {} }),
    removeListeners: () => {},
  };
}

export default nativeModule;
