import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BrandTheme } from '@/constants/theme';
import { CallMonitorService } from '@/services/callMonitorService';
import { StatusCard } from '@/components/StatusCard';
import { MetricCards } from '@/components/MetricCards';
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

  const handleResendSingleEvent = async (event: CallEventRecord) => {
    try {
      const db = await CallMonitorService.retryFailedEvents();
      loadData();
      return db >= 0;
    } catch {
      return false;
    }
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Recorded Call Events',
      'Are you sure you want to erase all call events stored in the local SQLite database? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await CallMonitorService.clearEventHistory();
            loadData();
          },
        },
      ]
    );
  };

  const missedCount = recentEvents.filter(
    (ev) => ev.eventType === 'incoming_missed' || ev.eventType === 'incoming_rejected'
  ).length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={BrandTheme.colors.background} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={loadData}
            tintColor={BrandTheme.colors.primary}
            colors={[BrandTheme.colors.primary]}
          />
        }>
        {/* Brandesk-Style Editorial Header */}
        <View style={styles.header}>
          <View>
            <View style={styles.brandRow}>
              <Text style={styles.brandTitle}>ACN</Text>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: isMonitoringActive
                      ? BrandTheme.colors.status.successBg
                      : BrandTheme.colors.status.warningBg,
                    borderColor: isMonitoringActive
                      ? BrandTheme.colors.status.successBorder
                      : BrandTheme.colors.status.warningBorder,
                  },
                ]}>
                <View
                  style={[
                    styles.pulseDot,
                    {
                      backgroundColor: isMonitoringActive
                        ? BrandTheme.colors.status.success
                        : BrandTheme.colors.status.warning,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.statusPillText,
                    {
                      color: isMonitoringActive
                        ? BrandTheme.colors.status.success
                        : BrandTheme.colors.status.warning,
                    },
                  ]}>
                  {isMonitoringActive ? 'LIVE' : 'ATTENTION'}
                </Text>
              </View>
            </View>
            <Text style={styles.brandSubtitle}>Android Call Event Dispatcher</Text>
          </View>

          <TouchableOpacity
            style={styles.setupBtn}
            onPress={() => setShowSetupWizard(true)}>
            <Feather name="sliders" size={13} color={BrandTheme.colors.textSecondary} />
            <Text style={styles.setupBtnText}>Setup</Text>
          </TouchableOpacity>
        </View>

        {/* 4-Grid KPI Metric Cards */}
        <MetricCards counts={syncCounts} missedCount={missedCount} />

        {/* Monitoring State Master Card */}
        <StatusCard
          isEnabled={isMonitoringEnabled}
          isActive={isMonitoringActive}
          onToggle={handleToggleMonitoring}
          onOpenSetup={() => setShowSetupWizard(true)}
        />

        {/* Webhook Endpoint Card */}
        <WebhookConfigCard
          config={webhookConfig}
          onSave={handleSaveWebhook}
          onTest={handleTestWebhook}
        />

        {/* Android Telephony Permissions Card */}
        <PermissionsCard
          permissions={permissions}
          onRequestPermissions={handleRequestPermissions}
        />

        {/* SQLite Event Queue & Sync Card */}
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
          onResendEvent={handleResendSingleEvent}
        />
      </ScrollView>

      {/* Guided Setup Wizard Modal */}
      <SetupWizardModal
        visible={showSetupWizard}
        permissions={permissions}
        isBatteryOptimized={isBatteryOptimized}
        initialWebhookUrl={webhookConfig.webhookUrl}
        initialAuthToken={webhookConfig.authToken}
        onRequestPermissions={async () => {
          await CallMonitorService.requestAllPermissions();
          const perms = await CallMonitorService.getPermissionsStatus();
          loadData();
          return perms;
        }}
        onOpenBatterySettings={async () => {
          await CallMonitorService.openBatteryOptimizationSettings();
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
    backgroundColor: BrandTheme.colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: BrandTheme.colors.background,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 48,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: BrandTheme.colors.textPrimary,
    letterSpacing: -0.5,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: BrandTheme.radius.full,
  },
  statusPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  brandSubtitle: {
    fontSize: 11.5,
    color: BrandTheme.colors.textMuted,
    fontWeight: '500',
    marginTop: 1,
  },
  setupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: BrandTheme.colors.surface,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  setupBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandTheme.colors.textSecondary,
  },
});
