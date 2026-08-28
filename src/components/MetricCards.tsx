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

export const MetricCards: React.FC<MetricCardsProps> = ({ counts }) => {
  const { theme } = useAppTheme();
  const deliveryRate =
    counts.total === 0 ? 100 : Math.round((counts.synced / counts.total) * 100);

  return (
    <View style={styles.widgetsRow}>
      {/* 1. Dispatched */}
      <View style={[styles.capsuleWidget, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={[styles.iconBubble, { backgroundColor: theme.surfaceSubdued }]}>
          <Feather name="send" size={13} color={theme.textSecondary} />
        </View>
        <Text style={[styles.widgetVal, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
          {counts.synced}
        </Text>
        <Text style={[styles.widgetSub, { color: theme.textMuted }]}>
          Dispatched
        </Text>
      </View>

      {/* 2. Delivery Rate */}
      <View style={[styles.capsuleWidget, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={[styles.iconBubble, { backgroundColor: theme.surfaceSubdued }]}>
          <Feather name="activity" size={13} color={theme.textSecondary} />
        </View>
        <Text style={[styles.widgetVal, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
          {deliveryRate}%
        </Text>
        <Text style={[styles.widgetSub, { color: theme.textMuted }]}>
          Delivery
        </Text>
      </View>

      {/* 3. In Queue */}
      <View style={[styles.capsuleWidget, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View
          style={[
            styles.iconBubble,
            { backgroundColor: counts.pending > 0 ? theme.status.warningBg : theme.surfaceSubdued },
          ]}>
          <Feather
            name="inbox"
            size={13}
            color={counts.pending > 0 ? theme.status.warning : theme.textSecondary}
          />
        </View>
        <Text
          style={[
            styles.widgetVal,
            { color: counts.pending > 0 ? theme.status.warning : theme.textPrimary },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit>
          {counts.pending}
        </Text>
        <Text style={[styles.widgetSub, { color: theme.textMuted }]}>
          In Queue
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  widgetsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  capsuleWidget: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: BrandTheme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  iconBubble: {
    width: 28,
    height: 28,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  widgetVal: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
    marginBottom: 1,
  },
  widgetSub: {
    fontSize: 10.5,
    fontWeight: '600',
  },
});
