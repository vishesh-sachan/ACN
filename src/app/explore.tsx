import React, { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme, type ThemeMode } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import { CallMonitorService } from '@/services/callMonitorService';
import { SettingsStorage, type MonitoredSimSetting } from '@/services/settingsStorage';
import { SetupWizardModal } from '@/components/SetupWizardModal';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { ActivationModal } from '@/components/ActivationModal';
import { ErrorSanitizer } from '@/services/errorSanitizer';
import type { DiagnosticsData, LicenseInfo, RetentionPolicy } from 'acn-call-monitor';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, mode, setMode, isDark } = useAppTheme();

  const [diagnostics, setDiagnostics] = useState<DiagnosticsData | null>(null);
  const [monitoredSim, setMonitoredSim] = useState<MonitoredSimSetting>('ALL');
  const [retentionPolicy, setRetentionPolicy] = useState<RetentionPolicy>('30_DAYS');
  const [isForegroundService, setIsForegroundService] = useState(false);
  const [licenseInfo, setLicenseInfo] = useState<LicenseInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [showSetupWizard, setShowSetupWizard] = useState(false);
  const [setupWizardStep, setSetupWizardStep] = useState(1);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showActivationModal, setShowActivationModal] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [data, savedSim, retention, fgEnabled, license] = await Promise.all([
        CallMonitorService.getDiagnostics(),
        SettingsStorage.getMonitoredSim(),
        CallMonitorService.getRetentionPolicy(),
        CallMonitorService.isForegroundServiceEnabled(),
        CallMonitorService.getLicenseStatus(),
      ]);

      setDiagnostics(data);
      setMonitoredSim(savedSim);
      setRetentionPolicy(retention);
      setIsForegroundService(fgEnabled);
      setLicenseInfo(license);
    } catch (e) {
      console.warn('Error loading diagnostics:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleSelectSim = async (sim: MonitoredSimSetting) => {
    setMonitoredSim(sim);
    await SettingsStorage.saveMonitoredSim(sim);
    await CallMonitorService.setMonitoredSim(sim);
    setActionMessage(
      sim === 'ALL'
        ? '✓ Monitoring Both SIM cards'
        : sim === 'SIM_1'
        ? '✓ Monitoring restricted to SIM 1 only'
        : '✓ Monitoring restricted to SIM 2 only'
    );
    setTimeout(() => setActionMessage(null), 3000);
  };

  const handleSelectRetention = async (policy: RetentionPolicy) => {
    setRetentionPolicy(policy);
    await CallMonitorService.setRetentionPolicy(policy);
    setActionMessage(
      policy === 'NEVER'
        ? '✓ Auto-purge disabled: keeping full history'
        : policy === '7_DAYS'
        ? '✓ Auto-purging synced records older than 7 days'
        : '✓ Auto-purging synced records older than 30 days'
    );
    setTimeout(() => setActionMessage(null), 3000);
  };

  const handleToggleForegroundService = async (enabled: boolean) => {
    setIsForegroundService(enabled);
    await CallMonitorService.setForegroundServiceEnabled(enabled);
    setActionMessage(
      enabled
        ? '✓ Persistent service enabled (Anti-kill protection active)'
        : '✓ Persistent service disabled'
    );
    setTimeout(() => setActionMessage(null), 3000);
  };

  const handleSendTestEvent = async () => {
    setActionMessage(null);
    try {
      await CallMonitorService.sendTestEvent();
      setActionMessage('✓ Sample call event queued');
      loadData();
    } catch (e: any) {
      setActionMessage(`✗ ${ErrorSanitizer.sanitize(e)}`);
    }
  };

  const handleRetryQueue = async () => {
    setActionMessage(null);
    try {
      const count = await CallMonitorService.retryFailedEvents();
      setActionMessage(`✓ Enqueued ${count} event(s) for immediate sync`);
      loadData();
    } catch (e: any) {
      setActionMessage(`✗ ${ErrorSanitizer.sanitize(e)}`);
    }
  };

  const handleOpenBatterySettings = async () => {
    await CallMonitorService.openBatteryOptimizationSettings();
  };

  const handleClearHistory = () => {
    setShowClearConfirm(true);
  };

  const handleConfirmClear = async () => {
    await CallMonitorService.clearEventHistory();
    setActionMessage('✓ Local event database cleared');
    loadData();
  };

  const themeModes: { key: ThemeMode; label: string; icon: any }[] = [
    { key: 'dark', label: 'Dark', icon: 'moon' },
    { key: 'light', label: 'Light', icon: 'sun' },
    { key: 'system', label: 'System', icon: 'smartphone' },
  ];

  const simOptions: { key: MonitoredSimSetting; label: string; dotColor?: string }[] = [
    { key: 'ALL', label: 'Both SIMs' },
    { key: 'SIM_1', label: 'SIM 1 Only', dotColor: theme.sim.sim1 },
    { key: 'SIM_2', label: 'SIM 2 Only', dotColor: theme.sim.sim2 },
  ];

  const retentionOptions: { key: RetentionPolicy; label: string }[] = [
    { key: 'NEVER', label: 'Never' },
    { key: '7_DAYS', label: '7 Days' },
    { key: '30_DAYS', label: '30 Days' },
  ];

  const isWebhookConfigured = Boolean(
    diagnostics?.webhook.webhookUrl &&
    diagnostics?.webhook.webhookUrl.startsWith('https://')
  );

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
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>Settings</Text>
          <TouchableOpacity
            style={[styles.wizardBtn, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}
            onPress={() => {
              setSetupWizardStep(1);
              setShowSetupWizard(true);
            }}>
            <Feather name="zap" size={13} color={theme.primary} />
            <Text style={[styles.wizardBtnText, { color: theme.textPrimary }]}>Setup Wizard</Text>
          </TouchableOpacity>
        </View>

        {/* Action Confirmation Banner */}
        {actionMessage && (
          <View style={[styles.banner, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
            <Text style={[styles.bannerText, { color: theme.mint }]}>{actionMessage}</Text>
          </View>
        )}

        {/* 1. Device License & Activation */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Feather name="key" size={13} color={theme.textMuted} />
            <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>ACTIVATION & LICENSE</Text>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.borderSubtle }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>License Status</Text>
              <Text style={[styles.subLabel, { color: theme.textMuted }]} numberOfLines={1}>
                {licenseInfo?.licenseKey ? `Key: ${licenseInfo.licenseKey}` : 'Device not activated'}
              </Text>
            </View>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor:
                    licenseInfo?.licenseStatus === 'ACTIVE'
                      ? theme.status.successBg
                      : licenseInfo?.licenseStatus === 'OFFLINE_GRACE'
                      ? theme.status.warningBg
                      : theme.status.dangerBg,
                },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  {
                    color:
                      licenseInfo?.licenseStatus === 'ACTIVE'
                        ? theme.status.success
                        : licenseInfo?.licenseStatus === 'OFFLINE_GRACE'
                        ? theme.status.warning
                        : theme.status.danger,
                  },
                ]}
              >
                {licenseInfo?.licenseStatus || 'UNACTIVATED'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.actionRowBtn, { borderTopColor: theme.borderSubtle }]}
            onPress={() => setShowActivationModal(true)}
          >
            <Text style={[styles.actionRowText, { color: theme.primary }]}>
              {licenseInfo?.licenseKey ? 'Update Activation Key ↗' : 'Activate Free License ↗'}
            </Text>
            <Feather name="chevron-right" size={14} color={theme.primary} />
          </TouchableOpacity>
        </View>

        {/* 2. Webhook Destination */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Feather name="globe" size={13} color={theme.textMuted} />
            <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>WEBHOOK DESTINATION</Text>
          </View>

          <TouchableOpacity
            style={styles.webhookCardClickable}
            activeOpacity={0.7}
            onPress={() => router.push('/webhook')}>
            <View style={styles.webhookInfoContainer}>
              <View style={styles.webhookStatusRow}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: isWebhookConfigured ? theme.mint : theme.status.warning },
                  ]}
                />
                <Text
                  style={[
                    styles.webhookStatusText,
                    { color: isWebhookConfigured ? theme.mint : theme.status.warning },
                  ]}>
                  {isWebhookConfigured ? 'Configured & Verified' : 'Not Configured'}
                </Text>
              </View>
              <Text
                style={[styles.webhookUrlText, { color: theme.textPrimary }]}
                numberOfLines={1}>
                {diagnostics?.webhook.webhookUrl || 'Tap to configure HTTPS endpoint & verify'}
              </Text>
            </View>

            <View style={[styles.editIconCircle, { backgroundColor: theme.surfaceSubdued }]}>
              <Feather name="chevron-right" size={15} color={theme.textPrimary} />
            </View>
          </TouchableOpacity>
        </View>

        {/* 3. Monitored SIMs Selector (Visible ONLY on Multi-SIM devices with 2+ active SIMs) */}
        {(diagnostics?.activeSimCount ?? 1) >= 2 && (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardHeader}>
              <Feather name="credit-card" size={13} color={theme.textMuted} />
              <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>MONITORED SIM CARDS</Text>
            </View>

            <View style={[styles.segmentContainer, { backgroundColor: theme.surfaceSubdued }]}>
              {simOptions.map((opt) => {
                const isSelected = monitoredSim === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.segmentBtn,
                      isSelected && [
                        styles.segmentBtnActive,
                        { backgroundColor: theme.surface },
                      ],
                    ]}
                    onPress={() => handleSelectSim(opt.key)}>
                    {opt.dotColor && (
                      <View style={[styles.colorDot, { backgroundColor: opt.dotColor }]} />
                    )}
                    <Text
                      style={[
                        styles.segmentText,
                        { color: isSelected ? theme.textPrimary : theme.textMuted },
                      ]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.infoExplanation, { color: theme.textMuted }]}>
              {monitoredSim === 'ALL'
                ? 'Monitoring calls across Both SIM card slots.'
                : monitoredSim === 'SIM_1'
                ? 'Calls on SIM 2 are ignored and will not be logged or sent.'
                : 'Calls on SIM 1 are ignored and will not be logged or sent.'}
            </Text>
          </View>
        )}

        {/* 4. Data Retention & Privacy (Auto-Purge Toggle) */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Feather name="trash-2" size={13} color={theme.textMuted} />
            <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>DATA RETENTION & PRIVACY</Text>
          </View>

          <View style={[styles.segmentContainer, { backgroundColor: theme.surfaceSubdued }]}>
            {retentionOptions.map((opt) => {
              const isSelected = retentionPolicy === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.segmentBtn,
                    isSelected && [
                      styles.segmentBtnActive,
                      { backgroundColor: theme.surface },
                    ],
                  ]}
                  onPress={() => handleSelectRetention(opt.key)}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: isSelected ? theme.textPrimary : theme.textMuted },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.infoExplanation, { color: theme.textMuted }]}>
            Auto-prunes synced call history. Failed and pending calls are always preserved until delivered.
          </Text>
        </View>

        {/* 5. Anti-Kill Background Persistence */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Feather name="cpu" size={13} color={theme.textMuted} />
            <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>BACKGROUND PERSISTENCE</Text>
          </View>

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Keep-Alive Service</Text>
              <Text style={[styles.subLabel, { color: theme.textMuted }]}>
                Protects against Samsung & Xiaomi background task killers
              </Text>
            </View>
            <Switch
              value={isForegroundService}
              onValueChange={handleToggleForegroundService}
              trackColor={{ false: theme.surfaceSubdued, true: theme.primary }}
              thumbColor={isForegroundService ? '#07090E' : theme.textMuted}
            />
          </View>
        </View>

        {/* 6. Appearance */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Feather name="layout" size={13} color={theme.textMuted} />
            <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>APPEARANCE</Text>
          </View>

          <View style={[styles.segmentContainer, { backgroundColor: theme.surfaceSubdued }]}>
            {themeModes.map((t) => {
              const isSelected = mode === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  style={[
                    styles.segmentBtn,
                    isSelected && [
                      styles.segmentBtnActive,
                      { backgroundColor: theme.surface },
                    ],
                  ]}
                  onPress={() => setMode(t.key)}>
                  <Feather
                    name={t.icon}
                    size={12}
                    color={isSelected ? theme.textPrimary : theme.textMuted}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      { color: isSelected ? theme.textPrimary : theme.textMuted },
                    ]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 7. Call Sensors & Readiness */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Feather name="shield" size={13} color={theme.textMuted} />
            <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>CALL SENSORS & READINESS</Text>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.borderSubtle }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Call Detection</Text>
              <Text style={[styles.subLabel, { color: theme.textMuted }]}>Detects ring, answer, and termination</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: diagnostics?.permissions.readPhoneState ? theme.surfaceSubdued : theme.status.dangerBg }]}>
              <Text style={[styles.badgeText, { color: diagnostics?.permissions.readPhoneState ? theme.textSecondary : theme.status.danger }]}>
                {diagnostics?.permissions.readPhoneState ? 'GRANTED' : 'MISSING'}
              </Text>
            </View>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.borderSubtle }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Duration & Outcome</Text>
              <Text style={[styles.subLabel, { color: theme.textMuted }]}>Reconciles duration and answered vs missed</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: diagnostics?.permissions.readCallLog ? theme.surfaceSubdued : theme.status.dangerBg }]}>
              <Text style={[styles.badgeText, { color: diagnostics?.permissions.readCallLog ? theme.textSecondary : theme.status.danger }]}>
                {diagnostics?.permissions.readCallLog ? 'GRANTED' : 'MISSING'}
              </Text>
            </View>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.borderSubtle }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Caller Identification</Text>
              <Text style={[styles.subLabel, { color: theme.textMuted }]}>Extracts phone numbers on Android 10+</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: diagnostics?.permissions.readPhoneNumbers ? theme.surfaceSubdued : theme.status.dangerBg }]}>
              <Text style={[styles.badgeText, { color: diagnostics?.permissions.readPhoneNumbers ? theme.textSecondary : theme.status.danger }]}>
                {diagnostics?.permissions.readPhoneNumbers ? 'GRANTED' : 'MISSING'}
              </Text>
            </View>
          </View>

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Battery Optimization</Text>
              <Text style={[styles.subLabel, { color: theme.textMuted }]}>Prevents OS from sleeping daemon</Text>
            </View>
            <TouchableOpacity
              style={[
                styles.badgeClickable,
                {
                  backgroundColor: diagnostics?.batteryOptimization.isIgnored
                    ? theme.surfaceSubdued
                    : theme.status.warningBg,
                },
              ]}
              onPress={handleOpenBatterySettings}>
              <Text
                style={[
                  styles.badgeText,
                  {
                    color: diagnostics?.batteryOptimization.isIgnored
                      ? theme.textSecondary
                      : theme.status.warning,
                  },
                ]}>
                {diagnostics?.batteryOptimization.isIgnored ? 'UNRESTRICTED' : 'OPTIMIZING ↗'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 8. Diagnostics & Maintenance */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Feather name="tool" size={13} color={theme.textMuted} />
            <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>DIAGNOSTICS & TESTING</Text>
          </View>

          <View style={[styles.deviceInfoGrid, { backgroundColor: theme.surfaceSubdued }]}>
            <View style={styles.infoCol}>
              <Text style={[styles.infoVal, { color: theme.textPrimary }]}>
                {diagnostics ? `${diagnostics.manufacturer} ${diagnostics.model}` : 'Android Device'}
              </Text>
              <Text style={[styles.infoKey, { color: theme.textMuted }]}>DEVICE MODEL</Text>
            </View>
            <View style={styles.infoCol}>
              <Text style={[styles.infoVal, { color: theme.textPrimary }]}>
                Android {diagnostics?.androidVersion ?? '14'} (API {diagnostics?.sdkInt ?? '34'})
              </Text>
              <Text style={[styles.infoKey, { color: theme.textMuted }]}>OS PLATFORM</Text>
            </View>
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}
              onPress={handleSendTestEvent}>
              <Feather name="send" size={14} color={theme.primary} />
              <Text style={[styles.primaryBtnText, { color: theme.textPrimary }]}>Send Test Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}
              onPress={handleRetryQueue}>
              <Feather name="refresh-cw" size={14} color={theme.mint} />
              <Text style={[styles.primaryBtnText, { color: theme.textPrimary }]}>Retry Queue</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.dangerBtn, { borderTopColor: theme.borderSubtle }]}
            onPress={handleClearHistory}>
            <Feather name="trash-2" size={13} color={theme.status.danger} />
            <Text style={[styles.dangerBtnText, { color: theme.status.danger }]}>Clear Local History</Text>
          </TouchableOpacity>
        </View>

        {/* 9. Legal & Policies */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Feather name="file-text" size={13} color={theme.textMuted} />
            <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>LEGAL & POLICIES</Text>
          </View>

          <TouchableOpacity
            style={[styles.actionRowBtn, { borderTopWidth: 0 }]}
            onPress={() => Linking.openURL('https://acn.nytkode.com/privacy').catch(() => {})}
          >
            <Text style={[styles.actionRowText, { color: theme.textPrimary }]}>
              Privacy Policy & Zero-Audio Warranty
            </Text>
            <Feather name="external-link" size={13} color={theme.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionRowBtn, { borderTopColor: theme.borderSubtle }]}
            onPress={() => Linking.openURL('https://acn.nytkode.com/terms').catch(() => {})}
          >
            <Text style={[styles.actionRowText, { color: theme.textPrimary }]}>
              Terms of Service & Compliance
            </Text>
            <Feather name="external-link" size={13} color={theme.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Footer info */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.textMuted }]}>
            ACN Telemetry Engine • v1.0.0
          </Text>
          <Text style={[styles.footerSubText, { color: theme.textMuted }]}>
            Zero-Audio Telemetry • Metadata Webhook Gateway
          </Text>
        </View>
      </ScrollView>

      {/* Setup Wizard Modal */}
      <SetupWizardModal
        visible={showSetupWizard}
        initialStep={setupWizardStep}
        permissions={
          diagnostics?.permissions ?? {
            readPhoneState: false,
            readCallLog: false,
            readPhoneNumbers: false,
            postNotifications: false,
          }
        }
        initialWebhookUrl={diagnostics?.webhook.webhookUrl}
        initialAuthToken={diagnostics?.webhook.authToken}
        isBatteryOptimized={diagnostics?.batteryOptimization.isIgnored ?? true}
        onRequestPermissions={async () => {
          await CallMonitorService.requestAllPermissions();
          loadData();
          return await CallMonitorService.getPermissionsStatus();
        }}
        onOpenBatterySettings={handleOpenBatterySettings}
        onSaveWebhook={async (url, token) => {
          const ok = await CallMonitorService.saveWebhookConfig(url, token);
          if (ok) loadData();
          return ok;
        }}
        onTestWebhook={async (url, token) => {
          const randomHex = Math.random().toString(36).substring(2, 10);
          const challengeCode = `acn_challenge_${randomHex}`;
          return await CallMonitorService.verifyWebhookHandshake(url, token, challengeCode);
        }}
        onFinishSetup={async () => {
          await CallMonitorService.startMonitoring();
          setShowSetupWizard(false);
          loadData();
        }}
        onDismiss={() => setShowSetupWizard(false)}
      />

      {/* Activation Modal from Settings */}
      <ActivationModal
        visible={showActivationModal}
        canDismiss={true}
        onDismiss={() => setShowActivationModal(false)}
        onActivated={() => {
          setShowActivationModal(false);
          setActionMessage('✓ License activated successfully');
          loadData();
        }}
      />

      {/* Confirmation Modal */}
      <ConfirmationModal
        visible={showClearConfirm}
        title="Clear Local History"
        message="Are you sure you want to delete all cached call records from SQLite? This cannot be undone."
        confirmLabel="Clear Data"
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
    marginBottom: 16,
    marginTop: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  wizardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
  },
  wizardBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  banner: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 14,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  cardSectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  rowInfo: {
    flex: 1,
    marginRight: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  subLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeClickable: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  actionRowBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  actionRowText: {
    fontSize: 13,
    fontWeight: '600',
  },
  webhookCardClickable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 4,
  },
  webhookInfoContainer: {
    flex: 1,
    marginRight: 12,
  },
  webhookStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  webhookStatusText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  webhookUrlText: {
    fontSize: 14,
    fontWeight: '500',
  },
  editIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentContainer: {
    flexDirection: 'row',
    marginHorizontal: 14,
    marginTop: 6,
    marginBottom: 8,
    padding: 3,
    borderRadius: 12,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9,
    gap: 6,
  },
  segmentBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 1,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
  },
  colorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  infoExplanation: {
    fontSize: 11.5,
    paddingHorizontal: 16,
    paddingBottom: 14,
    paddingTop: 4,
    lineHeight: 16,
  },
  deviceInfoGrid: {
    flexDirection: 'row',
    marginHorizontal: 14,
    marginTop: 4,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    gap: 12,
  },
  infoCol: {
    flex: 1,
  },
  infoVal: {
    fontSize: 13,
    fontWeight: '700',
  },
  infoKey: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 2,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  primaryBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  dangerBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 24,
    gap: 4,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footerSubText: {
    fontSize: 11,
  },
});
