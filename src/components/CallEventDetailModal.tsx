import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BrandTheme } from '@/constants/theme';
import type { CallEventRecord } from 'acn-call-monitor';

interface CallEventDetailModalProps {
  event: CallEventRecord | null;
  visible: boolean;
  onClose: () => void;
  onResend?: (event: CallEventRecord) => Promise<boolean>;
}

export const CallEventDetailModal: React.FC<CallEventDetailModalProps> = ({
  event,
  visible,
  onClose,
  onResend,
}) => {
  const [isResending, setIsResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!event) return null;

  const getEventBadge = () => {
    switch (event.eventType) {
      case 'incoming_answered':
        return { label: 'Incoming Answered', color: BrandTheme.colors.status.success, bg: BrandTheme.colors.status.successBg };
      case 'incoming_missed':
        return { label: 'Missed Call', color: BrandTheme.colors.status.warning, bg: BrandTheme.colors.status.warningBg };
      case 'incoming_rejected':
        return { label: 'Rejected Call', color: BrandTheme.colors.status.danger, bg: BrandTheme.colors.status.dangerBg };
      case 'outgoing_answered':
        return { label: 'Outgoing Answered', color: BrandTheme.colors.status.info, bg: BrandTheme.colors.status.infoBg };
      case 'outgoing_cancelled':
        return { label: 'Outgoing Cancelled', color: BrandTheme.colors.textMuted, bg: BrandTheme.colors.surfaceSubdued };
      default:
        return { label: event.eventType.replace(/_/g, ' ').toUpperCase(), color: BrandTheme.colors.textSecondary, bg: BrandTheme.colors.surfaceSubdued };
    }
  };

  const getSyncBadge = () => {
    switch (event.syncStatus) {
      case 'SYNCED':
        return { label: 'SYNCED', color: BrandTheme.colors.status.success, bg: BrandTheme.colors.status.successBg };
      case 'SYNCING':
        return { label: 'SYNCING...', color: BrandTheme.colors.status.info, bg: BrandTheme.colors.status.infoBg };
      case 'FAILED':
        return { label: 'FAILED', color: BrandTheme.colors.status.danger, bg: BrandTheme.colors.status.dangerBg };
      case 'PENDING':
      default:
        return { label: 'PENDING QUEUE', color: BrandTheme.colors.status.warning, bg: BrandTheme.colors.status.warningBg };
    }
  };

  const handleResend = async () => {
    if (!onResend) return;
    setIsResending(true);
    setResendStatus(null);
    try {
      const ok = await onResend(event);
      setResendStatus(ok ? '✓ Dispatched to webhook successfully' : '✗ Dispatch failed, queued for retry');
    } catch (e: any) {
      setResendStatus(`✗ Error: ${e.message}`);
    } finally {
      setIsResending(false);
    }
  };

  const handleCopyPayload = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const badge = getEventBadge();
  const sync = getSyncBadge();
  const payloadObj = {
    eventId: event.eventId,
    eventType: event.eventType,
    direction: event.direction,
    phoneNumber: event.phoneNumber,
    timestamp: event.timestamp,
    durationSeconds: event.durationSeconds,
    simSlot: event.simSlot ?? null,
    source: event.source,
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Sheet Header */}
          <View style={styles.sheetHeader}>
            <View style={styles.headerLeft}>
              <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: sync.bg }]}>
                <Text style={[styles.badgeText, { color: sync.color }]}>{sync.label}</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Feather name="x" size={18} color={BrandTheme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollContent} contentContainerStyle={styles.scrollInner}>
            {/* Phone Number Hero */}
            <View style={styles.heroSection}>
              <Text style={styles.heroNumber}>{event.phoneNumber}</Text>
              <View style={styles.metaRow}>
                <View style={styles.simPill}>
                  <Text style={styles.simPillText}>
                    {event.simSlot === 1 ? 'SIM 2' : 'SIM 1'}
                  </Text>
                </View>
                <Text style={styles.heroMetaText}>
                  {event.direction.toUpperCase()} • {event.durationSeconds}s duration
                </Text>
              </View>
            </View>

            {/* Properties Table */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>EVENT PROPERTIES</Text>
              
              <View style={styles.propertyRow}>
                <Text style={styles.propertyLabel}>Event ID</Text>
                <Text style={[styles.propertyValue, styles.monoValue]} numberOfLines={1}>
                  {event.eventId}
                </Text>
              </View>

              <View style={styles.propertyRow}>
                <Text style={styles.propertyLabel}>Event Type</Text>
                <Text style={styles.propertyValue}>{event.eventType}</Text>
              </View>

              <View style={styles.propertyRow}>
                <Text style={styles.propertyLabel}>Timestamp (ISO)</Text>
                <Text style={[styles.propertyValue, styles.monoValue]} numberOfLines={1}>
                  {event.timestamp}
                </Text>
              </View>

              <View style={styles.propertyRow}>
                <Text style={styles.propertyLabel}>Local Created At</Text>
                <Text style={styles.propertyValue}>
                  {new Date(event.createdAt).toLocaleString()}
                </Text>
              </View>

              <View style={styles.propertyRow}>
                <Text style={styles.propertyLabel}>Retry Attempts</Text>
                <Text style={styles.propertyValue}>{event.retryCount}</Text>
              </View>

              {event.errorMessage && (
                <View style={[styles.propertyRow, styles.errorRow]}>
                  <Text style={[styles.propertyLabel, { color: BrandTheme.colors.status.danger }]}>Last Error</Text>
                  <Text style={[styles.propertyValue, { color: BrandTheme.colors.status.danger }]} numberOfLines={2}>
                    {event.errorMessage}
                  </Text>
                </View>
              )}
            </View>

            {/* JSON Payload Viewer */}
            <View style={styles.sectionCard}>
              <View style={styles.codeHeader}>
                <Text style={styles.sectionTitle}>WEBHOOK JSON PAYLOAD</Text>
                <TouchableOpacity style={styles.copyBtn} onPress={handleCopyPayload}>
                  <Feather
                    name={copied ? 'check' : 'copy'}
                    size={12}
                    color={copied ? BrandTheme.colors.status.success : BrandTheme.colors.textSecondary}
                  />
                  <Text style={[styles.copyBtnText, copied && { color: BrandTheme.colors.status.success }]}>
                    {copied ? 'Copied' : 'Copy'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.codeBlock}>
                <Text style={styles.codeText}>
                  {JSON.stringify(payloadObj, null, 2)}
                </Text>
              </View>
            </View>

            {/* Status Feedback */}
            {resendStatus && (
              <View style={styles.statusBanner}>
                <Text style={styles.statusBannerText}>{resendStatus}</Text>
              </View>
            )}

            {/* Actions */}
            {onResend && (
              <TouchableOpacity
                style={[styles.actionBtn, isResending && styles.actionBtnDisabled]}
                onPress={handleResend}
                disabled={isResending}>
                {isResending ? (
                  <ActivityIndicator size="small" color={BrandTheme.colors.primaryForeground} />
                ) : (
                  <>
                    <Feather name="send" size={14} color={BrandTheme.colors.primaryForeground} />
                    <Text style={styles.actionBtnText}>Re-dispatch to Webhook</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: BrandTheme.colors.backgroundSubtle,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: BrandTheme.colors.borderStrong,
    maxHeight: '85%',
    paddingBottom: 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: BrandTheme.colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BrandTheme.radius.full,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: BrandTheme.radius.full,
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 0,
  },
  scrollInner: {
    padding: 20,
    gap: 16,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  heroNumber: {
    fontSize: 26,
    fontWeight: '800',
    color: BrandTheme.colors.textPrimary,
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  simPill: {
    backgroundColor: BrandTheme.colors.surfaceActive,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BrandTheme.radius.sm,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  simPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: BrandTheme.colors.textSecondary,
  },
  heroMetaText: {
    fontSize: 12,
    fontWeight: '500',
    color: BrandTheme.colors.textMuted,
  },
  sectionCard: {
    backgroundColor: BrandTheme.colors.surface,
    borderRadius: BrandTheme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
    letterSpacing: 1,
    marginBottom: 12,
  },
  propertyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: BrandTheme.colors.borderSubtle,
  },
  errorRow: {
    borderBottomWidth: 0,
    marginTop: 4,
  },
  propertyLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: BrandTheme.colors.textSecondary,
  },
  propertyValue: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandTheme.colors.textPrimary,
    maxWidth: '65%',
    textAlign: 'right',
  },
  monoValue: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 11,
  },
  codeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BrandTheme.radius.sm,
    backgroundColor: BrandTheme.colors.surfaceSubdued,
  },
  copyBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: BrandTheme.colors.textSecondary,
  },
  codeBlock: {
    backgroundColor: BrandTheme.colors.background,
    borderRadius: BrandTheme.radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: BrandTheme.colors.borderSubtle,
  },
  codeText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 11,
    color: '#93C5FD',
    lineHeight: 18,
  },
  statusBanner: {
    backgroundColor: BrandTheme.colors.status.infoBg,
    padding: 10,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    borderColor: BrandTheme.colors.status.infoBorder,
    alignItems: 'center',
  },
  statusBannerText: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandTheme.colors.status.info,
  },
  actionBtn: {
    backgroundColor: BrandTheme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: BrandTheme.radius.md,
    marginTop: 4,
  },
  actionBtnDisabled: {
    opacity: 0.6,
  },
  actionBtnText: {
    color: BrandTheme.colors.primaryForeground,
    fontWeight: '700',
    fontSize: 13,
  },
});
