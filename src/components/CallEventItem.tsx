import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BrandTheme } from '@/constants/theme';
import type { CallEventRecord, CallEventType } from 'acn-call-monitor';

interface CallEventItemProps {
  event: CallEventRecord;
  onPress?: (event: CallEventRecord) => void;
}

export const CallEventItem: React.FC<CallEventItemProps> = ({ event, onPress }) => {
  const getEventBadge = (type: CallEventType) => {
    switch (type) {
      case 'incoming_answered':
        return { label: 'ANSWERED', color: BrandTheme.colors.status.success, bg: BrandTheme.colors.status.successBg, icon: 'arrow-down-left' as const };
      case 'incoming_missed':
        return { label: 'MISSED', color: BrandTheme.colors.status.warning, bg: BrandTheme.colors.status.warningBg, icon: 'phone-missed' as const };
      case 'incoming_rejected':
        return { label: 'REJECTED', color: BrandTheme.colors.status.danger, bg: BrandTheme.colors.status.dangerBg, icon: 'phone-off' as const };
      case 'incoming_blocked':
        return { label: 'BLOCKED', color: BrandTheme.colors.textMuted, bg: BrandTheme.colors.surfaceSubdued, icon: 'slash' as const };
      case 'outgoing_answered':
        return { label: 'OUTGOING', color: BrandTheme.colors.status.info, bg: BrandTheme.colors.status.infoBg, icon: 'arrow-up-right' as const };
      case 'outgoing_cancelled':
        return { label: 'CANCELLED', color: BrandTheme.colors.textMuted, bg: BrandTheme.colors.surfaceSubdued, icon: 'x' as const };
      case 'outgoing_failed':
        return { label: 'FAILED', color: BrandTheme.colors.status.danger, bg: BrandTheme.colors.status.dangerBg, icon: 'alert-triangle' as const };
      case 'outgoing':
        return { label: 'OUTGOING', color: BrandTheme.colors.status.info, bg: BrandTheme.colors.status.infoBg, icon: 'arrow-up-right' as const };
      default:
        return { label: type.toUpperCase(), color: BrandTheme.colors.textSecondary, bg: BrandTheme.colors.surfaceSubdued, icon: 'phone' as const };
    }
  };

  const getSyncBadge = (status: string) => {
    switch (status) {
      case 'SYNCED':
        return { label: 'SYNCED', color: BrandTheme.colors.status.success, bg: BrandTheme.colors.status.successBg };
      case 'SYNCING':
        return { label: 'SYNCING...', color: BrandTheme.colors.status.info, bg: BrandTheme.colors.status.infoBg };
      case 'FAILED':
        return { label: 'FAILED', color: BrandTheme.colors.status.danger, bg: BrandTheme.colors.status.dangerBg };
      case 'PENDING':
      default:
        return { label: 'PENDING', color: BrandTheme.colors.status.warning, bg: BrandTheme.colors.status.warningBg };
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

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress?.(event)}
      style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.leftPills}>
          {/* Outcome Badge */}
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Feather name={badge.icon} size={11} color={badge.color} style={{ marginRight: 3 }} />
            <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
          </View>

          {/* SIM slot pill */}
          <View style={styles.simPill}>
            <Text style={styles.simPillText}>
              {event.simSlot === 1 ? 'SIM 2' : 'SIM 1'}
            </Text>
          </View>
        </View>

        {/* Sync Status Badge */}
        <View style={[styles.syncBadge, { backgroundColor: sync.bg }]}>
          <Text style={[styles.syncBadgeText, { color: sync.color }]}>{sync.label}</Text>
        </View>
      </View>

      {/* Main Caller Number & Duration Row */}
      <View style={styles.mainRow}>
        <Text style={styles.phoneNumber}>{event.phoneNumber}</Text>
        <Text style={styles.durationText}>{formatDuration(event.durationSeconds)}</Text>
      </View>

      {/* Footer Timestamp & Meta */}
      <View style={styles.bottomRow}>
        <Text style={styles.timeText}>{formatRelativeTime(event.timestamp)}</Text>
        <View style={styles.footerRight}>
          <Text style={styles.exactTimeText}>
            {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
          <Feather name="chevron-right" size={14} color={BrandTheme.colors.textMuted} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: BrandTheme.colors.surface,
    borderRadius: BrandTheme.radius.lg,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  leftPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: BrandTheme.radius.full,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  simPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BrandTheme.radius.sm,
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    borderWidth: 1,
    borderColor: BrandTheme.colors.borderSubtle,
  },
  simPillText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: BrandTheme.colors.textSecondary,
  },
  syncBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BrandTheme.radius.sm,
  },
  syncBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  mainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  phoneNumber: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandTheme.colors.textPrimary,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.2,
  },
  durationText: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandTheme.colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 11,
    color: BrandTheme.colors.textMuted,
    fontWeight: '500',
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  exactTimeText: {
    fontSize: 11,
    color: BrandTheme.colors.textMuted,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
});
