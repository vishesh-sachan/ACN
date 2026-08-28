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

  const top5Events = events.slice(0, 5);

  return (
    <View style={styles.container}>
      {/* Hardware Stencil Header Bar */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => setShowAllCallsModal(true)}
        style={[
          styles.headerBar,
          {
            backgroundColor: theme.surfaceSubdued,
            borderColor: theme.borderStrong,
          },
        ]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.logIndicator, { color: theme.accentOrange }]}>●</Text>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
            SIGNAL LOG TAPE
          </Text>
          <View
            style={[
              styles.countTag,
              { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
            ]}>
            <Text style={[styles.countTagText, { color: theme.textSecondary }]}>
              {top5Events.length}/{events.length}
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <Text style={[styles.viewAllText, { color: theme.accentCyan }]}>
            VIEW ALL →
          </Text>
        </View>
      </TouchableOpacity>

      {/* Top 5 Calls / Empty State */}
      {top5Events.length === 0 ? (
        <View style={[styles.emptyBay, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
          <Text style={[styles.emptyAscii, { color: theme.textMuted }]}>
            [ NO SIGNAL ACTIVITY CAPTURED ]
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            Transmitter armed. Incoming & outgoing SIM calls will stream directly into this tape buffer.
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
              tintColor={theme.accentOrange}
              colors={[theme.accentOrange]}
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
    marginBottom: 20,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  logIndicator: {
    fontSize: 10,
  },
  headerTitle: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  countTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 2,
    borderWidth: 1,
  },
  countTagText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  emptyBay: {
    borderRadius: BrandTheme.radius.xs,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyAscii: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
    maxWidth: 270,
  },
});
