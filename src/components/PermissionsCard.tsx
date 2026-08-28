import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BrandTheme } from '@/constants/theme';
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
        <View style={styles.headerTitleRow}>
          <Feather name="shield" size={13} color={BrandTheme.colors.textMuted} />
          <Text style={styles.headerTitle}>ANDROID PERMISSIONS</Text>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: allGranted
                ? BrandTheme.colors.status.successBg
                : BrandTheme.colors.status.warningBg,
            },
          ]}>
          <Text
            style={[
              styles.badgeText,
              {
                color: allGranted
                  ? BrandTheme.colors.status.success
                  : BrandTheme.colors.status.warning,
              },
            ]}>
            {allGranted ? 'ALL GRANTED' : 'ACTION REQUIRED'}
          </Text>
        </View>
      </View>

      <View style={styles.itemsList}>
        {/* READ_PHONE_STATE */}
        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={styles.permName}>Phone State</Text>
            <Text style={styles.permDetail}>Live call state broadcast detection</Text>
          </View>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: permissions.readPhoneState
                  ? BrandTheme.colors.status.successBg
                  : BrandTheme.colors.status.dangerBg,
              },
            ]}>
            <Text
              style={[
                styles.statusPillText,
                {
                  color: permissions.readPhoneState
                    ? BrandTheme.colors.status.success
                    : BrandTheme.colors.status.danger,
                },
              ]}>
              {permissions.readPhoneState ? 'GRANTED' : 'MISSING'}
            </Text>
          </View>
        </View>

        {/* READ_CALL_LOG */}
        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={styles.permName}>Call Log Access</Text>
            <Text style={styles.permDetail}>Duration reconciliation & caller outcome</Text>
          </View>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: permissions.readCallLog
                  ? BrandTheme.colors.status.successBg
                  : BrandTheme.colors.status.dangerBg,
              },
            ]}>
            <Text
              style={[
                styles.statusPillText,
                {
                  color: permissions.readCallLog
                    ? BrandTheme.colors.status.success
                    : BrandTheme.colors.status.danger,
                },
              ]}>
              {permissions.readCallLog ? 'GRANTED' : 'MISSING'}
            </Text>
          </View>
        </View>

        {/* READ_PHONE_NUMBERS */}
        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={styles.permName}>Phone Numbers</Text>
            <Text style={styles.permDetail}>Caller ID extraction on Android 10+</Text>
          </View>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: permissions.readPhoneNumbers
                  ? BrandTheme.colors.status.successBg
                  : BrandTheme.colors.status.dangerBg,
              },
            ]}>
            <Text
              style={[
                styles.statusPillText,
                {
                  color: permissions.readPhoneNumbers
                    ? BrandTheme.colors.status.success
                    : BrandTheme.colors.status.danger,
                },
              ]}>
              {permissions.readPhoneNumbers ? 'GRANTED' : 'MISSING'}
            </Text>
          </View>
        </View>
      </View>

      {!allGranted && (
        <TouchableOpacity style={styles.grantButton} onPress={onRequestPermissions}>
          <Feather name="unlock" size={13} color={BrandTheme.colors.primaryForeground} />
          <Text style={styles.grantButtonText}>Grant Missing Permissions</Text>
        </TouchableOpacity>
      )}

      {/* Privacy Guarantee Banner */}
      <View style={styles.privacyNotice}>
        <Feather name="lock" size={12} color={BrandTheme.colors.textMuted} style={{ marginTop: 2 }} />
        <Text style={styles.privacyText}>
          <Text style={styles.privacyBold}>Privacy Guarantee:</Text> ACN only monitors call metadata. Audio recording is disabled by architecture and microphone permissions are forbidden.
        </Text>
      </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
    letterSpacing: 0.8,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: BrandTheme.radius.full,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  itemsList: {
    gap: 10,
    marginBottom: 12,
  },
  permRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
  },
  permInfo: {
    flex: 1,
    marginRight: 10,
  },
  permName: {
    fontSize: 13,
    color: BrandTheme.colors.textPrimary,
    fontWeight: '600',
    marginBottom: 1,
  },
  permDetail: {
    fontSize: 11,
    color: BrandTheme.colors.textMuted,
  },
  statusPill: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: BrandTheme.radius.sm,
  },
  statusPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  grantButton: {
    backgroundColor: BrandTheme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: BrandTheme.radius.md,
    marginBottom: 10,
  },
  grantButtonText: {
    color: BrandTheme.colors.primaryForeground,
    fontWeight: '700',
    fontSize: 12.5,
  },
  privacyNotice: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    padding: 10,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    borderColor: BrandTheme.colors.borderSubtle,
  },
  privacyText: {
    flex: 1,
    fontSize: 11,
    color: BrandTheme.colors.textSecondary,
    lineHeight: 16,
  },
  privacyBold: {
    color: BrandTheme.colors.textPrimary,
    fontWeight: '700',
  },
});
