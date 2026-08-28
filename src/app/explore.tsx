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
import { SetupWizardModal } from '@/components/SetupWizardModal';
import type { DiagnosticsData } from 'acn-call-monitor';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { theme, mode, setMode, isDark } = useAppTheme();

  const [diagnostics, setDiagnostics] = useState<DiagnosticsData | null>(null);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [authToken, setAuthToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [showSetupWizard, setShowSetupWizard] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await CallMonitorService.getDiagnostics();
      setDiagnostics(data);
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

  const handleSaveWebhook = async () => {
    if (!webhookUrl.trim().toLowerCase().startsWith('https://')) {
      Alert.alert('Invalid URL', 'Webhook endpoint URL must start with https://');
      return;
    }
    setActionLoading('save_webhook');
    try {
      await CallMonitorService.saveWebhookConfig(webhookUrl.trim(), authToken.trim() || null);
      setActionMessage('✓ Webhook destination updated successfully');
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
          ? `✓ Webhook ping succeeded (HTTP ${res.statusCode})`
          : `✗ Webhook ping failed: ${res.message}`
      );
      loadData();
    } catch (e: any) {
      setActionMessage(`✗ Error: ${e.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleSendTestEvent = async () => {
    setActionLoading('send_test');
    setActionMessage(null);
    try {
      await CallMonitorService.sendTestEvent();
      setActionMessage('✓ Test call event generated and queued in offline database');
      loadData();
    } catch (e: any) {
      setActionMessage(`✗ Failed: ${e.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRetryQueue = async () => {
    setActionLoading('retry');
    setActionMessage(null);
    try {
      const count = await CallMonitorService.retryFailedEvents();
      setActionMessage(`✓ Enqueued ${count} event(s) for immediate background sync`);
      loadData();
    } catch (e: any) {
      setActionMessage(`✗ Retry error: ${e.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleOpenBatterySettings = async () => {
    await CallMonitorService.openBatteryOptimizationSettings();
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Offline Event Database',
      'This will permanently erase all local call logs and queue items from SQLite.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Storage',
          style: 'destructive',
          onPress: async () => {
            await CallMonitorService.clearEventHistory();
            setActionMessage('✓ Local event database cleared');
            loadData();
          },
        },
      ]
    );
  };

  const themeModes: { key: ThemeMode; label: string; icon: any }[] = [
    { key: 'dark', label: 'Dark', icon: 'moon' },
    { key: 'light', label: 'Light', icon: 'sun' },
    { key: 'system', label: 'System', icon: 'smartphone' },
  ];

  const hasPerms = Boolean(
    diagnostics?.permissions.readPhoneState &&
    diagnostics?.permissions.readCallLog &&
    diagnostics?.permissions.readPhoneNumbers
  );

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
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>SETTINGS & HEALTH</Text>
          <Text style={[styles.headerSubtitle, { color: theme.textMuted }]}>
            Application Preferences & Telemetry Subsystems
          </Text>
        </View>

        {/* Action Feedback Banner */}
        {actionMessage && (
          <View style={[styles.actionBanner, { backgroundColor: theme.status.infoBg, borderColor: theme.status.infoBorder }]}>
            <Text style={[styles.actionBannerText, { color: theme.status.info }]}>{actionMessage}</Text>
          </View>
        )}

        {/* 1. Appearance / Theme Mode */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Feather name="layout" size={13} color={theme.textMuted} />
            <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>APPEARANCE</Text>
          </View>

          <View style={[styles.themeSegmentContainer, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border }]}>
            {themeModes.map((t) => {
              const isSelected = mode === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  style={[
                    styles.themeSegmentBtn,
                    isSelected && [
                      styles.themeSegmentBtnActive,
                      { backgroundColor: theme.surface, borderColor: theme.borderStrong },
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
                      styles.themeSegmentText,
                      { color: isSelected ? theme.textPrimary : theme.textMuted },
                    ]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 2. Webhook Destination */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Feather name="globe" size={13} color={theme.textMuted} />
            <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>WEBHOOK DESTINATION</Text>
          </View>

          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>HTTPS ENDPOINT URL</Text>
          <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border }]}>
            <TextInput
              style={[styles.input, { color: theme.textPrimary }]}
              placeholder="https://api.yourdomain.com/events/calls"
              placeholderTextColor={theme.textMuted}
              value={webhookUrl}
              onChangeText={setWebhookUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            {webhookUrl.startsWith('https://') && (
              <Feather name="check" size={13} color={theme.status.success} />
            )}
          </View>

          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>BEARER AUTH TOKEN (OPTIONAL)</Text>
          <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border }]}>
            <TextInput
              style={[styles.input, { color: theme.textPrimary }]}
              placeholder="Secret bearer token"
              placeholderTextColor={theme.textMuted}
              value={authToken}
              onChangeText={setAuthToken}
              secureTextEntry={!showToken}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity onPress={() => setShowToken(!showToken)}>
              <Feather
                name={showToken ? 'eye-off' : 'eye'}
                size={14}
                color={theme.textSecondary}
              />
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
                <Text style={[styles.btnActionText, { color: theme.primaryForeground }]}>Save Destination</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btnAction, styles.btnOutline, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderStrong }]}
              onPress={handleTestWebhook}
              disabled={actionLoading === 'test_webhook'}>
              {actionLoading === 'test_webhook' ? (
                <ActivityIndicator size="small" color={theme.textPrimary} />
              ) : (
                <Text style={[styles.btnOutlineText, { color: theme.textPrimary }]}>Ping Webhook</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* 3. Call Permissions Matrix (Human-Friendly) */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Feather name="shield" size={13} color={theme.textMuted} />
            <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>CALL DETECTION & READINESS</Text>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.borderSubtle }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Call Detection</Text>
              <Text style={[styles.subLabel, { color: theme.textMuted }]}>Detects ring, answer, and termination</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: diagnostics?.permissions.readPhoneState ? theme.status.successBg : theme.status.dangerBg }]}>
              <Text style={[styles.badgeText, { color: diagnostics?.permissions.readPhoneState ? theme.status.success : theme.status.danger }]}>
                {diagnostics?.permissions.readPhoneState ? 'GRANTED' : 'MISSING'}
              </Text>
            </View>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.borderSubtle }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Duration & Outcome</Text>
              <Text style={[styles.subLabel, { color: theme.textMuted }]}>Reconciles duration and answered/missed</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: diagnostics?.permissions.readCallLog ? theme.status.successBg : theme.status.dangerBg }]}>
              <Text style={[styles.badgeText, { color: diagnostics?.permissions.readCallLog ? theme.status.success : theme.status.danger }]}>
                {diagnostics?.permissions.readCallLog ? 'GRANTED' : 'MISSING'}
              </Text>
            </View>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.borderSubtle }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Caller Identification</Text>
              <Text style={[styles.subLabel, { color: theme.textMuted }]}>Extracts phone numbers on Android 10+</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: diagnostics?.permissions.readPhoneNumbers ? theme.status.successBg : theme.status.dangerBg }]}>
              <Text style={[styles.badgeText, { color: diagnostics?.permissions.readPhoneNumbers ? theme.status.success : theme.status.danger }]}>
                {diagnostics?.permissions.readPhoneNumbers ? 'GRANTED' : 'MISSING'}
              </Text>
            </View>
          </View>

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Background Shield</Text>
              <Text style={[styles.subLabel, { color: theme.textMuted }]}>Battery saver exemption status</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: diagnostics?.batteryOptimization.isIgnored ? theme.status.successBg : theme.status.warningBg }]}>
              <Text style={[styles.badgeText, { color: diagnostics?.batteryOptimization.isIgnored ? theme.status.success : theme.status.warning }]}>
                {diagnostics?.batteryOptimization.isIgnored ? 'EXEMPTED' : 'RESTRICTED'}
              </Text>
            </View>
          </View>

          {!hasPerms && (
            <TouchableOpacity
              style={[styles.btnAction, { backgroundColor: theme.primary, marginTop: 10 }]}
              onPress={async () => {
                await CallMonitorService.requestAllPermissions();
                loadData();
              }}>
              <Text style={[styles.btnActionText, { color: theme.primaryForeground }]}>
                Grant Missing Permissions
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 4. Maintenance & Diagnostic Tools */}
        <View style={styles.actionsContainer}>
          <Text style={[styles.actionsHeader, { color: theme.textMuted }]}>MAINTENANCE CONTROLS</Text>

          <TouchableOpacity
            style={[styles.toolBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={() => setShowSetupWizard(true)}>
            <Feather name="sliders" size={13} color={theme.textPrimary} />
            <Text style={[styles.toolBtnText, { color: theme.textPrimary }]}>Re-run Onboarding Setup Wizard</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={handleSendTestEvent}
            disabled={actionLoading === 'send_test'}>
            <Feather name="send" size={13} color={theme.textPrimary} />
            <Text style={[styles.toolBtnText, { color: theme.textPrimary }]}>Generate Sample Call Event</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={handleRetryQueue}
            disabled={actionLoading === 'retry'}>
            <Feather name="rotate-cw" size={13} color={theme.textPrimary} />
            <Text style={[styles.toolBtnText, { color: theme.textPrimary }]}>Retry Failed Offline Queue</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={handleOpenBatterySettings}>
            <Feather name="battery-charging" size={13} color={theme.textPrimary} />
            <Text style={[styles.toolBtnText, { color: theme.textPrimary }]}>Open Android Battery Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolBtn, { backgroundColor: theme.status.dangerBg, borderColor: theme.status.dangerBorder }]}
            onPress={handleClearHistory}>
            <Feather name="trash-2" size={13} color={theme.status.danger} />
            <Text style={[styles.toolBtnText, { color: theme.status.danger }]}>Clear Offline Event Database</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Guided Setup Wizard Modal */}
      {diagnostics && (
        <SetupWizardModal
          visible={showSetupWizard}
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
    marginBottom: 14,
    marginTop: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  actionBanner: {
    padding: 10,
    borderRadius: BrandTheme.radius.md,
    marginBottom: 12,
    borderWidth: 1,
  },
  actionBannerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    borderRadius: BrandTheme.radius.lg,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  cardSectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  themeSegmentContainer: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
  },
  themeSegmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    borderRadius: BrandTheme.radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  themeSegmentBtnActive: {
    elevation: 2,
  },
  themeSegmentText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 4,
    marginTop: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  input: {
    flex: 1,
    fontSize: 12.5,
    paddingVertical: 8,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  btnAction: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: BrandTheme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnActionText: {
    fontWeight: '700',
    fontSize: 12,
  },
  btnOutline: {
    borderWidth: 1,
  },
  btnOutlineText: {
    fontWeight: '600',
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  rowInfo: {
    flex: 1,
    marginRight: 10,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    marginBottom: 1,
  },
  subLabel: {
    fontSize: 10.5,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: BrandTheme.radius.sm,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  actionsContainer: {
    marginTop: 4,
    gap: 7,
  },
  actionsHeader: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
  },
  toolBtnText: {
    fontWeight: '600',
    fontSize: 12.5,
  },
});
