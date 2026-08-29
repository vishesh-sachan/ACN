import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  BackHandler,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';

interface LegalConsentModalProps {
  visible: boolean;
  onAccept: () => void;
}

export const LegalConsentModal: React.FC<LegalConsentModalProps> = ({
  visible,
  onAccept,
}) => {
  const { theme } = useAppTheme();
  const [isChecked, setIsChecked] = useState(false);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={() => {
        // Legal consent is mandatory. Pressing back exits the app.
        BackHandler.exitApp();
      }}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View
              style={[
                styles.iconGlow,
                { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle },
              ]}
            >
              <Feather name="shield" size={24} color={theme.primary} />
            </View>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              Telemetry & Compliance
            </Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              Data Processing & Legal Agreement
            </Text>
          </View>

          {/* Disclosures ScrollView */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* 1. Zero-Audio Warranty */}
            <View
              style={[
                styles.disclosureCard,
                { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle },
              ]}
            >
              <View style={styles.disclosureHeader}>
                <Feather name="mic-off" size={16} color={theme.status.success} />
                <Text style={[styles.disclosureTitle, { color: theme.textPrimary }]}>
                  Zero-Audio Warranty
                </Text>
              </View>
              <Text style={[styles.disclosureText, { color: theme.textSecondary }]}>
                ACN contains no microphone permissions and is technically incapable of recording,
                listening to, or storing voice audio. Only call metadata is processed.
              </Text>
            </View>

            {/* 2. Metadata Scope */}
            <View
              style={[
                styles.disclosureCard,
                { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle },
              ]}
            >
              <View style={styles.disclosureHeader}>
                <Feather name="radio" size={16} color={theme.primary} />
                <Text style={[styles.disclosureTitle, { color: theme.textPrimary }]}>
                  Metadata & Webhook Streaming
                </Text>
              </View>
              <Text style={[styles.disclosureText, { color: theme.textSecondary }]}>
                Call timestamps, phone numbers, durations, and SIM slots are securely buffered
                locally and dispatched exclusively to your configured HTTPS webhook destination.
              </Text>
            </View>

            {/* 3. Authorization & B2B Disclaimer */}
            <View
              style={[
                styles.disclosureCard,
                { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle },
              ]}
            >
              <View style={styles.disclosureHeader}>
                <Feather name="user-check" size={16} color={theme.textPrimary} />
                <Text style={[styles.disclosureTitle, { color: theme.textPrimary }]}>
                  Device & SIM Authorization
                </Text>
              </View>
              <Text style={[styles.disclosureText, { color: theme.textSecondary }]}>
                You confirm that you own or are authorized by your organization to monitor calls on
                this device and have provided all necessary workplace privacy notices.
              </Text>
            </View>
          </ScrollView>

          {/* Privacy & Terms Links */}
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginVertical: 4 }}>
            <TouchableOpacity onPress={() => Linking.openURL('https://acn.nytkode.com/privacy').catch(() => {})}>
              <Text style={{ fontSize: 12, color: theme.primary, textDecorationLine: 'underline' }}>
                Privacy Policy ↗
              </Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 12, color: theme.textMuted }}>•</Text>
            <TouchableOpacity onPress={() => Linking.openURL('https://acn.nytkode.com/terms').catch(() => {})}>
              <Text style={{ fontSize: 12, color: theme.primary, textDecorationLine: 'underline' }}>
                Terms of Service ↗
              </Text>
            </TouchableOpacity>
          </View>

          {/* Consent Checkbox */}
          <TouchableOpacity
            style={styles.checkboxRow}
            activeOpacity={0.7}
            onPress={() => setIsChecked(!isChecked)}
          >
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: isChecked ? theme.primary : theme.border,
                  backgroundColor: isChecked ? theme.primary : 'transparent',
                },
              ]}
            >
              {isChecked && <Feather name="check" size={14} color="#07090E" />}
            </View>
            <Text style={[styles.checkboxLabel, { color: theme.textSecondary }]}>
              I have read and agree to the Privacy Policy and Terms.
            </Text>
          </TouchableOpacity>

          {/* Action Button */}
          <TouchableOpacity
            style={[
              styles.acceptButton,
              {
                backgroundColor: isChecked ? theme.primary : theme.surfaceSubdued,
                opacity: isChecked ? 1 : 0.5,
              },
            ]}
            disabled={!isChecked}
            onPress={onAccept}
          >
            <Text
              style={[
                styles.acceptButtonText,
                { color: isChecked ? '#07090E' : theme.textMuted },
              ]}
            >
              Accept & Continue
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    maxHeight: '85%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconGlow: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
  },
  scrollArea: {
    maxHeight: 280,
    marginBottom: 16,
  },
  scrollContent: {
    gap: 12,
  },
  disclosureCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  disclosureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  disclosureTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  disclosureText: {
    fontSize: 12,
    lineHeight: 18,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 14,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  acceptButton: {
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
