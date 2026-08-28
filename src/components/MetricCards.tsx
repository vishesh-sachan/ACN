import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import type { SyncCounts } from 'acn-call-monitor';

interface MetricCardsProps {
  counts: SyncCounts;
  missedCount: number;
}

export const MetricCards: React.FC<MetricCardsProps> = ({ counts }) => {
  const { theme } = useAppTheme();
  const deliveryRate =
    counts.total === 0 ? 100 : Math.round((counts.synced / counts.total) * 100);

  return (
    <View style={[styles.stripContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {/* 1. Dispatched */}
      <View style={[styles.segment, { borderRightColor: theme.borderSubtle }]}>
        <Text style={[styles.metricValue, { color: theme.textPrimary }]}>
          {counts.synced}
        </Text>
        <Text style={[styles.metricLabel, { color: theme.textMuted }]}>
          Dispatched
        </Text>
      </View>

      {/* 2. Delivery Rate */}
      <View style={[styles.segment, { borderRightColor: theme.borderSubtle }]}>
        <Text style={[styles.metricValue, { color: theme.mint }]}>
          {deliveryRate}%
        </Text>
        <Text style={[styles.metricLabel, { color: theme.textMuted }]}>
          Delivery
        </Text>
      </View>

      {/* 3. In Queue */}
      <View style={styles.segment}>
        <Text
          style={[
            styles.metricValue,
            { color: counts.pending > 0 ? theme.status.warning : theme.textPrimary },
          ]}>
          {counts.pending}
        </Text>
        <Text style={[styles.metricLabel, { color: theme.textMuted }]}>
          In Queue
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  stripContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    paddingVertical: 12,
    marginBottom: 16,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    paddingHorizontal: 8,
  },
  metricValue: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
    marginBottom: 2,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
