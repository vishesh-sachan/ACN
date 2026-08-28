import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import type { DiagnosticsData } from 'acn-call-monitor';

export default function DiagnosticsScreen() {
  const [diagnostics, setDiagnostics] = useState<DiagnosticsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadDiagnostics = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await CallMonitorService.getDiagnostics();
      setDiagnostics(data);
    } catch (e) {
      console.warn('Error loading diagnostics:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDiagnostics();
  }, [loadDiagnostics]);

  const handleSendTestEvent = async () => {
    setActionLoading('send_test');
    setActionMessage(null);
    try {
      await CallMonitorService.sendTestEvent();
      setActionMessage('✓ Test call event generated and queued in SQLite database');
      loadDiagnostics();
    } catch (e: any) {
      setActionMessage(`✗ Failed: ${e.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleTestWebhook = async () => {
    if (!diagnostics?.webhook.webhookUrl) {
      Alert.alert('Webhook Not Configured', 'Please enter a webhook URL on the home screen first.');
      return;
    }
    setActionLoading('test_webhook');
    setActionMessage(null);
    try {
      const res = await CallMonitorService.testWebhook(
        diagnostics.webhook.webhookUrl,
        diagnostics.webhook.authToken
      );
      setActionMessage(
        res.success
          ? `✓ Webhook ping succeeded (HTTP ${res.statusCode})`
          : `✗ Webhook ping failed: ${res.message}`
      );
      loadDiagnostics();
    } catch (e: any) {
      setActionMessage(`✗ Error: ${e.message}`);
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
      loadDiagnostics();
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
      'Clear SQLite Event Database',
      'This will permanently erase all local call records from the SQLite storage.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Storage',
          style: 'destructive',
          onPress: async () => {
            await CallMonitorService.clearEventHistory();
            setActionMessage('✓ Local SQLite event database cleared');
            loadDiagnostics();
          },
        },
      ]
    );
  };

  const formatTimestamp = (epochMs?: number | null) => {
    if (!epochMs || epochMs <= 0) return 'Never';
    return new Date(epochMs).toLocaleString();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={BrandTheme.colors.background} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={loadDiagnostics}
            tintColor={BrandTheme.colors.primary}
            colors={[BrandTheme.colors.primary]}
          />
        }>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>SYSTEM DIAGNOSTICS</Text>
          <Text style={styles.headerSubtitle}>Native Android Subsystems & Telephony Inspection</Text>
        </View>

        {/* Action Feedback Banner */}
        {actionMessage && (
          <View style={styles.actionBanner}>
            <Text style={styles.actionBannerText}>{actionMessage}</Text>
          </View>
        )}

        {/* 1. Device & Runtime Info */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Feather name="cpu" size={13} color={BrandTheme.colors.textMuted} />
            <Text style={styles.cardSectionTitle}>DEVICE & RUNTIME ENVIRONMENT</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Application Version</Text>
            <Text style={styles.value}>{diagnostics?.appVersion || '1.0.0'}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Android Version</Text>
            <Text style={styles.value}>
              Android {diagnostics?.androidVersion || 'N/A'} (API {diagnostics?.sdkInt || 'N/A'})
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Device Model</Text>
            <Text style={styles.value}>
              {diagnostics?.manufacturer || ''} {diagnostics?.model || 'N/A'}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Monitoring Engine</Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: diagnostics?.isMonitoringActive
                    ? BrandTheme.colors.status.successBg
                    : BrandTheme.colors.status.dangerBg,
                },
              ]}>
              <Text
                style={[
                  styles.badgeText,
                  {
                    color: diagnostics?.isMonitoringActive
                      ? BrandTheme.colors.status.success
                      : BrandTheme.colors.status.danger,
                  },
                ]}>
                {diagnostics?.isMonitoringActive ? 'ACTIVE' : 'INACTIVE'}
              </Text>
            </View>
          </View>
        </View>

        {/* 2. Permissions Status Matrix */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Feather name="shield" size={13} color={BrandTheme.colors.textMuted} />
            <Text style={styles.cardSectionTitle}>PERMISSIONS MATRIX</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>READ_PHONE_STATE</Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: diagnostics?.permissions.readPhoneState
                    ? BrandTheme.colors.status.successBg
                    : BrandTheme.colors.status.dangerBg,
                },
              ]}>
              <Text
                style={[
                  styles.badgeText,
                  {
                    color: diagnostics?.permissions.readPhoneState
                      ? BrandTheme.colors.status.success
                      : BrandTheme.colors.status.danger,
                  },
                ]}>
                {diagnostics?.permissions.readPhoneState ? 'GRANTED' : 'DENIED'}
              </Text>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>READ_CALL_LOG</Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: diagnostics?.permissions.readCallLog
                    ? BrandTheme.colors.status.successBg
                    : BrandTheme.colors.status.dangerBg,
                },
              ]}>
              <Text
                style={[
                  styles.badgeText,
                  {
                    color: diagnostics?.permissions.readCallLog
                      ? BrandTheme.colors.status.success
                      : BrandTheme.colors.status.danger,
                  },
                ]}>
                {diagnostics?.permissions.readCallLog ? 'GRANTED' : 'DENIED'}
              </Text>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>READ_PHONE_NUMBERS</Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: diagnostics?.permissions.readPhoneNumbers
                    ? BrandTheme.colors.status.successBg
                    : BrandTheme.colors.status.dangerBg,
                },
              ]}>
              <Text
                style={[
                  styles.badgeText,
                  {
                    color: diagnostics?.permissions.readPhoneNumbers
                      ? BrandTheme.colors.status.success
                      : BrandTheme.colors.status.danger,
                  },
                ]}>
                {diagnostics?.permissions.readPhoneNumbers ? 'GRANTED' : 'DENIED'}
              </Text>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>POST_NOTIFICATIONS</Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: diagnostics?.permissions.postNotifications
                    ? BrandTheme.colors.status.successBg
                    : BrandTheme.colors.status.warningBg,
                },
              ]}>
              <Text
                style={[
                  styles.badgeText,
                  {
                    color: diagnostics?.permissions.postNotifications
                      ? BrandTheme.colors.status.success
                      : BrandTheme.colors.status.warning,
                  },
                ]}>
                {diagnostics?.permissions.postNotifications ? 'GRANTED' : 'DENIED'}
              </Text>
            </View>
          </View>
        </View>

        {/* 3. Background Execution & Power */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Feather name="zap" size={13} color={BrandTheme.colors.textMuted} />
            <Text style={styles.cardSectionTitle}>BACKGROUND & POWER LIFECYCLE</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Boot Receiver</Text>
            <Text style={[styles.value, { color: BrandTheme.colors.status.success }]}>
              REGISTERED (BOOT_COMPLETED)
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Battery Optimization</Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: diagnostics?.batteryOptimization.isIgnored
                    ? BrandTheme.colors.status.successBg
                    : BrandTheme.colors.status.warningBg,
                },
              ]}>
              <Text
                style={[
                  styles.badgeText,
                  {
                    color: diagnostics?.batteryOptimization.isIgnored
                      ? BrandTheme.colors.status.success
                      : BrandTheme.colors.status.warning,
                  },
                ]}>
                {diagnostics?.batteryOptimization.isIgnored ? 'EXEMPTED' : 'RESTRICTED'}
              </Text>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Network Connectivity</Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: diagnostics?.network.isConnected
                    ? BrandTheme.colors.status.successBg
                    : BrandTheme.colors.status.dangerBg,
                },
              ]}>
              <Text
                style={[
                  styles.badgeText,
                  {
                    color: diagnostics?.network.isConnected
                      ? BrandTheme.colors.status.success
                      : BrandTheme.colors.status.danger,
                  },
                ]}>
                {diagnostics?.network.isConnected ? 'ONLINE' : 'OFFLINE'}
              </Text>
            </View>
          </View>
        </View>

        {/* 4. Webhook Health & Queue */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Feather name="activity" size={13} color={BrandTheme.colors.textMuted} />
            <Text style={styles.cardSectionTitle}>WEBHOOK TELEMETRY & QUEUE</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Endpoint URL</Text>
            <Text style={[styles.value, styles.urlText]} numberOfLines={1}>
              {diagnostics?.webhook.webhookUrl || 'Not Configured'}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Last Successful Sync</Text>
            <Text style={styles.value}>
              {formatTimestamp(diagnostics?.webhook.lastSuccessfulSync)}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Last Failed Sync</Text>
            <Text style={styles.value}>
              {formatTimestamp(diagnostics?.webhook.lastFailedSync)}
            </Text>
          </View>

          {diagnostics?.webhook.lastSyncError && (
            <View style={styles.row}>
              <Text style={styles.label}>Last Error</Text>
              <Text style={[styles.value, { color: BrandTheme.colors.status.danger }]} numberOfLines={2}>
                {diagnostics.webhook.lastSyncError}
              </Text>
            </View>
          )}

          <View style={styles.queueStatsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{diagnostics?.syncQueue.pending || 0}</Text>
              <Text style={[styles.statLbl, { color: BrandTheme.colors.status.warning }]}>PENDING</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{diagnostics?.syncQueue.synced || 0}</Text>
              <Text style={[styles.statLbl, { color: BrandTheme.colors.status.success }]}>SYNCED</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{diagnostics?.syncQueue.failed || 0}</Text>
              <Text style={[styles.statLbl, { color: BrandTheme.colors.status.danger }]}>FAILED</Text>
            </View>
          </View>
        </View>

        {/* 5. Diagnostic Action Tools */}
        <View style={styles.actionsContainer}>
          <Text style={styles.actionsHeader}>DIAGNOSTIC CONTROLS</Text>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleSendTestEvent}
            disabled={actionLoading === 'send_test'}>
            {actionLoading === 'send_test' ? (
              <ActivityIndicator size="small" color={BrandTheme.colors.primaryForeground} />
            ) : (
              <>
                <Feather name="send" size={13} color={BrandTheme.colors.primaryForeground} />
                <Text style={styles.actionButtonText}>Trigger Test Event</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleTestWebhook}
            disabled={actionLoading === 'test_webhook'}>
            {actionLoading === 'test_webhook' ? (
              <ActivityIndicator size="small" color={BrandTheme.colors.primaryForeground} />
            ) : (
              <>
                <Feather name="globe" size={13} color={BrandTheme.colors.primaryForeground} />
                <Text style={styles.actionButtonText}>Test Webhook Endpoint</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleRetryQueue}
            disabled={actionLoading === 'retry'}>
            {actionLoading === 'retry' ? (
              <ActivityIndicator size="small" color={BrandTheme.colors.primaryForeground} />
            ) : (
              <>
                <Feather name="rotate-cw" size={13} color={BrandTheme.colors.primaryForeground} />
                <Text style={styles.actionButtonText}>Retry Background Queue</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.btnOutline]}
            onPress={handleOpenBatterySettings}>
            <Feather name="settings" size={13} color={BrandTheme.colors.textPrimary} />
            <Text style={styles.btnOutlineText}>Open Android Battery Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.btnDanger]}
            onPress={handleClearHistory}>
            <Feather name="trash-2" size={13} color={BrandTheme.colors.status.danger} />
            <Text style={styles.btnDangerText}>Clear SQLite Event Database</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
    marginBottom: 16,
    marginTop: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: BrandTheme.colors.textPrimary,
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: 11.5,
    color: BrandTheme.colors.textMuted,
    fontWeight: '500',
    marginTop: 2,
  },
  actionBanner: {
    backgroundColor: BrandTheme.colors.status.infoBg,
    padding: 11,
    borderRadius: BrandTheme.radius.md,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: BrandTheme.colors.status.infoBorder,
  },
  actionBannerText: {
    color: BrandTheme.colors.status.info,
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    backgroundColor: BrandTheme.colors.surface,
    borderRadius: BrandTheme.radius.lg,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  cardSectionTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
    letterSpacing: 0.8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: BrandTheme.colors.borderSubtle,
  },
  label: {
    fontSize: 12.5,
    color: BrandTheme.colors.textSecondary,
    fontWeight: '500',
  },
  value: {
    fontSize: 12.5,
    color: BrandTheme.colors.textPrimary,
    fontWeight: '600',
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
  urlText: {
    maxWidth: 200,
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 11.5,
  },
  queueStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: BrandTheme.colors.borderSubtle,
  },
  statBox: {
    alignItems: 'center',
  },
  statNum: {
    fontSize: 18,
    fontWeight: '800',
    color: BrandTheme.colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 1,
  },
  actionsContainer: {
    marginTop: 4,
    gap: 8,
  },
  actionsHeader: {
    fontSize: 10.5,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  actionButton: {
    backgroundColor: BrandTheme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: BrandTheme.radius.md,
  },
  actionButtonText: {
    color: BrandTheme.colors.primaryForeground,
    fontWeight: '700',
    fontSize: 12.5,
  },
  btnOutline: {
    backgroundColor: BrandTheme.colors.surface,
    borderWidth: 1,
    borderColor: BrandTheme.colors.borderStrong,
  },
  btnOutlineText: {
    color: BrandTheme.colors.textPrimary,
    fontWeight: '600',
    fontSize: 12.5,
  },
  btnDanger: {
    backgroundColor: BrandTheme.colors.status.dangerBg,
    borderWidth: 1,
    borderColor: BrandTheme.colors.status.dangerBorder,
  },
  btnDangerText: {
    color: BrandTheme.colors.status.danger,
    fontWeight: '700',
    fontSize: 12.5,
  },
});
