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

  const isSim2 = event.simSlot === 1;

  const getEventTag = (type: CallEventType) => {
    switch (type) {
      case 'incoming_answered':
        return { label: 'RX // ANSWERED', color: theme.accentCyan, bg: theme.accentCyanBg, border: theme.accentCyanBorder };
      case 'incoming_missed':
        return { label: 'RX // MISSED', color: theme.accentOrange, bg: theme.accentOrangeBg, border: theme.accentOrangeBorder };
      case 'incoming_rejected':
        return { label: 'RX // REJECTED', color: theme.status.danger, bg: theme.status.dangerBg, border: theme.status.dangerBorder };
      case 'outgoing_answered':
        return { label: 'TX // ANSWERED', color: theme.textPrimary, bg: theme.surfaceSubdued, border: theme.borderStrong };
      case 'outgoing_cancelled':
        return { label: 'TX // CANCELLED', color: theme.textMuted, bg: theme.surfaceSubdued, border: theme.borderSubtle };
      case 'outgoing':
        return { label: 'TX // OUTBOUND', color: theme.textPrimary, bg: theme.surfaceSubdued, border: theme.borderStrong };
      default:
        return { label: type.toUpperCase(), color: theme.textSecondary, bg: theme.surfaceSubdued, border: theme.borderSubtle };
    }
  };

  const getSyncTag = (status: string) => {
    switch (status) {
      case 'SYNCED':
        return { label: 'SYNCED', color: theme.accentCyan };
      case 'SYNCING':
        return { label: 'SENDING...', color: theme.textPrimary };
      case 'FAILED':
        return { label: 'ERR // RETRY', color: theme.status.danger };
      case 'PENDING':
      default:
        return { label: 'BUFFERED', color: theme.accentOrange };
    }
  };

  const formatStopwatch = (seconds: number) => {
    if (seconds <= 0) return '00:00:00';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    const p = (n: number) => String(n).padStart(2, '0');
    return hrs > 0 ? `${p(hrs)}:${p(mins)}:${p(secs)}` : `00:${p(mins)}:${p(secs)}`;
  };

  const formatClock = (timestampIso: string) => {
    try {
      const d = new Date(timestampIso);
      const hrs = String(d.getHours()).padStart(2, '0');
      const mins = String(d.getMinutes()).padStart(2, '0');
      const secs = String(d.getSeconds()).padStart(2, '0');
      return `${hrs}:${mins}:${secs}`;
    } catch {
      return timestampIso;
    }
  };

  const tag = getEventTag(event.eventType);
  const sync = getSyncTag(event.syncStatus);

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress?.(event)}
      style={[
        styles.tapeStrip,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}>
      {/* Top Stencil Row */}
      <View style={styles.topRow}>
        <View style={styles.tagsGroup}>
          {/* SIM Channel Badge */}
          <View
            style={[
              styles.chBadge,
              {
                backgroundColor: isSim2 ? theme.sim.sim2Bg : theme.sim.sim1Bg,
                borderColor: isSim2 ? theme.sim.sim2Border : theme.sim.sim1Border,
              },
            ]}>
            <Text
              style={[
                styles.chBadgeText,
                { color: isSim2 ? theme.sim.sim2 : theme.sim.sim1 },
              ]}>
              {isSim2 ? 'CH 02' : 'CH 01'}
            </Text>
          </View>

          {/* Event Direction Tag */}
          <View
            style={[
              styles.eventTag,
              {
                backgroundColor: tag.bg,
                borderColor: tag.border,
              },
            ]}>
            <Text style={[styles.eventTagText, { color: tag.color }]}>{tag.label}</Text>
          </View>
        </View>

        {/* Sync Status Code */}
        <Text style={[styles.syncStatusText, { color: sync.color }]}>{sync.label}</Text>
      </View>

      {/* Main Caller Number & Stopwatch */}
      <View style={styles.mainRow}>
        <Text style={[styles.phoneNumber, { color: theme.textPrimary }]}>{event.phoneNumber}</Text>
        <Text style={[styles.stopwatchText, { color: theme.textSecondary }]}>
          {formatStopwatch(event.durationSeconds)}
        </Text>
      </View>

      {/* Footer Log Stencil */}
      <View style={styles.footerRow}>
        <Text style={[styles.timestampText, { color: theme.textMuted }]}>
          LOG // {formatClock(event.timestamp)}
        </Text>
        <View style={styles.footerRight}>
          <Text style={[styles.inspectHint, { color: theme.textMuted }]}>INSPECT</Text>
          <Feather name="chevron-right" size={12} color={theme.textMuted} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  tapeStrip: {
    borderRadius: BrandTheme.radius.xs,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 7,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  tagsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 2,
    borderWidth: 1,
  },
  chBadgeText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  eventTag: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 2,
    borderWidth: 1,
  },
  eventTagText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  syncStatusText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  phoneNumber: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  stopwatchText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timestampText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  inspectHint: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
