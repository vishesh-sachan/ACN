import React, { useState } from 'react';
import {
  FlatList,
  Modal,
  RefreshControl,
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
import { CallEventItem } from './CallEventItem';
import { CallEventDetailModal } from './CallEventDetailModal';
import type { CallEventRecord } from 'acn-call-monitor';

interface AllCallsModalProps {
  visible: boolean;
  events: CallEventRecord[];
  isLoading: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onClearHistory: () => void;
  onResendEvent?: (event: CallEventRecord) => Promise<boolean>;
}

type FilterCategory = 'ALL' | 'INCOMING' | 'MISSED' | 'OUTGOING' | 'PENDING';

export const AllCallsModal: React.FC<AllCallsModalProps> = ({
  visible,
  events,
  isLoading,
  onClose,
  onRefresh,
  onClearHistory,
  onResendEvent,
}) => {
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const [filter, setFilter] = useState<FilterCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<CallEventRecord | null>(null);

  const filteredEvents = events.filter((ev) => {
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

  const filterOptions: { label: string; key: FilterCategory }[] = [
    { label: 'ALL LOGS', key: 'ALL' },
    { label: 'ANSWERED', key: 'INCOMING' },
    { label: 'MISSED', key: 'MISSED' },
    { label: 'OUTBOUND', key: 'OUTGOING' },
    { label: 'QUEUED', key: 'PENDING' },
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
        {/* Hardware Stencil Top Header */}
        <View style={[styles.header, { borderBottomColor: theme.borderStrong, backgroundColor: theme.surfaceSubdued }]}>
          <TouchableOpacity
            style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}
            onPress={onClose}>
            <Feather name="arrow-left" size={15} color={theme.textPrimary} />
          </TouchableOpacity>

          <View style={styles.headerTitleGroup}>
            <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
              SIGNAL TAPE BUFFER
            </Text>
            <Text style={[styles.headerSubtitle, { color: theme.accentCyan }]}>
              {filteredEvents.length} FRAMES CAPTURED
            </Text>
          </View>

          {events.length > 0 ? (
            <TouchableOpacity
              style={[styles.clearBtn, { backgroundColor: theme.status.dangerBg, borderColor: theme.status.dangerBorder }]}
              onPress={onClearHistory}>
              <Text style={[styles.clearText, { color: theme.status.danger }]}>PURGE</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ width: 32 }} />
          )}
        </View>

        <View style={styles.content}>
          {/* Search Input Bar */}
          <View style={[styles.searchBar, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
            <Text style={[styles.searchPrompt, { color: theme.accentOrange }]}>&gt;</Text>
            <TextInput
              style={[styles.searchInput, { color: theme.textPrimary }]}
              placeholder="SEARCH TEL.NUM OR UUID..."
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
          </View>

          {/* Call Feed */}
          {filteredEvents.length === 0 ? (
            <View style={[styles.emptyContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.emptyAscii, { color: theme.textMuted }]}>
                [ NO SIGNAL ENTRIES FOUND ]
              </Text>
              <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                Try adjusting search keywords or category filters.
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
              contentContainerStyle={{ paddingBottom: 32 }}
              refreshControl={
                <RefreshControl
                  refreshing={isLoading}
                  onRefresh={onRefresh}
                  tintColor={theme.accentOrange}
                  colors={[theme.accentOrange]}
                />
              }
            />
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
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 30,
    height: 30,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleGroup: {
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  headerSubtitle: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 1,
  },
  clearBtn: {
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
  },
  clearText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  content: {
    flex: 1,
    padding: 14,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: BrandTheme.radius.xs,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  searchPrompt: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 13,
    fontWeight: '900',
  },
  searchInput: {
    flex: 1,
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 12,
    padding: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 5,
    marginBottom: 10,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
  },
  filterChipText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  emptyContainer: {
    borderRadius: BrandTheme.radius.xs,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    marginTop: 16,
  },
  emptyAscii: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 11.5,
    textAlign: 'center',
  },
});
