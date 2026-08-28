import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import { CallMonitorService } from '@/services/callMonitorService';
import { SettingsStorage, type MonitoredSimSetting } from '@/services/settingsStorage';
import { SystemReadinessHero } from '@/components/SystemReadinessHero';
import { MetricCards } from '@/components/MetricCards';
import { CallEventList } from '@/components/CallEventList';
import { SetupWizardModal } from '@/components/SetupWizardModal';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import type {
  CallEventRecord,
  PermissionsStatus,
  SyncCounts,
  WebhookConfig,
} from 'acn-call-monitor';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { theme, isDark, toggleTheme } = useAppTheme();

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
  const [monitoredSim, setMonitoredSim] = useState<MonitoredSimSetting>('ALL');
  const [isLoading, setIsLoading] = useState(false);
  const [showSetupWizard, setShowSetupWizard] = useState(false);
  const [setupWizardStep, setSetupWizardStep] = useState(1);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [status, perms, config, counts, events, batteryIgnored, savedSim] = await Promise.all([
        CallMonitorService.getMonitoringStatus(),
        CallMonitorService.getPermissionsStatus(),
        CallMonitorService.getWebhookConfig(),
        CallMonitorService.getSyncStatus(),
        CallMonitorService.getRecentEvents(60),
        CallMonitorService.isBatteryOptimizationIgnored(),
        SettingsStorage.getMonitoredSim(),
      ]);

      setIsMonitoringEnabled(status.isEnabled);
      setIsMonitoringActive(status.isActive);
      setPermissions(perms);
      setWebhookConfig(config);
      setIsBatteryOptimized(batteryIgnored);
      setMonitoredSim(savedSim);

      // Filter events based on persistent monitored SIM setting
      const filteredEvents = events.filter((ev) => {
        if (savedSim === 'SIM_1' && ev.simSlot === 1) return false;
        if (savedSim === 'SIM_2' && ev.simSlot !== 1) return false;
        return true;
      });

      setRecentEvents(filteredEvents);

      // Recompute sync counts for monitored SIM calls
      const pending = filteredEvents.filter((e) => e.syncStatus === 'PENDING').length;
      const synced = filteredEvents.filter((e) => e.syncStatus === 'SYNCED').length;
      const failed = filteredEvents.filter((e) => e.syncStatus === 'FAILED').length;
      setSyncCounts({
        pending,
        synced,
        failed,
        total: filteredEvents.length,
      });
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

    const syncSub = CallMonitorService.onSyncStatusChanged(() => {
      loadData();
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

  const handleSaveWebhook = async (url: string, token: string | null) => {
    const ok = await CallMonitorService.saveWebhookConfig(url, token);
    if (ok) {
      setWebhookConfig((prev) => ({ ...prev, webhookUrl: url, authToken: token }));
    }
    return ok;
  };

  const handleTestWebhook = async (url: string, token: string | null) => {
    const randomHex = Math.random().toString(36).substring(2, 10);
    const challengeCode = `acn_challenge_${randomHex}`;
    return await CallMonitorService.verifyWebhookHandshake(url, token, challengeCode);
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
    setShowClearConfirm(true);
  };

  const handleConfirmClear = async () => {
    await CallMonitorService.clearEventHistory();
    loadData();
  };

  const missedCount = recentEvents.filter(
    (ev) => ev.eventType === 'incoming_missed' || ev.eventType === 'incoming_rejected'
  ).length;

  const hasWebhook = Boolean(webhookConfig.webhookUrl && webhookConfig.webhookUrl.startsWith('https://'));

  return (
    <View style={[styles.canvas, { backgroundColor: theme.background, paddingTop: Math.max(insets.top, 12) }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.background}
      />
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={loadData}
            tintColor={theme.textSecondary}
            colors={[theme.primary]}
          />
        }>
        {/* Dynamic Island Apple Header */}
        <View style={styles.header}>
          <View style={styles.brandGroup}>
            <Text style={[styles.brandTitle, { color: theme.textPrimary }]}>ACN</Text>
            
            {/* Dynamic Island Capsule */}
            <View
              style={[
                styles.islandCapsule,
                {
                  backgroundColor: theme.surfaceSubdued,
                  borderColor: theme.borderSubtle,
                },
              ]}>
              <View
                style={[
                  styles.pulseDot,
                  {
                    backgroundColor: isMonitoringActive
                      ? theme.mint
                      : isMonitoringEnabled
                      ? theme.status.warning
                      : theme.textMuted,
                  },
                ]}
              />
              <Text
                style={[
                  styles.islandText,
                  {
                    color: isMonitoringActive
                      ? theme.textPrimary
                      : isMonitoringEnabled
                      ? theme.status.warning
                      : theme.textMuted,
                  },
                ]}
                numberOfLines={1}>
                {isMonitoringActive
                  ? 'Telemetry Active'
                  : isMonitoringEnabled
                  ? 'Setup Needed'
                  : 'Monitoring Paused'}
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={toggleTheme}>
              <Feather
                name={isDark ? 'sun' : 'moon'}
                size={14}
                color={theme.textSecondary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.setupBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={() => {
                setSetupWizardStep(1);
                setShowSetupWizard(true);
              }}>
              <Feather name="sliders" size={13} color={theme.textSecondary} />
              <Text style={[styles.setupBtnText, { color: theme.textSecondary }]}>Setup</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 1. Live Activity Status Capsule Hero */}
        <SystemReadinessHero
          isEnabled={isMonitoringEnabled}
          isActive={isMonitoringActive}
          permissions={permissions}
          isBatteryOptimized={isBatteryOptimized}
          hasWebhook={hasWebhook}
          onToggleMonitoring={handleToggleMonitoring}
          onOpenSetupWizard={(step) => {
            setSetupWizardStep(step ?? 1);
            setShowSetupWizard(true);
          }}
        />

        {/* 2. 3 Floating Capsule Widgets */}
        <MetricCards counts={syncCounts} missedCount={missedCount} />

        {/* 3. Grouped Call Activity Stream (Top 5 + View All) */}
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
        initialStep={setupWizardStep}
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

      {/* Custom Confirmation Modal for Purging Events */}
      <ConfirmationModal
        visible={showClearConfirm}
        title="Purge Call Records"
        message="Are you sure you want to erase all call events and offline queue records stored on this device? This cannot be undone."
        confirmLabel="Purge Records"
        cancelLabel="Cancel"
        isDestructive={true}
        onConfirm={handleConfirmClear}
        onCancel={() => setShowClearConfirm(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingBottom: 48,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    marginTop: 4,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  islandCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
    flexShrink: 1,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: BrandTheme.radius.full,
  },
  islandText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  setupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
  },
  setupBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});
