import React from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';

interface StatusCardProps {
  isEnabled: boolean;
  isActive: boolean;
  onToggle: (value: boolean) => void;
  onOpenSetup?: () => void;
}

export const StatusCard: React.FC<StatusCardProps> = ({
  isEnabled,
  isActive,
  onToggle,
  onOpenSetup,
}) => {
  return (
    <View style={[styles.card, isActive ? styles.cardActive : styles.cardInactive]}>
      <View style={styles.headerRow}>
        <View style={styles.titleContainer}>
          <View style={[styles.indicatorDot, isActive ? styles.dotActive : styles.dotInactive]} />
          <Text style={styles.title}>CALL MONITORING</Text>
        </View>
        <Switch
          value={isEnabled}
          onValueChange={onToggle}
          trackColor={{ false: '#334155', true: '#10B981' }}
          thumbColor={isEnabled ? '#FFFFFF' : '#94A3B8'}
        />
      </View>

      <View style={styles.statusRow}>
        <Text style={styles.statusLabel}>State:</Text>
        <Text style={[styles.statusValue, isActive ? styles.valueActive : styles.valueInactive]}>
          {isActive ? 'ACTIVE & MONITORING' : isEnabled ? 'PERMISSIONS REQUIRED' : 'DISABLED'}
        </Text>
      </View>

      <Text style={styles.description}>
        {isActive
          ? 'ACN is actively monitoring SIM calls and dispatching events natively.'
          : isEnabled
          ? 'Monitoring is enabled but required Android permissions are missing.'
          : 'Monitoring is paused. Calls will not be recorded or sent to webhook.'}
      </Text>

      {onOpenSetup && !isActive && (
        <TouchableOpacity style={styles.setupButton} onPress={onOpenSetup}>
          <Text style={styles.setupButtonText}>Complete Setup Wizard</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
  },
  cardActive: {
    backgroundColor: '#0F172A',
    borderColor: '#059669',
  },
  cardInactive: {
    backgroundColor: '#0F172A',
    borderColor: '#334155',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  indicatorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotActive: {
    backgroundColor: '#10B981',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 4,
  },
  dotInactive: {
    backgroundColor: '#EF4444',
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1.2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  statusLabel: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  valueActive: {
    color: '#34D399',
  },
  valueInactive: {
    color: '#F87171',
  },
  description: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 18,
  },
  setupButton: {
    marginTop: 14,
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  setupButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
});
