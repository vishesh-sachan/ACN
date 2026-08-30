import React, { useCallback, useEffect, useState } from 'react';
import {
  AppState,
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
import { UpdateService } from '@/services/updateService';
import { SystemReadinessHero } from '@/components/SystemReadinessHero';
import { MetricCards } from '@/components/MetricCards';
import { CallEventList } from '@/components/CallEventList';
import { SetupWizardModal } from '@/components/SetupWizardModal';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { LegalConsentModal } from '@/components/LegalConsentModal';
import { ActivationModal } from '@/components/ActivationModal';
import { UpdateAvailableModal } from '@/components/UpdateAvailableModal';
import type {
  AppUpdateInfo,
  CallEventRecord,
  LicenseInfo,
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
  const [licenseInfo, setLicenseInfo] = useState<LicenseInfo>({
    licenseKey: null,
    licenseStatus: 'UNACTIVATED',
    isLicenseActive: false,
    deviceId: '',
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

  // New Modals
  const [showLegalConsent, setShowLegalConsent] = useState(false);
  const [showActivationModal, setShowActivationModal] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  const checkComplianceAndLicense = useCallback(async () => {
    const hasConsent = await SettingsStorage.hasAcceptedLegalConsent();
    if (!hasConsent) {
      setShowLegalConsent(true);
      return;
    }

    const license = await CallMonitorService.getLicenseStatus();
    setLicenseInfo(license);

    if (!license.isLicenseActive) {
      setShowActivationModal(true);
    }
  }, []);

  const checkForAppUpdates = useCallback(async () => {
    try {
      const update = await UpdateService.checkForUpdates();
      if (update && update.hasUpdate) {
        setUpdateInfo(update);
        setShowUpdateModal(true);
      }
    } catch {
      // Non-fatal check
    }
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [status, perms, config, counts, events, batteryIgnored, savedSim, license] = await Promise.all([
        CallMonitorService.getMonitoringStatus(),
        CallMonitorService.getPermissionsStatus(),
        CallMonitorService.getWebhookConfig(),
        CallMonitorService.getSyncStatus(),
        CallMonitorService.getRecentEvents(60),
        CallMonitorService.isBatteryOptimizationIgnored(),
        SettingsStorage.getMonitoredSim(),
        CallMonitorService.getLicenseStatus(),
      ]);

      setIsMonitoringEnabled(status.isEnabled);
      setIsMonitoringActive(status.isActive);
      setPermissions(perms);
      setWebhookConfig(config);
      setIsBatteryOptimized(batteryIgnored);
      setMonitoredSim(savedSim);
      setLicenseInfo(license);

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
    checkComplianceAndLicense();
    checkForAppUpdates();

    // Check updates on app foreground
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkForAppUpdates();
        CallMonitorService.syncLicenseHeartbeat().then(() => loadData());
      }
    });

    // Subscribe to live native call events and sync updates
    const callSub = CallMonitorService.onCallEvent(() => {
      loadData();
    });

    const syncSub = CallMonitorService.onSyncStatusChanged(() => {
      loadData();
    });

    return () => {
      appStateSub.remove();
      callSub.remove();
      syncSub.remove();
    };
  }, [loadData, checkComplianceAndLicense, checkForAppUpdates]);

  const handleAcceptLegalConsent = async () => {
    await SettingsStorage.saveAcceptedLegalConsent(true);
    setShowLegalConsent(false);

    // After legal consent, check activation status
    const license = await CallMonitorService.getLicenseStatus();
    if (!license.isLicenseActive) {
      setShowActivationModal(true);
    }
  };

  const handleActivated = () => {
    setShowActivationModal(false);
    loadData();
  };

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
      const ok = await CallMonitorService.resendEvent(event.eventId);
      loadData();
      return ok;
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
                      ? theme.mint
                      : isMonitoringEnabled
                      ? theme.status.warning
                      : theme.textMuted,
                  },
                ]}
                numberOfLines={1}>
                {isMonitoringActive ? 'TELEMETRY LIVE' : isMonitoringEnabled ? 'SETUP REQUIRED' : 'PAUSED'}
              </Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}
              onPress={toggleTheme}
              accessibilityLabel="Toggle Theme">
              <Feather
                name={isDark ? 'sun' : 'moon'}
                size={14}
                color={theme.textPrimary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.setupBtn,
                {
                  backgroundColor: theme.surfaceSubdued,
                  borderColor: theme.borderSubtle,
                },
              ]}
              onPress={() => {
                setSetupWizardStep(1);
                setShowSetupWizard(true);
              }}>
              <Feather name="zap" size={13} color={theme.primary} />
              <Text style={[styles.setupBtnText, { color: theme.textPrimary }]}>Setup</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Live Activity System Readiness Hero Card */}
        <SystemReadinessHero
          isEnabled={isMonitoringEnabled}
          isActive={isMonitoringActive}
          permissions={permissions}
          hasWebhook={hasWebhook}
          isBatteryOptimized={isBatteryOptimized}
          onToggleMonitoring={handleToggleMonitoring}
          onOpenSetupWizard={(step) => {
            setSetupWizardStep(step ?? 1);
            setShowSetupWizard(true);
          }}
        />

        {/* Apple Telemetry Metric Cards */}
        <MetricCards
          counts={syncCounts}
          missedCount={missedCount}
        />

        {/* Grouped Live Call Activity Feed */}
        <CallEventList
          events={recentEvents}
          isLoading={isLoading}
          onRefresh={loadData}
          onClearHistory={handleClearHistory}
          onResendEvent={handleResendSingleEvent}
        />
      </ScrollView>

      {/* 4-Step Interactive Setup Wizard */}
      <SetupWizardModal
        visible={showSetupWizard}
        initialStep={setupWizardStep}
        permissions={permissions}
        initialWebhookUrl={webhookConfig.webhookUrl}
        initialAuthToken={webhookConfig.authToken}
        isBatteryOptimized={isBatteryOptimized}
        onRequestPermissions={async () => {
          await CallMonitorService.requestAllPermissions();
          loadData();
          return await CallMonitorService.getPermissionsStatus();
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

      {/* Legal & Compliance Agreement Modal */}
      <LegalConsentModal
        visible={showLegalConsent}
        onAccept={handleAcceptLegalConsent}
      />

      {/* Device Activation Modal */}
      <ActivationModal
        visible={showActivationModal && !showLegalConsent}
        onActivated={handleActivated}
        canDismiss={false}
      />

      {/* OTA Update Available Modal */}
      <UpdateAvailableModal
        visible={showUpdateModal}
        updateInfo={updateInfo}
        onDismiss={() => setShowUpdateModal(false)}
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
