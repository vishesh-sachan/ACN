import React, { useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { CallEventRecord } from 'acn-call-monitor';
import { CallEventItem } from './CallEventItem';

interface CallEventListProps {
  events: CallEventRecord[];
  isLoading: boolean;
  onRefresh: () => void;
  onClearHistory: () => void;
}

type FilterCategory = 'ALL' | 'INCOMING' | 'MISSED' | 'OUTGOING' | 'PENDING';

export const CallEventList: React.FC<CallEventListProps> = ({
  events,
  isLoading,
  onRefresh,
  onClearHistory,
}) => {
  const [filter, setFilter] = useState<FilterCategory>('ALL');

  const filteredEvents = events.filter((ev) => {
    switch (filter) {
      case 'INCOMING':
        return ev.direction === 'inbound' && ev.eventType.includes('answered');
      case 'MISSED':
        return ev.eventType === 'incoming_missed' || ev.eventType === 'incoming_rejected';
      case 'OUTGOING':
        return ev.direction === 'outbound';
      case 'PENDING':
        return ev.syncStatus === 'PENDING' || ev.syncStatus === 'FAILED';
      case 'ALL':
      default:
        return true;
    }
  });

  const filterOptions: { label: string; key: FilterCategory }[] = [
    { label: 'All', key: 'ALL' },
    { label: 'Incoming', key: 'INCOMING' },
    { label: 'Missed', key: 'MISSED' },
    { label: 'Outgoing', key: 'OUTGOING' },
    { label: 'Pending', key: 'PENDING' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>RECENT CALL EVENTS</Text>
        {events.length > 0 && (
          <TouchableOpacity onPress={onClearHistory}>
            <Text style={styles.clearText}>Clear History</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.filterRow}>
        {filterOptions.map((opt) => (
          <TouchableOpacity
            key={opt.key}
            style={[styles.filterChip, filter === opt.key && styles.filterChipActive]}
            onPress={() => setFilter(opt.key)}>
            <Text
              style={[
                styles.filterChipText,
                filter === opt.key && styles.filterChipTextActive,
              ]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filteredEvents.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📞</Text>
          <Text style={styles.emptyTitle}>No call events yet</Text>
          <Text style={styles.emptySubtitle}>
            When SIM calls occur on this device, ACN will capture the phone number, classify the event, and synchronize with your webhook.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredEvents}
          keyExtractor={(item) => item.eventId}
          renderItem={({ item }) => <CallEventItem event={item} />}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={onRefresh}
              tintColor="#38BDF8"
              colors={['#38BDF8']}
            />
          }
          scrollEnabled={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1.2,
  },
  clearText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  filterChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#3B82F6',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  emptyContainer: {
    backgroundColor: '#0F172A',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
});
