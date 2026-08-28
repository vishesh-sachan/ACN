import React, { useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BrandTheme } from '@/constants/theme';
import { CallEventItem } from './CallEventItem';
import { CallEventDetailModal } from './CallEventDetailModal';
import type { CallEventRecord } from 'acn-call-monitor';

interface CallEventListProps {
  events: CallEventRecord[];
  isLoading: boolean;
  onRefresh: () => void;
  onClearHistory: () => void;
  onResendEvent?: (event: CallEventRecord) => Promise<boolean>;
}

type FilterCategory = 'ALL' | 'INCOMING' | 'MISSED' | 'OUTGOING' | 'PENDING';

export const CallEventList: React.FC<CallEventListProps> = ({
  events,
  isLoading,
  onRefresh,
  onClearHistory,
  onResendEvent,
}) => {
  const [filter, setFilter] = useState<FilterCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<CallEventRecord | null>(null);

  const filteredEvents = events.filter((ev) => {
    // 1. Search Query Filter
    if (searchQuery.trim().length > 0) {
      const q = searchQuery.trim().toLowerCase();
      const matchPhone = ev.phoneNumber.toLowerCase().includes(q);
      const matchId = ev.eventId.toLowerCase().includes(q);
      if (!matchPhone && !matchId) return false;
    }

    // 2. Category Filter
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
    { label: 'Answered', key: 'INCOMING' },
    { label: 'Missed', key: 'MISSED' },
    { label: 'Outbound', key: 'OUTGOING' },
    { label: 'Pending', key: 'PENDING' },
  ];

  return (
    <View style={styles.container}>
      {/* Header Row */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.headerTitle}>RECENT CALL ACTIVITY</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{filteredEvents.length}</Text>
          </View>
        </View>

        {events.length > 0 && (
          <TouchableOpacity style={styles.clearBtn} onPress={onClearHistory}>
            <Feather name="trash-2" size={11} color={BrandTheme.colors.status.danger} />
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Search Input Bar */}
      <View style={styles.searchBar}>
        <Feather name="search" size={13} color={BrandTheme.colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by phone number or ID..."
          placeholderTextColor={BrandTheme.colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Feather name="x" size={13} color={BrandTheme.colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Category Tabs */}
      <View style={styles.filterRow}>
        {filterOptions.map((opt) => {
          const isActive = filter === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[styles.filterChip, isActive && styles.filterChipActive]}
              onPress={() => setFilter(opt.key)}>
              <Text
                style={[
                  styles.filterChipText,
                  isActive && styles.filterChipTextActive,
                ]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Events List / Empty State */}
      {filteredEvents.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Feather name="phone-call" size={22} color={BrandTheme.colors.textMuted} />
          </View>
          <Text style={styles.emptyTitle}>
            {searchQuery.length > 0 ? 'No matching call events' : 'No recorded calls yet'}
          </Text>
          <Text style={styles.emptySubtitle}>
            {searchQuery.length > 0
              ? 'Try adjusting your search keywords or filter category.'
              : 'As SIM calls occur on this Android device, ACN will capture numbers, classify outcomes, and synchronize with your webhook.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredEvents}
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
              tintColor={BrandTheme.colors.primary}
              colors={[BrandTheme.colors.primary]}
            />
          }
          scrollEnabled={false}
        />
      )}

      {/* Deep Event Detail Modal */}
      <CallEventDetailModal
        event={selectedEvent}
        visible={selectedEvent !== null}
        onClose={() => setSelectedEvent(null)}
        onResend={onResendEvent}
      />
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
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
    letterSpacing: 1,
  },
  countBadge: {
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  countBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: BrandTheme.colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BrandTheme.radius.sm,
    backgroundColor: BrandTheme.colors.status.dangerBg,
  },
  clearText: {
    fontSize: 11,
    color: BrandTheme.colors.status.danger,
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BrandTheme.colors.surface,
    borderRadius: BrandTheme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    color: BrandTheme.colors.textPrimary,
    fontSize: 13,
    padding: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BrandTheme.radius.sm,
    backgroundColor: BrandTheme.colors.surface,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  filterChipActive: {
    backgroundColor: BrandTheme.colors.surfaceActive,
    borderColor: BrandTheme.colors.borderStrong,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: BrandTheme.colors.textMuted,
  },
  filterChipTextActive: {
    color: BrandTheme.colors.textPrimary,
  },
  emptyContainer: {
    backgroundColor: BrandTheme.colors.surface,
    borderRadius: BrandTheme.radius.lg,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: BrandTheme.radius.full,
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BrandTheme.colors.borderSubtle,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: BrandTheme.colors.textPrimary,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    color: BrandTheme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 17,
    maxWidth: 280,
  },
});
