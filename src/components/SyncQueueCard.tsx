import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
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
      setActionFeedback(`Retrying ${resetCount} event(s)...`);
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
      setActionFeedback('Test event created and queued!');
      setTimeout(() => setActionFeedback(null), 3000);
    } finally {
      setIsSendingTest(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>EVENT QUEUE & SYNC METRICS</Text>
        <Text style={styles.totalBadge}>{counts.total} TOTAL</Text>
      </View>

      <View style={styles.metricsRow}>
        <View style={[styles.metricBox, styles.pendingBox]}>
          <Text style={styles.metricNumber}>{counts.pending}</Text>
          <Text style={styles.metricLabel}>PENDING</Text>
        </View>

        <View style={[styles.metricBox, styles.syncedBox]}>
          <Text style={styles.metricNumber}>{counts.synced}</Text>
          <Text style={styles.metricLabel}>SYNCED</Text>
        </View>

        <View style={[styles.metricBox, styles.failedBox]}>
          <Text style={styles.metricNumber}>{counts.failed}</Text>
          <Text style={styles.metricLabel}>FAILED</Text>
        </View>
      </View>

      {actionFeedback && (
        <View style={styles.feedbackBanner}>
          <Text style={styles.feedbackText}>{actionFeedback}</Text>
        </View>
      )}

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
            <Text style={styles.retryBtnText}>Retry Failed ({counts.failed})</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.testEventBtn]}
          onPress={handleSendTest}
          disabled={isSendingTest}>
          {isSendingTest ? (
            <ActivityIndicator size="small" color="#38BDF8" />
          ) : (
            <Text style={styles.testEventBtnText}>Send Test Event</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0F172A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1.2,
  },
  totalBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  metricBox: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  pendingBox: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderColor: '#D97706',
  },
  syncedBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderColor: '#059669',
  },
  failedBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderColor: '#DC2626',
  },
  metricNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
  },
  feedbackBanner: {
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
    alignItems: 'center',
  },
  feedbackText: {
    color: '#60A5FA',
    fontSize: 12,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryBtn: {
    backgroundColor: '#DC2626',
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
  },
  testEventBtn: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#0284C7',
  },
  testEventBtnText: {
    color: '#38BDF8',
    fontWeight: '600',
    fontSize: 12,
  },
  btnDisabled: {
    opacity: 0.4,
  },
});
