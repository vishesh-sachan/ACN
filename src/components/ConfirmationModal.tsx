import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';

interface ConfirmationModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDestructive = true,
  onConfirm,
  onCancel,
}) => {
  const { theme } = useAppTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.overlay} onPress={onCancel}>
        <Pressable
          style={[
            styles.dialogCard,
            {
              backgroundColor: theme.surface,
              borderColor: theme.borderStrong,
            },
          ]}
          onPress={(e) => e.stopPropagation()}>
          {/* Icon Header */}
          <View
            style={[
              styles.iconBubble,
              {
                backgroundColor: isDestructive
                  ? theme.status.dangerBg
                  : theme.surfaceSubdued,
              },
            ]}>
            <Feather
              name={isDestructive ? 'trash-2' : 'alert-circle'}
              size={20}
              color={isDestructive ? theme.status.danger : theme.textPrimary}
            />
          </View>

          {/* Title & Message */}
          <Text style={[styles.title, { color: theme.textPrimary }]}>{title}</Text>
          <Text style={[styles.message, { color: theme.textSecondary }]}>{message}</Text>

          {/* Buttons Row */}
          <View style={styles.btnRow}>
            <TouchableOpacity
              activeOpacity={0.7}
              style={[
                styles.btn,
                styles.cancelBtn,
                { backgroundColor: theme.surfaceSubdued, borderColor: theme.border },
              ]}
              onPress={onCancel}>
              <Text style={[styles.cancelBtnText, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
                {cancelLabel}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              style={[
                styles.btn,
                {
                  backgroundColor: isDestructive
                    ? theme.status.danger
                    : theme.primary,
                },
              ]}
              onPress={() => {
                onCancel();
                onConfirm();
              }}>
              <Text
                style={[
                  styles.confirmBtnText,
                  { color: isDestructive ? '#FFFFFF' : theme.primaryForeground },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit>
                {confirmLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: BrandTheme.radius.xl,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  iconBubble: {
    width: 44,
    height: 44,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 6,
    textAlign: 'center',
  },
  message: {
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 20,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  btn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    borderWidth: 1,
  },
  cancelBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  confirmBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
