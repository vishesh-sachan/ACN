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
  isLoading: boolean;
  onRefresh: () => void;
  onClearHistory: () => void;
  onResendEvent?: (event: CallEventRecord) => Promise<boolean>;
}

export const CallEventList: React.FC<CallEventListProps> = ({
  events,
  isLoading,
  onRefresh,
  onClearHistory,
  onResendEvent,
}) => {
  const { theme } = useAppTheme();
  const [selectedEvent, setSelectedEvent] = useState<CallEventRecord | null>(null);
  const [showAllCallsModal, setShowAllCallsModal] = useState(false);

  // Home screen displays only top 5 recent events
  const top5Events = events.slice(0, 5);

  return (
    <View style={styles.container}>
      {/* Clickable Header Row across the whole line */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => setShowAllCallsModal(true)}
        style={[
          styles.headerBar,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}>
        <View style={styles.headerLeft}>
          <Feather name="clock" size={13} color={theme.textMuted} />
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
            RECENT CALL ACTIVITY
          </Text>
          <View
            style={[
              styles.countBadge,
              { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle },
            ]}>
            <Text style={[styles.countBadgeText, { color: theme.textSecondary }]}>
              {events.length}
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <Text style={[styles.viewAllText, { color: theme.textMuted }]}>
            View All
          </Text>
          <Feather name="arrow-right" size={13} color={theme.textMuted} />
        </View>
      </TouchableOpacity>

      {/* Top 5 Events List / Empty State */}
      {top5Events.length === 0 ? (
        <View style={[styles.emptyContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.emptyIconCircle, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}>
            <Feather name="phone-call" size={20} color={theme.textMuted} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
            No recorded calls yet
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
            When SIM calls occur, ACN will capture numbers, classify outcomes, and synchronize with your webhook.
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
              tintColor={theme.primary}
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
    marginBottom: 24,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    marginBottom: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  headerTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
  },
  countBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyContainer: {
    borderRadius: BrandTheme.radius.lg,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyIconCircle: {
    width: 42,
    height: 42,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 1,
  },
  emptyTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: 3,
  },
  emptySubtitle: {
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 16,
    maxWidth: 280,
  },
});
