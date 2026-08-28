import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme, type ThemeMode } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import { CallMonitorService } from '@/services/callMonitorService';
import { SettingsStorage, type MonitoredSimSetting } from '@/services/settingsStorage';
import { SetupWizardModal } from '@/components/SetupWizardModal';
import type { DiagnosticsData } from 'acn-call-monitor';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { theme, mode, setMode, isDark } = useAppTheme();

  const [diagnostics, setDiagnostics] = useState<DiagnosticsData | null>(null);
  const [monitoredSim, setMonitoredSim] = useState<MonitoredSimSetting>('ALL');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [authToken, setAuthToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [showSetupWizard, setShowSetupWizard] = useState(false);
  const [setupWizardStep, setSetupWizardStep] = useState(1);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [data, savedSim] = await Promise.all([
        CallMonitorService.getDiagnostics(),
        SettingsStorage.getMonitoredSim(),
      ]);

      setDiagnostics(data);
      setMonitoredSim(savedSim);
      if (data.webhook.webhookUrl) {
        setWebhookUrl(data.webhook.webhookUrl);
      }
      if (data.webhook.authToken) {
        setAuthToken(data.webhook.authToken);
      }
    } catch (e) {
      console.warn('Error loading diagnostics:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectSim = async (sim: MonitoredSimSetting) => {
    setMonitoredSim(sim);
    await SettingsStorage.saveMonitoredSim(sim);
    setActionMessage(
      sim === 'ALL'
        ? '✓ CHANNEL CONFIG: DUAL SIM [CH 01 + CH 02]'
        : sim === 'SIM_1'
        ? '✓ CHANNEL CONFIG: CH 01 ONLY [SIM 1]'
        : '✓ CHANNEL CONFIG: CH 02 ONLY [SIM 2]'
    );
    setTimeout(() => setActionMessage(null), 3000);
  };

  const handleSaveWebhook = async () => {
    if (!webhookUrl.trim().toLowerCase().startsWith('https://')) {
      Alert.alert('Invalid URL', 'Webhook endpoint URL must start with https://');
      return;
    }
    setActionLoading('save_webhook');
    try {
      await CallMonitorService.saveWebhookConfig(webhookUrl.trim(), authToken.trim() || null);
      setActionMessage('✓ GATEWAY DESTINATION SAVED');
      loadData();
      setTimeout(() => setActionMessage(null), 3000);
    } finally {
      setActionLoading(null);
    }
  };

  const handleTestWebhook = async () => {
    if (!webhookUrl.trim().toLowerCase().startsWith('https://')) {
      Alert.alert('Invalid URL', 'Please enter a valid https:// endpoint URL first.');
      return;
    }
    setActionLoading('test_webhook');
    setActionMessage(null);
    try {
      const res = await CallMonitorService.testWebhook(
        webhookUrl.trim(),
        authToken.trim() || null
      );
      setActionMessage(
        res.success
          ? `✓ GATEWAY LINK VERIFIED (HTTP ${res.statusCode})`
          : `✗ GATEWAY LINK FAILED: ${res.message}`
      );
      loadData();
    } catch (e: any) {
      setActionMessage(`✗ ERROR: ${e.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleSendTestEvent = async () => {
    setActionLoading('send_test');
    setActionMessage(null);
    try {
      await CallMonitorService.sendTestEvent();
      setActionMessage('✓ TEST SIGNAL GENERATED & QUEUED');
      loadData();
    } catch (e: any) {
      setActionMessage(`✗ FAILED: ${e.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRetryQueue = async () => {
    setActionLoading('retry');
    setActionMessage(null);
    try {
      const count = await CallMonitorService.retryFailedEvents();
      setActionMessage(`✓ ENQUEUED ${count} BUFFER FRAME(S)`);
      loadData();
    } catch (e: any) {
      setActionMessage(`✗ RETRY ERROR: ${e.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleOpenBatterySettings = async () => {
    await CallMonitorService.openBatteryOptimizationSettings();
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
            setActionMessage('✓ LOCAL TAPE BUFFER PURGED');
            loadData();
          },
        },
      ]
    );
  };

  const themeModes: { key: ThemeMode; label: string }[] = [
    { key: 'dark', label: 'NIT // DARK' },
    { key: 'light', label: 'DAY // LIGHT' },
    { key: 'system', label: 'AUTO // SYS' },
  ];

  const simOptions: { key: MonitoredSimSetting; label: string; dotColor?: string }[] = [
    { key: 'ALL', label: 'DUAL CH' },
    { key: 'SIM_1', label: 'CH 01 ONLY', dotColor: theme.sim.sim1 },
    { key: 'SIM_2', label: 'CH 02 ONLY', dotColor: theme.sim.sim2 },
  ];

  const hasPerms = Boolean(
    diagnostics?.permissions.readPhoneState &&
    diagnostics?.permissions.readCallLog &&
    diagnostics?.permissions.readPhoneNumbers
  );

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
        {/* Header Stencil */}
        <View style={[styles.headerBay, { borderBottomColor: theme.borderStrong }]}>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
            CALIBRATION & TELEMETRY
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.textMuted }]}>
            SYS.CONF // HARDWARE PARAMETERS
          </Text>
        </View>

        {/* Action Feedback Banner */}
        {actionMessage && (
          <View style={[styles.actionBanner, { backgroundColor: theme.surfaceSubdued, borderColor: theme.accentCyan }]}>
            <Text style={[styles.actionBannerText, { color: theme.accentCyan }]}>{actionMessage}</Text>
          </View>
        )}

        {/* 1. Channel Selection (SIM 1 / SIM 2) */}
        <View style={[styles.unitCard, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
          <Text style={[styles.cardHeaderStencil, { color: theme.textMuted }]}>
            CHANNEL SELECTION // SIM PORTS
          </Text>

          <View style={[styles.segmentBay, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}>
            {simOptions.map((opt) => {
              const isSelected = monitoredSim === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.segmentBtn,
                    isSelected && [
                      styles.segmentBtnActive,
                      { backgroundColor: theme.surface, borderColor: theme.borderHighlight },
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

          <Text style={[styles.infoText, { color: theme.textSecondary }]}>
            {monitoredSim === 'ALL'
              ? 'Telemetry active on Both SIM channels.'
              : monitoredSim === 'SIM_1'
              ? 'Calls on CH 02 [SIM 2] are ignored and never logged or dispatched.'
              : 'Calls on CH 01 [SIM 1] are ignored and never logged or dispatched.'}
          </Text>
        </View>

        {/* 2. Visual Mode / Theme */}
        <View style={[styles.unitCard, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
          <Text style={[styles.cardHeaderStencil, { color: theme.textMuted }]}>
            OPTICAL DISPLAY MODE
          </Text>

          <View style={[styles.segmentBay, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}>
            {themeModes.map((t) => {
              const isSelected = mode === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  style={[
                    styles.segmentBtn,
                    isSelected && [
                      styles.segmentBtnActive,
                      { backgroundColor: theme.surface, borderColor: theme.borderHighlight },
                    ],
                  ]}
                  onPress={() => setMode(t.key)}>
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

        {/* 3. Gateway Destination */}
        <View style={[styles.unitCard, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
          <Text style={[styles.cardHeaderStencil, { color: theme.textMuted }]}>
            HTTPS GATEWAY ENDPOINT
          </Text>

          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>ENDPOINT URL</Text>
          <View style={[styles.inputBay, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}>
            <TextInput
              style={[styles.input, { color: theme.textPrimary }]}
              placeholder="https://api.domain.com/events/calls"
              placeholderTextColor={theme.textMuted}
              value={webhookUrl}
              onChangeText={setWebhookUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            {webhookUrl.startsWith('https://') && (
              <Text style={[styles.okBadge, { color: theme.accentCyan }]}>[HTTPS OK]</Text>
            )}
          </View>

          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>AUTH TOKEN (BEARER)</Text>
          <View style={[styles.inputBay, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}>
            <TextInput
              style={[styles.input, { color: theme.textPrimary }]}
              placeholder="Bearer secret key"
              placeholderTextColor={theme.textMuted}
              value={authToken}
              onChangeText={setAuthToken}
              secureTextEntry={!showToken}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity onPress={() => setShowToken(!showToken)}>
              <Text style={[styles.revealText, { color: theme.textSecondary }]}>
                {showToken ? '[HIDE]' : '[SHOW]'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.buttonsRow}>
            <TouchableOpacity
              style={[styles.btnAction, { backgroundColor: theme.primary }]}
              onPress={handleSaveWebhook}
              disabled={actionLoading === 'save_webhook'}>
              {actionLoading === 'save_webhook' ? (
                <ActivityIndicator size="small" color={theme.primaryForeground} />
              ) : (
                <Text style={[styles.btnActionText, { color: theme.primaryForeground }]}>
                  SAVE GATEWAY
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btnAction, styles.btnOutline, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderStrong }]}
              onPress={handleTestWebhook}
              disabled={actionLoading === 'test_webhook'}>
              {actionLoading === 'test_webhook' ? (
                <ActivityIndicator size="small" color={theme.textPrimary} />
              ) : (
                <Text style={[styles.btnOutlineText, { color: theme.textPrimary }]}>
                  PING GATEWAY
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* 4. Telemetry Sensor Matrix */}
        <View style={[styles.unitCard, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
          <Text style={[styles.cardHeaderStencil, { color: theme.textMuted }]}>
            HARDWARE SENSOR READINESS
          </Text>

          <View style={[styles.row, { borderBottomColor: theme.borderSubtle }]}>
            <Text style={[styles.sensorLabel, { color: theme.textPrimary }]}>RX/TX Call Detection</Text>
            <Text
              style={[
                styles.sensorStatus,
                { color: diagnostics?.permissions.readPhoneState ? theme.accentCyan : theme.accentOrange },
              ]}>
              {diagnostics?.permissions.readPhoneState ? '[ARMED]' : '[DENIED]'}
            </Text>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.borderSubtle }]}>
            <Text style={[styles.sensorLabel, { color: theme.textPrimary }]}>Duration & Outcome</Text>
            <Text
              style={[
                styles.sensorStatus,
                { color: diagnostics?.permissions.readCallLog ? theme.accentCyan : theme.accentOrange },
              ]}>
              {diagnostics?.permissions.readCallLog ? '[ARMED]' : '[DENIED]'}
            </Text>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.borderSubtle }]}>
            <Text style={[styles.sensorLabel, { color: theme.textPrimary }]}>Caller Identification</Text>
            <Text
              style={[
                styles.sensorStatus,
                { color: diagnostics?.permissions.readPhoneNumbers ? theme.accentCyan : theme.accentOrange },
              ]}>
              {diagnostics?.permissions.readPhoneNumbers ? '[ARMED]' : '[DENIED]'}
            </Text>
          </View>

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <Text style={[styles.sensorLabel, { color: theme.textPrimary }]}>Background Shield</Text>
            <Text
              style={[
                styles.sensorStatus,
                { color: diagnostics?.batteryOptimization.isIgnored ? theme.accentCyan : theme.accentOrange },
              ]}>
              {diagnostics?.batteryOptimization.isIgnored ? '[EXEMPTED]' : '[RESTRICTED]'}
            </Text>
          </View>

          {!hasPerms && (
            <TouchableOpacity
              style={[styles.btnAction, { backgroundColor: theme.primary, marginTop: 8 }]}
              onPress={async () => {
                await CallMonitorService.requestAllPermissions();
                loadData();
              }}>
              <Text style={[styles.btnActionText, { color: theme.primaryForeground }]}>
                GRANT SENSOR PERMISSIONS
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 5. Diagnostic Controls */}
        <View style={styles.actionsContainer}>
          <Text style={[styles.actionsHeader, { color: theme.textMuted }]}>
            DIAGNOSTIC CONTROLS
          </Text>

          <TouchableOpacity
            style={[styles.toolBtn, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}
            onPress={() => {
              setSetupWizardStep(1);
              setShowSetupWizard(true);
            }}>
            <Text style={[styles.toolBtnText, { color: theme.textPrimary }]}>
              &gt; RE-RUN SYSTEM CALIBRATION WIZARD
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolBtn, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}
            onPress={handleSendTestEvent}
            disabled={actionLoading === 'send_test'}>
            <Text style={[styles.toolBtnText, { color: theme.textPrimary }]}>
              &gt; GENERATE SAMPLE SIGNAL EVENT
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolBtn, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}
            onPress={handleRetryQueue}
            disabled={actionLoading === 'retry'}>
            <Text style={[styles.toolBtnText, { color: theme.textPrimary }]}>
              &gt; RETRY FAILED BUFFER FRAMES
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolBtn, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}
            onPress={handleOpenBatterySettings}>
            <Text style={[styles.toolBtnText, { color: theme.textPrimary }]}>
              &gt; OPEN ANDROID BATTERY SETTINGS
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolBtn, { backgroundColor: theme.status.dangerBg, borderColor: theme.status.dangerBorder }]}
            onPress={handleClearHistory}>
            <Text style={[styles.toolBtnText, { color: theme.status.danger }]}>
              &gt; PURGE LOCAL TAPE DATABASE
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Guided Setup Wizard Modal */}
      {diagnostics && (
        <SetupWizardModal
          visible={showSetupWizard}
          initialStep={setupWizardStep}
          permissions={diagnostics.permissions}
          isBatteryOptimized={diagnostics.batteryOptimization.isIgnored}
          initialWebhookUrl={webhookUrl}
          initialAuthToken={authToken}
          onRequestPermissions={async () => {
            await CallMonitorService.requestAllPermissions();
            const perms = await CallMonitorService.getPermissionsStatus();
            loadData();
            return perms;
          }}
          onOpenBatterySettings={async () => {
            await CallMonitorService.openBatteryOptimizationSettings();
          }}
          onSaveWebhook={async (url, token) => {
            const ok = await CallMonitorService.saveWebhookConfig(url, token);
            loadData();
            return ok;
          }}
          onTestWebhook={async (url, token) => {
            return await CallMonitorService.testWebhook(url, token);
          }}
          onFinishSetup={async () => {
            await CallMonitorService.startMonitoring();
            setShowSetupWizard(false);
            loadData();
          }}
          onDismiss={() => setShowSetupWizard(false)}
        />
      )}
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
    paddingVertical: 10,
    marginBottom: 10,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  headerSubtitle: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  actionBanner: {
    padding: 9,
    borderRadius: BrandTheme.radius.xs,
    marginBottom: 10,
    borderWidth: 1,
  },
  actionBannerText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  unitCard: {
    borderRadius: BrandTheme.radius.xs,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
  },
  cardHeaderStencil: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  segmentBay: {
    flexDirection: 'row',
    padding: 2,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentBtnActive: {
    elevation: 2,
  },
  colorDot: {
    width: 5,
    height: 5,
    borderRadius: BrandTheme.radius.full,
  },
  segmentText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  infoText: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 6,
  },
  fieldLabel: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 3,
    marginTop: 4,
  },
  inputBay: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
    paddingHorizontal: 10,
    marginBottom: 7,
  },
  input: {
    flex: 1,
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 12,
    paddingVertical: 7,
  },
  okBadge: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '800',
  },
  revealText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '800',
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  btnAction: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: BrandTheme.radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnActionText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontWeight: '900',
    fontSize: 10.5,
    letterSpacing: 0.8,
  },
  btnOutline: {
    borderWidth: 1,
  },
  btnOutlineText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontWeight: '800',
    fontSize: 10.5,
    letterSpacing: 0.8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  sensorLabel: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 11,
    fontWeight: '700',
  },
  sensorStatus: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  actionsContainer: {
    marginTop: 2,
    gap: 6,
  },
  actionsHeader: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  toolBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
  },
  toolBtnText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 0.5,
  },
});
