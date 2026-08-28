import React from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BrandTheme } from '@/constants/theme';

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
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.leftHeader}>
          {/* Pulsing Status Dot */}
          <View
            style={[
              styles.indicatorDot,
              isActive ? styles.dotActive : isEnabled ? styles.dotWarning : styles.dotInactive,
            ]}
          />
          <View>
            <Text style={styles.title}>TELEPHONY ENGINE</Text>
            <Text
              style={[
                styles.statusText,
                isActive
                  ? { color: BrandTheme.colors.status.success }
                  : isEnabled
                  ? { color: BrandTheme.colors.status.warning }
                  : { color: BrandTheme.colors.status.danger },
              ]}>
              {isActive
                ? 'Monitoring Active'
                : isEnabled
                ? 'Action Required (Permissions)'
                : 'Engine Paused'}
            </Text>
          </View>
        </View>

        <Switch
          value={isEnabled}
          onValueChange={onToggle}
          trackColor={{ false: '#272732', true: BrandTheme.colors.status.success }}
          thumbColor="#FFFFFF"
        />
      </View>

      <Text style={styles.description}>
        {isActive
          ? 'ACN is actively intercepting SIM call events in background and synchronizing with your configured HTTPS webhook.'
          : isEnabled
          ? 'Call monitoring is enabled, but telephony or call log permissions are missing. Calls will not be captured.'
          : 'Monitoring is paused. Incoming and outgoing calls will not be logged or dispatched.'}
      </Text>

      {onOpenSetup && !isActive && (
        <TouchableOpacity style={styles.setupButton} onPress={onOpenSetup}>
          <Feather name="shield" size={13} color="#FFFFFF" />
          <Text style={styles.setupButtonText}>Complete Setup Wizard</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: BrandTheme.colors.surface,
    borderRadius: BrandTheme.radius.lg,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  leftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  indicatorDot: {
    width: 8,
    height: 8,
    borderRadius: BrandTheme.radius.full,
  },
  dotActive: {
    backgroundColor: BrandTheme.colors.status.success,
  },
  dotWarning: {
    backgroundColor: BrandTheme.colors.status.warning,
  },
  dotInactive: {
    backgroundColor: BrandTheme.colors.status.danger,
  },
  title: {
    fontSize: 10,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 1,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '700',
  },
  description: {
    fontSize: 12,
    color: BrandTheme.colors.textSecondary,
    lineHeight: 18,
  },
  setupButton: {
    marginTop: 12,
    backgroundColor: BrandTheme.colors.surfaceActive,
    borderWidth: 1,
    borderColor: BrandTheme.colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: BrandTheme.radius.md,
  },
  setupButtonText: {
    color: BrandTheme.colors.textPrimary,
    fontWeight: '600',
    fontSize: 12,
  },
});
