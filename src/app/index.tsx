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
    return await CallMonitorService.testWebhook(url, token);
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
      'Purge Signal Tape Database',
      'This will erase all recorded call events from local device storage.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Purge Tape',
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

  const hasWebhook = Boolean(webhookConfig.webhookUrl && webhookConfig.webhookUrl.startsWith('https://'));

  return (
    <View style={[styles.chassis, { backgroundColor: theme.background, paddingTop: Math.max(insets.top, 12) }]}>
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
            tintColor={theme.accentOrange}
            colors={[theme.accentOrange]}
          />
        }>
        {/* Hardware Brand Lockup Stencil */}
        <View style={[styles.headerBay, { borderBottomColor: theme.borderStrong }]}>
          <View>
            <View style={styles.brandTitleRow}>
              <Text style={[styles.brandTitle, { color: theme.textPrimary }]}>ACN</Text>
              <View style={[styles.revBadge, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border }]}>
                <Text style={[styles.revBadgeText, { color: theme.accentOrange }]}>
                  {isMonitoringActive ? '● LIVE' : '○ STANDBY'}
                </Text>
              </View>
            </View>
            <Text style={[styles.modelCode, { color: theme.textMuted }]}>
              UNIT-01 // TELEMETRY DISPATCHER
            </Text>
          </View>

          <View style={styles.headerControls}>
            {/* Theme Dial */}
            <TouchableOpacity
              activeOpacity={0.7}
              style={[styles.dialBtn, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}
              onPress={toggleTheme}>
              <Text style={[styles.dialText, { color: theme.textPrimary }]}>
                {isDark ? 'NIT' : 'DAY'}
              </Text>
            </TouchableOpacity>

            {/* Setup Trigger */}
            <TouchableOpacity
              activeOpacity={0.7}
              style={[styles.setupBtn, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}
              onPress={() => {
                setSetupWizardStep(1);
                setShowSetupWizard(true);
              }}>
              <Text style={[styles.setupBtnText, { color: theme.textPrimary }]}>SETUP</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 1. Transmitter Console Module */}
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

        {/* 2. Digital Counter Strip */}
        <MetricCards counts={syncCounts} missedCount={missedCount} />

        {/* 3. Signal Log Tape (Top 5 + Link to Full Buffer) */}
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
    </View>
  );
}

const styles = StyleSheet.create({
  chassis: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 12,
    paddingBottom: 48,
  },
  headerBay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 10,
    borderBottomWidth: 1,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandTitle: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 1,
  },
  revBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
  },
  revBadgeText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  modelCode: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: 2,
  },
  headerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dialBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
  },
  dialText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  setupBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
  },
  setupBtnText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});
