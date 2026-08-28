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
import { useAppTheme } from '@/context/ThemeContext';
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
  const { theme } = useAppTheme();
  const [isResending, setIsResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!event) return null;

  const isSim2 = event.simSlot === 1;

  const getEventBadge = () => {
    switch (event.eventType) {
      case 'incoming_answered':
        return { label: 'Incoming Answered', color: theme.status.success, bg: theme.status.successBg };
      case 'incoming_missed':
        return { label: 'Missed Call', color: theme.status.warning, bg: theme.status.warningBg };
      case 'incoming_rejected':
        return { label: 'Rejected Call', color: theme.status.danger, bg: theme.status.dangerBg };
      case 'outgoing_answered':
        return { label: 'Outgoing Answered', color: theme.status.info, bg: theme.status.infoBg };
      case 'outgoing_cancelled':
        return { label: 'Outgoing Cancelled', color: theme.textMuted, bg: theme.surfaceSubdued };
      default:
        return { label: event.eventType.replace(/_/g, ' ').toUpperCase(), color: theme.textSecondary, bg: theme.surfaceSubdued };
    }
  };

  const getSyncBadge = () => {
    switch (event.syncStatus) {
      case 'SYNCED':
        return { label: 'DELIVERED', color: theme.status.success, bg: theme.status.successBg };
      case 'SYNCING':
        return { label: 'DISPATCHING...', color: theme.status.info, bg: theme.status.infoBg };
      case 'FAILED':
        return { label: 'DELIVERY FAILED', color: theme.status.danger, bg: theme.status.dangerBg };
      case 'PENDING':
      default:
        return { label: 'PENDING SYNC', color: theme.status.warning, bg: theme.status.warningBg };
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
        <View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: theme.backgroundSubtle,
              borderColor: theme.borderStrong,
            },
          ]}>
          {/* Sheet Header */}
          <View style={[styles.sheetHeader, { borderBottomColor: theme.border }]}>
            <View style={styles.headerLeft}>
              <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: sync.bg }]}>
                <Text style={[styles.badgeText, { color: sync.color }]}>{sync.label}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: theme.surfaceSubdued }]}
              onPress={onClose}>
              <Feather name="x" size={16} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollContent} contentContainerStyle={styles.scrollInner}>
            {/* Phone Number Hero */}
            <View style={styles.heroSection}>
              <Text style={[styles.heroNumber, { color: theme.textPrimary }]}>{event.phoneNumber}</Text>
              <View style={styles.metaRow}>
                <View
                  style={[
                    styles.simPill,
                    {
                      backgroundColor: isSim2 ? theme.sim.sim2Bg : theme.sim.sim1Bg,
                      borderColor: isSim2 ? theme.sim.sim2Border : theme.sim.sim1Border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.simPillText,
                      { color: isSim2 ? theme.sim.sim2 : theme.sim.sim1 },
                    ]}>
                    {isSim2 ? 'SIM 2 (Work)' : 'SIM 1 (Primary)'}
                  </Text>
                </View>
                <Text style={[styles.heroMetaText, { color: theme.textMuted }]}>
                  {event.direction.toUpperCase()} • {event.durationSeconds}s duration
                </Text>
              </View>
            </View>

            {/* Visual Call Lifecycle Timeline */}
            <View style={[styles.sectionCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>EVENT LIFECYCLE</Text>
              
              <View style={styles.timelineRow}>
                <View style={styles.timelineStep}>
                  <View style={[styles.timelineDot, { backgroundColor: theme.status.info }]} />
                  <Text style={[styles.timelineStepTitle, { color: theme.textPrimary }]}>Detected</Text>
                  <Text style={[styles.timelineStepTime, { color: theme.textMuted }]}>
                    {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </Text>
                </View>

                <View style={[styles.timelineLine, { backgroundColor: theme.borderStrong }]} />

                <View style={styles.timelineStep}>
                  <View
                    style={[
                      styles.timelineDot,
                      {
                        backgroundColor:
                          event.eventType === 'incoming_missed' || event.eventType === 'incoming_rejected'
                            ? theme.status.warning
                            : theme.status.success,
                      },
                    ]}
                  />
                  <Text style={[styles.timelineStepTitle, { color: theme.textPrimary }]}>
                    {event.durationSeconds > 0 ? 'Answered' : 'Missed'}
                  </Text>
                  <Text style={[styles.timelineStepTime, { color: theme.textMuted }]}>
                    {event.durationSeconds}s duration
                  </Text>
                </View>

                <View style={[styles.timelineLine, { backgroundColor: theme.borderStrong }]} />

                <View style={styles.timelineStep}>
                  <View
                    style={[
                      styles.timelineDot,
                      {
                        backgroundColor:
                          event.syncStatus === 'SYNCED'
                            ? theme.status.success
                            : event.syncStatus === 'FAILED'
                            ? theme.status.danger
                            : theme.status.warning,
                      },
                    ]}
                  />
                  <Text style={[styles.timelineStepTitle, { color: theme.textPrimary }]}>
                    {event.syncStatus === 'SYNCED' ? 'Delivered' : 'Queued'}
                  </Text>
                  <Text style={[styles.timelineStepTime, { color: theme.textMuted }]}>
                    {event.syncStatus === 'SYNCED' ? 'Webhook OK' : `Try #${event.retryCount}`}
                  </Text>
                </View>
              </View>
            </View>

            {/* Properties Table */}
            <View style={[styles.sectionCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>CALL DETAILS</Text>
              
              <View style={[styles.propertyRow, { borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propertyLabel, { color: theme.textSecondary }]}>Event ID</Text>
                <Text style={[styles.propertyValue, styles.monoValue, { color: theme.textPrimary }]} numberOfLines={1}>
                  {event.eventId}
                </Text>
              </View>

              <View style={[styles.propertyRow, { borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propertyLabel, { color: theme.textSecondary }]}>Outcome</Text>
                <Text style={[styles.propertyValue, { color: theme.textPrimary }]}>{event.eventType}</Text>
              </View>

              <View style={[styles.propertyRow, { borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propertyLabel, { color: theme.textSecondary }]}>Timestamp (ISO)</Text>
                <Text style={[styles.propertyValue, styles.monoValue, { color: theme.textPrimary }]} numberOfLines={1}>
                  {event.timestamp}
                </Text>
              </View>

              <View style={[styles.propertyRow, { borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propertyLabel, { color: theme.textSecondary }]}>Recorded At</Text>
                <Text style={[styles.propertyValue, { color: theme.textPrimary }]}>
                  {new Date(event.createdAt).toLocaleString()}
                </Text>
              </View>

              <View style={[styles.propertyRow, { borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propertyLabel, { color: theme.textSecondary }]}>Sync Attempts</Text>
                <Text style={[styles.propertyValue, { color: theme.textPrimary }]}>{event.retryCount}</Text>
              </View>

              {event.errorMessage && (
                <View style={[styles.propertyRow, styles.errorRow]}>
                  <Text style={[styles.propertyLabel, { color: theme.status.danger }]}>Last Error</Text>
                  <Text style={[styles.propertyValue, { color: theme.status.danger }]} numberOfLines={2}>
                    {event.errorMessage}
                  </Text>
                </View>
              )}
            </View>

            {/* JSON Payload Viewer */}
            <View style={[styles.sectionCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.codeHeader}>
                <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>WEBHOOK JSON PAYLOAD</Text>
                <TouchableOpacity
                  style={[styles.copyBtn, { backgroundColor: theme.surfaceSubdued }]}
                  onPress={handleCopyPayload}>
                  <Feather
                    name={copied ? 'check' : 'copy'}
                    size={11}
                    color={copied ? theme.status.success : theme.textSecondary}
                  />
                  <Text style={[styles.copyBtnText, { color: copied ? theme.status.success : theme.textSecondary }]}>
                    {copied ? 'Copied' : 'Copy JSON'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.codeBlock, { backgroundColor: theme.background, borderColor: theme.borderSubtle }]}>
                <Text style={[styles.codeText, { color: theme.status.info }]}>
                  {JSON.stringify(payloadObj, null, 2)}
                </Text>
              </View>
            </View>

            {/* Status Feedback */}
            {resendStatus && (
              <View style={[styles.statusBanner, { backgroundColor: theme.status.infoBg, borderColor: theme.status.infoBorder }]}>
                <Text style={[styles.statusBannerText, { color: theme.status.info }]}>{resendStatus}</Text>
              </View>
            )}

            {/* Actions */}
            {onResend && (
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: theme.primary }, isResending && styles.actionBtnDisabled]}
                onPress={handleResend}
                disabled={isResending}>
                {isResending ? (
                  <ActivityIndicator size="small" color={theme.primaryForeground} />
                ) : (
                  <>
                    <Feather name="send" size={13} color={theme.primaryForeground} />
                    <Text style={[styles.actionBtnText, { color: theme.primaryForeground }]}>
                      Re-dispatch to Webhook
                    </Text>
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
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    maxHeight: '88%',
    paddingBottom: 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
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
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 0,
  },
  scrollInner: {
    padding: 16,
    gap: 12,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  heroNumber: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
    marginBottom: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  simPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: BrandTheme.radius.sm,
    borderWidth: 1,
  },
  simPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  heroMetaText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  sectionCard: {
    borderRadius: BrandTheme.radius.md,
    padding: 14,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  timelineStep: {
    alignItems: 'center',
    flex: 1,
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: BrandTheme.radius.full,
    marginBottom: 4,
  },
  timelineStepTitle: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 1,
  },
  timelineStepTime: {
    fontSize: 9.5,
    fontWeight: '500',
  },
  timelineLine: {
    height: 1,
    flex: 0.7,
    marginBottom: 14,
  },
  propertyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  errorRow: {
    borderBottomWidth: 0,
    marginTop: 4,
  },
  propertyLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  propertyValue: {
    fontSize: 12,
    fontWeight: '600',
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
  },
  copyBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  codeBlock: {
    borderRadius: BrandTheme.radius.sm,
    padding: 10,
    borderWidth: 1,
  },
  codeText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 11,
    lineHeight: 17,
  },
  statusBanner: {
    padding: 10,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  statusBannerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: BrandTheme.radius.md,
    marginTop: 2,
  },
  actionBtnDisabled: {
    opacity: 0.6,
  },
  actionBtnText: {
    fontWeight: '700',
    fontSize: 13,
  },
});
