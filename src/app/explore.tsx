import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
      setActionMessage('✓ Test call event generated and queued in SQLite');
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
        res.success ? `✓ Webhook ping succeeded (HTTP ${res.statusCode})` : `✗ Webhook ping failed: ${res.message}`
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
      setActionMessage(`✓ Queued ${count} event(s) for immediate background sync`);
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
      'Clear Event History',
      'This will erase all recorded call events from the local SQLite database.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await CallMonitorService.clearEventHistory();
            setActionMessage('✓ Local SQLite call events cleared');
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
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={loadDiagnostics}
            tintColor="#38BDF8"
            colors={['#38BDF8']}
          />
        }>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>SYSTEM DIAGNOSTICS</Text>
          <Text style={styles.headerSubtitle}>Deep inspection of native ACN subsystems</Text>
        </View>

        {actionMessage && (
          <View style={styles.actionBanner}>
            <Text style={styles.actionBannerText}>{actionMessage}</Text>
          </View>
        )}

        {/* Device & OS Card */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>DEVICE & RUNTIME</Text>
          <View style={styles.row}>
            <Text style={styles.label}>ACN Version</Text>
            <Text style={styles.value}>{diagnostics?.appVersion || '1.0.0'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Android Version</Text>
            <Text style={styles.value}>
              Android {diagnostics?.androidVersion || 'N/A'} (API {diagnostics?.sdkInt || 'N/A'})
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Manufacturer / Model</Text>
            <Text style={styles.value}>
              {diagnostics?.manufacturer || 'N/A'} {diagnostics?.model || ''}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Monitoring Engine</Text>
            <Text
              style={[
                styles.valueBold,
                diagnostics?.isMonitoringActive ? styles.valSuccess : styles.valDanger,
              ]}>
              {diagnostics?.isMonitoringActive ? 'ACTIVE' : 'INACTIVE'}
            </Text>
          </View>
        </View>

        {/* Android Permissions Breakdown */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>PERMISSIONS STATUS</Text>
          <View style={styles.row}>
            <Text style={styles.label}>READ_PHONE_STATE</Text>
            <Text
              style={[
                styles.valueBold,
                diagnostics?.permissions.readPhoneState ? styles.valSuccess : styles.valDanger,
              ]}>
              {diagnostics?.permissions.readPhoneState ? 'GRANTED' : 'DENIED'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>READ_CALL_LOG</Text>
            <Text
              style={[
                styles.valueBold,
                diagnostics?.permissions.readCallLog ? styles.valSuccess : styles.valDanger,
              ]}>
              {diagnostics?.permissions.readCallLog ? 'GRANTED' : 'DENIED'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>READ_PHONE_NUMBERS</Text>
            <Text
              style={[
                styles.valueBold,
                diagnostics?.permissions.readPhoneNumbers ? styles.valSuccess : styles.valDanger,
              ]}>
              {diagnostics?.permissions.readPhoneNumbers ? 'GRANTED' : 'DENIED'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>POST_NOTIFICATIONS</Text>
            <Text
              style={[
                styles.valueBold,
                diagnostics?.permissions.postNotifications ? styles.valSuccess : styles.valWarning,
              ]}>
              {diagnostics?.permissions.postNotifications ? 'GRANTED' : 'DENIED'}
            </Text>
          </View>
        </View>

        {/* Background & Power Card */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>BACKGROUND & POWER MANAGEMENT</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Boot Receiver</Text>
            <Text style={[styles.valueBold, styles.valSuccess]}>REGISTERED (BOOT_COMPLETED)</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Battery Optimization</Text>
            <Text
              style={[
                styles.valueBold,
                diagnostics?.batteryOptimization.isIgnored ? styles.valSuccess : styles.valWarning,
              ]}>
              {diagnostics?.batteryOptimization.isIgnored ? 'EXEMPTED' : 'RESTRICTED'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Network Connectivity</Text>
            <Text
              style={[
                styles.valueBold,
                diagnostics?.network.isConnected ? styles.valSuccess : styles.valDanger,
              ]}>
              {diagnostics?.network.isConnected ? 'ONLINE' : 'OFFLINE'}
            </Text>
          </View>
        </View>

        {/* Webhook & Queue Status */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>WEBHOOK & PERSISTENCE QUEUE</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Configured URL</Text>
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
              <Text style={[styles.value, styles.valDanger]} numberOfLines={2}>
                {diagnostics.webhook.lastSyncError}
              </Text>
            </View>
          )}
          <View style={styles.queueStatsRow}>
            <Text style={styles.queueText}>
              Pending: <Text style={styles.valWarning}>{diagnostics?.syncQueue.pending || 0}</Text>
            </Text>
            <Text style={styles.queueText}>
              Synced: <Text style={styles.valSuccess}>{diagnostics?.syncQueue.synced || 0}</Text>
            </Text>
            <Text style={styles.queueText}>
              Failed: <Text style={styles.valDanger}>{diagnostics?.syncQueue.failed || 0}</Text>
            </Text>
          </View>
        </View>

        {/* Diagnostic Actions */}
        <View style={styles.actionsContainer}>
          <Text style={styles.actionsHeader}>DIAGNOSTIC ACTIONS</Text>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleSendTestEvent}
            disabled={actionLoading === 'send_test'}>
            {actionLoading === 'send_test' ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.actionButtonText}>Send Test Event</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleTestWebhook}
            disabled={actionLoading === 'test_webhook'}>
            {actionLoading === 'test_webhook' ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.actionButtonText}>Test Webhook Ping</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleRetryQueue}
            disabled={actionLoading === 'retry'}>
            {actionLoading === 'retry' ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.actionButtonText}>Retry Failed Queue</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.btnOutline]}
            onPress={handleOpenBatterySettings}>
            <Text style={styles.btnOutlineText}>Open Android Battery Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.btnDanger]}
            onPress={handleClearHistory}>
            <Text style={styles.btnDangerText}>Clear Event History</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
    paddingBottom: 50,
  },
  header: {
    marginBottom: 16,
    marginTop: 6,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  actionBanner: {
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2563EB',
  },
  actionBannerText: {
    color: '#93C5FD',
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#0F172A',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  cardSectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(30, 41, 59, 0.5)',
  },
  label: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
  },
  value: {
    fontSize: 13,
    color: '#E2E8F0',
    fontWeight: '600',
  },
  valueBold: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  urlText: {
    maxWidth: 200,
  },
  valSuccess: {
    color: '#34D399',
  },
  valWarning: {
    color: '#FBBF24',
  },
  valDanger: {
    color: '#F87171',
  },
  queueStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
    paddingTop: 8,
  },
  queueText: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '600',
  },
  actionsContainer: {
    marginTop: 10,
    gap: 10,
  },
  actionsHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  actionButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  btnOutline: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  btnOutlineText: {
    color: '#E2E8F0',
    fontWeight: '600',
    fontSize: 14,
  },
  btnDanger: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: '#DC2626',
  },
  btnDangerText: {
    color: '#F87171',
    fontWeight: '700',
    fontSize: 14,
  },
});
