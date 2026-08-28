import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BrandTheme } from '@/constants/theme';
import type { SyncCounts } from 'acn-call-monitor';

interface MetricCardsProps {
  counts: SyncCounts;
  missedCount: number;
}

export const MetricCards: React.FC<MetricCardsProps> = ({ counts, missedCount }) => {
  const syncRate =
    counts.total === 0 ? 100 : Math.round((counts.synced / counts.total) * 100);

  return (
    <View style={styles.container}>
      {/* Total Recorded Calls */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.metricLabel}>TOTAL EVENTS</Text>
          <Feather name="phone-call" size={13} color={BrandTheme.colors.textMuted} />
        </View>
        <Text style={styles.metricValue}>{counts.total}</Text>
        <Text style={styles.metricSubtext}>Recorded on SIM</Text>
      </View>

      {/* Sync Success Rate */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.metricLabel}>DELIVERY RATE</Text>
          <Feather name="check-circle" size={13} color={BrandTheme.colors.status.success} />
        </View>
        <Text style={styles.metricValue}>{syncRate}%</Text>
        <Text style={[styles.metricSubtext, { color: BrandTheme.colors.status.success }]}>
          {counts.synced} Dispatched
        </Text>
      </View>

      {/* Pending Queue */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.metricLabel}>PENDING QUEUE</Text>
          <Feather name="clock" size={13} color={BrandTheme.colors.status.warning} />
        </View>
        <Text style={styles.metricValue}>{counts.pending}</Text>
        <Text style={[styles.metricSubtext, counts.pending > 0 && { color: BrandTheme.colors.status.warning }]}>
          {counts.pending === 0 ? 'Queue clean' : 'Awaiting sync'}
        </Text>
      </View>

      {/* Missed / Rejected */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.metricLabel}>MISSED / REJECTED</Text>
          <Feather name="phone-missed" size={13} color={BrandTheme.colors.status.danger} />
        </View>
        <Text style={styles.metricValue}>{missedCount}</Text>
        <Text style={[styles.metricSubtext, missedCount > 0 && { color: BrandTheme.colors.status.danger }]}>
          {missedCount === 0 ? 'None recorded' : 'Attention required'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  card: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: BrandTheme.colors.surface,
    borderRadius: BrandTheme.radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
    letterSpacing: 0.8,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
    color: BrandTheme.colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 2,
    fontVariant: ['tabular-nums'],
  },
  metricSubtext: {
    fontSize: 11,
    fontWeight: '500',
    color: BrandTheme.colors.textMuted,
  },
});
