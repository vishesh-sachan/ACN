import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BrandTheme } from '@/constants/theme';
import type { SyncCounts } from 'acn-call-monitor';

interface SyncQueueCardProps {
  counts: SyncCounts;
  onRetryFailed: () => Promise<number>;
  onSendTestEvent: () => Promise<string>;
}

export const SyncQueueCard: React.FC<SyncQueueCardProps> = ({
  counts,
  onRetryFailed,
  onSendTestEvent,
}) => {
  const [isRetrying, setIsRetrying] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const handleRetry = async () => {
    if (counts.failed === 0 && counts.pending === 0) return;
    setIsRetrying(true);
    setActionFeedback(null);
    try {
      const resetCount = await onRetryFailed();
      setActionFeedback(`✓ Re-queued ${resetCount} event(s) for background sync`);
      setTimeout(() => setActionFeedback(null), 3000);
    } finally {
      setIsRetrying(false);
    }
  };

  const handleSendTest = async () => {
    setIsSendingTest(true);
    setActionFeedback(null);
    try {
      await onSendTestEvent();
      setActionFeedback('✓ Test event dispatched and queued in SQLite');
      setTimeout(() => setActionFeedback(null), 3000);
    } finally {
      setIsSendingTest(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Feather name="database" size={13} color={BrandTheme.colors.textMuted} />
          <Text style={styles.headerTitle}>DURABLE EVENT QUEUE</Text>
        </View>
        <Text style={styles.totalBadge}>{counts.total} TOTAL RECORDED</Text>
      </View>

      {/* Metrics Row */}
      <View style={styles.metricsRow}>
        <View style={[styles.metricBox, styles.pendingBox]}>
          <Text style={styles.metricNumber}>{counts.pending}</Text>
          <Text style={[styles.metricLabel, { color: BrandTheme.colors.status.warning }]}>PENDING</Text>
        </View>

        <View style={[styles.metricBox, styles.syncedBox]}>
          <Text style={styles.metricNumber}>{counts.synced}</Text>
          <Text style={[styles.metricLabel, { color: BrandTheme.colors.status.success }]}>SYNCED</Text>
        </View>

        <View style={[styles.metricBox, styles.failedBox]}>
          <Text style={styles.metricNumber}>{counts.failed}</Text>
          <Text style={[styles.metricLabel, { color: BrandTheme.colors.status.danger }]}>FAILED</Text>
        </View>
      </View>

      {/* Action Feedback */}
      {actionFeedback && (
        <View style={styles.feedbackBanner}>
          <Text style={styles.feedbackText}>{actionFeedback}</Text>
        </View>
      )}

      {/* Actions */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[
            styles.actionBtn,
            styles.retryBtn,
            counts.failed === 0 && styles.btnDisabled,
          ]}
          onPress={handleRetry}
          disabled={counts.failed === 0 || isRetrying}>
          {isRetrying ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Feather name="rotate-cw" size={12} color="#FFFFFF" />
              <Text style={styles.retryBtnText}>Retry Failed ({counts.failed})</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.testEventBtn]}
          onPress={handleSendTest}
          disabled={isSendingTest}>
          {isSendingTest ? (
            <ActivityIndicator size="small" color={BrandTheme.colors.textPrimary} />
          ) : (
            <>
              <Feather name="send" size={12} color={BrandTheme.colors.textPrimary} />
              <Text style={styles.testEventBtnText}>Send Test Event</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: BrandTheme.colors.surface,
    borderRadius: BrandTheme.radius.lg,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
    letterSpacing: 0.8,
  },
  totalBadge: {
    fontSize: 9.5,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  metricBox: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: BrandTheme.radius.md,
    alignItems: 'center',
    borderWidth: 1,
  },
  pendingBox: {
    backgroundColor: BrandTheme.colors.status.warningBg,
    borderColor: BrandTheme.colors.status.warningBorder,
  },
  syncedBox: {
    backgroundColor: BrandTheme.colors.status.successBg,
    borderColor: BrandTheme.colors.status.successBorder,
  },
  failedBox: {
    backgroundColor: BrandTheme.colors.status.dangerBg,
    borderColor: BrandTheme.colors.status.dangerBorder,
  },
  metricNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: BrandTheme.colors.textPrimary,
    marginBottom: 1,
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  feedbackBanner: {
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    padding: 8,
    borderRadius: BrandTheme.radius.sm,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
    alignItems: 'center',
  },
  feedbackText: {
    color: BrandTheme.colors.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: BrandTheme.radius.md,
  },
  retryBtn: {
    backgroundColor: '#DC2626',
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  testEventBtn: {
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    borderWidth: 1,
    borderColor: BrandTheme.colors.borderStrong,
  },
  testEventBtnText: {
    color: BrandTheme.colors.textPrimary,
    fontWeight: '600',
    fontSize: 12,
  },
  btnDisabled: {
    opacity: 0.4,
  },
});
