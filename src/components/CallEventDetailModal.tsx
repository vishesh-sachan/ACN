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

  const handleResend = async () => {
    if (!onResend) return;
    setIsResending(true);
    setResendStatus(null);
    try {
      const ok = await onResend(event);
      setResendStatus(ok ? '✓ RE-TRANSMITTED TO GATEWAY (HTTP 200)' : '✗ GATEWAY ERROR: BUFFERED FOR RETRY');
    } catch (e: any) {
      setResendStatus(`✗ ERROR: ${e.message}`);
    } finally {
      setIsResending(false);
    }
  };

  const handleCopyPayload = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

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
          {/* Stencil Header */}
          <View style={[styles.sheetHeader, { borderBottomColor: theme.border, backgroundColor: theme.surfaceSubdued }]}>
            <View style={styles.headerLeft}>
              <Text style={[styles.headerCode, { color: theme.textPrimary }]}>
                DIAGNOSTIC READOUT // EVENT DECODER
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={onClose}>
              <Feather name="x" size={14} color={theme.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollContent} contentContainerStyle={styles.scrollInner}>
            {/* Caller ID Hero */}
            <View style={[styles.heroBay, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.heroNumber, { color: theme.textPrimary }]}>{event.phoneNumber}</Text>
              <View style={styles.metaRow}>
                <View
                  style={[
                    styles.chPill,
                    {
                      backgroundColor: isSim2 ? theme.sim.sim2Bg : theme.sim.sim1Bg,
                      borderColor: isSim2 ? theme.sim.sim2Border : theme.sim.sim1Border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.chPillText,
                      { color: isSim2 ? theme.sim.sim2 : theme.sim.sim1 },
                    ]}>
                    {isSim2 ? 'CH 02 // SIM 2' : 'CH 01 // SIM 1'}
                  </Text>
                </View>
                <Text style={[styles.heroMetaText, { color: theme.accentCyan }]}>
                  {event.direction.toUpperCase()} • {event.durationSeconds}s DURATION
                </Text>
              </View>
            </View>

            {/* Technical Parameter Readout Table */}
            <View style={[styles.sectionCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
                TELEMETRY PARAMETERS
              </Text>
              
              <View style={[styles.propertyRow, { borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propertyLabel, { color: theme.textSecondary }]}>EVENT UUID</Text>
                <Text style={[styles.propertyValue, styles.monoValue, { color: theme.textPrimary }]} numberOfLines={1}>
                  {event.eventId}
                </Text>
              </View>

              <View style={[styles.propertyRow, { borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propertyLabel, { color: theme.textSecondary }]}>SIGNAL CLASSIFICATION</Text>
                <Text style={[styles.propertyValue, styles.monoValue, { color: theme.accentOrange }]}>
                  {event.eventType.toUpperCase()}
                </Text>
              </View>

              <View style={[styles.propertyRow, { borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propertyLabel, { color: theme.textSecondary }]}>TIMESTAMP (UTC)</Text>
                <Text style={[styles.propertyValue, styles.monoValue, { color: theme.textPrimary }]} numberOfLines={1}>
                  {event.timestamp}
                </Text>
              </View>

              <View style={[styles.propertyRow, { borderBottomColor: theme.borderSubtle }]}>
                <Text style={[styles.propertyLabel, { color: theme.textSecondary }]}>SYNC STATUS</Text>
                <Text
                  style={[
                    styles.propertyValue,
                    styles.monoValue,
                    {
                      color:
                        event.syncStatus === 'SYNCED'
                          ? theme.accentCyan
                          : event.syncStatus === 'FAILED'
                          ? theme.status.danger
                          : theme.accentOrange,
                    },
                  ]}>
                  {event.syncStatus} [ATTEMPTS: {event.retryCount}]
                </Text>
              </View>

              {event.errorMessage && (
                <View style={[styles.propertyRow, styles.errorRow]}>
                  <Text style={[styles.propertyLabel, { color: theme.status.danger }]}>LAST GATEWAY ERROR</Text>
                  <Text style={[styles.propertyValue, styles.monoValue, { color: theme.status.danger }]} numberOfLines={2}>
                    {event.errorMessage}
                  </Text>
                </View>
              )}
            </View>

            {/* Phosphor Terminal JSON Viewer */}
            <View style={[styles.sectionCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.codeHeader}>
                <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
                  GATEWAY JSON PAYLOAD
                </Text>
                <TouchableOpacity
                  style={[styles.copyBtn, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border }]}
                  onPress={handleCopyPayload}>
                  <Text style={[styles.copyBtnText, { color: copied ? theme.accentCyan : theme.textSecondary }]}>
                    {copied ? '[ COPIED ]' : '[ COPY RAW DATA ]'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.codeBlock, { backgroundColor: theme.background, borderColor: theme.borderSubtle }]}>
                <Text style={[styles.codeText, { color: theme.accentCyan }]}>
                  {JSON.stringify(payloadObj, null, 2)}
                </Text>
              </View>
            </View>

            {/* Status Feedback */}
            {resendStatus && (
              <View style={[styles.statusBanner, { backgroundColor: theme.surfaceSubdued, borderColor: theme.accentCyan }]}>
                <Text style={[styles.statusBannerText, { color: theme.accentCyan }]}>{resendStatus}</Text>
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
                  <Text style={[styles.actionBtnText, { color: theme.primaryForeground }]}>
                    RE-TRANSMIT TO GATEWAY
                  </Text>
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
    borderTopLeftRadius: BrandTheme.radius.md,
    borderTopRightRadius: BrandTheme.radius.md,
    borderWidth: 1,
    maxHeight: '88%',
    paddingBottom: 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerCode: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  closeBtn: {
    width: 26,
    height: 26,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 0,
  },
  scrollInner: {
    padding: 14,
    gap: 10,
  },
  heroBay: {
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
  },
  heroNumber: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.8,
    fontVariant: ['tabular-nums'],
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 2,
    borderWidth: 1,
  },
  chPillText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '800',
  },
  heroMetaText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: BrandTheme.radius.xs,
    padding: 12,
    borderWidth: 1,
  },
  sectionTitle: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  propertyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
    borderBottomWidth: 1,
  },
  errorRow: {
    borderBottomWidth: 0,
    marginTop: 4,
  },
  propertyLabel: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '700',
  },
  propertyValue: {
    fontSize: 11,
    fontWeight: '700',
    maxWidth: '65%',
    textAlign: 'right',
  },
  monoValue: {
    fontFamily: BrandTheme.typography.monoFont,
  },
  codeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  copyBtn: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
  },
  copyBtnText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  codeBlock: {
    borderRadius: 2,
    padding: 10,
    borderWidth: 1,
  },
  codeText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10.5,
    lineHeight: 16,
  },
  statusBanner: {
    padding: 8,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
    alignItems: 'center',
  },
  statusBannerText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '800',
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: BrandTheme.radius.xs,
    marginTop: 2,
  },
  actionBtnDisabled: {
    opacity: 0.6,
  },
  actionBtnText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontWeight: '900',
    fontSize: 11.5,
    letterSpacing: 0.8,
  },
});
