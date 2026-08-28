import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import type { SyncCounts } from 'acn-call-monitor';

interface MetricCardsProps {
  counts: SyncCounts;
  missedCount: number;
}

export const MetricCards: React.FC<MetricCardsProps> = ({ counts, missedCount }) => {
  const { theme } = useAppTheme();
  const syncRate =
    counts.total === 0 ? 100 : Math.round((counts.synced / counts.total) * 100);

  const padNum = (num: number, digits: number = 4) => {
    return String(num).padStart(digits, '0');
  };

  return (
    <View style={[styles.counterModule, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
      {/* 1. Dispatched Count */}
      <View style={[styles.counterCell, { borderRightColor: theme.borderSubtle, borderBottomColor: theme.borderSubtle }]}>
        <Text style={[styles.labelStencil, { color: theme.textMuted }]}>TOTAL EVENTS</Text>
        <Text style={[styles.digitDisplay, { color: theme.textPrimary }]}>
          {padNum(counts.total)}
        </Text>
        <Text style={[styles.microUnit, { color: theme.accentCyan }]}>SIM LOGGED</Text>
      </View>

      {/* 2. Delivery Rate */}
      <View style={[styles.counterCell, { borderBottomColor: theme.borderSubtle }]}>
        <Text style={[styles.labelStencil, { color: theme.textMuted }]}>INTEGRITY</Text>
        <Text style={[styles.digitDisplay, { color: theme.accentCyan }]}>
          {syncRate}%
        </Text>
        <Text style={[styles.microUnit, { color: theme.accentCyan }]}>{counts.synced} DISPATCHED</Text>
      </View>

      {/* 3. Buffer Queue */}
      <View style={[styles.counterCell, { borderRightColor: theme.borderSubtle }]}>
        <Text style={[styles.labelStencil, { color: theme.textMuted }]}>BUFFER QUEUE</Text>
        <Text
          style={[
            styles.digitDisplay,
            { color: counts.pending > 0 ? theme.accentOrange : theme.textPrimary },
          ]}>
          {padNum(counts.pending)}
        </Text>
        <Text
          style={[
            styles.microUnit,
            { color: counts.pending > 0 ? theme.accentOrange : theme.textMuted },
          ]}>
          {counts.pending > 0 ? 'HOLDING' : 'CLEARED'}
        </Text>
      </View>

      {/* 4. Unanswered / Missed */}
      <View style={styles.counterCell}>
        <Text style={[styles.labelStencil, { color: theme.textMuted }]}>UNANSWERED</Text>
        <Text
          style={[
            styles.digitDisplay,
            { color: missedCount > 0 ? theme.accentOrange : theme.textPrimary },
          ]}>
          {padNum(missedCount)}
        </Text>
        <Text
          style={[
            styles.microUnit,
            { color: missedCount > 0 ? theme.accentOrange : theme.textMuted },
          ]}>
          {missedCount > 0 ? 'ATTN NEEDED' : 'ZERO MISSED'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  counterModule: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },
  counterCell: {
    width: '50%',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRightWidth: 1,
    borderBottomWidth: 1,
  },
  labelStencil: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  digitDisplay: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
    marginBottom: 1,
  },
  microUnit: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
