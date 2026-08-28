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
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import { CallEventItem } from './CallEventItem';
import { CallEventDetailModal } from './CallEventDetailModal';
import type { SimSelection } from './SimSelector';
import type { CallEventRecord } from 'acn-call-monitor';

interface CallEventListProps {
  events: CallEventRecord[];
  isLoading: boolean;
  selectedSim?: SimSelection;
  onRefresh: () => void;
  onClearHistory: () => void;
  onResendEvent?: (event: CallEventRecord) => Promise<boolean>;
}

type FilterCategory = 'ALL' | 'INCOMING' | 'MISSED' | 'OUTGOING' | 'PENDING';

export const CallEventList: React.FC<CallEventListProps> = ({
  events,
  isLoading,
  selectedSim = 'ALL',
  onRefresh,
  onClearHistory,
  onResendEvent,
}) => {
  const { theme } = useAppTheme();
  const [filter, setFilter] = useState<FilterCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<CallEventRecord | null>(null);

  const filteredEvents = events.filter((ev) => {
    // 1. SIM Filter
    if (selectedSim === 'SIM_1' && ev.simSlot === 1) return false;
    if (selectedSim === 'SIM_2' && ev.simSlot !== 1) return false;

    // 2. Search Query Filter
    if (searchQuery.trim().length > 0) {
      const q = searchQuery.trim().toLowerCase();
      const matchPhone = ev.phoneNumber.toLowerCase().includes(q);
      const matchId = ev.eventId.toLowerCase().includes(q);
      if (!matchPhone && !matchId) return false;
    }

    // 3. Category Filter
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
          <Text style={[styles.headerTitle, { color: theme.textMuted }]}>RECENT CALL ACTIVITY</Text>
          <View style={[styles.countBadge, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border }]}>
            <Text style={[styles.countBadgeText, { color: theme.textSecondary }]}>
              {filteredEvents.length}
            </Text>
          </View>
        </View>

        {events.length > 0 && (
          <TouchableOpacity
            style={[styles.clearBtn, { backgroundColor: theme.status.dangerBg }]}
            onPress={onClearHistory}>
            <Feather name="trash-2" size={11} color={theme.status.danger} />
            <Text style={[styles.clearText, { color: theme.status.danger }]}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Search Input Bar */}
      <View style={[styles.searchBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Feather name="search" size={13} color={theme.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: theme.textPrimary }]}
          placeholder="Search by phone number or ID..."
          placeholderTextColor={theme.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Feather name="x" size={13} color={theme.textMuted} />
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
              style={[
                styles.filterChip,
                {
                  backgroundColor: isActive ? theme.surfaceActive : theme.surface,
                  borderColor: isActive ? theme.borderStrong : theme.border,
                },
              ]}
              onPress={() => setFilter(opt.key)}>
              <Text
                style={[
                  styles.filterChipText,
                  { color: isActive ? theme.textPrimary : theme.textMuted },
                ]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Events List / Empty State */}
      {filteredEvents.length === 0 ? (
        <View style={[styles.emptyContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.emptyIconCircle, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}>
            <Feather name="phone-call" size={20} color={theme.textMuted} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
            {searchQuery.length > 0 ? 'No matching call events' : 'No recorded calls yet'}
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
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
              tintColor={theme.primary}
              colors={[theme.primary]}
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
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
  },
  countBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BrandTheme.radius.sm,
  },
  clearText: {
    fontSize: 11,
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: BrandTheme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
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
    paddingVertical: 4.5,
    borderRadius: BrandTheme.radius.sm,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyContainer: {
    borderRadius: BrandTheme.radius.lg,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
    maxWidth: 280,
  },
});
