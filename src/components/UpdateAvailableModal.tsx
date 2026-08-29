import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import type { AppUpdateInfo } from 'acn-call-monitor';

interface UpdateAvailableModalProps {
  visible: boolean;
  updateInfo: AppUpdateInfo | null;
  onDismiss: () => void;
}

export const UpdateAvailableModal: React.FC<UpdateAvailableModalProps> = ({
  visible,
  updateInfo,
  onDismiss,
}) => {
  const { theme } = useAppTheme();

  if (!updateInfo) return null;

  const handleDownload = () => {
    if (updateInfo.downloadUrl) {
      Linking.openURL(updateInfo.downloadUrl).catch(() => {});
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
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
              <Feather name="download-cloud" size={24} color={theme.primary} />
            </View>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              Update Available
            </Text>
            <View style={[styles.versionBadge, { backgroundColor: theme.surfaceSubdued }]}>
              <Text style={[styles.versionText, { color: theme.primary }]}>
                v{updateInfo.latestVersion} (Current: v{updateInfo.currentVersion})
              </Text>
            </View>
          </View>

          {/* Release Notes */}
          <View style={styles.notesContainer}>
            <Text style={[styles.notesLabel, { color: theme.textMuted }]}>
              WHAT'S NEW
            </Text>
            <ScrollView
              style={[
                styles.notesBox,
                { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle },
              ]}
            >
              <Text style={[styles.notesText, { color: theme.textSecondary }]}>
                {updateInfo.releaseNotes || 'Bug fixes, background performance updates, and stability enhancements.'}
              </Text>
            </ScrollView>
          </View>

          {/* Action Buttons */}
          <TouchableOpacity
            style={[styles.downloadButton, { backgroundColor: theme.primary }]}
            onPress={handleDownload}
          >
            <Feather name="download" size={16} color="#07090E" />
            <Text style={styles.downloadButtonText}>Download APK Update</Text>
          </TouchableOpacity>

          {!updateInfo.mandatory && (
            <TouchableOpacity
              style={styles.laterButton}
              onPress={onDismiss}
            >
              <Text style={[styles.laterText, { color: theme.textMuted }]}>
                Remind Me Later
              </Text>
            </TouchableOpacity>
          )}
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
  versionBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 8,
  },
  versionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  notesContainer: {
    marginBottom: 20,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  notesBox: {
    maxHeight: 120,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  notesText: {
    fontSize: 13,
    lineHeight: 19,
  },
  downloadButton: {
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  downloadButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#07090E',
  },
  laterButton: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  laterText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
