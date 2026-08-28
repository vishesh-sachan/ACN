import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import type { CallEventRecord, CallEventType } from 'acn-call-monitor';

interface CallEventItemProps {
  event: CallEventRecord;
  onPress?: (event: CallEventRecord) => void;
}

export const CallEventItem: React.FC<CallEventItemProps> = ({ event, onPress }) => {
  const { theme } = useAppTheme();

  const getEventBadge = (type: CallEventType) => {
    switch (type) {
      case 'incoming_answered':
        return { label: 'ANSWERED', color: theme.status.success, bg: theme.status.successBg, icon: 'arrow-down-left' as const };
      case 'incoming_missed':
        return { label: 'MISSED', color: theme.status.warning, bg: theme.status.warningBg, icon: 'phone-missed' as const };
      case 'incoming_rejected':
        return { label: 'REJECTED', color: theme.status.danger, bg: theme.status.dangerBg, icon: 'phone-off' as const };
      case 'incoming_blocked':
        return { label: 'BLOCKED', color: theme.textMuted, bg: theme.surfaceSubdued, icon: 'slash' as const };
      case 'outgoing_answered':
        return { label: 'OUTGOING', color: theme.status.info, bg: theme.status.infoBg, icon: 'arrow-up-right' as const };
      case 'outgoing_cancelled':
        return { label: 'CANCELLED', color: theme.textMuted, bg: theme.surfaceSubdued, icon: 'x' as const };
      case 'outgoing_failed':
        return { label: 'FAILED', color: theme.status.danger, bg: theme.status.dangerBg, icon: 'alert-triangle' as const };
      case 'outgoing':
        return { label: 'OUTGOING', color: theme.status.info, bg: theme.status.infoBg, icon: 'arrow-up-right' as const };
      default:
        return { label: type.toUpperCase(), color: theme.textSecondary, bg: theme.surfaceSubdued, icon: 'phone' as const };
    }
  };

  const getSyncBadge = (status: string) => {
    switch (status) {
      case 'SYNCED':
        return { label: 'SYNCED', color: theme.status.success, bg: theme.status.successBg };
      case 'SYNCING':
        return { label: 'SYNCING...', color: theme.status.info, bg: theme.status.infoBg };
      case 'FAILED':
        return { label: 'FAILED', color: theme.status.danger, bg: theme.status.dangerBg };
      case 'PENDING':
      default:
        return { label: 'PENDING', color: theme.status.warning, bg: theme.status.warningBg };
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
  const isSim2 = event.simSlot === 1;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress?.(event)}
      style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.topRow}>
        <View style={styles.leftPills}>
          {/* Outcome Badge */}
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Feather name={badge.icon} size={11} color={badge.color} style={{ marginRight: 3 }} />
            <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
          </View>

          {/* SIM slot pill with distinct Cyan/Teal vs Violet colors */}
          <View
            style={[
              styles.simPill,
              {
                backgroundColor: isSim2 ? theme.sim.sim2Bg : theme.sim.sim1Bg,
                borderColor: isSim2 ? theme.sim.sim2Border : theme.sim.sim1Border,
              },
            ]}>
            <Text
              style={[
                styles.simPillText,
                { color: isSim2 ? theme.sim.sim2 : theme.sim.sim1 },
              ]}>
              {isSim2 ? 'SIM 2' : 'SIM 1'}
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
        <Text style={[styles.phoneNumber, { color: theme.textPrimary }]}>{event.phoneNumber}</Text>
        <Text style={[styles.durationText, { color: theme.textSecondary }]}>
          {formatDuration(event.durationSeconds)}
        </Text>
      </View>

      {/* Footer Timestamp & Meta */}
      <View style={styles.bottomRow}>
        <Text style={[styles.timeText, { color: theme.textMuted }]}>
          {formatRelativeTime(event.timestamp)}
        </Text>
        <View style={styles.footerRight}>
          <Text style={[styles.exactTimeText, { color: theme.textMuted }]}>
            {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
          <Feather name="chevron-right" size={13} color={theme.textMuted} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: BrandTheme.radius.md,
    padding: 13,
    marginBottom: 8,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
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
    paddingVertical: 2,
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
    borderWidth: 1,
  },
  simPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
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
    marginBottom: 5,
  },
  phoneNumber: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.2,
  },
  durationText: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 11,
    fontWeight: '500',
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  exactTimeText: {
    fontSize: 11,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
});
