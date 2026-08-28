import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { CallEventRecord, CallEventType } from 'acn-call-monitor';

interface CallEventItemProps {
  event: CallEventRecord;
}

export const CallEventItem: React.FC<CallEventItemProps> = ({ event }) => {
  const [expanded, setExpanded] = useState(false);

  const getEventBadge = (type: CallEventType) => {
    switch (type) {
      case 'incoming_answered':
        return { label: 'Incoming Answered', color: '#10B981', bg: 'rgba(16, 185, 129, 0.15)' };
      case 'incoming_missed':
        return { label: 'Missed Call', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.15)' };
      case 'incoming_rejected':
        return { label: 'Rejected Call', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.15)' };
      case 'incoming_blocked':
        return { label: 'Blocked Call', color: '#64748B', bg: 'rgba(100, 116, 139, 0.15)' };
      case 'outgoing_answered':
        return { label: 'Outgoing Answered', color: '#06B6D4', bg: 'rgba(6, 182, 212, 0.15)' };
      case 'outgoing_cancelled':
        return { label: 'Outgoing Cancelled', color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.15)' };
      case 'outgoing_failed':
        return { label: 'Outgoing Failed', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.15)' };
      case 'outgoing':
        return { label: 'Outgoing', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.15)' };
      default:
        return { label: type.replace(/_/g, ' '), color: '#A855F7', bg: 'rgba(168, 85, 247, 0.15)' };
    }
  };

  const getSyncBadge = (status: string) => {
    switch (status) {
      case 'SYNCED':
        return { label: 'SYNCED', color: '#34D399', bg: 'rgba(16, 185, 129, 0.1)' };
      case 'SYNCING':
        return { label: 'SYNCING...', color: '#60A5FA', bg: 'rgba(59, 130, 246, 0.1)' };
      case 'FAILED':
        return { label: 'FAILED', color: '#F87171', bg: 'rgba(239, 68, 68, 0.1)' };
      case 'PENDING':
      default:
        return { label: 'PENDING', color: '#FBBF24', bg: 'rgba(245, 158, 11, 0.1)' };
    }
  };

  const formatDuration = (seconds: number) => {
    if (seconds <= 0) return '0s';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m === 0) return `${s}s`;
    return `${m}m ${s}s`;
  };

  const formatRelativeTime = (timestampIso: string) => {
    try {
      const date = new Date(timestampIso);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffSec = Math.floor(diffMs / 1000);
      if (diffSec < 60) return 'Just now';
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return `${diffMin}m ago`;
      const diffHour = Math.floor(diffMin / 60);
      if (diffHour < 24) return `${diffHour}h ago`;
      const diffDay = Math.floor(diffHour / 24);
      return `${diffDay}d ago`;
    } catch {
      return timestampIso;
    }
  };

  const badge = getEventBadge(event.eventType);
  const sync = getSyncBadge(event.syncStatus);
  const isOutbound = event.direction === 'outbound';

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => setExpanded(!expanded)}
      style={styles.card}>
      <View style={styles.topRow}>
        <View style={[styles.typeBadge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.typeBadgeText, { color: badge.color }]}>{badge.label}</Text>
        </View>
        <View style={[styles.syncBadge, { backgroundColor: sync.bg }]}>
          <Text style={[styles.syncBadgeText, { color: sync.color }]}>{sync.label}</Text>
        </View>
      </View>

      <View style={styles.mainRow}>
        <View style={styles.numberWrapper}>
          <Text style={styles.directionIcon}>{isOutbound ? '↗' : '↙'}</Text>
          <Text style={styles.phoneNumber}>{event.phoneNumber}</Text>
        </View>
        <Text style={styles.durationText}>{formatDuration(event.durationSeconds)}</Text>
      </View>

      <View style={styles.bottomRow}>
        <Text style={styles.timeText}>{formatRelativeTime(event.timestamp)}</Text>
        <Text style={styles.exactTimeText}>
          {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>

      {expanded && (
        <View style={styles.expandedDetails}>
          <View style={styles.divider} />
          <Text style={styles.detailItem}>
            <Text style={styles.detailLabel}>Event ID: </Text>
            {event.eventId}
          </Text>
          <Text style={styles.detailItem}>
            <Text style={styles.detailLabel}>Timestamp: </Text>
            {event.timestamp}
          </Text>
          <Text style={styles.detailItem}>
            <Text style={styles.detailLabel}>Retry Attempts: </Text>
            {event.retryCount}
          </Text>
          {event.errorMessage && (
            <Text style={[styles.detailItem, styles.errorText]}>
              <Text style={styles.detailLabel}>Last Error: </Text>
              {event.errorMessage}
            </Text>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0F172A',
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  syncBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  syncBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  mainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  numberWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  directionIcon: {
    fontSize: 18,
    color: '#94A3B8',
    fontWeight: '900',
  },
  phoneNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    letterSpacing: 0.5,
  },
  durationText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 12,
    color: '#64748B',
  },
  exactTimeText: {
    fontSize: 11,
    color: '#475569',
  },
  divider: {
    height: 1,
    backgroundColor: '#1E293B',
    marginVertical: 10,
  },
  expandedDetails: {
    marginTop: 4,
  },
  detailItem: {
    fontSize: 11,
    color: '#94A3B8',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  detailLabel: {
    fontWeight: '700',
    color: '#64748B',
  },
  errorText: {
    color: '#F87171',
  },
});
