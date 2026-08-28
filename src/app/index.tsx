import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CallMonitorService } from '@/services/callMonitorService';
import { StatusCard } from '@/components/StatusCard';
import { PermissionsCard } from '@/components/PermissionsCard';
import { WebhookConfigCard } from '@/components/WebhookConfigCard';
import { SyncQueueCard } from '@/components/SyncQueueCard';
import { CallEventList } from '@/components/CallEventList';
import { SetupWizardModal } from '@/components/SetupWizardModal';
import type {
  CallEventRecord,
  PermissionsStatus,
  SyncCounts,
  WebhookConfig,
} from 'acn-call-monitor';

export default function HomeScreen() {
  const [isMonitoringEnabled, setIsMonitoringEnabled] = useState(true);
  const [isMonitoringActive, setIsMonitoringActive] = useState(false);
  const [permissions, setPermissions] = useState<PermissionsStatus>({
    readPhoneState: false,
    readCallLog: false,
    readPhoneNumbers: false,
    postNotifications: false,
  });
  const [isBatteryOptimized, setIsBatteryOptimized] = useState(true);
  const [webhookConfig, setWebhookConfig] = useState<WebhookConfig>({
    webhookUrl: '',
    authToken: '',
    isMonitoringEnabled: true,
  });
  const [syncCounts, setSyncCounts] = useState<SyncCounts>({
    pending: 0,
    synced: 0,
    failed: 0,
    total: 0,
  });
  const [recentEvents, setRecentEvents] = useState<CallEventRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSetupWizard, setShowSetupWizard] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [status, perms, config, counts, events, batteryIgnored] = await Promise.all([
        CallMonitorService.getMonitoringStatus(),
        CallMonitorService.getPermissionsStatus(),
        CallMonitorService.getWebhookConfig(),
        CallMonitorService.getSyncStatus(),
        CallMonitorService.getRecentEvents(50),
        CallMonitorService.isBatteryOptimizationIgnored(),
      ]);

      setIsMonitoringEnabled(status.isEnabled);
      setIsMonitoringActive(status.isActive);
      setPermissions(perms);
      setWebhookConfig(config);
      setSyncCounts(counts);
      setRecentEvents(events);
      setIsBatteryOptimized(batteryIgnored);

      // If permissions are not granted, suggest opening setup wizard
      if (!perms.readPhoneState || !perms.readCallLog) {
        // Will show banner on status card
      }
    } catch (e) {
      console.warn('Error loading ACN status:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();

    // Subscribe to live native call events and sync updates
    const callSub = CallMonitorService.onCallEvent(() => {
      loadData();
    });

    const syncSub = CallMonitorService.onSyncStatusChanged((newCounts) => {
      setSyncCounts(newCounts);
    });

    return () => {
      callSub.remove();
      syncSub.remove();
    };
  }, [loadData]);

  const handleToggleMonitoring = async (enabled: boolean) => {
    if (enabled) {
      await CallMonitorService.startMonitoring();
    } else {
      await CallMonitorService.stopMonitoring();
    }
    loadData();
  };

  const handleRequestPermissions = async () => {
    await CallMonitorService.requestAllPermissions();
    loadData();
  };

  const handleSaveWebhook = async (url: string, token: string | null) => {
    const ok = await CallMonitorService.saveWebhookConfig(url, token);
    if (ok) {
      setWebhookConfig((prev) => ({ ...prev, webhookUrl: url, authToken: token }));
    }
    return ok;
  };

  const handleTestWebhook = async (url: string, token: string | null) => {
    return await CallMonitorService.testWebhook(url, token);
  };

  const handleRetryFailed = async () => {
    const count = await CallMonitorService.retryFailedEvents();
    loadData();
    return count;
  };

  const handleSendTestEvent = async () => {
    const res = await CallMonitorService.sendTestEvent();
    loadData();
    return res;
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Call History',
      'Are you sure you want to clear all local recorded call events? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await CallMonitorService.clearEventHistory();
            loadData();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={loadData}
            tintColor="#38BDF8"
            colors={['#38BDF8']}
          />
        }>
        {/* App Title Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>ACN</Text>
            <Text style={styles.brandSubtitle}>Android Call Event Dispatcher</Text>
          </View>
          <TouchableOpacity
            style={styles.setupIconBtn}
            onPress={() => setShowSetupWizard(true)}>
            <Text style={styles.setupIconText}>⚙️ Setup</Text>
          </TouchableOpacity>
        </View>

        {/* Monitoring State Card */}
        <StatusCard
          isEnabled={isMonitoringEnabled}
          isActive={isMonitoringActive}
          onToggle={handleToggleMonitoring}
          onOpenSetup={() => setShowSetupWizard(true)}
        />

        {/* Android Permissions Card */}
        <PermissionsCard
          permissions={permissions}
          onRequestPermissions={handleRequestPermissions}
        />

        {/* Webhook Configuration Card */}
        <WebhookConfigCard
          config={webhookConfig}
          onSave={handleSaveWebhook}
          onTest={handleTestWebhook}
        />

        {/* Local SQLite Event Queue & Sync Card */}
        <SyncQueueCard
          counts={syncCounts}
          onRetryFailed={handleRetryFailed}
          onSendTestEvent={handleSendTestEvent}
        />

        {/* Recent Calls Feed */}
        <CallEventList
          events={recentEvents}
          isLoading={isLoading}
          onRefresh={loadData}
          onClearHistory={handleClearHistory}
        />
      </ScrollView>

      {/* Interactive Setup Wizard Modal */}
      <SetupWizardModal
        visible={showSetupWizard}
        permissions={permissions}
        isBatteryOptimized={isBatteryOptimized}
        initialWebhookUrl={webhookConfig.webhookUrl}
        initialAuthToken={webhookConfig.authToken}
        onRequestPermissions={async () => {
          const res = await CallMonitorService.requestAllPermissions();
          loadData();
          return res;
        }}
        onOpenBatterySettings={async () => {
          return await CallMonitorService.openBatteryOptimizationSettings();
        }}
        onSaveWebhook={handleSaveWebhook}
        onTestWebhook={handleTestWebhook}
        onFinishSetup={async () => {
          await CallMonitorService.startMonitoring();
          setShowSetupWizard(false);
          loadData();
        }}
        onDismiss={() => setShowSetupWizard(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#020617',
  },
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
    marginTop: 6,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: 1,
  },
  brandSubtitle: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  setupIconBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  setupIconText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
  },
});
