import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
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

  return (
    <View style={styles.container}>
      {/* Total Recorded Calls */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.metricLabel, { color: theme.textMuted }]}>TOTAL EVENTS</Text>
          <Feather name="phone-call" size={12} color={theme.textMuted} />
        </View>
        <Text style={[styles.metricValue, { color: theme.textPrimary }]}>{counts.total}</Text>
        <Text style={[styles.metricSubtext, { color: theme.textMuted }]}>Recorded on SIM</Text>
      </View>

      {/* Sync Success Rate */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.metricLabel, { color: theme.textMuted }]}>DELIVERY RATE</Text>
          <Feather name="check-circle" size={12} color={theme.status.success} />
        </View>
        <Text style={[styles.metricValue, { color: theme.textPrimary }]}>{syncRate}%</Text>
        <Text style={[styles.metricSubtext, { color: theme.status.success }]}>
          {counts.synced} Dispatched
        </Text>
      </View>

      {/* Pending Queue */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.metricLabel, { color: theme.textMuted }]}>PENDING QUEUE</Text>
          <Feather name="clock" size={12} color={theme.status.warning} />
        </View>
        <Text style={[styles.metricValue, { color: theme.textPrimary }]}>{counts.pending}</Text>
        <Text style={[styles.metricSubtext, { color: counts.pending > 0 ? theme.status.warning : theme.textMuted }]}>
          {counts.pending === 0 ? 'Queue clean' : 'Awaiting sync'}
        </Text>
      </View>

      {/* Missed / Rejected */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.metricLabel, { color: theme.textMuted }]}>MISSED / REJECTED</Text>
          <Feather name="phone-missed" size={12} color={theme.status.danger} />
        </View>
        <Text style={[styles.metricValue, { color: theme.textPrimary }]}>{missedCount}</Text>
        <Text style={[styles.metricSubtext, { color: missedCount > 0 ? theme.status.danger : theme.textMuted }]}>
          {missedCount === 0 ? 'None recorded' : 'Attention needed'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  card: {
    flex: 1,
    minWidth: '47%',
    borderRadius: BrandTheme.radius.md,
    padding: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  metricLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 2,
    fontVariant: ['tabular-nums'],
  },
  metricSubtext: {
    fontSize: 10.5,
    fontWeight: '500',
  },
});
