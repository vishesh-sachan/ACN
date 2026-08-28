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

  const isSim2 = event.simSlot === 1;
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
      activeOpacity={0.65}
      onPress={() => onPress?.(event)}
      style={[
        styles.rowContainer,
        {
          backgroundColor: theme.surface,
          borderColor: theme.borderSubtle,
        },
      ]}>
      {/* Left: Direction Icon Circle */}
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: isMissed
              ? theme.status.dangerBg
              : isOutbound
              ? theme.surfaceSubdued
              : theme.mintBg,
          },
        ]}>
        {isMissed ? (
          <Feather name="arrow-down-left" size={13} color={theme.status.danger} />
        ) : isOutbound ? (
          <Feather name="arrow-up-right" size={13} color={theme.textSecondary} />
        ) : (
          <Feather name="arrow-down-left" size={13} color={theme.mint} />
        )}
      </View>

      {/* Middle: Phone Number & Duration */}
      <View style={styles.contentColumn}>
        <View style={styles.topMetaRow}>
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
              {isSim2 ? 'SIM 2' : 'SIM 1'}
            </Text>
          </View>
        </View>

        <View style={styles.bottomMetaRow}>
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

      {/* Right: Delivery Status Indicator */}
      <View style={styles.rightColumn}>
        {event.syncStatus === 'SYNCED' ? (
          <Feather name="check" size={13} color={theme.mint} />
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
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    marginBottom: 6,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  contentColumn: {
    flex: 1,
  },
  topMetaRow: {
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
  },
  simPill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: BrandTheme.radius.xs,
  },
  simPillText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  durationText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dotDivider: {
    fontSize: 10,
  },
  timeText: {
    fontSize: 11,
  },
  rightColumn: {
    marginLeft: 8,
  },
});
