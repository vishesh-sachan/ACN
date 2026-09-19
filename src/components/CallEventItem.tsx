import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import type { CallEventRecord } from 'acn-call-monitor';

interface CallEventItemProps {
  event: CallEventRecord;
  onPress?: (event: CallEventRecord) => void;
}

export const CallEventItem: React.FC<CallEventItemProps> = ({ event, onPress }) => {
  const { theme } = useAppTheme();

  const isSim2 =
    event.simSlot === 1 ||
    event.simDisplayName?.toLowerCase().includes('sim 2') ||
    event.simDisplayName?.toLowerCase().includes('sim2');
  const isMissed =
    event.eventType === 'incoming_missed' || event.eventType === 'incoming_rejected';
  const isOutbound = event.direction === 'outbound';

  const formatDuration = (seconds: number) => {
    if (isMissed) return 'Missed';
    if (seconds <= 0) return '0s';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  };

  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress?.(event)}
      style={[
        styles.cardContainer,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}>
      {/* Left: Rounded Avatar Bubble */}
      <View
        style={[
          styles.avatarBubble,
          {
            backgroundColor: isMissed
              ? theme.status.dangerBg
              : isOutbound
              ? theme.surfaceSubdued
              : theme.surfaceSubdued,
          },
        ]}>
        <Feather
          name={isMissed ? 'phone-missed' : isOutbound ? 'phone-outgoing' : 'phone-incoming'}
          size={13}
          color={isMissed ? theme.status.danger : theme.textSecondary}
        />
      </View>

      {/* Middle: Contact Number & Duration */}
      <View style={styles.detailsColumn}>
        <View style={styles.numberRow}>
          <Text style={[styles.phoneNumber, { color: theme.textPrimary }]}>
            {event.phoneNumber}
          </Text>
          <View
            style={[
              styles.simPill,
              {
                backgroundColor: isSim2 ? theme.sim.sim2Bg : theme.sim.sim1Bg,
              },
            ]}>
            <Text
              style={[
                styles.simPillText,
                { color: isSim2 ? theme.sim.sim2 : theme.sim.sim1 },
              ]}>
              {event.simDisplayName && event.simDisplayName !== 'SIM 1' && event.simDisplayName !== 'SIM 2'
                ? event.simDisplayName
                : isSim2
                ? 'SIM 2'
                : 'SIM 1'}
            </Text>
          </View>
        </View>

        <View style={styles.subtitleRow}>
          <Text
            style={[
              styles.durationText,
              { color: isMissed ? theme.status.danger : theme.textSecondary },
            ]}>
            {formatDuration(event.durationSeconds)}
          </Text>
          <Text style={[styles.dotDivider, { color: theme.textMuted }]}>•</Text>
          <Text style={[styles.timeText, { color: theme.textMuted }]}>
            {formatTime(event.timestamp)}
          </Text>
        </View>
      </View>

      {/* Right: Sync Status Icon */}
      <View style={styles.statusBubble}>
        {event.syncStatus === 'SYNCED' ? (
          <Feather name="check" size={13} color={theme.textMuted} />
        ) : event.syncStatus === 'FAILED' ? (
          <Feather name="alert-circle" size={13} color={theme.status.danger} />
        ) : (
          <Feather name="clock" size={12} color={theme.status.warning} />
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    marginBottom: 8,
  },
  avatarBubble: {
    width: 32,
    height: 32,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  detailsColumn: {
    flex: 1,
  },
  numberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  phoneNumber: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 13.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  simPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: BrandTheme.radius.full,
  },
  simPillText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  durationText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  dotDivider: {
    fontSize: 10,
  },
  timeText: {
    fontSize: 11.5,
  },
  statusBubble: {
    marginLeft: 8,
  },
});
