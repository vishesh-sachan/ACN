import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { PermissionsStatus } from 'acn-call-monitor';

interface PermissionsCardProps {
  permissions: PermissionsStatus;
  onRequestPermissions: () => void;
}

export const PermissionsCard: React.FC<PermissionsCardProps> = ({
  permissions,
  onRequestPermissions,
}) => {
  const allGranted =
    permissions.readPhoneState && permissions.readCallLog && permissions.readPhoneNumbers;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ANDROID PERMISSIONS</Text>
        <View
          style={[
            styles.badge,
            allGranted ? styles.badgeSuccess : styles.badgeWarning,
          ]}>
          <Text
            style={[
              styles.badgeText,
              allGranted ? styles.badgeTextSuccess : styles.badgeTextWarning,
            ]}>
            {allGranted ? 'ALL GRANTED' : 'ACTION REQUIRED'}
          </Text>
        </View>
      </View>

      <View style={styles.itemsList}>
        <View style={styles.permRow}>
          <Text style={styles.permName}>Phone State (Call Detection)</Text>
          <Text style={[styles.permStatus, permissions.readPhoneState ? styles.ok : styles.missing]}>
            {permissions.readPhoneState ? '✓ GRANTED' : '✗ MISSING'}
          </Text>
        </View>

        <View style={styles.permRow}>
          <Text style={styles.permName}>Call Log (Reconciliation & Duration)</Text>
          <Text style={[styles.permStatus, permissions.readCallLog ? styles.ok : styles.missing]}>
            {permissions.readCallLog ? '✓ GRANTED' : '✗ MISSING'}
          </Text>
        </View>

        <View style={styles.permRow}>
          <Text style={styles.permName}>Phone Numbers (Caller ID Access)</Text>
          <Text style={[styles.permStatus, permissions.readPhoneNumbers ? styles.ok : styles.missing]}>
            {permissions.readPhoneNumbers ? '✓ GRANTED' : '✗ MISSING'}
          </Text>
        </View>
      </View>

      {!allGranted && (
        <TouchableOpacity style={styles.grantButton} onPress={onRequestPermissions}>
          <Text style={styles.grantButtonText}>Grant Missing Permissions</Text>
        </TouchableOpacity>
      )}

      <View style={styles.privacyNotice}>
        <Text style={styles.privacyText}>
          🔒 <Text style={styles.privacyBold}>Privacy Doctrine:</Text> ACN strictly monitors metadata. Audio recording is NOT supported, and microphone permission is NEVER requested.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0F172A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1.2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeSuccess: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  badgeWarning: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextSuccess: {
    color: '#34D399',
  },
  badgeTextWarning: {
    color: '#FBBF24',
  },
  itemsList: {
    gap: 10,
    marginBottom: 14,
  },
  permRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  permName: {
    fontSize: 13,
    color: '#E2E8F0',
    fontWeight: '500',
    flex: 1,
  },
  permStatus: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  ok: {
    color: '#34D399',
  },
  missing: {
    color: '#F87171',
  },
  grantButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  grantButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  privacyNotice: {
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
    padding: 10,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#3B82F6',
  },
  privacyText: {
    fontSize: 11,
    color: '#94A3B8',
    lineHeight: 16,
  },
  privacyBold: {
    color: '#E2E8F0',
    fontWeight: '600',
  },
});
