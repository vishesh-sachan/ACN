import React, { useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import { CallEventItem } from './CallEventItem';
import { CallEventDetailModal } from './CallEventDetailModal';
import { AllCallsModal } from './AllCallsModal';
import type { CallEventRecord } from 'acn-call-monitor';

interface CallEventListProps {
  events: CallEventRecord[];
  totalCount?: number;
  isLoading: boolean;
  onRefresh: () => void;
  onClearHistory: () => void;
  onResendEvent?: (event: CallEventRecord) => Promise<boolean>;
}

export const CallEventList: React.FC<CallEventListProps> = ({
  events,
  totalCount,
  isLoading,
  onRefresh,
  onClearHistory,
  onResendEvent,
}) => {
  const { theme } = useAppTheme();
  const [selectedEvent, setSelectedEvent] = useState<CallEventRecord | null>(null);
  const [showAllCallsModal, setShowAllCallsModal] = useState(false);

  const top5Events = events.slice(0, 5);

  return (
    <View style={styles.container}>
      {/* Header Row */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => setShowAllCallsModal(true)}
        style={styles.headerBar}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerTitle, { color: theme.textSecondary }]}>
            RECENT ACTIVITY
          </Text>
          <View
            style={[
              styles.countPill,
              { backgroundColor: theme.surfaceSubdued },
            ]}>
            <Text style={[styles.countPillText, { color: theme.textMuted }]}>
              {totalCount ?? events.length}
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <Text style={[styles.viewAllText, { color: theme.textSecondary }]}>
            View All
          </Text>
          <Feather name="arrow-right" size={12} color={theme.textMuted} />
        </View>
      </TouchableOpacity>

      {/* Top 5 Calls / Empty State */}
      {top5Events.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.emptyIconCircle, { backgroundColor: theme.surfaceSubdued }]}>
            <Feather name="phone-call" size={18} color={theme.textMuted} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
            No call activity yet
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
            Calls on monitored SIM cards will appear here in real time.
          </Text>
        </View>
      ) : (
        <FlatList
          data={top5Events}
          keyExtractor={(item) => item.eventId}
          renderItem={({ item }) => (
            <CallEventItem
              event={item}
              onPress={(ev) => setSelectedEvent(ev)}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={onRefresh}
              tintColor={theme.textSecondary}
              colors={[theme.primary]}
            />
          }
          scrollEnabled={false}
        />
      )}

      {/* Deep Event Detail Inspector Modal */}
      <CallEventDetailModal
        event={selectedEvent}
        visible={selectedEvent !== null}
        onClose={() => setSelectedEvent(null)}
        onResend={onResendEvent}
      />

      {/* Full Call Records History Screen */}
      <AllCallsModal
        visible={showAllCallsModal}
        events={events}
        totalCount={totalCount}
        isLoading={isLoading}
        onClose={() => setShowAllCallsModal(false)}
        onRefresh={onRefresh}
        onClearHistory={onClearHistory}
        onResendEvent={onResendEvent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  countPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: BrandTheme.radius.full,
  },
  countPillText: {
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: BrandTheme.radius.lg,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyIconCircle: {
    width: 38,
    height: 38,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  emptySubtitle: {
    fontSize: 11.5,
    textAlign: 'center',
    maxWidth: 240,
    lineHeight: 16,
  },
});
