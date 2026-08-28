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
import { SystemReadinessHero } from '@/components/SystemReadinessHero';
import { SimSelector, type SimSelection } from '@/components/SimSelector';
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
  const [selectedSim, setSelectedSim] = useState<SimSelection>('ALL');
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
        CallMonitorService.getRecentEvents(60),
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

  // Compute SIM counts for segmented selector
  const sim1Count = recentEvents.filter((ev) => ev.simSlot !== 1).length;
  const sim2Count = recentEvents.filter((ev) => ev.simSlot === 1).length;
  const missedCount = recentEvents.filter(
    (ev) => ev.eventType === 'incoming_missed' || ev.eventType === 'incoming_rejected'
  ).length;

  const hasWebhook = Boolean(webhookConfig.webhookUrl && webhookConfig.webhookUrl.startsWith('https://'));

  return (
    <View style={[styles.safeArea, { backgroundColor: theme.background, paddingTop: Math.max(insets.top, 12) }]}>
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
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }>
        {/* Top Header: Brand + Theme Switcher + Setup Button */}
        <View style={styles.header}>
          <View>
            <View style={styles.brandRow}>
              <Text style={[styles.brandTitle, { color: theme.textPrimary }]}>ACN</Text>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: isMonitoringActive
                      ? theme.status.successBg
                      : theme.status.warningBg,
                    borderColor: isMonitoringActive
                      ? theme.status.successBorder
                      : theme.status.warningBorder,
                  },
                ]}>
                <View
                  style={[
                    styles.pulseDot,
                    {
                      backgroundColor: isMonitoringActive
                        ? theme.status.success
                        : theme.status.warning,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.statusPillText,
                    {
                      color: isMonitoringActive
                        ? theme.status.success
                        : theme.status.warning,
                    },
                  ]}>
                  {isMonitoringActive ? 'LIVE' : 'ATTENTION'}
                </Text>
              </View>
            </View>
            <Text style={[styles.brandSubtitle, { color: theme.textMuted }]}>
              SIM Call Telemetry & Webhook Dispatcher
            </Text>
          </View>

          <View style={styles.headerActions}>
            {/* Theme Toggle Button */}
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={toggleTheme}>
              <Feather
                name={isDark ? 'sun' : 'moon'}
                size={14}
                color={theme.textSecondary}
              />
            </TouchableOpacity>

            {/* Setup Wizard Button */}
            <TouchableOpacity
              style={[styles.setupBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={() => setShowSetupWizard(true)}>
              <Feather name="sliders" size={13} color={theme.textSecondary} />
              <Text style={[styles.setupBtnText, { color: theme.textSecondary }]}>Setup</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Concept B: Apple Health-Style System Readiness Hero */}
        <SystemReadinessHero
          isEnabled={isMonitoringEnabled}
          isActive={isMonitoringActive}
          permissions={permissions}
          isBatteryOptimized={isBatteryOptimized}
          hasWebhook={hasWebhook}
          onToggleMonitoring={handleToggleMonitoring}
          onOpenSetupWizard={() => setShowSetupWizard(true)}
          onFixMissingItem={(item) => {
            if (item === 'permissions') {
              handleRequestPermissions();
            } else if (item === 'battery') {
              CallMonitorService.openBatteryOptimizationSettings();
            } else {
              setShowSetupWizard(true);
            }
          }}
        />

        {/* Concept A: Segmented SIM Selector */}
        <SimSelector
          selected={selectedSim}
          onSelect={setSelectedSim}
          counts={{
            all: recentEvents.length,
            sim1: sim1Count,
            sim2: sim2Count,
          }}
        />

        {/* 4-Grid KPI Metric Summary */}
        <MetricCards counts={syncCounts} missedCount={missedCount} />

        {/* Concept A: Linear-Style Call Event Stream */}
        <CallEventList
          events={recentEvents}
          isLoading={isLoading}
          selectedSim={selectedSim}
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
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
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
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
  },
  pulseDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: BrandTheme.radius.full,
  },
  statusPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  brandSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: BrandTheme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  setupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6.5,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
  },
  setupBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});
