import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import { CallMonitorService } from '@/services/callMonitorService';
import { CallEventItem } from './CallEventItem';
import { CallEventDetailModal } from './CallEventDetailModal';
import type { CallEventRecord } from 'acn-call-monitor';

interface AllCallsModalProps {
  visible: boolean;
  events?: CallEventRecord[];
  totalCount?: number;
  isLoading?: boolean;
  onClose: () => void;
  onRefresh?: () => void;
  onClearHistory: () => void;
  onResendEvent?: (event: CallEventRecord) => Promise<boolean>;
}

type FilterCategory = 'ALL' | 'INCOMING' | 'MISSED' | 'OUTGOING' | 'PENDING';

const PAGE_SIZE = 50;

export const AllCallsModal: React.FC<AllCallsModalProps> = ({
  visible,
  events: initialEvents = [],
  totalCount,
  isLoading: isParentLoading = false,
  onClose,
  onRefresh: onParentRefresh,
  onClearHistory,
  onResendEvent,
}) => {
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const [filter, setFilter] = useState<FilterCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<CallEventRecord | null>(null);

  // Pagination state
  const [allEvents, setAllEvents] = useState<CallEventRecord[]>(initialEvents);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadInitialPage = useCallback(async () => {
    try {
      const firstBatch = await CallMonitorService.getRecentEvents(PAGE_SIZE, 0);
      setAllEvents(firstBatch);
      setHasMore(firstBatch.length >= PAGE_SIZE);
    } catch (e) {
      console.warn('Failed to load initial calls batch:', e);
      if (initialEvents.length > 0) {
        setAllEvents(initialEvents);
      }
    }
  }, [initialEvents]);

  useEffect(() => {
    if (visible) {
      loadInitialPage();
    }
  }, [visible, loadInitialPage]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await loadInitialPage();
      onParentRefresh?.();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    try {
      const nextBatch = await CallMonitorService.getRecentEvents(PAGE_SIZE, allEvents.length);
      if (nextBatch.length < PAGE_SIZE) {
        setHasMore(false);
      }
      if (nextBatch.length > 0) {
        setAllEvents((prev) => {
          const existingIds = new Set(prev.map((e) => e.eventId));
          const newUnique = nextBatch.filter((e) => !existingIds.has(e.eventId));
          return [...prev, ...newUnique];
        });
      }
    } catch (e) {
      console.warn('Failed to load more call records:', e);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 120;
    if (isCloseToBottom && hasMore && !isLoadingMore) {
      handleLoadMore();
    }
  };

  const filteredEvents = useMemo(() => {
    return allEvents.filter((ev) => {
      // 1. Search Query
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
  }, [allEvents, searchQuery, filter]);

  // Group events by TODAY, YESTERDAY, EARLIER
  const groupedEvents = useMemo(() => {
    const today = new Date();
    const todayStr = today.toDateString();
    
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toDateString();

    const groups: { title: string; data: CallEventRecord[] }[] = [];
    const todayList: CallEventRecord[] = [];
    const yesterdayList: CallEventRecord[] = [];
    const earlierList: CallEventRecord[] = [];

    filteredEvents.forEach((ev) => {
      const d = new Date(ev.timestamp);
      const dStr = d.toDateString();
      if (dStr === todayStr) {
        todayList.push(ev);
      } else if (dStr === yesterdayStr) {
        yesterdayList.push(ev);
      } else {
        earlierList.push(ev);
      }
    });

    if (todayList.length > 0) groups.push({ title: 'TODAY', data: todayList });
    if (yesterdayList.length > 0) groups.push({ title: 'YESTERDAY', data: yesterdayList });
    if (earlierList.length > 0) groups.push({ title: 'EARLIER', data: earlierList });

    return groups;
  }, [filteredEvents]);

  const filterOptions: { label: string; key: FilterCategory }[] = [
    { label: 'All', key: 'ALL' },
    { label: 'Answered', key: 'INCOMING' },
    { label: 'Missed', key: 'MISSED' },
    { label: 'Outbound', key: 'OUTGOING' },
    { label: 'In Queue', key: 'PENDING' },
  ];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.safeArea,
          {
            backgroundColor: theme.background,
            paddingTop: Math.max(insets.top, 14),
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <TouchableOpacity
            style={[styles.backBtn, { backgroundColor: theme.surfaceSubdued }]}
            onPress={onClose}>
            <Feather name="arrow-left" size={15} color={theme.textPrimary} />
          </TouchableOpacity>

          <View style={styles.headerTitleGroup}>
            <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
              Call History
            </Text>
            <Text style={[styles.headerSubtitle, { color: theme.textMuted }]}>
              {totalCount !== undefined
                ? `Showing ${filteredEvents.length} of ${totalCount} recorded events`
                : `${filteredEvents.length} recorded events`}
            </Text>
          </View>

          {allEvents.length > 0 ? (
            <TouchableOpacity
              style={[styles.clearBtn, { backgroundColor: theme.status.dangerBg }]}
              onPress={onClearHistory}>
              <Feather name="trash-2" size={11} color={theme.status.danger} />
              <Text style={[styles.clearText, { color: theme.status.danger }]}>Clear</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ width: 32 }} />
          )}
        </View>

        <View style={styles.content}>
          {/* Search Input Bar */}
          <View style={[styles.searchBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Feather name="search" size={14} color={theme.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: theme.textPrimary }]}
              placeholder="Search by phone number..."
              placeholderTextColor={theme.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Feather name="x" size={14} color={theme.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Filter Category Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
            style={styles.filterScrollView}>
            {filterOptions.map((opt) => {
              const isActive = filter === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: isActive ? theme.surfaceActive : theme.surface,
                      borderColor: isActive ? theme.borderHighlight : theme.border,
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
          </ScrollView>

          {/* Grouped Call Feed */}
          {filteredEvents.length === 0 ? (
            <View style={[styles.emptyContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={[styles.emptyIconCircle, { backgroundColor: theme.surfaceSubdued }]}>
                <Feather name="phone-call" size={20} color={theme.textMuted} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                No call records found
              </Text>
              <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
                Try adjusting search keywords or category filters.
              </Text>
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 32 }}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing || isParentLoading}
                  onRefresh={handleRefresh}
                  tintColor={theme.mint}
                  colors={[theme.mint]}
                />
              }>
              {groupedEvents.map((group) => (
                <View key={group.title} style={styles.groupSection}>
                  <Text style={[styles.groupTitle, { color: theme.textMuted }]}>
                    {group.title}
                  </Text>
                  {group.data.map((ev) => (
                    <CallEventItem
                      key={ev.eventId}
                      event={ev}
                      onPress={(item) => setSelectedEvent(item)}
                    />
                  ))}
                </View>
              ))}

              {/* Infinite Scroll / Load More Footer */}
              {isLoadingMore ? (
                <View style={{ paddingVertical: 18, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
                  <ActivityIndicator size="small" color={theme.mint} />
                  <Text style={{ fontSize: 12, color: theme.textMuted }}>Loading older calls...</Text>
                </View>
              ) : hasMore && allEvents.length >= PAGE_SIZE ? (
                <TouchableOpacity
                  onPress={handleLoadMore}
                  style={{
                    marginVertical: 14,
                    marginHorizontal: 20,
                    paddingVertical: 11,
                    borderRadius: BrandTheme.radius.md,
                    backgroundColor: theme.surfaceSubdued,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: theme.border,
                  }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textPrimary }}>
                    Load More History
                  </Text>
                </TouchableOpacity>
              ) : allEvents.length > 0 ? (
                <View style={{ paddingVertical: 16, alignItems: 'center' }}>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>All recorded calls loaded</Text>
                </View>
              ) : null}
            </ScrollView>
          )}
        </View>

        {/* Deep Event Detail Inspector Sheet */}
        <CallEventDetailModal
          event={selectedEvent}
          visible={selectedEvent !== null}
          onClose={() => setSelectedEvent(null)}
          onResend={onResendEvent}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleGroup: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BrandTheme.radius.sm,
  },
  clearText: {
    fontSize: 11,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: BrandTheme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  filterScrollView: {
    marginBottom: 12,
    flexGrow: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BrandTheme.radius.sm,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  groupSection: {
    marginBottom: 14,
  },
  groupTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 6,
    paddingLeft: 2,
  },
  emptyContainer: {
    borderRadius: BrandTheme.radius.lg,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    marginTop: 20,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: 3,
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
});
