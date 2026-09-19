import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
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

  let parsedPayload: any = null;
  try {
    if (event.payloadJson) {
      parsedPayload = JSON.parse(event.payloadJson);
    }
  } catch {
    // fallback
  }

  const isSim2 =
    event.simSlot === 1 ||
    parsedPayload?.simSlot === 1 ||
    event.simDisplayName?.toLowerCase().includes('sim 2') ||
    parsedPayload?.simDisplayName?.toLowerCase().includes('sim 2') ||
    event.simDisplayName?.toLowerCase().includes('sim2') ||
    parsedPayload?.simDisplayName?.toLowerCase().includes('sim2');

  const simLabel =
    (event.simDisplayName && event.simDisplayName !== 'SIM 1' && event.simDisplayName !== 'SIM 2' ? event.simDisplayName : null) ||
    (parsedPayload?.simDisplayName && parsedPayload.simDisplayName !== 'SIM 1' && parsedPayload.simDisplayName !== 'SIM 2' ? parsedPayload.simDisplayName : null) ||
    (isSim2 ? 'SIM 2' : 'SIM 1');

  const handleResend = async () => {
    if (!onResend) return;
    setIsResending(true);
    setResendStatus(null);
    try {
      const ok = await onResend(event);
      setResendStatus(ok ? '✓ Successfully re-dispatched to webhook' : '✗ Webhook error: buffered for retry');
    } catch (e: any) {
      setResendStatus(`✗ Error: ${e.message}`);
    } finally {
      setIsResending(false);
    }
  };

  const handleCopyPayload = async () => {
    await Clipboard.setStringAsync(JSON.stringify(payloadObj, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const payloadObj = parsedPayload || {
    eventId: event.eventId,
    eventType: event.eventType,
    direction: event.direction,
    remotePhoneNumber: event.phoneNumber,
    phoneNumber: event.phoneNumber,
    monitoredPhoneNumber: null,
    simSlot: isSim2 ? 1 : 0,
    simCarrier: null,
    simDisplayName: simLabel,
    timestamp: event.timestamp,
    durationSeconds: event.durationSeconds,
    source: event.source,
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[
            styles.sheetContainer,
            {
              backgroundColor: theme.backgroundSubtle,
              borderColor: theme.borderStrong,
            },
          ]}
          onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={[styles.sheetHeader, { borderBottomColor: theme.border }]}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
                Event Inspector
              </Text>
              <Text style={[styles.headerSubtitle, { color: theme.textMuted }]} numberOfLines={1}>
                {event.eventId}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: theme.surfaceSubdued }]}
              onPress={onClose}>
              <Feather name="x" size={15} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollContent} contentContainerStyle={styles.scrollInner}>
            {/* Hero Number */}
            <View style={[styles.heroCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.heroNumber, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
                {event.phoneNumber}
              </Text>
              <View style={styles.heroMetaRow}>
                <View
                  style={[
                    styles.simTag,
                    { backgroundColor: isSim2 ? theme.sim.sim2Bg : theme.sim.sim1Bg },
                  ]}>
                  <Text
                    style={[
                      styles.simTagText,
                      { color: isSim2 ? theme.sim.sim2 : theme.sim.sim1 },
                    ]}>
                    {simLabel}
                  </Text>
                </View>
                <Text style={[styles.heroDetails, { color: theme.textSecondary }]}>
                  {event.direction === 'inbound' ? 'Incoming' : 'Outgoing'} • {event.durationSeconds}s duration
                </Text>
              </View>
            </View>

            {/* Properties */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.textMuted }]}>
                EVENT METADATA
              </Text>

              <View style={[styles.propRow, { borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propLabel, { color: theme.textSecondary }]}>Type</Text>
                <Text style={[styles.propVal, { color: theme.textPrimary }]} numberOfLines={1} ellipsizeMode="tail">
                  {event.eventType}
                </Text>
              </View>

              <View style={[styles.propRow, { borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propLabel, { color: theme.textSecondary }]}>Timestamp (UTC)</Text>
                <Text style={[styles.propVal, styles.monoText, { color: theme.textPrimary }]} numberOfLines={1} ellipsizeMode="middle">
                  {event.timestamp}
                </Text>
              </View>

              <View style={[styles.propRow, { borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propLabel, { color: theme.textSecondary }]}>Sync Status</Text>
                <Text
                  style={[
                    styles.propVal,
                    {
                      color:
                        event.syncStatus === 'SYNCED'
                          ? theme.mint
                          : event.syncStatus === 'FAILED'
                          ? theme.status.danger
                          : theme.status.warning,
                    },
                  ]}>
                  {event.syncStatus}
                </Text>
              </View>

              <View style={[styles.propRow, { borderBottomWidth: event.errorMessage ? 1 : 0, borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propLabel, { color: theme.textSecondary }]}>Retry Attempts</Text>
                <Text style={[styles.propVal, { color: theme.textPrimary }]}>
                  {event.retryCount || 0}
                </Text>
              </View>

              {event.errorMessage && (
                <View style={[styles.propRow, { borderBottomWidth: 0 }]}>
                  <Text style={[styles.propLabel, { color: theme.textSecondary }]}>Last Error</Text>
                  <Text style={[styles.propVal, { color: theme.status.danger, fontSize: 11 }]} numberOfLines={2} ellipsizeMode="tail">
                    {event.errorMessage}
                  </Text>
                </View>
              )}
            </View>

            {/* JSON Code Viewer */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.codeHeaderRow}>
                <Text style={[styles.cardTitle, { color: theme.textMuted }]}>
                  WEBHOOK JSON PAYLOAD
                </Text>
                <TouchableOpacity
                  style={[styles.copyBtn, { backgroundColor: theme.surfaceSubdued }]}
                  onPress={handleCopyPayload}>
                  <Feather name={copied ? 'check' : 'copy'} size={11} color={copied ? theme.mint : theme.textSecondary} />
                  <Text style={[styles.copyBtnText, { color: copied ? theme.mint : theme.textSecondary }]}>
                    {copied ? 'Copied' : 'Copy'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.codeBlock, { backgroundColor: '#0B0D13', borderColor: 'rgba(255,255,255,0.08)' }]}>
                <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                  <Text style={[styles.codeText, { color: '#E2E8F0' }]}>
                    {JSON.stringify(payloadObj, null, 2)}
                  </Text>
                </ScrollView>
              </View>
            </View>

            {/* Status Banner */}
            {resendStatus && (
              <View style={[styles.statusBanner, { backgroundColor: theme.surfaceSubdued, borderColor: theme.mint }]}>
                <Text style={[styles.statusBannerText, { color: theme.mint }]}>{resendStatus}</Text>
              </View>
            )}

            {/* Re-send Action */}
            {onResend && (
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: theme.primary }, isResending && styles.btnDisabled]}
                onPress={handleResend}
                disabled={isResending}>
                {isResending ? (
                  <ActivityIndicator size="small" color={theme.primaryForeground} />
                ) : (
                  <Text style={[styles.primaryBtnText, { color: theme.primaryForeground }]}>
                    Re-send to Webhook
                  </Text>
                )}
              </TouchableOpacity>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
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
    borderTopLeftRadius: BrandTheme.radius.lg,
    borderTopRightRadius: BrandTheme.radius.lg,
    borderWidth: 1,
    maxHeight: '88%',
    paddingBottom: 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  closeBtn: {
    width: 28,
    height: 28,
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
  heroCard: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    paddingHorizontal: 10,
  },
  heroNumber: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center',
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  simTag: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: BrandTheme.radius.xs,
  },
  simTagText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  heroDetails: {
    fontSize: 11.5,
  },
  card: {
    borderRadius: BrandTheme.radius.md,
    padding: 12,
    borderWidth: 1,
  },
  cardTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  propRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 10,
  },
  propLabel: {
    fontSize: 12,
    flexShrink: 0,
  },
  propVal: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  monoText: {
    fontFamily: BrandTheme.typography.monoFont,
  },
  codeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: BrandTheme.radius.xs,
  },
  copyBtnText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  codeBlock: {
    borderRadius: BrandTheme.radius.xs,
    padding: 10,
    borderWidth: 1,
  },
  codeText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 11,
    lineHeight: 16,
  },
  statusBanner: {
    padding: 8,
    borderRadius: BrandTheme.radius.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  statusBannerText: {
    fontSize: 11,
    fontWeight: '700',
  },
  primaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: BrandTheme.radius.md,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  primaryBtnText: {
    fontWeight: '700',
    fontSize: 12.5,
  },
});
